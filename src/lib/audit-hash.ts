import { createHash } from "crypto";

// Deterministic JSON: object keys sorted recursively, so the same logical value
// always serializes identically (required for a reproducible hash chain).
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

export type AuditEntryCore = {
  orgId: string;
  actorId: string | null;
  category: string;
  event: string;
  detail: unknown;
  createdAt: Date;
};

// hash = sha256(prevHash | canonical(entry)). The previous row's hash is folded
// in, so altering or deleting any earlier row invalidates every later hash.
export function computeEntryHash(prevHash: string, entry: AuditEntryCore): string {
  const canonical = stableStringify({
    orgId: entry.orgId,
    actorId: entry.actorId,
    category: entry.category,
    event: entry.event,
    detail: entry.detail,
    createdAt: entry.createdAt.toISOString(),
  });
  return createHash("sha256").update(`${prevHash}|${canonical}`).digest("hex");
}

export const GENESIS = "GENESIS";
