import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { PLANS } from "@/lib/plans";

const schema = z.object({ plan: z.enum(["STARTER", "PRO"]) });

// Creates a Stripe Checkout session to upgrade the org to a paid plan.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Billing is not configured (set STRIPE_SECRET_KEY)." }, { status: 503 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });

  const def = PLANS[parsed.data.plan];
  if (!def.stripePriceId) {
    return NextResponse.json({ error: `No Stripe price configured for ${def.name}.` }, { status: 503 });
  }

  // Ensure the org has a Stripe customer.
  let customerId = user.org.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: user.org.name,
      email: user.email,
      metadata: { orgId: user.orgId },
    });
    customerId = customer.id;
    await prisma.organization.update({ where: { id: user.orgId }, data: { stripeCustomerId: customerId } });
  }

  const origin = req.headers.get("origin") ?? new URL(req.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: def.stripePriceId, quantity: 1 }],
    client_reference_id: user.orgId,
    subscription_data: { metadata: { orgId: user.orgId, plan: def.id } },
    success_url: `${origin}/billing?status=success`,
    cancel_url: `${origin}/billing?status=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
