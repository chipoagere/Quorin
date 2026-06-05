import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getPlanUsage } from "@/lib/billing";
import { planDef, formatLimit } from "@/lib/plans";
import { Card, Stat, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  const actionScope = isAdmin ? { orgId: user.orgId } : { orgId: user.orgId, userId: user.id };
  const resultScope = { action: actionScope };

  const [totalActions, totalChecks, violations, warnings, compliant, usage, recent] = await Promise.all([
    prisma.action.count({ where: actionScope }),
    prisma.complianceResult.count({ where: resultScope }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "VIOLATION" } }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "WARNING" } }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "COMPLIANT" } }),
    getPlanUsage(user.orgId),
    prisma.complianceResult.findMany({
      where: { ...resultScope, status: { in: ["VIOLATION", "WARNING"] } },
      include: { action: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const evaluated = compliant + warnings + violations;
  const complianceRate = evaluated === 0 ? 100 : Math.round((compliant / evaluated) * 100);
  const plan = planDef(usage.plan);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Compliance overview</h1>
        <p className="text-sm text-slate-500">
          {isAdmin ? "Organization-wide, real-time." : "Your activity across connected software."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Compliance rate" value={`${complianceRate}%`} hint={`${evaluated} checks evaluated`} />
        <Stat label="Actions monitored" value={totalActions} hint={`${totalChecks} total checks`} />
        <Stat label="Open violations" value={violations} hint={`${warnings} warnings`} />
        {isAdmin && <Stat label="Plan" value={plan.name} hint={`${usage.storage.usedGb.toFixed(1)} / ${formatLimit(usage.storage.capGb)} GB`} />}
      </div>

      <Card title="Recent issues">
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">No violations or warnings yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status} />
                    <span className="text-sm font-medium">{r.protocolCode}</span>
                    <span className="text-xs text-slate-400">· {r.ruleKey}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{r.message}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {r.action.type} · {r.action.user?.name ?? r.action.externalUserId} · {r.action.occurredAt.toLocaleString()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {isAdmin && (
        <Card title="Plan usage">
          <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
            <Usage label="Integrations" used={usage.integrations.used} limit={usage.integrations.limit} />
            <Usage label="Active protocols" used={usage.protocols.used} limit={usage.protocols.limit} />
            <Usage label="Storage (GB)" used={Number(usage.storage.usedGb.toFixed(1))} limit={usage.storage.capGb} />
          </div>
          <p className="mt-3 text-xs text-slate-400">
            On the <span className="font-semibold">{plan.name}</span> plan.{" "}
            <Link href="/billing" className="font-semibold text-brand underline">
              Manage plan
            </Link>
          </p>
        </Card>
      )}
    </div>
  );
}

function Usage({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit === Infinity ? 0 : Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex justify-between font-medium text-slate-700 dark:text-zinc-300">
        <span>{label}</span>
        <span>
          {used} / {limit === Infinity ? "∞" : limit}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-ink-800">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
