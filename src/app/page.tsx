import Link from "next/link";
import { getSession } from "@/lib/auth";
import { PLANS, PLAN_ORDER, formatLimit } from "@/lib/plans";
import { ThemeToggle } from "@/components/theme";
import { CurrencyToggle, PriceTag } from "@/components/currency";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    title: "Sits in the middle of your workflow",
    body: "Quorin connects to the software your lab already uses and monitors every action in real time — a core compliance monitor for your whole stack.",
  },
  {
    title: "Connect any software",
    body: "LabArchives, Benchling, LIMS, or anything that can send a webhook. Bespoke adapters where it helps, a generic one everywhere else.",
  },
  {
    title: "AI finds your protocols",
    body: "Search any standard — FDA 21 CFR Part 11, ISO 15189, CLIA — and Quorin's AI drafts a structured, editable rule set. Or author your own.",
  },
  {
    title: "Accountability + instant reports",
    body: "Every user sees their own actions; admins see everyone. Violations show who and what went wrong, and audit logs export to CSV in a click.",
  },
];

export default async function Landing() {
  const session = await getSession();

  return (
    <div className="min-h-screen bg-white dark:bg-ink-950">
      {/* Nav */}
      <header className="border-b border-slate-100 dark:border-ink-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold text-brand dark:text-brand-light">Quorin</span>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#features" className="text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white">Features</a>
            <a href="#pricing" className="text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white">Pricing</a>
            <ThemeToggle />
            {session ? (
              <Link href="/dashboard" className="rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white">Sign in</Link>
                <Link href="/register" className="rounded-md bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-violet-50 to-transparent dark:from-violet-500/10" />
        <div className="relative mx-auto max-w-6xl px-6 py-20 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand dark:text-brand-light">Autonomous lab compliance</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Compliance that watches your lab in real time
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600 dark:text-zinc-300">
            Quorin is middleware for life-science labs. It connects to your software, checks every
            action against the protocols you must follow, and flags problems the moment they happen —
            so audits stop being a fire drill.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href={session ? "/dashboard" : "/register"} className="rounded-md bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">
              {session ? "Open dashboard" : "Start free"}
            </Link>
            <a href="#pricing" className="rounded-md border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800">
              See pricing
            </a>
          </div>
          <p className="mt-3 text-xs text-slate-400 dark:text-zinc-500">Free forever for one integration, one protocol, and 15 GB.</p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-slate-100 bg-slate-50 py-20 dark:border-ink-800 dark:bg-ink-900">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold dark:text-white">How Quorin works</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-ink-700 dark:bg-ink-800">
                <h3 className="text-lg font-semibold dark:text-zinc-100">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold dark:text-white">Simple, scaling pricing</h2>
          <p className="mt-2 text-center text-slate-600 dark:text-zinc-400">More software, more protocols, more storage as you grow.</p>
          <div className="mt-6 flex justify-center">
            <CurrencyToggle />
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PLAN_ORDER.map((id) => {
              const def = PLANS[id];
              return (
                <div
                  key={id}
                  className={`flex flex-col rounded-xl border bg-white p-6 shadow-sm dark:bg-ink-900 ${
                    def.highlight ? "border-brand ring-1 ring-brand" : "border-slate-200 dark:border-ink-700"
                  }`}
                >
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">{def.name}</div>
                  <div className="mt-2 text-3xl font-bold dark:text-white">
                    <PriceTag eur={def.priceEur} usd={def.priceUsd} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{def.blurb}</p>
                  <ul className="mt-4 flex-1 space-y-1 text-sm text-slate-600 dark:text-zinc-300">
                    <li>{formatLimit(def.maxIntegrations)} integrations</li>
                    <li>{formatLimit(def.maxProtocols)} protocols</li>
                    <li>{def.storageGb === Infinity ? "Unlimited" : `${def.storageGb} GB`} storage</li>
                  </ul>
                  {id === "CUSTOM" ? (
                    <a href="mailto:sales@quorin.app?subject=Quorin%20Custom%20plan" className="mt-4 rounded-md border border-slate-300 px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800">
                      Contact sales
                    </a>
                  ) : (
                    <Link href="/register" className="mt-4 rounded-md bg-brand px-4 py-2 text-center text-sm font-semibold text-white hover:bg-brand-dark">
                      {id === "FREE" ? "Start free" : `Choose ${def.name}`}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 dark:border-ink-800">
        <div className="mx-auto max-w-6xl px-6 text-sm text-slate-400 dark:text-zinc-500">
          © {new Date().getFullYear()} Quorin — compliance middleware for life-science labs.
        </div>
      </footer>
    </div>
  );
}
