import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import { ingestPayload } from "@/lib/ingest";
import { getConfig } from "@/lib/integrations/config";

// Inbound webhook endpoint for connected software. External systems POST events
// here. Authenticated by EITHER the per-integration shared secret header, OR a
// configured HMAC signature (e.g. GitHub's x-hub-signature-256), so apps that
// sign payloads their own way are supported without code changes.
//
//   POST /api/webhooks/<integrationId>
//   Header: x-quorin-secret: <integration.webhookSecret>   (default)
//     or a configured signature header verified against the same secret.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ integrationId: string }> },
) {
  const { integrationId } = await params;

  const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integration) {
    return NextResponse.json({ error: "Unknown integration" }, { status: 404 });
  }

  const rawBody = await req.text();
  const sigConfig = getConfig(integration).webhook?.signature;

  let authorized = false;
  if (sigConfig?.header) {
    // Verify HMAC of the raw body against the integration's webhook secret.
    const provided = req.headers.get(sigConfig.header) ?? "";
    const algo = sigConfig.algo ?? "sha256";
    const digest = createHmac(algo, integration.webhookSecret).update(rawBody).digest("hex");
    const expected = `${sigConfig.prefix ?? ""}${digest}`;
    authorized =
      provided.length === expected.length &&
      timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  } else {
    authorized = req.headers.get("x-quorin-secret") === integration.webhookSecret;
  }

  if (!authorized) {
    return NextResponse.json({ error: "Invalid webhook authentication" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    payload = null;
  }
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
