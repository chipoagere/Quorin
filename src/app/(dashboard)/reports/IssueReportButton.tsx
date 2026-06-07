"use client";

import { useState } from "react";

// Issues + signs the current report. Requires re-authentication (the e-signature
// must be authenticated). On success, surfaces the public verification link + hash.
export default function IssueReportButton({
  from,
  to,
  user,
  type,
}: {
  from?: string;
  to?: string;
  user?: string;
  type?: string;
}) {
  const [open, setOpen] = useState(false);
  const [meaning, setMeaning] = useState("Approved");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ id: string; hash: string } | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/reports/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, user, type, meaning, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setIssued({ id: data.reportId, hash: data.contentHash });
      setOpen(false);
      setPassword("");
    } else {
      setError(data.error ?? "Could not issue report");
    }
  }

  const input =
    "mt-1 w-full rounded-none border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-accent";

  if (issued) {
    const link = `/verify/${issued.id}`;
    return (
      <div className="rounded-none bg-success/10 px-3 py-2 text-sm text-success">
        Report issued &amp; signed.{" "}
        <a href={link} className="font-semibold underline" target="_blank" rel="noreferrer">
          Verification page
        </a>{" "}
        · <span className="font-mono text-xs">{issued.hash.slice(0, 16)}…</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark active:scale-[0.98]"
      >
        Issue &amp; sign report
      </button>
      {open && (
        <div className="absolute right-0 z-10 mt-2 w-72 rounded-none border border-border bg-surface p-4 shadow-lg">
          <p className="text-xs text-muted">
            Applying your signature seals an immutable, verifiable copy of this report.
          </p>
          <label className="mt-3 block text-xs font-medium text-muted">
            Meaning
            <select value={meaning} onChange={(e) => setMeaning(e.target.value)} className={input}>
              <option>Approved</option>
              <option>Reviewed</option>
              <option>Authored</option>
            </select>
          </label>
          <label className="mt-2 block text-xs font-medium text-muted">
            Confirm your password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={input}
              autoComplete="current-password"
            />
          </label>
          {error && <p className="mt-2 text-xs text-danger">{error}</p>}
          <button
            onClick={submit}
            disabled={busy || password.length < 1}
            className="mt-3 w-full rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {busy ? "Signing…" : "Sign & issue"}
          </button>
        </div>
      )}
    </div>
  );
}
