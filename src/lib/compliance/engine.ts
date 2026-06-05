import { prisma } from "@/lib/db";
import type { ComplianceStatus, Severity } from "@prisma/client";
import type { NormalizedAction } from "@/integrations/types";
import { evaluateConditions, type Condition } from "./deterministic";
import { evaluateWithLlm } from "./llm";

export type EngineResult = {
  ruleId: string;
  ruleKey: string;
  protocolCode: string;
  status: ComplianceStatus;
  severity: Severity;
  message: string;
  evaluatedBy: "deterministic" | "llm";
};

// HIGH/CRITICAL failures are VIOLATIONs; LOW/MEDIUM failures are WARNINGs.
function statusForFailure(severity: Severity): ComplianceStatus {
  return severity === "HIGH" || severity === "CRITICAL" ? "VIOLATION" : "WARNING";
}

// Evaluate one action against every rule the org is subscribed to (via its
// protocol subscriptions) that applies to this action type. Persists a
// ComplianceResult per rule and returns them.
export async function evaluateAction(
  orgId: string,
  actionId: string,
  action: NormalizedAction,
): Promise<EngineResult[]> {
  const protocols = await prisma.protocol.findMany({
    where: { orgId, status: "ACTIVE" },
    include: { rules: true },
  });

  const results: EngineResult[] = [];

  for (const protocol of protocols) {
    for (const rule of protocol.rules) {
      if (rule.appliesTo !== "*" && rule.appliesTo !== action.type) continue;

      let status: ComplianceStatus;
      let message: string;
      const evaluatedBy: "deterministic" | "llm" =
        rule.mode === "LLM" ? "llm" : "deterministic";

      if (rule.mode === "LLM") {
        const verdict = await evaluateWithLlm(action, rule.llmPrompt ?? rule.description);
        if (!verdict.available) {
          status = "SKIPPED";
          message = verdict.message;
        } else if (verdict.compliant) {
          status = "COMPLIANT";
          message = verdict.message;
        } else {
          status = statusForFailure(rule.severity);
          message = verdict.message;
        }
      } else {
        const conditions = (rule.conditions as unknown as Condition[]) ?? [];
        const { compliant, failures } = evaluateConditions(action, conditions);
        if (compliant) {
          status = "COMPLIANT";
          message = `${rule.description} — satisfied.`;
        } else {
          status = statusForFailure(rule.severity);
          message = `${rule.description} — ${failures.join("; ")}.`;
        }
      }

      results.push({
        ruleId: rule.id,
        ruleKey: rule.key,
        protocolCode: protocol.code ?? protocol.name,
        status,
        severity: rule.severity,
        message,
        evaluatedBy,
      });
    }
  }

  if (results.length > 0) {
    await prisma.complianceResult.createMany({
      data: results.map((r) => ({
        actionId,
        ruleId: r.ruleId,
        ruleKey: r.ruleKey,
        protocolCode: r.protocolCode,
        status: r.status,
        severity: r.severity,
        message: r.message,
        evaluatedBy: r.evaluatedBy,
      })),
    });
  }

  return results;
}
