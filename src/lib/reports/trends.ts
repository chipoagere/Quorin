import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { ReportUser } from "@/lib/reports";

export type TrendBucket = {
  key: string; // ISO day or week-start
  label: string; // short display label
  compliant: number;
  warning: number;
  violation: number;
};
export type CountRow = { key: string; violation: number; warning: number; total: number };

export type TrendsData = {
  meta: { scope: string; orgName: string; from: Date; to: Date; days: number; bucket: "day" | "week" };
  totals: { actions: number; checks: number; compliant: number; warning: number; violation: number; rate: number | null };
  series: TrendBucket[];
  byType: CountRow[];
  byUser: CountRow[]; // empty for members
  byProtocol: CountRow[];
};

function parseDate(v?: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function dayKey(d: Date): string {
  return startOfDay(d).toISOString().slice(0, 10);
}

// Builds time-series + breakdown aggregates for the Trends report. Same scope rules
// as the compliance report: admins org-wide (optionally one member), members self.
export async function buildTrends(
  user: ReportUser,
  opts: { from?: string | null; to?: string | null; userId?: string | null; type?: string | null },
): Promise<TrendsData> {
  const isAdmin = user.role === "ADMIN";
  const now = new Date();
  const to = parseDate(opts.to) ?? now;
  const from = parseDate(opts.from) ?? new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  const toEnd = new Date(startOfDay(to).getTime() + 24 * 60 * 60 * 1000 - 1);

  const scopedUserId = isAdmin ? opts.userId || null : user.id;
  const type = opts.type || null;

  const actionScope: Prisma.ActionWhereInput = {
    orgId: user.orgId,
    ...(scopedUserId ? { userId: scopedUserId } : {}),
    ...(type ? { type } : {}),
    occurredAt: { gte: startOfDay(from), lte: toEnd },
  };

  const [org, results, actionsCount] = await Promise.all([
    prisma.organization.findUnique({ where: { id: user.orgId }, select: { name: true } }),
    prisma.complianceResult.findMany({
      where: { action: actionScope },
      include: { action: { include: { user: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.action.count({ where: actionScope }),
  ]);

  // Decide bucket granularity by window length.
  const days = Math.max(1, Math.round((toEnd.getTime() - startOfDay(from).getTime()) / (24 * 60 * 60 * 1000)));
  const bucket: "day" | "week" = days > 70 ? "week" : "day";

  // Pre-seed buckets so the line is continuous (no gaps on quiet days).
  const buckets = new Map<string, TrendBucket>();
  const step = bucket === "week" ? 7 : 1;
  for (let t = startOfDay(from).getTime(); t <= toEnd.getTime(); t += step * 24 * 60 * 60 * 1000) {
    const d = new Date(t);
    const key = dayKey(d);
    const label =
      bucket === "week"
        ? d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
        : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    buckets.set(key, { key, label, compliant: 0, warning: 0, violation: 0 });
  }
  const bucketKeys = [...buckets.keys()];
  function bucketFor(d: Date): TrendBucket | undefined {
    if (bucket === "day") return buckets.get(dayKey(d));
    // week: find the latest bucket start <= d
    const t = startOfDay(d).getTime();
    let chosen: string | undefined;
    for (const k of bucketKeys) {
      if (new Date(k).getTime() <= t) chosen = k;
      else break;
    }
    return chosen ? buckets.get(chosen) : undefined;
  }

  let compliant = 0,
    warning = 0,
    violation = 0;
  const typeMap = new Map<string, CountRow>();
  const userMap = new Map<string, CountRow>();
  const protoMap = new Map<string, CountRow>();

  const bump = (m: Map<string, CountRow>, key: string, status: string) => {
    let row = m.get(key);
    if (!row) {
      row = { key, violation: 0, warning: 0, total: 0 };
      m.set(key, row);
    }
    row.total++;
    if (status === "VIOLATION") row.violation++;
    else if (status === "WARNING") row.warning++;
  };

  for (const r of results) {
    if (r.status === "COMPLIANT") compliant++;
    else if (r.status === "WARNING") warning++;
    else if (r.status === "VIOLATION") violation++;

    const b = bucketFor(r.action.occurredAt);
    if (b) {
      if (r.status === "COMPLIANT") b.compliant++;
      else if (r.status === "WARNING") b.warning++;
      else if (r.status === "VIOLATION") b.violation++;
    }

    bump(typeMap, r.action.type, r.status);
    bump(protoMap, r.protocolCode, r.status);
    if (isAdmin) {
      const name = r.action.user?.name ?? `${r.action.externalUserId} (unlinked)`;
      bump(userMap, name, r.status);
    }
  }

  const evaluated = compliant + warning + violation;
  const rate = evaluated === 0 ? null : Math.round((compliant / evaluated) * 100);

  const rank = (m: Map<string, CountRow>) =>
    [...m.values()].sort((a, b) => b.violation + b.warning - (a.violation + a.warning) || b.total - a.total);

  let scope = isAdmin ? "Organization-wide" : user.name;
  if (isAdmin && scopedUserId) {
    const su = await prisma.user.findUnique({ where: { id: scopedUserId }, select: { name: true } });
    scope = su ? `${su.name} (individual)` : "Selected user";
  }
  if (type) scope += ` · ${type}`;

  return {
    meta: { scope, orgName: org?.name ?? "Organization", from: startOfDay(from), to, days, bucket },
    totals: { actions: actionsCount, checks: results.length, compliant, warning, violation, rate },
    series: [...buckets.values()],
    byType: rank(typeMap).slice(0, 10),
    byUser: rank(userMap).slice(0, 10),
    byProtocol: rank(protoMap).slice(0, 10),
  };
}
