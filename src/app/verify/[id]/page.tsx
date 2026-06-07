import { verifyIssuedReport } from "@/lib/reports/issue";

export const dynamic = "force-dynamic";

// Public authenticity check for an issued compliance report. Anyone holding a
// report (or its link) can confirm it was issued by Quorin, hasn't been altered,
// and see who signed it.
export default async function VerifyReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await verifyIssuedReport(id);

  return (
    <main className="flex min-h-screen items-start justify-center p-6 dark:bg-ink-950">
      <div className="mt-10 w-full max-w-xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-ink-700 dark:bg-ink-900">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-brand dark:text-brand-light">Quorin</span>
          <span className="text-xs uppercase tracking-wide text-slate-400">Report verification</span>
        </div>

        {!result.found || !result.report ? (
          <div className="mt-6">
            <h1 className="text-xl font-bold text-red-600">Report not found</h1>
            <p className="mt-2 text-sm text-slate-500">
              No issued report matches this ID. It may be a draft (never issued) or an invalid link.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div
              className={`rounded-lg p-4 ${
                result.integrityOk
                  ? "bg-emerald-50 dark:bg-emerald-500/10"
                  : "bg-red-50 dark:bg-red-500/10"
              }`}
            >
              <p className={`text-lg font-bold ${result.integrityOk ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>
                {result.integrityOk ? "✓ Authentic & unaltered" : "✗ Integrity check FAILED"}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
                {result.integrityOk
                  ? "The content of this report matches the sealed copy issued by the organization."
                  : "This report's stored content does not match its seal — treat it as tampered."}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <Row label="Organization" value={result.report.orgName} />
              <Row label="Report" value={result.report.title} />
              <Row label="Scope" value={result.report.scope} />
              <Row label="Issued" value={result.report.createdAt.toLocaleString()} />
              <Row
                label="Period"
                value={
                  result.report.periodFrom || result.report.periodTo
                    ? `${result.report.periodFrom ? new Date(result.report.periodFrom).toLocaleDateString() : "start"} – ${result.report.periodTo ? new Date(result.report.periodTo).toLocaleDateString() : "now"}`
                    : "All time"
                }
              />
              <Row
                label="Audit trail"
                value={result.auditChain?.ok ? `Intact (${result.auditChain.count} entries)` : "BROKEN — tampering detected"}
              />
            </dl>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Signatures</h2>
              {result.report.signatures.length === 0 ? (
                <p className="mt-1 text-sm text-slate-500">No signatures.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {result.report.signatures.map((s, i) => (
                    <li key={i} className="text-slate-700 dark:text-zinc-200">
                      <strong>{s.meaning}</strong> by {s.signerName} ({s.signerRole.toLowerCase()}) ·{" "}
                      {s.signedAt.toLocaleString()}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3 dark:border-ink-800">
              <div className="text-xs uppercase tracking-wide text-slate-400">Integrity hash (SHA-256)</div>
              <code className="break-all text-xs text-slate-600 dark:text-zinc-300">{result.report.contentHash}</code>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-700 dark:text-zinc-200">{value}</dd>
    </div>
  );
}
