"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { IntegrationConfig } from "@/lib/integrations/config";
import { updateIntegrationConfig } from "../_actions";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
    >
      {pending ? "Saving…" : "Save configuration"}
    </button>
  );
}

const input =
  "mt-1 w-full rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500";
const label = "block text-xs font-medium text-slate-600 dark:text-zinc-400";

function Field({
  name,
  title,
  placeholder,
  defaultValue,
  hint,
}: {
  name: string;
  title: string;
  placeholder?: string;
  defaultValue?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={label}>{title}</span>
      <input name={name} placeholder={placeholder} defaultValue={defaultValue} className={input} />
      {hint && <span className="mt-0.5 block text-[11px] text-slate-400 dark:text-zinc-500">{hint}</span>}
    </label>
  );
}

// Full no-code configuration form for a "connect anything" integration: auth,
// polling, webhook signature, and field mapping. Tokens entered here are sent to
// the server action which encrypts them at rest.
export default function IntegrationConfigForm({
  integrationId,
  config,
  authType: initialAuthType,
  hasToken,
  hasClientSecret,
}: {
  integrationId: string;
  config: IntegrationConfig;
  authType: string;
  hasToken: boolean;
  hasClientSecret: boolean;
}) {
  const [authType, setAuthType] = useState(initialAuthType || "none");
  const [state, formAction] = useActionState(updateIntegrationConfig, null);
  const a = config.auth ?? {};
  const p = config.poll ?? {};
  const w = config.webhook ?? {};
  const m = config.map ?? {};
  const sig = w.signature ?? {};

  return (
    <form action={formAction} className="space-y-5 rounded-none border border-slate-200 p-4 dark:border-ink-700">
      <input type="hidden" name="integrationId" value={integrationId} />

      {/* AUTH */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
          1. Authentication
        </legend>
        <label className="block">
          <span className={label}>How does this app authenticate?</span>
          <select
            name="authType"
            value={authType}
            onChange={(e) => setAuthType(e.target.value)}
            className={input}
          >
            <option value="none">None (open webhook / no API auth)</option>
            <option value="token">API token / key (paste)</option>
            <option value="oauth2">OAuth2 (connect)</option>
          </select>
        </label>

        {authType === "token" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              name="cred_token"
              title="API token / key"
              placeholder={hasToken ? "•••••••• (saved — leave blank to keep)" : "paste token"}
            />
            <Field name="auth_name" title="Send as (header/param name)" placeholder="Authorization" defaultValue={a.name} />
            <label className="block">
              <span className={label}>Place token in</span>
              <select name="auth_in" defaultValue={a.in ?? "header"} className={input}>
                <option value="header">Header</option>
                <option value="query">Query string</option>
              </select>
            </label>
            <Field name="auth_prefix" title="Value prefix" placeholder="Bearer " defaultValue={a.prefix} hint="e.g. 'Bearer ' — include trailing space" />
          </div>
        )}

        {authType === "oauth2" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field name="auth_authorizeUrl" title="Authorize URL" placeholder="https://app.com/oauth/authorize" defaultValue={a.authorizeUrl} />
            <Field name="auth_tokenUrl" title="Token URL" placeholder="https://app.com/oauth/token" defaultValue={a.tokenUrl} />
            <Field name="cred_clientId" title="Client ID" defaultValue={undefined} placeholder="from the app's OAuth settings" />
            <Field
              name="cred_clientSecret"
              title="Client secret"
              placeholder={hasClientSecret ? "•••••••• (saved — leave blank to keep)" : "from the app"}
            />
            <Field name="auth_scopes" title="Scopes" placeholder="read:events" defaultValue={a.scopes} />
            <p className="self-end text-[11px] text-slate-400 dark:text-zinc-500">
              Save first, then use <strong>Connect with OAuth</strong> below.
            </p>
          </div>
        )}
      </fieldset>

      {/* POLLING */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
          2. Polling (pull) — for apps without webhooks
        </legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="poll_enabled" defaultChecked={p.enabled} className="rounded" />
          <span>Periodically pull events from this app&apos;s API</span>
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field name="poll_url" title="API events URL" placeholder="https://api.app.com/v1/events" defaultValue={p.url} />
          <label className="block">
            <span className={label}>Method</span>
            <select name="poll_method" defaultValue={p.method ?? "GET"} className={input}>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
            </select>
          </label>
          <Field name="poll_intervalMinutes" title="Interval (minutes)" placeholder="5" defaultValue={p.intervalMinutes?.toString()} />
          <Field name="poll_eventsPath" title="Path to events array" placeholder="data.items" defaultValue={p.eventsPath} hint="dot-path to the array in the response" />
          <Field name="poll_cursorParam" title="Cursor query param" placeholder="since" defaultValue={p.cursorParam} hint="param to fetch items after the last cursor" />
          <Field name="poll_cursorPath" title="Cursor field on each event" placeholder="created_at" defaultValue={p.cursorPath} />
        </div>
      </fieldset>

      {/* WEBHOOK SIGNATURE */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
          3. Webhook signature (optional) — for apps that sign payloads
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field name="sig_header" title="Signature header" placeholder="x-hub-signature-256" defaultValue={sig.header} hint="leave blank to use x-quorin-secret" />
          <label className="block">
            <span className={label}>Algorithm</span>
            <select name="sig_algo" defaultValue={sig.algo ?? "sha256"} className={input}>
              <option value="sha256">HMAC-SHA256</option>
              <option value="sha1">HMAC-SHA1</option>
            </select>
          </label>
          <Field name="sig_prefix" title="Signature prefix" placeholder="sha256=" defaultValue={sig.prefix} />
        </div>
      </fieldset>

      {/* FIELD MAPPING */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
          4. Field mapping — map this app&apos;s fields to Quorin
        </legend>
        <p className="text-[11px] text-slate-400 dark:text-zinc-500">
          Use dot-paths (e.g. <code>actor.email</code>). <code>summary</code> also accepts a template like{" "}
          <code>actor.login + &apos; did &apos; + action</code>. <code>$</code> means the whole event.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field name="map_externalUserId" title="Who did it (externalUserId) *" placeholder="actor.email" defaultValue={m.externalUserId} />
          <Field name="map_type" title="Action type *" placeholder="action" defaultValue={m.type} />
          <Field name="map_summary" title="Summary" placeholder="actor.login + ' did ' + action" defaultValue={m.summary} />
          <Field name="map_occurredAt" title="Timestamp" placeholder="created_at" defaultValue={m.occurredAt} />
          <Field name="map_metadataFrom" title="Metadata source" placeholder="$" defaultValue={m.metadataFrom} hint="object whose fields rules can check" />
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <SaveButton />
        {authType === "oauth2" && (
          <a
            href={`/api/integrations/oauth/${integrationId}/start`}
            className="rounded-none border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white dark:text-brand-light"
          >
            Connect with OAuth
          </a>
        )}
        {state && (
          <span className={`text-sm font-semibold ${state.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
