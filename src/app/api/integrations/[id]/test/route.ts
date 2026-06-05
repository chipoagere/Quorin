import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ingestPayload } from "@/lib/ingest";

// Sends a couple of sample events through an integration's real ingestion +
// compliance pipeline, so users can SEE Quorin work before wiring up the actual
// software. Events are attributed to the current user's email (link that email on
// the integration to see attribution).
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const integration = await prisma.integration.findFirst({ where: { id, orgId: user.orgId } });
  if (!integration) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date().toISOString();
  const sample = {
    events: [
      // Compliant signed record
      {
        user: user.email,
        type: "record.signed",
        summary: "Signed notebook entry NB-DEMO (test event)",
        timestamp: now,
        metadata: { signed: true, signatureMeaning: "approved", witnessed: true, notebookId: "NB-DEMO" },
      },
      // Signed but missing a signature meaning — trips common 21 CFR 11 rules
      {
        user: user.email,
        type: "record.signed",
        summary: "Signed notebook entry NB-DEMO2 without signature meaning (test event)",
        timestamp: now,
        metadata: { signed: true, notebookId: "NB-DEMO2" },
      },
    ],
  };

  try {
    const summary = await ingestPayload(integration.id, sample);
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("[integration test] failed", err);
    return NextResponse.json({ error: "Test ingestion failed" }, { status: 500 });
  }
}
