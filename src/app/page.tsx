import Link from "next/link";
import { PLANS, PLAN_ORDER, formatLimit } from "@/lib/plans";
import { CurrencyToggle, PriceTag } from "@/components/currency";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { HeroShowcase } from "./_landing/HeroShowcase";
import { PlatformMarquee } from "./_landing/PlatformMarquee";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Sits in the middle of your stack",
    body: "Quorin connects to the software your team already runs and checks every action against your protocols the moment it happens.",
  },
  {
    title: "Connect anything",
    body: "Token or OAuth auth, inbound webhooks or scheduled polling, and a field map that fits any app's data. No bespoke adapter required.",
  },
  {
    title: "AI drafts your protocols",
    body: "Name a standard, from 21 CFR Part 11 to SOC 2, PCI DSS, or GDPR, and the AI drafts a structured, editable rule set with the reporting requirements attached.",
  },
  {
    title: "Signed, verifiable reports",
    body: "A tamper-evident audit trail and reports you can sign and verify, built to sit inside a validated quality system.",
  },
];

export default async function Landing() {
  return (
    <div className="min-h-screen bg-bg text-fg">
      <HeroShowcase />

      {/* Platform logo marquee — compliance reaches across industries */}
      <PlatformMarquee />

      {/* Features */}
      <section id="features" className="bg-surface-2 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <h2 className="max-w-2xl font-semibold tracking-tight [font-size:var(--step-h2)]">
              Compliance work that keeps up with your team
            </h2>
          </Reveal>
          <Stagger className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {FEATURES.map((f) => (
              <StaggerItem key={f.title}>
                <div className="h-full rounded-2xl border border-border bg-surface p-6 shadow-sm transition duration-300 ease-out-expo hover:-translate-y-1 hover:shadow-md">
                  <h3 className="font-semibold tracking-tight [font-size:var(--step-h3)]">{f.title}</h3>
                  <p className="mt-2.5 max-w-[60ch] text-[15px] leading-relaxed text-muted">{f.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-6">
          <Reveal>
            <h2 className="font-semibold tracking-tight [font-size:var(--step-h2)]">Pricing that scales with you</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
              More software, more protocols, more storage as you grow.
            </p>
            <div className="mt-6">
              <CurrencyToggle />
            </div>
          </Reveal>
          <Stagger className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PLAN_ORDER.map((id) => {
              const def = PLANS[id];
              return (
                <StaggerItem key={id}>
                  <div
                    className={`flex h-full flex-col rounded-2xl border bg-surface p-6 shadow-sm transition duration-300 ease-out-expo hover:-translate-y-1 hover:shadow-md ${
                      def.highlight ? "border-accent/60 ring-1 ring-accent/40" : "border-border"
                    }`}
                  >
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted">{def.name}</div>
                    <div className="mt-2 text-3xl font-semibold tracking-tight">
                      <PriceTag eur={def.priceEur} usd={def.priceUsd} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{def.blurb}</p>
                    <ul className="mt-4 flex-1 space-y-1 text-sm text-muted">
                      <li>{formatLimit(def.maxIntegrations)} integrations</li>
                      <li>{formatLimit(def.maxProtocols)} protocols</li>
                      <li>{def.storageGb === Infinity ? "Unlimited" : `${def.storageGb} GB`} storage</li>
                    </ul>
                    {id === "CUSTOM" ? (
                      <a href="mailto:sales@quorin.app?subject=Quorin%20Custom%20plan" className="mt-4 rounded-md border border-border bg-surface px-4 py-2 text-center text-sm font-semibold text-fg transition hover:bg-surface-2 active:scale-[0.98]">
                        Contact sales
                      </a>
                    ) : (
                      <Link href="/get-started" className="mt-4 rounded-md bg-brand px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]">
                        {id === "FREE" ? "Start free" : `Choose ${def.name}`}
                      </Link>
                    )}
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Quorin · AI compliance middleware for every regulated industry.</span>
          <nav className="flex items-center gap-5">
            <Link href="/terms" className="transition-colors hover:text-fg">Terms</Link>
            <Link href="/privacy" className="transition-colors hover:text-fg">Privacy</Link>
            <Link href="/get-started" className="transition-colors hover:text-fg">Get started</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
