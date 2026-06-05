import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, StatusBadge, Badge } from "@/components/ui";
import type { ComplianceStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

// Worst status across a set of checks, for a single summarizing badge.
function rollup(statuses: ComplianceStatus[]): ComplianceStatus {
  if (statuses.includes("VIOLATION")) return "VIOLATION";
  if (statuses.includes("WARNING")) return "WARNING";
  if (statuses.includes("COMPLIANT")) return "COMPLIANT";
  return "SKIPPED";
}

export default async function ActionsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const scope = isAdmin ? { orgId: user.orgId } : { orgId: user.orgId, userId: user.id };

  const actions = await prisma.action.findMany({
    where: scope,
    include: { user: true, integration: true, results: true },
    orderBy: { occurredAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Actions</h1>
        <p className="text-sm text-slate-500">
          {isAdmin ? "Every monitored action across all users." : "Actions attributed to you."}
        </p>
      </div>

      <Card>
        {actions.length === 0 ? (
          <p className="text-sm text-slate-500">No actions yet. Send a webhook or run `pnpm simulate`.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="pb-2">When</th>
                  <th className="pb-2">User</th>
                  <th className="pb-2">Action</th>
                  <th className="pb-2">Software</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {actions.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 text-slate-500">{a.occurredAt.toLocaleString()}</td>
                    <td className="py-2">
                      {a.user ? (
                        a.user.name
                      ) : (
                        <span className="text-slate-400">
                          {a.externalUserId} <Badge tone="amber">unlinked</Badge>
                        </span>
                      )}
                    </td>
                    <td className="py-2 font-medium">{a.type}</td>
                    <td className="py-2 text-slate-500">{a.integration.name}</td>
                    <td className="py-2">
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
