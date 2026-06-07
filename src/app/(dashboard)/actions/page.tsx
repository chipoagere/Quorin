import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, StatusBadge, Badge } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { buildActionWhere, type ActionFilters } from "@/lib/filters";
import type { ComplianceStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

const STATUS_OPTIONS: ComplianceStatus[] = ["COMPLIANT", "WARNING", "VIOLATION", "SKIPPED"];
const selectClass =
  "mt-1 w-full rounded-none border border-border bg-surface px-2.5 py-1.5 text-sm text-fg focus:border-accent";

function rollup(statuses: ComplianceStatus[]): ComplianceStatus {
  if (statuses.includes("VIOLATION")) return "VIOLATION";
  if (statuses.includes("WARNING")) return "WARNING";
  if (statuses.includes("COMPLIANT")) return "COMPLIANT";
  return "SKIPPED";
}

export default async function ActionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const sp = await searchParams;
  const filters: ActionFilters = {
    user: sp.user ?? null,
    status: sp.status ?? null,
    type: sp.type ?? null,
    from: sp.from ?? null,
    to: sp.to ?? null,
  };

  const where = buildActionWhere(user, filters);

  const [actions, members, types] = await Promise.all([
    prisma.action.findMany({
      where,
      include: { user: true, integration: true, results: true },
      orderBy: { occurredAt: "desc" },
      take: 200,
    }),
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

  const hasFilters = Boolean(filters.user || filters.status || filters.type || filters.from || filters.to);

  // Carry the active filters into a per-scope compliance report (accountability).
  const reportParams = new URLSearchParams();
  if (isAdmin && filters.user) reportParams.set("user", filters.user);
  if (filters.type) reportParams.set("type", filters.type);
  if (filters.from) reportParams.set("from", filters.from);
  if (filters.to) reportParams.set("to", filters.to);
  const reportHref = `/reports${reportParams.toString() ? `?${reportParams}` : ""}`;
  const selectedMember = isAdmin && filters.user ? members.find((m) => m.id === filters.user)?.name : null;

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-accent">Activity</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg">Actions</h1>
            <p className="mt-1 text-sm text-muted">
              {isAdmin ? "Every monitored action across your organization." : "Actions attributed to you."}
            </p>
          </div>
          {isAdmin && (
            <Link
              href={reportHref}
              className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
            >
              {selectedMember ? `Compliance report — ${selectedMember}` : "Compliance report (filtered)"}
            </Link>
          )}
        </div>
      </Reveal>

      {/* Filter bar */}
      <form method="GET" className="border border-border bg-surface-2 p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
          {isAdmin && (
            <label className="block text-xs font-medium text-muted">
              User
              <select name="user" defaultValue={filters.user ?? ""} className={selectClass}>
                <option value="">All users</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-xs font-medium text-muted">
            Compliance status
            <select name="status" defaultValue={filters.status ?? ""} className={selectClass}>
              <option value="">Any status</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted">
            Action type
            <select name="type" defaultValue={filters.type ?? ""} className={selectClass}>
              <option value="">All types</option>
              {types.map((t) => (
                <option key={t.type} value={t.type}>
                  {t.type} ({t._count._all})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted">
            From
            <input type="date" name="from" defaultValue={filters.from ?? ""} className={selectClass} />
          </label>
          <label className="block text-xs font-medium text-muted">
            To
            <input type="date" name="to" defaultValue={filters.to ?? ""} className={selectClass} />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]">
            Apply filters
          </button>
          {hasFilters && (
            <Link
              href="/actions"
              className="rounded-none border border-border px-4 py-2 text-sm font-semibold text-fg transition hover:bg-surface-2 active:scale-[0.98]"
            >
              Clear
            </Link>
          )}
          <span className="ml-auto text-xs text-muted">{actions.length} shown</span>
        </div>
      </form>

      <Card>
        {actions.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            {hasFilters ? "No actions match these filters." : "No actions yet. Send a webhook or run a sync."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="pb-2 pr-4 font-medium">When</th>
                  <th className="pb-2 pr-4 font-medium">User</th>
                  <th className="pb-2 pr-4 font-medium">Action</th>
                  <th className="pb-2 pr-4 font-medium">Software</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {actions.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-surface-2/50">
                    <td className="py-2.5 pr-4 text-muted">{a.occurredAt.toLocaleString()}</td>
                    <td className="py-2.5 pr-4">
                      {a.user ? (
                        <span className="font-medium text-fg">{a.user.name}</span>
                      ) : (
                        <span className="text-muted">
                          {a.externalUserId} <Badge tone="amber">unlinked</Badge>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-fg">{a.type}</td>
                    <td className="py-2.5 pr-4 text-muted">{a.integration.name}</td>
                    <td className="py-2.5">
                      <StatusBadge status={rollup(a.results.map((r) => r.status))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
