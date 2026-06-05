import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, StatusBadge, SeverityBadge, Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ViolationsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const actionScope = isAdmin ? { orgId: user.orgId } : { orgId: user.orgId, userId: user.id };

  const results = await prisma.complianceResult.findMany({
    where: { action: actionScope, status: { in: ["VIOLATION", "WARNING"] } },
    include: { action: { include: { user: true, integration: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Violations &amp; warnings</h1>
        <p className="text-sm text-slate-500">
          Who and what fell out of compliance, with the responsible protocol.
        </p>
      </div>

      <Card>
        {results.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing out of compliance.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {results.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  <SeverityBadge severity={r.severity} />
                  <span className="text-sm font-semibold">{r.protocolCode}</span>
                  <span className="text-xs text-slate-400">· {r.ruleKey}</span>
                  <Badge tone="indigo">{r.evaluatedBy}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-700">{r.message}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {r.action.type} · {r.action.user?.name ?? `${r.action.externalUserId} (unlinked)`} ·{" "}
                  {r.action.integration.name} · {r.action.occurredAt.toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
