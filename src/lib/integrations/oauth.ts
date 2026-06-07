import { SignJWT, jwtVerify } from "jose";
import type { Integration } from "@prisma/client";
import { prisma } from "@/lib/db";
import { encryptJson } from "@/lib/crypto";
import { getConfig, getCredentials, type Credentials } from "./config";

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(value);
}

// Signed, short-lived state for the OAuth round-trip (CSRF protection).
export async function signState(integrationId: string): Promise<string> {
  return new SignJWT({ integrationId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secret());
}

export async function verifyState(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return (payload.integrationId as string) ?? null;
  } catch {
    return null;
  }
}

export function buildAuthorizeUrl(
  integration: Pick<Integration, "config" | "credentials">,
  state: string,
  redirectUri: string,
): string {
  const auth = getConfig(integration).auth ?? {};
  const creds = getCredentials(integration);
  if (!auth.authorizeUrl || !creds.clientId) {
    throw new Error("OAuth not configured: need authorizeUrl and clientId");
  }
  const url = new URL(auth.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", creds.clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  if (auth.scopes) url.searchParams.set("scope", auth.scopes);
  return url.toString();
}

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

async function postToken(
  tokenUrl: string,
  body: Record<string, string>,
): Promise<TokenResponse> {
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(body).toString(),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Token endpoint HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as TokenResponse;
}

function mergeCredentials(creds: Credentials, tokens: TokenResponse): Credentials {
  return {
    ...creds,
    token: tokens.access_token ?? creds.token,
    refreshToken: tokens.refresh_token ?? creds.refreshToken,
    expiresAt: tokens.expires_in ? Date.now() + tokens.expires_in * 1000 : creds.expiresAt,
  };
}

// Exchange an authorization code for tokens and persist them (encrypted).
export async function exchangeCode(
  integration: Integration,
  code: string,
  redirectUri: string,
): Promise<void> {
  const auth = getConfig(integration).auth ?? {};
  const creds = getCredentials(integration);
  if (!auth.tokenUrl || !creds.clientId || !creds.clientSecret) {
    throw new Error("OAuth not configured: need tokenUrl, clientId, clientSecret");
  }
  const tokens = await postToken(auth.tokenUrl, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });
  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      credentials: encryptJson(mergeCredentials(creds, tokens)),
      status: "CONNECTED",
      lastError: null,
    },
  });
}

// Refresh the access token if it's expired and a refresh token is available.
// Returns the (possibly updated) integration. No-op for non-oauth2 auth.
export async function refreshIfNeeded(integration: Integration): Promise<Integration> {
  if (integration.authType !== "oauth2") return integration;
  const creds = getCredentials(integration);
  const auth = getConfig(integration).auth ?? {};
  const expired = creds.expiresAt != null && creds.expiresAt < Date.now() + 30_000;
  if (!expired || !creds.refreshToken || !auth.tokenUrl || !creds.clientId || !creds.clientSecret) {
    return integration;
  }
  const tokens = await postToken(auth.tokenUrl, {
    grant_type: "refresh_token",
    refresh_token: creds.refreshToken,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });
  return prisma.integration.update({
    where: { id: integration.id },
    data: { credentials: encryptJson(mergeCredentials(creds, tokens)) },
  });
}
