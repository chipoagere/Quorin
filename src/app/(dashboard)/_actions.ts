"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { canAddIntegration } from "@/lib/billing";
import { encryptJson } from "@/lib/crypto";
import { getConfig, getCredentials, type Credentials, type IntegrationConfig } from "@/lib/integrations/config";
import { pollIntegration } from "@/lib/integrations/poll";

// Loads an integration the current user may manage: admins manage any in their org,
// members only the ones they own. Throws otherwise.
async function requireIntegrationAccess(integrationId: string) {
  const user = await requireUser();
  const integration = await prisma.integration.findFirst({
    where: { id: integrationId, orgId: user.orgId },
  });
  if (!integration) throw new Error("Integration not found");
  if (user.role !== "ADMIN" && integration.ownerId !== user.id) {
    throw new Error("FORBIDDEN: you can only manage your own integrations");
  }
  return { user, integration };
}

// Connect ANY software. Any member can connect their own; the integration is owned
// by its creator. Gated by the plan's (per-org) integration cap.
export async function createIntegration(formData: FormData) {
  const user = await requireUser();
  const provider = (String(formData.get("provider") || "generic").trim() || "generic").toLowerCase();
  const name = String(formData.get("name") || "").trim() || `${provider} connection`;

  if (!(await canAddIntegration(user.orgId))) {
    throw new Error("Plan integration limit reached. Upgrade your plan to connect more software.");
  }

  const integration = await prisma.integration.create({
    data: { orgId: user.orgId, provider, name, ownerId: user.id },
  });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "integration",
    event: "integration.connected",
    detail: { integrationId: integration.id, provider },
  });
  revalidatePath("/integrations");
  revalidatePath("/dashboard");
}

