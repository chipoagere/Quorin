import { getCurrentUser } from "@/lib/auth";
import { buildComplianceReport } from "@/lib/reports";
import { toCsv } from "@/lib/csv";

// Exports the period's compliance findings as CSV. Scope matches the report:
// admins org-wide, members their own.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const url = new URL(req.url);
  const report = await buildComplianceReport(user, {
    from: url.searchParams.get("from"),
    to: url.searchParams.get("to"),
    userId: url.searchParams.get("user"),
    type: url.searchParams.get("type"),
  });

  const csv = toCsv(
    ["occurredAt", "user", "action", "integration", "protocol", "rule", "severity", "status", "evaluatedBy", "message"],
    report.findings.map((f) => [
      f.occurredAt.toISOString(),
      f.user,
      f.type,
      f.integration,
      f.protocolCode,
      f.ruleKey,
      f.severity,
      f.status,
      f.evaluatedBy,
      f.message,
    ]),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="quorin-compliance-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
