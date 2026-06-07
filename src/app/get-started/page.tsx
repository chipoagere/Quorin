import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

const POINTS = [
  "Connect the tools your team already runs",
  "Name a standard and the AI drafts your protocol",
  "Get signed, verifiable reports for any audit",
];

export default async function GetStarted() {
  // Already signed in? Skip the funnel and go straight to work.
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="relative flex min-h-screen flex-col bg-bg text-fg">
      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="h-7 w-7 text-fg" />
          <span className="text-lg font-bold tracking-tight text-fg">Quorin</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="hidden text-sm text-muted transition-colors hover:text-fg sm:inline">
            Back to home
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Funnel */}
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <span className="inline-flex items-center gap-2 border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 bg-accent" />
            Free for one integration, one protocol, 15 GB
          </span>

          <h1 className="mt-5 font-semibold tracking-tight text-fg [font-size:var(--step-h1)]">
            Get started with Quorin
          </h1>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted">
            Continuous compliance for the software your team already runs. Create your
            account and connect your first tool in under a minute.
          </p>

          <ul className="mt-6 space-y-2.5">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-2.5 text-sm text-fg">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 shrink-0 text-accent"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                {p}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/register"
              className="bg-accent px-5 py-3 text-center text-sm font-semibold text-[#1f1d1a] transition hover:brightness-[1.05] active:scale-[0.99]"
            >
              Create your account
            </Link>
            <p className="text-center text-sm text-muted">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-fg underline-offset-4 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
