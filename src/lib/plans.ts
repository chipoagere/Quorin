import type { Plan } from "@prisma/client";

// Tier definitions. Limits gate how many software integrations / protocols /
// bytes of storage an org may use. `Infinity` means unlimited (Custom plan).
// Stripe price IDs come from env so they can differ per environment.
export type Currency = "EUR" | "USD";

export type PlanDef = {
  id: Plan;
  name: string;
  // Monthly price per currency. null = contact sales (Custom). 0 = free.
  priceEur: number | null;
  priceUsd: number | null;
  blurb: string;
  maxIntegrations: number; // Infinity = unlimited
  maxProtocols: number;
  storageGb: number;
  stripePriceId?: string; // undefined for FREE and CUSTOM
  highlight?: boolean;
};

const GB = 1024 * 1024 * 1024;

// Company is registered in Estonia (EU) — EUR is the primary currency, USD secondary.
export const DEFAULT_CURRENCY: Currency = "EUR";
export const CURRENCY_SYMBOL: Record<Currency, string> = { EUR: "€", USD: "$" };

export const PLANS: Record<Plan, PlanDef> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceEur: 0,
    priceUsd: 0,
    blurb: "Try Quorin with one connection and one protocol.",
    maxIntegrations: 1,
    maxProtocols: 1,
    storageGb: 15,
  },
  STARTER: {
    id: "STARTER",
    name: "Starter",
    priceEur: 69,
    priceUsd: 79,
    blurb: "For small labs getting serious about compliance.",
    maxIntegrations: 3,
    maxProtocols: 5,
    storageGb: 50,
    stripePriceId: process.env.STRIPE_PRICE_STARTER,
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceEur: 229,
    priceUsd: 249,
    blurb: "For multi-team labs with broad software footprints.",
    maxIntegrations: 10,
    maxProtocols: 25,
    storageGb: 250,
    stripePriceId: process.env.STRIPE_PRICE_PRO,
    highlight: true,
  },
  CUSTOM: {
    id: "CUSTOM",
    name: "Custom",
    priceEur: null,
    priceUsd: null,
    blurb: "Unlimited scale, SSO, and dedicated support.",
    maxIntegrations: Infinity,
    maxProtocols: Infinity,
    storageGb: Infinity,
  },
};

export function priceFor(def: PlanDef, currency: Currency): number | null {
  return currency === "EUR" ? def.priceEur : def.priceUsd;
}

// Plans shown on pricing surfaces, in order.
export const PLAN_ORDER: Plan[] = ["FREE", "STARTER", "PRO", "CUSTOM"];

export function planDef(plan: Plan): PlanDef {
  return PLANS[plan];
}

export function storageCapBytes(plan: Plan): number {
  const gb = PLANS[plan].storageGb;
  return gb === Infinity ? Infinity : gb * GB;
}

export function bytesToGb(bytes: number | bigint): number {
  return Number(bytes) / GB;
}

export function formatLimit(n: number): string {
  return n === Infinity ? "Unlimited" : String(n);
}
