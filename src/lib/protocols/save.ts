import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { canAddProtocol } from "@/lib/billing";
import type { ProtocolDraft } from "./ai";
import type { ProtocolSource } from "@prisma/client";

export type SaveResult =
  | { ok: true; protocolId: string }
  | { ok: false; error: string; code?: "LIMIT" };

// Persists a protocol draft (AI-generated or custom) and its rules for an org.
// Activating a protocol counts against the plan's protocol cap.
export async function createProtocolFromDraft(params: {
  orgId: string;
  userId: string;
  draft: ProtocolDraft;
  source: ProtocolSource;
  activate: boolean;
  skipLimit?: boolean; // baseline standard frameworks bypass the per-plan cap
}): Promise<SaveResult> {
  const { orgId, userId, draft, source, activate, skipLimit } = params;

  if (activate && !skipLimit && !(await canAddProtocol(orgId))) {
    return {
      ok: false,
      code: "LIMIT",
      error: "You've reached your plan's active-protocol limit. Upgrade to add more.",
    };
  }

  try {
    const protocol = await prisma.protocol.create({
      data: {
        orgId,
        createdById: userId,
        code: draft.code || null,
        name: draft.name,
        description: draft.description ?? "",
        category: draft.category || "General",
        source,
        status: activate ? "ACTIVE" : "DRAFT",
        sourceUrl: draft.sourceUrl || null,
        reportingStandard: draft.reportingStandard || null,
        rules: {
          create: (draft.rules ?? []).map((r) => ({
            key: r.key,
            description: r.description,
            mode: r.mode,
            severity: r.severity,
            appliesTo: r.appliesTo || "*",
            conditions: r.conditions ? JSON.parse(JSON.stringify(r.conditions)) : undefined,
            llmPrompt: r.llmPrompt || null,
          })),
        },
      },
    });

    await audit({
      orgId,
      actorId: userId,
      category: "protocol",
      event: source === "AI_GENERATED" ? "protocol.ai_generated" : "protocol.created",
      detail: { protocolId: protocol.id, name: draft.name, status: protocol.status, rules: draft.rules?.length ?? 0 },
    });

    return { ok: true, protocolId: protocol.id };
  } catch (err) {
    // Unique (orgId, code) clash etc.
    console.error("[protocols/save] failed", err);
    return { ok: false, error: "Could not save protocol (a protocol with this code may already exist)." };
  }
}
