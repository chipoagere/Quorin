import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { resolveAdapter, type NormalizedAction } from "@/integrations/types";
import { evaluateAction } from "@/lib/compliance/engine";
import { notifyViolations } from "@/lib/notifications";
import { getConfig } from "@/lib/integrations/config";
import { applyMapping, extractEvents } from "@/lib/integrations/mapping";
import "@/integrations/labarchives"; // ensure adapters self-register
import "@/integrations/generic";
import type { Integration } from "@prisma/client";

export type IngestSummary = {
  ingested: number;
  results: number;
  violations: number;
  warnings: number;
};

// Turn a raw inbound payload into normalized actions. Prefers the integration's
// configured field map ("connect anything"); falls back to the provider adapter
// (or the generic adapter) for payloads already in Quorin's envelope.
export function normalizePayload(
  integration: Pick<Integration, "provider" | "config">,
  payload: unknown,
): NormalizedAction[] {
  const cfg = getConfig(integration);
  if (cfg.map && (cfg.map.externalUserId || cfg.map.type)) {
    return extractEvents(payload, cfg.poll?.eventsPath)
      .map((evt) => applyMapping(evt, cfg.map!))
      .filter((a): a is NormalizedAction => a !== null);
  }
  const adapter = resolveAdapter(integration.provider);
  return adapter ? adapter.normalize(payload) : [];
}

// Store + evaluate + audit a batch of already-normalized actions. Shared by the
// webhook route, the test endpoint, and the poller.
export async function ingestNormalized(
  integration: Pick<Integration, "id" | "orgId" | "ownerId">,
  actions: NormalizedAction[],
): Promise<IngestSummary> {
  const summary: IngestSummary = { ingested: 0, results: 0, violations: 0, warnings: 0 };

  for (const action of actions) {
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
        // Attribute to the linked external account, else to the integration's
        // owner (the member who monitors it), so it surfaces on their dashboard.
        userId: link?.userId ?? integration.ownerId ?? null,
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

    // Real-time alerts for anything out of compliance.
    await notifyViolations(integration, link?.userId ?? integration.ownerId ?? null, action.externalUserId, results);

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

// Core pipeline: raw payload -> normalized actions -> attributed Action rows ->
// compliance evaluation -> audit trail. Shared by the webhook route and tooling.
export async function ingestPayload(
  integrationId: string,
  payload: unknown,
): Promise<IngestSummary> {
  const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integration) throw new Error("INTEGRATION_NOT_FOUND");

  const normalized = normalizePayload(integration, payload);
  return ingestNormalized(integration, normalized);
}
