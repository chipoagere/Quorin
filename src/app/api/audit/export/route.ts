import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

function csvCell(value: unknown): string {
  const str =
    value === null || value === undefined
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  // Escape per RFC 4180
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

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

  const header = ["id", "createdAt", "category", "event", "actorId", "detail"];
  const rows = logs.map((log) =>
    [log.id, log.createdAt.toISOString(), log.category, log.event, log.actorId, log.detail]
      .map(csvCell)
      .join(","),
  );
  const csv = [header.join(","), ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="quorin-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
