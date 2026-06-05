import type { ComplianceStatus, Severity } from "@prisma/client";

export function Card({
  title,
  children,
  action,
}: {
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-ink-700 dark:bg-ink-900">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between">
          {title && <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-ink-700 dark:bg-ink-900">
      <div className="text-3xl font-bold text-slate-900 dark:text-zinc-50">{value}</div>
      <div className="mt-1 text-sm font-medium text-slate-600 dark:text-zinc-300">{label}</div>
      {hint && <div className="mt-1 text-xs text-slate-400 dark:text-zinc-500">{hint}</div>}
    </div>
  );
}

const statusStyles: Record<ComplianceStatus, string> = {
  COMPLIANT: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  WARNING: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  VIOLATION: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  SKIPPED: "bg-slate-100 text-slate-500 dark:bg-zinc-700/40 dark:text-zinc-400",
};

export function StatusBadge({ status }: { status: ComplianceStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  );
}

const severityStyles: Record<Severity, string> = {
  LOW: "bg-slate-100 text-slate-600 dark:bg-zinc-700/40 dark:text-zinc-300",
  MEDIUM: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  CRITICAL: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${severityStyles[severity]}`}>
      {severity}
    </span>
  );
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "indigo" | "amber" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600 dark:bg-zinc-700/40 dark:text-zinc-300",
    indigo: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}
