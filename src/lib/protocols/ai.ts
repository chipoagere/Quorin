import { z } from "zod";
import { complete, extractJson, llmConfigured, supportsWebSearch } from "@/lib/llm/client";

// A protocol draft produced by the AI finder. Mirrors the Protocol + Rule models
// so it can be reviewed/edited in the UI and then saved.
export const ruleDraftSchema = z.object({
  key: z.string().min(1),
  description: z.string().min(1),
  mode: z.enum(["DETERMINISTIC", "LLM"]).default("DETERMINISTIC"),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  appliesTo: z.string().default("*"),
  conditions: z
    .array(
      z.object({
        field: z.string(),
        operator: z.string(),
        value: z.unknown().optional(),
      }),
    )
    .optional(),
  llmPrompt: z.string().optional(),
});

export const protocolDraftSchema = z.object({
  code: z.string().optional(),
  name: z.string().min(1),
  category: z.string().default("General"),
  description: z.string().default(""),
  sourceUrl: z.string().optional(),
  reportingStandard: z.string().optional(),
  rules: z.array(ruleDraftSchema).default([]),
});

export type ProtocolDraft = z.infer<typeof protocolDraftSchema>;

const SYSTEM = `You are a life-science lab compliance expert helping configure an automated monitoring system called Quorin.
Given the name of a compliance protocol, regulation, or standard, research it (using web search if available, otherwise your own knowledge), then produce a STRUCTURED, MACHINE-EVALUABLE rule set.

Quorin monitors normalized "actions" from lab software. Each action has: type (e.g. "record.signed", "record.edited", "record.deleted", "sample.disposed", "training.completed"), and a flat metadata object.

A rule is one of two modes:
- DETERMINISTIC: has "conditions" — an array of { field, operator, value } that must ALL hold for compliance.
  Allowed operators: exists, notExists, truthy, falsy, equals, notEquals, in, notIn, contains, gt, gte, lt, lte, withinMinutesOfOccurrence.
  "field" uses dot-paths like "metadata.signed", "metadata.signatureMeaning", "type".
- LLM: has "llmPrompt" — a yes/no compliance question for ambiguous cases (no conditions).

"appliesTo" is the action type the rule checks, or "*" for all actions.
Prefer DETERMINISTIC rules where the requirement is concrete; use LLM rules only for judgment calls.
ALWAYS include 1-2 cross-cutting data-integrity rules with "appliesTo":"*" so the standard is
monitored on every action — e.g. attributable (field "externalUserId", operator "exists") and
contemporaneous (field "occurredAt", operator "exists").

Output ONLY a JSON object (optionally inside a \`\`\`json fenced block), no prose:
{
  "code": "SHORT_CODE",
  "name": "Full protocol name",
  "category": "FDA | Clinical | Safety | Quality | Privacy | Research | General",
  "description": "1-2 sentence summary",
  "sourceUrl": "best reference URL you found",
  "reportingStandard": "1-3 sentences: what an official compliance report for this standard must demonstrate, and the key clauses/sections to cite (e.g. 21 CFR 11.10(e) audit trail).",
  "rules": [ { "key": "...", "description": "...", "mode": "DETERMINISTIC", "severity": "HIGH", "appliesTo": "record.signed", "conditions": [ { "field": "metadata.signed", "operator": "truthy" } ] } ]
}
Produce 3-8 rules that capture the most important, monitorable requirements.`;

export type AiResult =
  | { ok: true; draft: ProtocolDraft }
  | { ok: false; error: string };

// Research a protocol by name and return a draft rule set. Uses live web search
// when the provider supports it (Anthropic); otherwise drafts from model knowledge.
export async function findProtocol(query: string): Promise<AiResult> {
  if (!llmConfigured()) {
    return {
      ok: false,
      error: "AI protocol finder needs an LLM provider. Set LLM_BASE_URL (+ LLM_API_KEY, LLM_MODEL) or ANTHROPIC_API_KEY.",
    };
  }

  const webSearch = supportsWebSearch();
  const user = webSearch
    ? `Build a Quorin protocol rule set for: "${query}". Research it online first, then output the JSON.`
    : `Build a Quorin protocol rule set for: "${query}". Use your knowledge of this standard, then output the JSON.`;

  try {
    const text = await complete({ system: SYSTEM, user, maxTokens: 4096, webSearch });
    const parsed = protocolDraftSchema.safeParse(JSON.parse(extractJson(text)));
    if (!parsed.success) {
      return { ok: false, error: "Could not parse a valid protocol from the AI response." };
    }
    return { ok: true, draft: parsed.data };
  } catch (err) {
    console.error("[protocols/ai] findProtocol failed", err);
    const message = err instanceof Error ? err.message : "AI request failed.";
    return { ok: false, error: message };
  }
}
