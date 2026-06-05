import { registerAdapter, type IntegrationAdapter, type NormalizedAction } from "./types";

// Generic adapter for ANY software. Accepts a flexible event envelope so any tool
// that can send an HTTP webhook can be monitored without a bespoke adapter.
//
// Single event or { events: [...] }:
// {
//   "user": "j.doe@lab.org",      // required: who performed it (external id)
//   "type": "record.signed",       // required: action type the rules match on
//   "summary": "Signed entry NB-1",// optional human description
//   "timestamp": "2026-06-05T...", // optional ISO timestamp (defaults to now)
//   "metadata": { ... }            // optional; "data" is accepted as an alias
// }
type GenericEvent = {
  user?: string;
  externalUserId?: string;
  type?: string;
  event?: string;
  summary?: string;
  timestamp?: string;
  occurredAt?: string;
  metadata?: Record<string, unknown>;
  data?: Record<string, unknown>;
};

function normalizeOne(evt: GenericEvent): NormalizedAction | null {
  const externalUserId = evt.user ?? evt.externalUserId;
  const type = evt.type ?? evt.event;
  if (!externalUserId || !type) return null;

  const rawTime = evt.timestamp ?? evt.occurredAt;
  const occurredAt = rawTime ? new Date(rawTime) : new Date();
  const metadata = evt.metadata ?? evt.data ?? {};

  return {
    externalUserId,
    type,
    summary: evt.summary ?? `${externalUserId} performed ${type}`,
    occurredAt: isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
    metadata: { source: "generic", ...metadata },
  };
}

export const genericAdapter: IntegrationAdapter = {
  provider: "generic",
  normalize(payload: unknown): NormalizedAction[] {
    if (!payload || typeof payload !== "object") return [];
    const body = payload as { events?: GenericEvent[] } & GenericEvent;
    const events = Array.isArray(body.events) ? body.events : [body];
    return events.map(normalizeOne).filter((a): a is NormalizedAction => a !== null);
  },
};

registerAdapter(genericAdapter);
