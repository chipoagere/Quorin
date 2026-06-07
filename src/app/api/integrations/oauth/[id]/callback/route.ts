import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { exchangeCode, verifyState } from "@/lib/integrations/oauth";

// OAuth2 redirect target. Verifies the signed state, exchanges the code for
// tokens, stores them encrypted, then returns the user to the integrations page.
//   GET /api/integrations/oauth/<id>/callback?code=...&state=...
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const back = (msg: string) => NextResponse.redirect(`${origin}/integrations?error=${encodeURIComponent(msg)}`);

  if (!code || !state) return back("Missing code or state");

  const stateId = await verifyState(state);
  if (!stateId || stateId !== id) return back("Invalid OAuth state");

  const integration = await prisma.integration.findUnique({ where: { id } });
  if (!integration) return back("Integration not found");

  const redirectUri = `${origin}/api/integrations/oauth/${id}/callback`;
  try {
    await exchangeCode(integration, code, redirectUri);
    return NextResponse.redirect(`${origin}/integrations?connected=1`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "OAuth exchange failed";
    return back(message);
  }
}
