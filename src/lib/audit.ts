import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export type AuditCategory =
  | "auth"
  | "integration"
  | "protocol"
  | "action"
  | "compliance"
  | "billing";

// Append a row to the immutable audit trail. Never throws into the caller's path;
// audit failures are logged but do not break the primary operation.
export async function audit(params: {
  orgId: string;
  actorId?: string | null;
  category: AuditCategory;
  event: string;
  detail?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        orgId: params.orgId,
        actorId: params.actorId ?? null,
        category: params.category,
        event: params.event,
        detail: params.detail ?? {},
      },
    });
  } catch (err) {
    console.error("[audit] failed to write audit log", err);
  }
}
