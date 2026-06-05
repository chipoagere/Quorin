import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";

// Opens the Stripe customer billing portal so an admin can manage/cancel the plan.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Billing is not configured." }, { status: 503 });
  if (!user.org.stripeCustomerId) {
    return NextResponse.json({ error: "No billing account yet. Upgrade first." }, { status: 400 });
  }

  const origin = req.headers.get("origin") ?? new URL(req.url).origin;
  const session = await stripe.billingPortal.sessions.create({
    customer: user.org.stripeCustomerId,
    return_url: `${origin}/billing`,
  });
  return NextResponse.json({ url: session.url });
}
