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
    <section className="rounded-none border border-border bg-surface p-6 shadow-sm">
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between">
          {title && (
            <h2 className="text-sm font-semibold tracking-tight text-fg">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-none border border-border bg-surface p-5 shadow-sm">
      <div className="text-3xl font-semibold tracking-tight text-fg tabular-nums">{value}</div>
      <div className="mt-1 text-sm font-medium text-muted">{label}</div>
      {hint && <div className="mt-1 text-xs text-muted/80">{hint}</div>}
    </div>
  );
}

const statusStyles: Record<ComplianceStatus, string> = {
  COMPLIANT: "bg-success/12 text-success",
  WARNING: "bg-warning/15 text-warning",
  VIOLATION: "bg-danger/12 text-danger",
  SKIPPED: "bg-muted/12 text-muted",
};

export function StatusBadge({ status }: { status: ComplianceStatus }) {
  return (
    <span className={`inline-flex rounded-none px-2 py-0.5 text-xs font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  );
}

const severityStyles: Record<Severity, string> = {
  LOW: "bg-muted/12 text-muted",
  MEDIUM: "bg-accent/12 text-accent",
  HIGH: "bg-warning/15 text-warning",
  CRITICAL: "bg-danger/12 text-danger",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`inline-flex rounded-none px-2 py-0.5 text-xs font-semibold ${severityStyles[severity]}`}>
      {severity}
    </span>
  );
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "indigo" | "amber" }) {
  const tones = {
    slate: "bg-muted/12 text-muted",
    indigo: "bg-accent/12 text-accent",
    amber: "bg-warning/15 text-warning",
  };
  return <span className={`inline-flex rounded-none px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

// ===== Button: one shape, full state vocabulary, pressable feedback. =====
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
};

const buttonVariants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "border border-border bg-surface text-fg hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
  danger: "bg-danger text-white hover:brightness-95",
};

export function Button({ variant = "primary", loading, className = "", children, disabled, ...props }: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-none px-4 py-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-60 ${buttonVariants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-90" d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </button>
  );
}

// ===== Field + Input: label above, consistent focus ring, helper/error below. =====
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="block text-xs font-medium text-muted">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted/80">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputClass =
  "mt-1 w-full rounded-none border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted/60 focus:border-accent";

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}
