import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlanUsage } from "@/lib/billing";
import { PLANS, PLAN_ORDER, planDef, formatLimit } from "@/lib/plans";
import { stripeConfigured } from "@/lib/stripe";
import { Card } from "@/components/ui";
import { CurrencyToggle, PriceTag } from "@/components/currency";
import { UpgradeButton, ManageBillingButton } from "./BillingButtons";

export const dynamic = "force-dynamic";

const SALES_EMAIL = "sales@quorin.app";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  const { status } = await searchParams;
  const usage = await getPlanUsage(user.orgId);
  const current = planDef(usage.plan);
  const isAdmin = user.role === "ADMIN";
  const configured = stripeConfigured();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold dark:text-white">Billing &amp; plans</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            You&apos;re on the <span className="font-semibold">{current.name}</span> plan.
          </p>
        </div>
        <CurrencyToggle />
      </div>

      {status === "success" && (
        <div className="rounded-none bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          Payment successful — your plan will update momentarily.
        </div>
      )}
      {status === "cancelled" && (
        <div className="rounded-none bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">Checkout cancelled.</div>
      )}
      {!configured && isAdmin && (
        <div className="rounded-none bg-slate-100 p-3 text-sm text-slate-600 dark:bg-ink-800 dark:text-zinc-300">
          Stripe isn&apos;t configured yet. Set <code>STRIPE_SECRET_KEY</code>,{" "}
          <code>STRIPE_PRICE_STARTER</code>, and <code>STRIPE_PRICE_PRO</code> in <code>.env</code> to enable checkout.
        </div>
      )}

      <Card title="Current usage">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Meter label="Integrations" used={usage.integrations.used} limit={usage.integrations.limit} />
          <Meter label="Active protocols" used={usage.protocols.used} limit={usage.protocols.limit} />
          <Meter label="Storage (GB)" used={Number(usage.storage.usedGb.toFixed(1))} limit={usage.storage.capGb} />
        </div>
        {usage.plan !== "FREE" && isAdmin && user.org.stripeCustomerId && (
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-ink-800">
            <ManageBillingButton />
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_ORDER.map((planId) => {
          const def = PLANS[planId];
          const isCurrent = planId === usage.plan;
          return (
            <div
              key={planId}
              className={`flex flex-col rounded-none border bg-white p-5 shadow-sm dark:bg-ink-900 ${
                def.highlight ? "border-brand ring-1 ring-brand" : "border-slate-200 dark:border-ink-700"
              }`}
            >
              <div className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">{def.name}</div>
              <div className="mt-2 text-2xl font-bold dark:text-white">
                <PriceTag eur={def.priceEur} usd={def.priceUsd} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{def.blurb}</p>
              <ul className="mt-4 flex-1 space-y-1 text-sm text-slate-600 dark:text-zinc-300">
                <li>{formatLimit(def.maxIntegrations)} software integrations</li>
                <li>{formatLimit(def.maxProtocols)} active protocols</li>
                <li>{def.storageGb === Infinity ? "Unlimited" : `${def.storageGb} GB`} storage</li>
              </ul>
              <div className="mt-4">
                {isCurrent ? (
                  <div className="rounded-none bg-slate-100 px-4 py-2 text-center text-sm font-semibold text-slate-500 dark:bg-ink-800 dark:text-zinc-400">
                    Current plan
                  </div>
                ) : planId === "CUSTOM" ? (
                  <a
                    href={`mailto:${SALES_EMAIL}?subject=Quorin%20Custom%20plan`}
                    className="block rounded-none border border-slate-300 px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800"
                  >
                    Contact sales
                  </a>
                ) : planId === "FREE" ? (
                  <div className="rounded-none px-4 py-2 text-center text-sm text-slate-400 dark:text-zinc-500">—</div>
                ) : isAdmin ? (
                  <UpgradeButton plan={planId as "STARTER" | "PRO"} label={`Upgrade to ${def.name}`} />
                ) : (
                  <div className="rounded-none px-4 py-2 text-center text-xs text-slate-400 dark:text-zinc-500">Admin only</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit === Infinity ? 0 : Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm font-medium text-slate-700 dark:text-zinc-300">
        <span>{label}</span>
        <span>
          {used} / {limit === Infinity ? "∞" : limit}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-ink-800">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
