import type { Integration } from "@prisma/client";
import { getConfig, getCredentials } from "./config";

// Build the request URL + headers for an outbound (poll) call, injecting the
// integration's credential per its auth config. OAuth2 access tokens are sent as
// Bearer by default; token auth follows the configured header/query placement.
export function buildAuthedRequest(
  integration: Pick<Integration, "config" | "credentials" | "authType">,
  url: string,
): { url: string; headers: Record<string, string> } {
  const cfg = getConfig(integration).auth ?? {};
  const creds = getCredentials(integration);
  const headers: Record<string, string> = { accept: "application/json" };
  const target = new URL(url);

  const token = creds.token;
  if (!token) return { url: target.toString(), headers };

  if (integration.authType === "oauth2") {
    headers["authorization"] = `Bearer ${token}`;
    return { url: target.toString(), headers };
  }

  // token auth
  const where = cfg.in ?? "header";
  const name = cfg.name ?? "Authorization";
  const value = `${cfg.prefix ?? ""}${token}`;
  if (where === "query") {
    target.searchParams.set(name, value);
  } else {
    headers[name.toLowerCase()] = value;
  }
  return { url: target.toString(), headers };
}
