import type { NormalizedAction } from "@/integrations/types";
import type { FieldMap } from "./config";

// Read a nested value by dot-path. "$" (or "") returns the whole object.
// Array indices are supported: "items.0.id".
export function getByPath(obj: unknown, path?: string): unknown {
  if (!path || path === "$") return obj;
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc == null) return undefined;
    if (Array.isArray(acc)) return acc[Number(key)];
    if (typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj);
}

function toStr(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

// Resolve a mapping target that may be a plain dot-path OR a tiny template made
// of dot-paths and single-quoted literals joined with "+", e.g.
//   "actor.login + ' performed ' + action"
function resolveTemplate(event: unknown, expr?: string): string {
  if (!expr) return "";
  if (!expr.includes("+") && !expr.includes("'")) {
    return toStr(getByPath(event, expr));
  }
  return expr
    .split("+")
    .map((part) => {
      const token = part.trim();
      const literal = token.match(/^'(.*)'$/);
      if (literal) return literal[1];
      return toStr(getByPath(event, token));
    })
    .join("");
}

// Turn one raw event from any source into a NormalizedAction using the field map.
// Returns null when required fields (user + type) are missing.
export function applyMapping(event: unknown, map: FieldMap): NormalizedAction | null {
  const externalUserId = toStr(getByPath(event, map.externalUserId)).trim();
  const type = toStr(getByPath(event, map.type)).trim();
  if (!externalUserId || !type) return null;

  const rawTime = toStr(getByPath(event, map.occurredAt));
  const occurredAt = rawTime ? new Date(rawTime) : new Date();

  const metadataValue = getByPath(event, map.metadataFrom ?? "$");
  const metadata =
    metadataValue && typeof metadataValue === "object" && !Array.isArray(metadataValue)
      ? (metadataValue as Record<string, unknown>)
      : { value: metadataValue };

  return {
    externalUserId,
    type,
    summary: map.summary ? resolveTemplate(event, map.summary) : `${externalUserId} performed ${type}`,
    occurredAt: isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
    metadata,
  };
}

// Extract the events array from a payload given a dot-path; tolerates either a
// single object or a bare array at the path.
export function extractEvents(payload: unknown, eventsPath?: string): unknown[] {
  const value = getByPath(payload, eventsPath);
  if (Array.isArray(value)) return value;
  if (value == null) return [];
  return [value];
}
