import { prisma } from "@/lib/db";
import { sendEmail, emailConfigured } from "@/lib/email";
import type { EngineResult } from "@/lib/compliance/engine";
import type { Integration } from "@prisma/client";

// Raises notifications for any violations/warnings produced by a single action,
// in real time (called from the live ingest path, not bulk re-evaluation).
// Recipients: every org admin (oversight) plus the attributed member, deduped.
export async function notifyViolations(
  integration: Pick<Integration, "orgId" | "ownerId">,
  attributedUserId: string | null,
  externalUserId: string,
  results: EngineResult[],
): Promise<void> {
  const failures = results.filter((r) => r.status === "VIOLATION" || r.status === "WARNING");
  if (failures.length === 0) return;

  try {
    const admins = await prisma.user.findMany({
      where: { orgId: integration.orgId, role: "ADMIN" },
      select: { id: true, email: true },
    });
    const recipientIds = new Set<string>(admins.map((a) => a.id));
    if (attributedUserId) recipientIds.add(attributedUserId);
    if (integration.ownerId) recipientIds.add(integration.ownerId);

    const rows = failures.flatMap((r) =>
      [...recipientIds].map((userId) => ({
        orgId: integration.orgId,
        userId,
        severity: r.severity,
        status: r.status,
        title: `${r.status === "VIOLATION" ? "Violation" : "Warning"}: ${r.protocolCode} · ${r.ruleKey}`,
        message: `${externalUserId}: ${r.message}`,
      })),
    );
    if (rows.length > 0) await prisma.notification.createMany({ data: rows });

    // Email admins on the most serious failures only, to avoid noise.
    const critical = failures.filter((r) => r.severity === "CRITICAL" || r.status === "VIOLATION");
    if (critical.length > 0 && emailConfigured()) {
      const worst = critical[0];
      const list = admins.map((a) => a.email).filter(Boolean);
      await Promise.all(
        list.map((to) =>
          sendEmail({
            to,
            subject: `Quorin alert: ${worst.status.toLowerCase()} — ${worst.protocolCode}`,
            html: `<p>A compliance ${worst.status.toLowerCase()} was detected.</p>
                   <p><strong>${worst.protocolCode} · ${worst.ruleKey}</strong> (${worst.severity})</p>
                   <p>${worst.message}</p>
                   <p>By: ${externalUserId}</p>`,
          }),
        ),
      );
    }
  } catch (err) {
    // Notifications must never break ingestion.
    console.error("[notifications] failed", err);
  }
}