function str(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

// Sanitise a pasted URL: strip control chars, zero-width chars, BOM and stray
// box-drawing characters copied from a table, then start at the http(s) scheme.
// Prevents "Invalid URL" from invisible pasted junk.
function cleanUrl(raw: string): string | undefined {
  // Keep only the http(s) URL, dropping any pasted junk (zero-width chars,
  // BOM, box-drawing borders like "|") that would break new URL().
  const match = raw.match(/https?:\/\/[^\s"'<>\\]+/);
  if (match) return match[0];
  const cleaned = raw.replace(/[^\x21-\x7e]/g, "").trim();
  return cleaned || undefined;
}

// Saves the full "connect anything" config (auth + poll + webhook + field map)
// for an integration. Tokens / OAuth client secrets are encrypted at rest and
// only overwritten when a new value is supplied (blank = keep existing).
// Shaped for useActionState: takes (prevState, formData), returns a status the
// form can show so the user gets clear "Saved  " feedback.
export type SaveState = { ok: boolean; message: string } | null;
export async function updateIntegrationConfig(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const user = await requireUser();
  const id = str(formData, "integrationId");
  const integration = await prisma.integration.findFirst({ where: { id, orgId: user.orgId } });
  if (!integration) return { ok: false, message: "Integration not found" };
  if (user.role !== "ADMIN" && integration.ownerId !== user.id) {
    return { ok: false, message: "You can only manage your own integrations." };
  }

  const authType = (str(formData, "authType") || "none") as "none" | "token" | "oauth2";

  const config: IntegrationConfig = {
    auth: {
      type: authType,
      in: (str(formData, "auth_in") || "header") as "header" | "query",
      name: str(formData, "auth_name") || undefined,
      prefix: formData.get("auth_prefix") != null ? String(formData.get("auth_prefix")) : undefined,
      authorizeUrl: cleanUrl(str(formData, "auth_authorizeUrl")),
      tokenUrl: cleanUrl(str(formData, "auth_tokenUrl")),
      scopes: str(formData, "auth_scopes") || undefined,
    },
    poll: {
      enabled: formData.get("poll_enabled") === "on",
      url: cleanUrl(str(formData, "poll_url")),
      method: (str(formData, "poll_method") || "GET") as "GET" | "POST",
      intervalMinutes: Number(str(formData, "poll_intervalMinutes")) || 5,
      eventsPath: str(formData, "poll_eventsPath") || undefined,
      cursorParam: str(formData, "poll_cursorParam") || undefined,
      cursorPath: str(formData, "poll_cursorPath") || undefined,
    },
    webhook: {
      enabled: formData.get("webhook_enabled") === "on",
      signature: str(formData, "sig_header")
        ? {
            header: str(formData, "sig_header"),
            algo: (str(formData, "sig_algo") || "sha256") as "sha256" | "sha1",
            prefix: str(formData, "sig_prefix") || undefined,
          }
        : undefined,
    },
    map: {
      externalUserId: str(formData, "map_externalUserId") || undefined,
      type: str(formData, "map_type") || undefined,
      summary: str(formData, "map_summary") || undefined,
      occurredAt: str(formData, "map_occurredAt") || undefined,
      metadataFrom: str(formData, "map_metadataFrom") || undefined,
    },
  };

  // Merge credentials: only overwrite a field when a new value was entered.
  const creds: Credentials = { ...getCredentials(integration) };
  const token = str(formData, "cred_token");
  if (token) creds.token = token;
  const clientId = str(formData, "cred_clientId");
  if (clientId) creds.clientId = clientId;
  const clientSecret = str(formData, "cred_clientSecret");
  if (clientSecret) creds.clientSecret = clientSecret;
  const hasCreds = Object.values(creds).some((v) => v != null && v !== "");

  await prisma.integration.update({
    where: { id },
    data: {
      authType,
      config: config as object,
      credentials: hasCreds ? encryptJson(creds) : null,
    },
  });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "integration",
    event: "integration.configured",
    detail: { integrationId: id, authType, polling: config.poll?.enabled ?? false },
  });
  revalidatePath("/integrations");
  const polling = config.poll?.enabled && config.poll.url ? " Polling is ON." : "";
  return { ok: true, message: `Saved.${polling}` };
}

// Polls an integration's API immediately (the "Sync now" button). Returns a
// status string so the button can show the result inline.
export type SyncState = { ok: boolean; message: string } | null;
export async function syncIntegrationNow(_prev: SyncState, formData: FormData): Promise<SyncState> {
  const user = await requireUser();
  const id = str(formData, "integrationId");
  const integration = await prisma.integration.findFirst({ where: { id, orgId: user.orgId } });
  if (!integration) return { ok: false, message: "Integration not found" };
  if (user.role !== "ADMIN" && integration.ownerId !== user.id) {
    return { ok: false, message: "You can only manage your own integrations." };
  }
  if (!getConfig(integration).poll?.url) {
    return { ok: false, message: "Set a Polling API URL and Save first." };
  }
  try {
    const summary = await pollIntegration(integration);
    revalidatePath("/integrations");
    revalidatePath("/dashboard");
    return { ok: true, message: `Synced: ${summary.ingested} events, ${summary.violations} violations` };
  } catch (err) {
    revalidatePath("/integrations");
    return { ok: false, message: err instanceof Error ? err.message : "Sync failed" };
  }
}

export async function deleteIntegration(formData: FormData) {
  const { user, integration } = await requireIntegrationAccess(String(formData.get("integrationId")));
  await prisma.integration.delete({ where: { id: integration.id } });
  await audit({ orgId: user.orgId, actorId: user.id, category: "integration", event: "integration.disconnected", detail: { integrationId: integration.id } });
  revalidatePath("/integrations");
  revalidatePath("/dashboard");
}

// Links the current user's identity in a connected software so their actions are
// attributed to them ("add your account to your dashboard").
export async function linkAccount(formData: FormData) {
  const user = await requireUser();
  const integrationId = String(formData.get("integrationId"));
  const externalUserId = String(formData.get("externalUserId") || "").trim();
  if (!externalUserId) return;

  const integration = await prisma.integration.findFirst({
    where: { id: integrationId, orgId: user.orgId },
  });
  if (!integration) throw new Error("Integration not found");

  await prisma.integrationAccount.upsert({
    where: { integrationId_externalUserId: { integrationId, externalUserId } },
    update: { userId: user.id },
    create: { integrationId, externalUserId, userId: user.id },
  });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "integration",
    event: "account.linked",
    detail: { integrationId, externalUserId },
  });
  revalidatePath("/integrations");
}

