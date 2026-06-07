import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { STANDARD_PROTOCOLS } from "@/lib/protocols/standards";
import { createProtocolFromDraft } from "@/lib/protocols/save";

// Loads the standardized starter protocols for the org (admin only). Idempotent:
// skips any whose code already exists.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const existing = await prisma.protocol.findMany({
    where: { orgId: user.orgId },
    select: { code: true },
  });
  const have = new Set(existing.map((p) => p.code));

  let added = 0;
  const skipped: string[] = [];
  for (const draft of STANDARD_PROTOCOLS) {
    if (draft.code && have.has(draft.code)) {
      skipped.push(draft.code);
      continue;
    }
    const result = await createProtocolFromDraft({
      orgId: user.orgId,
      userId: user.id,
      draft,
      source: "CUSTOM",
      activate: true,
      skipLimit: true, // standard frameworks are baseline, included on every plan
    });
    if (result.ok) added++;
    else skipped.push(`${draft.code} (${result.error})`);
  }

  return NextResponse.json({ ok: true, added, skipped });
}
