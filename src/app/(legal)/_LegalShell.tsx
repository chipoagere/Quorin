import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/theme";

// Shared chrome for the static legal pages (Terms, Privacy).
export function LegalShell({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-bg text-fg">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo className="h-7 w-7 text-fg" />
            <span className="text-lg font-bold tracking-tight text-fg">Quorin</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm text-muted transition-colors hover:text-fg">
              Back to home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-6 py-12">
        <p className="border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-fg">
          <strong>Draft template.</strong> This document is a starting point generated for
          internal use. It is not legal advice and must be reviewed and finalized by qualified
          counsel before launch.
        </p>

        <h1 className="mt-8 font-semibold tracking-tight text-fg [font-size:var(--step-h1)]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted">Last updated: {updated}</p>

        <div className="prose-quorin mt-8 space-y-6 text-[15px] leading-relaxed text-muted">
          {children}
        </div>
      </article>
    </main>
  );
}

// Small typographic helpers so the pages stay consistent.
export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="!mt-10 font-semibold tracking-tight text-fg [font-size:var(--step-h3)]">{children}</h2>;
}
