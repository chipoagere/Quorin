import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { computeEntryHash, GENESIS } from "@/lib/audit-hash";

export type AuditCategory =
  | "auth"
  | "integration"
  | "protocol"
  | "action"
  | "compliance"
  | "billing";

// Append a row to the tamper-evident audit trail. Each row stores a hash that
// folds in the previous row's hash (per-org chain), so any later edit/deletion is
// detectable via verifyAuditChain (src/lib/audit-verify.ts). Never throws into the
// caller's path; audit failures are logged but do not break the primary operation.
export async function audit(params: {
  orgId: string;
  actorId?: string | null;
  category: AuditCategory;
  event: string;
  detail?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    const createdAt = new Date();
    const actorId = params.actorId ?? null;
    const detail = params.detail ?? {};

    // Serialize against the org's chain head so concurrent writes don't fork it.
    await prisma.$transaction(async (tx) => {
      const last = await tx.auditLog.findFirst({
        where: { orgId: params.orgId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { hash: true },
      });
      const prevHash = last?.hash ?? GENESIS;
      const hash = computeEntryHash(prevHash, {
        orgId: params.orgId,
        actorId,
        category: params.category,
        event: params.event,
        detail,
        createdAt,
      });
      await tx.auditLog.create({
        data: {
          orgId: params.orgId,
          actorId,
          category: params.category,
          event: params.event,
          detail,
          createdAt,
          prevHash,
          hash,
        },
      });
    });
  } catch (err) {
    console.error("[audit] failed to write audit log", err);
  }
}
