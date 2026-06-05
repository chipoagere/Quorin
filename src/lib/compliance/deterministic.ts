import type { NormalizedAction } from "@/integrations/types";

export type Operator =
  | "exists"
  | "notExists"
  | "truthy"
  | "falsy"
  | "equals"
  | "notEquals"
  | "in"
  | "notIn"
  | "contains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "withinMinutesOfOccurrence"; // |occurredAt - field(date)| <= value minutes

export type Condition = {
  field: string; // dot-path: "type", "metadata.signed", "metadata.witnessed"
  operator: Operator;
  value?: unknown;
};

type ActionView = {
  type: string;
  summary: string;
  occurredAt: Date;
  externalUserId: string;
  metadata: Record<string, unknown>;
};

export function toActionView(action: NormalizedAction): ActionView {
  return {
    type: action.type,
    summary: action.summary,
    occurredAt: action.occurredAt,
    externalUserId: action.externalUserId,
    metadata: action.metadata,
  };
}

function resolve(view: ActionView, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, view as unknown);
}

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return isNaN(n) ? null : n;
}

export type ConditionResult = { ok: boolean; reason: string };

export function evaluateCondition(view: ActionView, cond: Condition): ConditionResult {
  const actual = resolve(view, cond.field);
  const { operator, value, field } = cond;

  switch (operator) {
    case "exists":
      return { ok: actual !== undefined && actual !== null, reason: `${field} must be present` };
    case "notExists":
      return { ok: actual === undefined || actual === null, reason: `${field} must be absent` };
    case "truthy":
      return { ok: Boolean(actual), reason: `${field} must be true` };
    case "falsy":
      return { ok: !actual, reason: `${field} must be false` };
    case "equals":
      return { ok: actual === value, reason: `${field} must equal ${JSON.stringify(value)}` };
    case "notEquals":
      return { ok: actual !== value, reason: `${field} must not equal ${JSON.stringify(value)}` };
    case "in":
      return {
        ok: Array.isArray(value) && value.includes(actual),
        reason: `${field} must be one of ${JSON.stringify(value)}`,
      };
    case "notIn":
      return {
        ok: Array.isArray(value) && !value.includes(actual),
        reason: `${field} must not be one of ${JSON.stringify(value)}`,
      };
    case "contains":
      return {
        ok: typeof actual === "string" && typeof value === "string" && actual.includes(value),
        reason: `${field} must contain "${String(value)}"`,
      };
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const a = num(actual);
      const b = num(value);
      if (a === null || b === null) return { ok: false, reason: `${field} must be numeric` };
      const ok =
        operator === "gt" ? a > b : operator === "gte" ? a >= b : operator === "lt" ? a < b : a <= b;
      return { ok, reason: `${field} must be ${operator} ${b}` };
    }
    case "withinMinutesOfOccurrence": {
      const ref = view.occurredAt.getTime();
      const other = actual instanceof Date ? actual.getTime() : new Date(String(actual)).getTime();
      const minutes = num(value);
      if (isNaN(other) || minutes === null) return { ok: false, reason: `${field} must be a date` };
      const ok = Math.abs(ref - other) <= minutes * 60_000;
      return { ok, reason: `${field} must be within ${minutes} minutes of the action` };
    }
    default:
      return { ok: true, reason: "unknown operator (skipped)" };
  }
}

// A deterministic rule is compliant when ALL its conditions hold.
export function evaluateConditions(
  action: NormalizedAction,
  conditions: Condition[],
): { compliant: boolean; failures: string[] } {
  const view = toActionView(action);
  const failures: string[] = [];
  for (const cond of conditions) {
    const result = evaluateCondition(view, cond);
    if (!result.ok) failures.push(result.reason);
  }
  return { compliant: failures.length === 0, failures };
}
