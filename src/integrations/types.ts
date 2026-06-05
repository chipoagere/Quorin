// A normalized action is the common shape every integration adapter must emit,
// regardless of the source software's native event format. This is what the
// compliance engine evaluates.
export type NormalizedAction = {
  externalUserId: string; // who did it, in the source system's terms
  type: string; // normalized verb, e.g. "record.signed", "sample.disposed"
  summary: string; // short human-readable description
  occurredAt: Date;
  metadata: Record<string, unknown>; // arbitrary source fields used by rules
};

export interface IntegrationAdapter {
  provider: string;
  // Turn a raw inbound webhook payload into zero or more normalized actions.
  normalize(payload: unknown): NormalizedAction[];
}

const registry = new Map<string, IntegrationAdapter>();

export function registerAdapter(adapter: IntegrationAdapter): void {
  registry.set(adapter.provider, adapter);
}

export function getAdapter(provider: string): IntegrationAdapter | undefined {
  return registry.get(provider);
}

// Resolve a provider to its adapter, falling back to the generic adapter so that
// ANY software can be connected even without a bespoke adapter.
export function resolveAdapter(provider: string): IntegrationAdapter | undefined {
  return registry.get(provider) ?? registry.get("generic");
}

export function listAdapters(): IntegrationAdapter[] {
  return [...registry.values()];
}
