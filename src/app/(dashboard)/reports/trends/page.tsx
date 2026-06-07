import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildTrends } from "@/lib/reports/trends";
import { Card, Stat } from "@/components/ui";
import { TrendArea, BarRows, ChartLegend } from "@/components/charts";
import PrintButton from "../PrintButton";

export const dynamic = "force-dynamic";

const input = "mt-1 block rounded-none border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-accent";

export default async function TrendsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; user?: string; type?: string }>;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const { from, to, user: userId, type } = await searchParams;

  const [trends, members, types] = await Promise.all([
    buildTrends(user, { from, to, userId, type }),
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

  const rateLabel = trends.totals.rate === null ? "Not assessed" : `${trends.totals.rate}%`;
  const periodLabel = `${trends.meta.from.toLocaleDateString()} – ${trends.meta.to.toLocaleDateString()}`;
  const totalIssues = trends.totals.violation + trends.totals.warning;
  const perDay = (totalIssues / Math.max(1, trends.meta.days)).toFixed(1);

  return (
    <div className="space-y-8">
      {/* Toolbar (screen only) */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <p className="text-sm font-medium text-accent">Reports</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg">Compliance trends</h1>
          <p className="mt-1 text-sm text-muted">
            How violations and warnings move over time.{" "}
            <Link href="/reports" className="font-semibold text-brand hover:underline">
              Full report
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
              Update
            </button>
          </form>
          <PrintButton />
        </div>
      </div>

      {/* Document header */}
      <div className="rounded-none border border-border p-6">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-brand">Quorin</span>
          <span className="text-xs uppercase tracking-wide text-muted">Trend Analysis · Confidential</span>
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-fg">Compliance Trend Report</h2>
        <h3 className="text-lg font-semibold text-muted">{trends.meta.orgName}</h3>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm md:grid-cols-3">
          <Meta label="Period" value={periodLabel} />
          <Meta label="Scope" value={trends.meta.scope} />
          <Meta label="Prepared by" value={user.name} />
          <Meta label="Buckets" value={trends.meta.bucket === "week" ? "Weekly" : "Daily"} />
          <Meta label="Generated" value={new Date().toLocaleString()} />
        </dl>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Compliance rate" value={rateLabel} hint={`${trends.totals.checks} checks`} />
        <Stat label="Actions monitored" value={trends.totals.actions} />
        <Stat label="Violations" value={trends.totals.violation} hint={`${trends.totals.warning} warnings`} />
        <Stat label="Issues per day" value={perDay} hint={`over ${trends.meta.days} days`} />
      </div>

      {/* Time series */}
      <section className="space-y-3 break-inside-avoid">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Violations &amp; warnings over time</h3>
          <ChartLegend />
        </div>
        <Card>
          {trends.totals.checks === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No checks recorded in this period.</p>
          ) : (
            <TrendArea series={trends.series} />
          )}
        </Card>
      </section>

      {/* Breakdowns */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 break-inside-avoid">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">By action type</h3>
          <Card>
            <BarRows rows={trends.byType} />
          </Card>
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">By protocol</h3>
          <Card>
            <BarRows rows={trends.byProtocol} />
          </Card>
        </div>
      </section>

      {isAdmin && (
        <section className="space-y-3 break-inside-avoid">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">By user (accountability)</h3>
          <Card>
            <BarRows rows={trends.byUser} emptyLabel="No attributed issues in this period." />
          </Card>
        </section>
      )}

      <p className="pt-2 text-center text-xs text-muted">
        Generated by Quorin on {new Date().toLocaleString()} · Supporting evidence within a validated quality system, not a
        certification.
      </p>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="font-medium text-fg">{value}</dd>
    </div>
  );
}
