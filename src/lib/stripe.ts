import Stripe from "stripe";
import type { Plan } from "@prisma/client";
import { PLANS } from "@/lib/plans";

// Stripe is optional in dev. When STRIPE_SECRET_KEY is unset, billing UI still
// renders but checkout returns a friendly "not configured" error.
let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client = new Stripe(key, { apiVersion: "2025-02-24.acacia" });
  return client;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

// Reverse lookup: Stripe price id -> our Plan. Used by the webhook to sync state.
export function planFromPriceId(priceId: string | null | undefined): Plan | null {
  if (!priceId) return null;
  for (const def of Object.values(PLANS)) {
    if (def.stripePriceId && def.stripePriceId === priceId) return def.id;
  }
  return null;
}
