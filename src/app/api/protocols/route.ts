import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { protocolDraftSchema } from "@/lib/protocols/ai";
import { createProtocolFromDraft } from "@/lib/protocols/save";

const schema = z.object({
  draft: protocolDraftSchema,
  source: z.enum(["AI_GENERATED", "CUSTOM"]),
  activate: z.boolean().default(true),
});

// Create a protocol (AI-generated or custom) and its rules.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid protocol payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const result = await createProtocolFromDraft({
    orgId: user.orgId,
    userId: user.id,
    draft: parsed.data.draft,
    source: parsed.data.source,
    activate: parsed.data.activate,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: result.code === "LIMIT" ? 402 : 400 });
  }
  return NextResponse.json({ ok: true, protocolId: result.protocolId });
}
