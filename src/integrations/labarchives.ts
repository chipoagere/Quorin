import { registerAdapter, type IntegrationAdapter, type NormalizedAction } from "./types";

// Mock adapter modeling a LabArchives-style ELN (electronic lab notebook).
// In production this would map real LabArchives webhook/API events; here we accept
// a simple event envelope so the rest of the pipeline can be exercised end to end.
//
// Expected payload (single event or { events: [...] }):
// {
//   "user": "j.doe@lab.org",
//   "event": "entry.signed",          // or entry.created, entry.edited, sample.disposed, ...
//   "timestamp": "2026-06-05T10:00:00Z",
//   "data": { "notebookId": "NB-1", "signed": true, "witnessed": false, ... }
// }
const KNOWN_EVENTS: Record<string, string> = {
  "entry.created": "record.created",
  "entry.edited": "record.edited",
  "entry.signed": "record.signed",
  "entry.deleted": "record.deleted",
  "sample.disposed": "sample.disposed",
  "training.completed": "training.completed",
};

type LabArchivesEvent = {
  user?: string;
  event?: string;
  timestamp?: string;
  data?: Record<string, unknown>;
};

function normalizeOne(evt: LabArchivesEvent): NormalizedAction | null {
  if (!evt.user || !evt.event) return null;
  const type = KNOWN_EVENTS[evt.event] ?? `labarchives.${evt.event}`;
  const occurredAt = evt.timestamp ? new Date(evt.timestamp) : new Date();
  return {
    externalUserId: evt.user,
    type,
    summary: `${evt.user} performed ${evt.event}`,
    occurredAt: isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
    metadata: { source: "labarchives", event: evt.event, ...(evt.data ?? {}) },
  };
}

export const labArchivesAdapter: IntegrationAdapter = {
  provider: "labarchives",
  normalize(payload: unknown): NormalizedAction[] {
    if (!payload || typeof payload !== "object") return [];
    const body = payload as { events?: LabArchivesEvent[] } & LabArchivesEvent;
    const events = Array.isArray(body.events) ? body.events : [body];
    return events
      .map(normalizeOne)
      .filter((a): a is NormalizedAction => a !== null);
  },
};

registerAdapter(labArchivesAdapter);
