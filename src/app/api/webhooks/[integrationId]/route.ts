import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ingestPayload } from "@/lib/ingest";

// Inbound webhook endpoint for a connected software. External systems POST their
// events here; authentication is the per-integration shared secret.
//
//   POST /api/webhooks/<integrationId>
//   Header: x-quorin-secret: <integration.webhookSecret>
export async function POST(
  req: Request,
  { params }: { params: Promise<{ integrationId: string }> },
) {
  const { integrationId } = await params;

  const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integration) {
    return NextResponse.json({ error: "Unknown integration" }, { status: 404 });
  }

  const secret = req.headers.get("x-quorin-secret");
  if (secret !== integration.webhookSecret) {
    return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
  }

  const payload = await req.json().catch(() => null);
  if (payload === null) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const summary = await ingestPayload(integrationId, payload);
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("[webhook] ingestion failed", err);
    return NextResponse.json({ error: "Ingestion failed" }, { status: 500 });
  }
}
