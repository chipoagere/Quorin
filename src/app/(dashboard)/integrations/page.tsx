import Link from "next/link";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { listAdapters } from "@/integrations/types";
import "@/integrations/labarchives";
import "@/integrations/generic";
import { getPlanUsage } from "@/lib/billing";
import { formatLimit } from "@/lib/plans";
import { Card } from "@/components/ui";
import { getConfig, getCredentials } from "@/lib/integrations/config";
import { createIntegration, deleteIntegration, linkAccount } from "../_actions";
import IntegrationTester from "./IntegrationTester";
import IntegrationConfigForm from "./IntegrationConfigForm";
import SyncButton from "./SyncButton";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  // Admins see every integration in the org; members see only the ones they own.
  const [integrations, usage] = await Promise.all([
    prisma.integration.findMany({
      where: isAdmin ? { orgId: user.orgId } : { orgId: user.orgId, ownerId: user.id },
      include: {
        accounts: { include: { user: true } },
        owner: true,
        _count: { select: { actions: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    getPlanUsage(user.orgId),
  ]);

  const hdrs = await headers();
  const host = hdrs.get("host") ?? "localhost:4000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const baseUrl = `${proto}://${host}`;
  const knownProviders = listAdapters().map((a) => a.provider);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Integrations</h1>
          <p className="text-sm text-slate-500">
            Connect any software via webhook. Link your account so your actions are attributed to you.
          </p>
        </div>
        <div className="text-right text-sm">
          <div className="font-semibold">
            {usage.integrations.used} / {formatLimit(usage.integrations.limit)} connected
          </div>
          {usage.integrations.atLimit && (
            <Link href="/billing" className="text-xs font-semibold text-brand underline">
              Upgrade for more
            </Link>
          )}
        </div>
      </div>

      <Card title="How connecting works">
        <p className="text-sm text-slate-600 dark:text-zinc-300">
          Quorin connects to <strong>any</strong> software — no per-app code. For each integration you
          configure three things below: how it <strong>authenticates</strong> (paste an API token, or
          connect via OAuth), how events <strong>arrive</strong> (the app pushes them to your webhook
          URL, and/or Quorin pulls them from the app&apos;s API on a schedule), and a{" "}
          <strong>field mapping</strong> that tells Quorin where to find the user, action, and
          timestamp in that app&apos;s data.
        </p>
        <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-zinc-300">
          <li>
            <strong>Push (webhook)</strong> — point the app&apos;s outbound webhook at this
            integration&apos;s URL. Authenticate with the <code>x-quorin-secret</code> header, or
            configure the app&apos;s own signature header (e.g. <code>x-hub-signature-256</code>).
          </li>
          <li>
            <strong>Pull (polling)</strong> — for apps with only an API (e.g. LabArchives), paste a
            token and set the API URL; Quorin polls it. Hit <em>Sync now</em> or run{" "}
            <code>pnpm poll</code>.
          </li>
          <li>
            <strong>Try it now</strong> — use <em>Send test events</em> on any integration to push
            sample activity through the real pipeline and watch the dashboard update.
          </li>
        </ol>
      </Card>

      <Card title="Connect software">
          {usage.integrations.atLimit ? (
            <p className="text-sm text-slate-600">
              You&apos;ve reached your plan&apos;s integration limit.{" "}
              <Link href="/billing" className="font-semibold text-brand underline">
                Upgrade
              </Link>{" "}
              to connect more.
            </p>
          ) : (
            <form action={createIntegration} className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Software / provider</label>
                <input
                  name="provider"
                  list="known-providers"
                  placeholder="any software, e.g. benchling"
                  className="mt-1 rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
                <datalist id="known-providers">
                  {knownProviders.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Display name</label>
                <input name="name" placeholder="e.g. Benchling (Main)" className="mt-1 rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500" />
              </div>
              <button className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
                Connect
              </button>
            </form>
          )}
          <p className="mt-2 text-xs text-slate-400">
            Unknown providers use the generic webhook adapter — send events with{" "}
            <code>user</code>, <code>type</code>, and optional <code>metadata</code>.
            {isAdmin && " As an admin you see every member's integrations; members see only their own."}
          </p>
        </Card>

      {integrations.map((integration) => {
        const cfg = getConfig(integration);
        const creds = getCredentials(integration);
        const canManage = isAdmin || integration.ownerId === user.id;
        return (
        <Card key={integration.id} title={integration.name}>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div className="text-slate-500">
                Provider <span className="font-medium text-slate-700 dark:text-zinc-200">{integration.provider}</span> · Status{" "}
                <span className="font-medium text-slate-700 dark:text-zinc-200">{integration.status}</span> ·{" "}
                {integration._count.actions} actions ingested
                {integration.lastSyncedAt && (
                  <> · synced {integration.lastSyncedAt.toLocaleString()}</>
                )}
                {isAdmin && (
                  <> · owner{" "}
                    <span className="font-medium text-slate-700 dark:text-zinc-200">
                      {integration.owner?.name ?? "org (unassigned)"}
                    </span>
                  </>
                )}
              </div>
              {canManage && (
                <form action={deleteIntegration}>
                  <input type="hidden" name="integrationId" value={integration.id} />
                  <button className="text-xs font-semibold text-red-600 hover:underline">Disconnect</button>
                </form>
              )}
            </div>

            {integration.status === "ERROR" && integration.lastError && (
              <div className="rounded-none bg-red-50 p-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">
                Last error: {integration.lastError}
              </div>
            )}

            <div className="rounded-none bg-slate-50 p-3 font-mono text-xs dark:bg-ink-800">
              <div className="text-slate-500 dark:text-zinc-400">POST webhook URL</div>
              <div className="break-all text-slate-800 dark:text-zinc-200">{baseUrl}/api/webhooks/{integration.id}</div>
              <div className="mt-2 text-slate-500 dark:text-zinc-400">Header x-quorin-secret</div>
              <div className="break-all text-slate-800 dark:text-zinc-200">{integration.webhookSecret}</div>
            </div>

            {canManage && (
              <IntegrationConfigForm
                integrationId={integration.id}
                config={cfg}
                authType={integration.authType}
                hasToken={Boolean(creds.token)}
                hasClientSecret={Boolean(creds.clientSecret)}
              />
            )}

            <div className="flex flex-wrap items-center gap-3">
              <IntegrationTester integrationId={integration.id} />
              {canManage && cfg.poll?.url && <SyncButton integrationId={integration.id} />}
            </div>

            <div>
              <div className="mb-1 font-medium text-slate-700 dark:text-zinc-200">Linked accounts</div>
              {integration.accounts.length === 0 ? (
                <p className="text-slate-400">No accounts linked yet.</p>
              ) : (
                <ul className="space-y-1">
                  {integration.accounts.map((acc) => (
                    <li key={acc.id} className="text-slate-600">
                      <span className="font-mono">{acc.externalUserId}</span> → {acc.user.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form action={linkAccount} className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
              <input type="hidden" name="integrationId" value={integration.id} />
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Your account in this software</label>
                <input
                  name="externalUserId"
                  placeholder="you@lab.org"
                  className="mt-1 rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>
              <button className="rounded-none border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800">
                Link my account
              </button>
            </form>
          </div>
        </Card>
        );
      })}
    </div>
  );
}
