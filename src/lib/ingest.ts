import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { resolveAdapter } from "@/integrations/types";
import { evaluateAction } from "@/lib/compliance/engine";
import "@/integrations/labarchives"; // ensure adapters self-register
import "@/integrations/generic";

export type IngestSummary = {
  ingested: number;
  results: number;
  violations: number;
  warnings: number;
};

// Core pipeline: raw payload -> normalized actions -> attributed Action rows ->
// compliance evaluation -> audit trail. Shared by the webhook route and tooling.
export async function ingestPayload(
  integrationId: string,
  payload: unknown,
): Promise<IngestSummary> {
  const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integration) throw new Error("INTEGRATION_NOT_FOUND");

  const adapter = resolveAdapter(integration.provider);
  if (!adapter) throw new Error(`NO_ADAPTER:${integration.provider}`);

  const normalized = adapter.normalize(payload);
  const summary: IngestSummary = { ingested: 0, results: 0, violations: 0, warnings: 0 };

  for (const action of normalized) {
    // Attribute to a Quorin user via the linked external account, if any.
    const link = await prisma.integrationAccount.findUnique({
      where: {
        integrationId_externalUserId: {
          integrationId: integration.id,
          externalUserId: action.externalUserId,
        },
      },
    });

    const stored = await prisma.action.create({
      data: {
        orgId: integration.orgId,
        integrationId: integration.id,
        userId: link?.userId ?? null,
        externalUserId: action.externalUserId,
        type: action.type,
        summary: action.summary,
        occurredAt: action.occurredAt,
        metadata: action.metadata as object,
      },
    });

    const results = await evaluateAction(integration.orgId, stored.id, action);
    summary.ingested += 1;
    summary.results += results.length;
    summary.violations += results.filter((r) => r.status === "VIOLATION").length;
    summary.warnings += results.filter((r) => r.status === "WARNING").length;

    await audit({
      orgId: integration.orgId,
      actorId: link?.userId ?? null,
      category: "action",
      event: action.type,
      detail: {
        actionId: stored.id,
        externalUserId: action.externalUserId,
        attributed: Boolean(link),
        violations: results.filter((r) => r.status === "VIOLATION").length,
        warnings: results.filter((r) => r.status === "WARNING").length,
      },
    });
  }

  return summary;
}
