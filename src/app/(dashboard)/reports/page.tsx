import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildComplianceReport } from "@/lib/reports";
import { Card, Stat, StatusBadge, SeverityBadge, Badge } from "@/components/ui";
import PrintButton from "./PrintButton";
import IssueReportButton from "./IssueReportButton";

export const dynamic = "force-dynamic";

const input =
  "mt-1 block rounded-none border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-accent";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; user?: string; type?: string }>;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const { from, to, user: userId, type } = await searchParams;

  const [report, members, types] = await Promise.all([
    buildComplianceReport(user, { from, to, userId, type }),
    isAdmin
      ? prisma.user.findMany({ where: { orgId: user.orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } })
      : Promise.resolve([]),
    prisma.action.groupBy({
      by: ["type"],
      where: { orgId: user.orgId, ...(isAdmin ? {} : { userId: user.id }) },
      _count: { _all: true },
      orderBy: { type: "asc" },
    }),
  ]);
  const rateLabel = report.summary.complianceRate === null ? "Not assessed" : `${report.summary.complianceRate}%`;

  const periodLabel =
    report.meta.from || report.meta.to
      ? `${report.meta.from ? report.meta.from.toLocaleDateString() : "start"} – ${
          report.meta.to ? report.meta.to.toLocaleDateString() : "now"
        }`
      : "All time";

  const exportParams = new URLSearchParams({
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(isAdmin && userId ? { user: userId } : {}),
    ...(type ? { type } : {}),
  });
  const csvHref = `/api/reports/export${exportParams.toString() ? `?${exportParams}` : ""}`;

  return (
    <div className="space-y-6">
      {/* Toolbar — hidden when printing */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Compliance reports</h1>
          <p className="text-sm text-muted">
            Standardized, regulation-ready report.{" "}
            {isAdmin ? "Scope it to a member for individual accountability, " : "Pick a period, "}
            then Save as PDF or export CSV. Need charts?{" "}
            <Link href="/reports/trends" className="font-semibold text-brand hover:underline">
              View trends
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <form className="flex flex-wrap items-end gap-2" method="GET">
            {isAdmin && (
              <label className="text-xs font-medium text-muted">
                User
                <select name="user" defaultValue={userId ?? ""} className={input}>
                  <option value="">Organization-wide</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-xs font-medium text-muted">
              Action type
              <select name="type" defaultValue={type ?? ""} className={input}>
                <option value="">All types</option>
                {types.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.type}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-muted">
              From
              <input type="date" name="from" defaultValue={from} className={input} />
            </label>
            <label className="text-xs font-medium text-muted">
              To
              <input type="date" name="to" defaultValue={to} className={input} />
            </label>
            <button className="rounded-none border border-border px-3 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 active:scale-[0.98]">
              Generate
            </button>
          </form>
          <a
            href={csvHref}
            className="rounded-none border border-border px-4 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 active:scale-[0.98]"
          >
            Download CSV
          </a>
          <PrintButton />
          {isAdmin && <IssueReportButton from={from} to={to} user={userId} type={type} />}
        </div>
      </div>

      {/* ===== Report document ===== */}
      <div className="space-y-8">
        {/* Cover / title block */}
        <div className="rounded-none border border-border p-6">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-brand dark:text-brand-light">Quorin</span>
            <span className="text-xs uppercase tracking-wide text-slate-400">Compliance Report · Confidential</span>
          </div>
          <h2 className="mt-4 text-2xl font-bold">Compliance Monitoring Report</h2>
          <h3 className="text-lg font-semibold text-slate-700 dark:text-zinc-200">{report.meta.orgName}</h3>
          <p className="mt-2 inline-block rounded-none bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">
            DRAFT PREVIEW — use “Issue &amp; sign report” to seal a verifiable, signed copy
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
            <Meta label="Report ID" value={report.meta.reportId} />
            <Meta label="Period" value={periodLabel} />
            <Meta label="Scope" value={report.meta.scope} />
            <Meta label="Prepared by" value={report.meta.preparedBy} />
            <Meta label="Generated" value={report.meta.generatedAt.toLocaleString()} />
            <Meta label="Frameworks" value={`${report.frameworks.length} active`} />
          </dl>
        </div>

        {/* Attestation */}
        <section className="space-y-2 break-inside-avoid">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Compliance statement</h3>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
            This report presents the results of continuous, automated compliance monitoring performed by
            Quorin against {report.meta.orgName}&apos;s active compliance protocols for the period stated
            above. Each monitored action was evaluated in real time against deterministic rules and, where
            applicable, AI-assisted judgment rules derived from the referenced standards. The results below
            reflect the recorded activity and are provided as evidence of ongoing good practice.
          </p>
        </section>

        {/* Frameworks & reporting standards */}
        <section className="space-y-3 break-before-page">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            1. Frameworks &amp; reporting standards
          </h3>
          {report.frameworks.length === 0 ? (
            <p className="text-sm text-slate-500">
              No active protocols. Load standard protocols on the Protocols page to begin monitoring.
            </p>
          ) : (
            report.frameworks.map((f) => (
              <Card key={f.code} title={`${f.code} · ${f.name}`}>
                <p className="text-sm text-slate-600 dark:text-zinc-300">{f.description}</p>
                {f.reportingStandard && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-zinc-300">
                    <span className="font-semibold">Reporting standard:</span> {f.reportingStandard}
                  </p>
                )}
                <p className="mt-2 text-xs text-slate-400">
                  {f.ruleCount} monitored rule(s)
                  {f.sourceUrl && (
                    <>
                      {" · "}
                      <a href={f.sourceUrl} target="_blank" rel="noreferrer" className="text-brand underline">
                        reference
                      </a>
                    </>
                  )}
                </p>
              </Card>
            ))
          )}
        </section>

        {/* Executive summary */}
        <section className="space-y-3 break-before-page">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">2. Executive summary</h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Compliance rate" value={rateLabel} hint={`${report.summary.totalChecks} checks`} />
            <Stat label="Actions monitored" value={report.summary.actionsMonitored} />
            <Stat label="Violations" value={report.summary.violations} />
            <Stat label="Warnings" value={report.summary.warnings} />
          </div>
          <p className="text-sm text-slate-600 dark:text-zinc-300">
            Failures by severity — Critical: {report.summary.bySeverity.CRITICAL}, High:{" "}
            {report.summary.bySeverity.HIGH}, Medium: {report.summary.bySeverity.MEDIUM}, Low:{" "}
            {report.summary.bySeverity.LOW}.
          </p>
        </section>

        {/* Per-protocol breakdown */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">3. Compliance by protocol</h3>
          {report.protocols.length === 0 ? (
            <p className="text-sm text-slate-500">
              No checks were recorded in this period. Activate protocols and run “Re-evaluate now”, or wait for
              new monitored activity.
            </p>
          ) : (
            report.protocols.map((p) => (
              <Card key={p.protocolCode} title={`${p.protocolCode} — ${p.rate}% compliant`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-slate-400">
                      <tr>
                        <th className="pb-2">Rule</th>
                        <th className="pb-2">Checks</th>
                        <th className="pb-2">Compliant</th>
                        <th className="pb-2">Warnings</th>
                        <th className="pb-2">Violations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-ink-800">
                      {p.rules.map((r) => (
                        <tr key={r.ruleKey}>
                          <td className="py-2 font-medium">{r.ruleKey}</td>
                          <td className="py-2 text-slate-500">{r.total}</td>
                          <td className="py-2 text-emerald-600">{r.compliant}</td>
                          <td className="py-2 text-amber-600">{r.warning}</td>
                          <td className="py-2 text-red-600">{r.violation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))
          )}
        </section>

        {/* Detailed findings */}
        <section className="space-y-3 break-before-page">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">4. Detailed findings</h3>
          <Card>
            {report.findings.length === 0 ? (
              <p className="text-sm text-slate-500">No violations or warnings in this period.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-ink-800">
                {report.findings.map((f, i) => (
                  <li key={i} className="break-inside-avoid py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={f.status} />
                      <SeverityBadge severity={f.severity} />
                      <span className="text-sm font-semibold">{f.protocolCode}</span>
                      <span className="text-xs text-slate-400">· {f.ruleKey}</span>
                      <Badge tone="indigo">{f.evaluatedBy}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-700 dark:text-zinc-200">{f.message}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {f.type} · {f.user} · {f.integration} · {f.occurredAt.toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        {/* Audit trail appendix */}
        <section className="space-y-3 break-before-page">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">5. Audit trail (appendix)</h3>
          <Card>
            {report.audit.length === 0 ? (
              <p className="text-sm text-slate-500">No audit events in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-slate-400">
                    <tr>
                      <th className="pb-2">When</th>
                      <th className="pb-2">Category</th>
                      <th className="pb-2">Event</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-ink-800">
                    {report.audit.map((a, i) => (
                      <tr key={i}>
                        <td className="py-1.5 text-slate-500">{a.createdAt.toLocaleString()}</td>
                        <td className="py-1.5">{a.category}</td>
                        <td className="py-1.5 font-medium">{a.event}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>

        {/* Scope & limitations / disclaimer */}
        <section className="space-y-2 break-inside-avoid">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            7. Scope &amp; limitations
          </h3>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
            This is an automated compliance-monitoring report intended as <strong>supporting evidence
            within a validated quality system</strong>. It is <strong>not</strong> a validation,
            certification, or accreditation, and does not by itself attest regulatory compliance. The
            rule set is derived from standard templates and AI assistance and should be reviewed by a
            qualified person for correctness against the applicable regulations. A &ldquo;Not
            assessed&rdquo; rate means no applicable checks ran for the period — not that compliance was
            achieved. Full regulatory acceptance additionally requires computer-system validation
            (IQ/OQ/PQ), independent verification of the rule-to-clause mapping, and sign-off by an
            authorized qualified person. Authenticity of an <em>issued</em> copy can be confirmed at the
            verification link on its signature page.
          </p>
        </section>

        {/* Sign-off */}
        <section className="space-y-4 break-inside-avoid border-t border-slate-200 pt-6 dark:border-ink-700">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">6. Review &amp; approval</h3>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <SignLine role="Reviewed by" />
            <SignLine role="Approved by" />
          </div>
        </section>

        <p className="pt-2 text-center text-xs text-slate-400">
          {report.meta.reportId} · Generated by Quorin on {report.meta.generatedAt.toLocaleString()} · This
          report reflects monitored activity for the stated period and scope.
        </p>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="font-medium text-slate-700 dark:text-zinc-200">{value}</dd>
    </div>
  );
}

function SignLine({ role }: { role: string }) {
  return (
    <div>
      <div className="mt-8 border-t border-slate-400" />
      <div className="mt-1 flex justify-between text-xs text-slate-500">
        <span>{role} (name &amp; signature)</span>
        <span>Date</span>
      </div>
    </div>
  );
}
