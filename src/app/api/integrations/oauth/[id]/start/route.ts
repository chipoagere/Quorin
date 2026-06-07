import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { buildAuthorizeUrl, signState } from "@/lib/integrations/oauth";

// Kicks off the OAuth2 authorization-code flow for an integration.
//   GET /api/integrations/oauth/<id>/start  ->  redirect to provider consent
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const integration = await prisma.integration.findFirst({ where: { id, orgId: user.orgId } });
  if (!integration) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const origin = new URL(req.url).origin;
  const redirectUri = `${origin}/api/integrations/oauth/${id}/callback`;

  try {
    const state = await signState(id);
    const authorizeUrl = buildAuthorizeUrl(integration, state, redirectUri);
    return NextResponse.redirect(authorizeUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth start failed";
    return NextResponse.redirect(`${origin}/integrations?error=${encodeURIComponent(message)}`);
  }
}
