import type { NormalizedAction } from "@/integrations/types";
import { complete, extractJson, llmConfigured } from "@/lib/llm/client";

export type LlmVerdict = {
  available: boolean;
  compliant: boolean;
  message: string;
};

// Evaluate an action against a free-text compliance question using the configured
// LLM provider. If none is configured, returns { available: false } so the engine
// records a SKIPPED result instead of failing.
export async function evaluateWithLlm(
  action: NormalizedAction,
  llmPrompt: string,
): Promise<LlmVerdict> {
  if (!llmConfigured()) {
    return { available: false, compliant: true, message: "LLM evaluation skipped (no LLM provider configured)" };
  }

  const system =
    "You are a life-science lab compliance auditor. Given a compliance rule and a " +
    "single action with its metadata, decide whether the action complies. " +
    'Respond ONLY with strict JSON: {"compliant": boolean, "message": string}. ' +
    "The message must be one concise sentence justifying the verdict.";

  const user =
    `RULE: ${llmPrompt}\n\n` +
    `ACTION:\n${JSON.stringify(
      {
        type: action.type,
        summary: action.summary,
        occurredAt: action.occurredAt.toISOString(),
        metadata: action.metadata,
      },
      null,
      2,
    )}`;

  try {
    const text = await complete({ system, user, maxTokens: 256 });
    const parsed = JSON.parse(extractJson(text)) as { compliant: boolean; message: string };
    return {
      available: true,
      compliant: Boolean(parsed.compliant),
      message: parsed.message || "No justification provided.",
    };
  } catch (err) {
    console.error("[compliance/llm] evaluation failed", err);
    return { available: false, compliant: true, message: "LLM evaluation errored; treated as inconclusive." };
  }
}
