import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import type { Integration } from "@prisma/client";
import { ingestNormalized, type IngestSummary } from "@/lib/ingest";
import { refreshIfNeeded } from "./oauth";
import { buildAuthedRequest } from "./auth";
import { getConfig } from "./config";
import { applyMapping, extractEvents, getByPath } from "./mapping";
import type { NormalizedAction } from "@/integrations/types";

// Pull recent activity from an integration's HTTP API and run it through the
// compliance pipeline. Uses pollCursor for incremental fetches and stores the
// newest cursor so subsequent runs don't re-ingest the same events.
export async function pollIntegration(integration: Integration): Promise<IngestSummary> {
  const cfg = getConfig(integration);
  const poll = cfg.poll;
  // Only a URL is required to pull. The `enabled` flag gates *background*
  // polling (pollAllDue) — a manual "Sync now" should always work.
  if (!poll?.url) {
    return { ingested: 0, results: 0, violations: 0, warnings: 0 };
  }

  // Refresh OAuth token if it's expired (no-op for token/none auth).
  const live = await refreshIfNeeded(integration);

  // Build the request URL with the incremental cursor, if configured.
  const url = new URL(poll.url);
  if (poll.cursorParam && live.pollCursor) {
    url.searchParams.set(poll.cursorParam, live.pollCursor);
  }
  const req = buildAuthedRequest(live, url.toString());

  try {
    const res = await fetch(req.url, { method: poll.method ?? "GET", headers: req.headers });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Poll HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    const payload = await res.json();
    const events = extractEvents(payload, poll.eventsPath);

    const actions: NormalizedAction[] = cfg.map
      ? events.map((e) => applyMapping(e, cfg.map!)).filter((a): a is NormalizedAction => a !== null)
      : [];

    const summary = await ingestNormalized(live, actions);

    // Advance the cursor to the newest event's cursor value.
    let nextCursor = live.pollCursor;
    if (poll.cursorPath && events.length > 0) {
      const last = getByPath(events[events.length - 1], poll.cursorPath);
      if (last != null) nextCursor = String(last);
    }

    await prisma.integration.update({
      where: { id: live.id },
      data: {
        pollCursor: nextCursor,
        lastSyncedAt: new Date(),
        status: "CONNECTED",
        lastError: null,
      },
    });

    await audit({
      orgId: live.orgId,
      category: "integration",
      event: "integration.polled",
      detail: { integrationId: live.id, fetched: events.length, ingested: summary.ingested },
    });

    return summary;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.integration.update({
      where: { id: live.id },
      data: { status: "ERROR", lastError: message },
    });
    throw err;
  }
}

// Poll every enabled integration whose interval has elapsed since lastSyncedAt.
export async function pollAllDue(): Promise<{ polled: number; errors: number }> {
  const integrations = await prisma.integration.findMany({
    where: { status: { not: "DISCONNECTED" } },
  });
  const now = Date.now();
  let polled = 0;
  let errors = 0;

  for (const integration of integrations) {
    const poll = getConfig(integration).poll;
    if (!poll?.enabled || !poll.url) continue;
    const intervalMs = (poll.intervalMinutes ?? 5) * 60_000;
    const last = integration.lastSyncedAt?.getTime() ?? 0;
    if (now - last < intervalMs) continue;

    try {
      await pollIntegration(integration);
      polled += 1;
    } catch (err) {
      console.error(`[poll] integration ${integration.id} failed`, err);
      errors += 1;
    }
  }

  return { polled, errors };
}
