import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getPlanUsage } from "@/lib/billing";
import { formatLimit } from "@/lib/plans";
import { Card, Badge } from "@/components/ui";
import ProtocolTools from "./ProtocolTools";
import ProtocolActions from "./ProtocolActions";

export const dynamic = "force-dynamic";

export default async function ProtocolsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  const [protocols, usage] = await Promise.all([
    prisma.protocol.findMany({
      where: { orgId: user.orgId },
      include: { _count: { select: { rules: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    getPlanUsage(user.orgId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Compliance protocols</h1>
          <p className="text-sm text-slate-500">
            Find protocols online with AI or author your own. Active protocols are monitored in real time.
          </p>
        </div>
        <div className="text-right text-sm">
          <div className="font-semibold">
            {usage.protocols.used} / {formatLimit(usage.protocols.limit)} active
          </div>
          {usage.protocols.atLimit && (
            <Link href="/billing" className="text-xs font-semibold text-brand underline">
              Upgrade for more
            </Link>
          )}
        </div>
      </div>

      {isAdmin ? (
        <ProtocolTools />
      ) : (
        <Card>
          <p className="text-sm text-slate-500">Only admins can add or edit protocols.</p>
        </Card>
      )}

      <Card title="Your protocols">
        {protocols.length === 0 ? (
          <p className="text-sm text-slate-500">No protocols yet. Use the tools above to add one.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="pb-2">Protocol</th>
                  <th className="pb-2">Source</th>
                  <th className="pb-2">Rules</th>
                  <th className="pb-2">Status</th>
                  {isAdmin && <th className="pb-2"></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {protocols.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3">
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-slate-400">
                        {p.category}
                        {p.code ? ` · ${p.code}` : ""} · {p.description}
                      </div>
                    </td>
                    <td className="py-3">
                      <Badge tone={p.source === "AI_GENERATED" ? "indigo" : "slate"}>
                        {p.source === "AI_GENERATED" ? "AI" : "Custom"}
                      </Badge>
                    </td>
                    <td className="py-3 text-slate-500">{p._count.rules}</td>
                    <td className="py-3">
                      {p.status === "ACTIVE" ? <Badge tone="indigo">Active</Badge> : <Badge tone="amber">Draft</Badge>}
                    </td>
                    {isAdmin && (
                      <td className="py-3">
                        <ProtocolActions id={p.id} status={p.status} />
                      </td>
                    )}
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
