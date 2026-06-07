import type { Integration } from "@prisma/client";
import { decryptJson } from "@/lib/crypto";

// Shape of Integration.config — the "connect anything" recipe. Every field is
// optional so partially-configured integrations still load.
export type FieldMap = {
  externalUserId?: string; // dot-path, e.g. "actor.email"
  type?: string; // dot-path to the action type/verb
  summary?: string; // dot-path OR simple template: "a + ' did ' + b"
  occurredAt?: string; // dot-path to an ISO timestamp
  metadataFrom?: string; // dot-path to the object used as metadata ("$" = whole event)
};

export type AuthConfig = {
  type?: "none" | "token" | "oauth2";
  // token auth: where to put the credential on outbound (poll) requests
  in?: "header" | "query";
  name?: string; // header name or query param, e.g. "Authorization" / "api_key"
  prefix?: string; // e.g. "Bearer "
  // oauth2 endpoints (client id/secret live encrypted in credentials)
  authorizeUrl?: string;
  tokenUrl?: string;
  scopes?: string;
};

export type PollConfig = {
  enabled?: boolean;
  url?: string;
  method?: "GET" | "POST";
  intervalMinutes?: number;
  eventsPath?: string; // dot-path to the array of events in the response
  cursorParam?: string; // query param used to request items after the cursor
  cursorPath?: string; // dot-path on each event to read the next cursor value
};

export type WebhookConfig = {
  enabled?: boolean;
  signature?: {
    header?: string; // e.g. "x-hub-signature-256"
    algo?: "sha256" | "sha1"; // HMAC algorithm
    prefix?: string; // e.g. "sha256=" (GitHub style); stripped before compare
  };
};

export type IntegrationConfig = {
  auth?: AuthConfig;
  poll?: PollConfig;
  webhook?: WebhookConfig;
  map?: FieldMap;
};

export type Credentials = {
  token?: string;
  refreshToken?: string;
  expiresAt?: number; // epoch ms
  clientId?: string;
  clientSecret?: string;
};

export function getConfig(integration: Pick<Integration, "config">): IntegrationConfig {
  return (integration.config as IntegrationConfig | null) ?? {};
}

export function getCredentials(
  integration: Pick<Integration, "credentials">,
): Credentials {
  if (!integration.credentials) return {};
  try {
    return decryptJson<Credentials>(integration.credentials);
  } catch {
    return {};
  }
}
