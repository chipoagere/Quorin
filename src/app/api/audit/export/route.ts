import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

// Exports the audit trail as CSV. Admins get the whole org; members get the
// events attributed to them.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const logs = await prisma.auditLog.findMany({
    where: {
      orgId: user.orgId,
      ...(user.role === "ADMIN" ? {} : { actorId: user.id }),
    },
    orderBy: { createdAt: "desc" },
  });

  const csv = toCsv(
    ["id", "createdAt", "category", "event", "actorId", "detail"],
    logs.map((log) => [log.id, log.createdAt.toISOString(), log.category, log.event, log.actorId, log.detail]),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="quorin-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
