import { prisma } from "@/lib/db";
import { evaluateAction } from "./engine";
import type { NormalizedAction } from "@/integrations/types";

// Re-scores all of an org's stored actions against its CURRENT active protocols.
// The engine normally only runs on ingest, so this backfills historical data after
// protocols are added/changed. Clears the org's existing results first to avoid
// duplicates. Returns counts for UI feedback.
export async function reevaluateOrg(orgId: string): Promise<{ actions: number; results: number; violations: number }> {
  await prisma.complianceResult.deleteMany({ where: { action: { orgId } } });

  const actions = await prisma.action.findMany({ where: { orgId }, orderBy: { occurredAt: "asc" } });

  let results = 0;
  let violations = 0;
  for (const a of actions) {
    const na: NormalizedAction = {
      externalUserId: a.externalUserId,
      type: a.type,
      summary: a.summary,
      occurredAt: a.occurredAt,
      metadata: (a.metadata as Record<string, unknown>) ?? {},
    };
    const evaluated = await evaluateAction(orgId, a.id, na);
    results += evaluated.length;
    violations += evaluated.filter((r) => r.status === "VIOLATION").length;
  }

  return { actions: actions.length, results, violations };
}
