import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Card, Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  const logs = await prisma.auditLog.findMany({
    where: { orgId: user.orgId, ...(isAdmin ? {} : { actorId: user.id }) },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Audit log</h1>
          <p className="text-sm text-slate-500">
            Immutable record of all actions and metadata. {isAdmin ? "Whole organization." : "Your events."}
          </p>
        </div>
        <a
          href="/api/audit/export"
          className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Download CSV
        </a>
      </div>

      <Card>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">No audit events yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="pb-2">When</th>
                  <th className="pb-2">Category</th>
                  <th className="pb-2">Event</th>
                  <th className="pb-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap py-2 text-slate-500">{log.createdAt.toLocaleString()}</td>
                    <td className="py-2">
                      <Badge>{log.category}</Badge>
                    </td>
                    <td className="py-2 font-medium">{log.event}</td>
                    <td className="py-2 font-mono text-xs text-slate-500">{JSON.stringify(log.detail)}</td>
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
