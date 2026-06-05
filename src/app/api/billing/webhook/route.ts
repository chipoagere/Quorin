import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe, planFromPriceId } from "@/lib/stripe";

// Stripe webhook: keeps org.plan in sync with the subscription lifecycle.
// Configure the endpoint secret in STRIPE_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Billing not configured" }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (err) {
    console.error("[stripe] signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const priceId = sub.items.data[0]?.price.id;
        const plan = planFromPriceId(priceId) ?? "FREE";
        const status = sub.status === "active" || sub.status === "trialing" ? "active" : sub.status;
        await prisma.organization.updateMany({
          where: { stripeCustomerId: sub.customer as string },
          data: { plan, planStatus: status, stripeSubscriptionId: sub.id },
        });
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await prisma.organization.updateMany({
          where: { stripeCustomerId: sub.customer as string },
          data: { plan: "FREE", planStatus: "canceled", stripeSubscriptionId: null },
        });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("[stripe] webhook handler error", err);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
