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
import { createIntegration, deleteIntegration, linkAccount } from "../_actions";
import IntegrationTester from "./IntegrationTester";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  const [integrations, usage] = await Promise.all([
    prisma.integration.findMany({
      where: { orgId: user.orgId },
      include: {
        accounts: { include: { user: true } },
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
          Quorin is a <strong>monitor</strong>: connected software sends Quorin a small event
          whenever someone does something, and Quorin checks it against your protocols. Each
          integration below gets a unique <strong>webhook URL</strong> and <strong>secret</strong>.
          There are three ways to feed events into it:
        </p>
        <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-zinc-300">
          <li>
            <strong>1. Native webhook / automation</strong> — if the software supports outbound
            webhooks or automations (e.g. Benchling, Slack, GitHub-style tools), point them at the
            integration&apos;s URL and add the secret as the <code>x-quorin-secret</code> header.
          </li>
          <li>
            <strong>2. A small forwarder</strong> — for software that only has an API (e.g.
            LabArchives), run a lightweight script that polls its API and POSTs events to the URL.
            (Prebuilt connectors are on the roadmap.)
          </li>
          <li>
            <strong>3. Try it now</strong> — use <em>Send test events</em> on any integration below
            to push sample activity through the real pipeline and watch the dashboard update.
          </li>
        </ol>
        <p className="mt-3 text-xs text-slate-400 dark:text-zinc-500">
          The generic adapter accepts JSON like{" "}
          <code>{`{ "user": "you@lab.org", "type": "record.signed", "metadata": { ... } }`}</code>.
        </p>
      </Card>

      {isAdmin && (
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
                  className="mt-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
                <datalist id="known-providers">
                  {knownProviders.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Display name</label>
                <input name="name" placeholder="e.g. Benchling (Main)" className="mt-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500" />
              </div>
              <button className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
                Connect
              </button>
            </form>
          )}
          <p className="mt-2 text-xs text-slate-400">
            Unknown providers use the generic webhook adapter — send events with{" "}
            <code>user</code>, <code>type</code>, and optional <code>metadata</code>.
          </p>
        </Card>
      )}

      {integrations.map((integration) => (
        <Card key={integration.id} title={integration.name}>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div className="text-slate-500">
                Provider <span className="font-medium text-slate-700 dark:text-zinc-200">{integration.provider}</span> · Status{" "}
                <span className="font-medium text-slate-700 dark:text-zinc-200">{integration.status}</span> ·{" "}
                {integration._count.actions} actions ingested
              </div>
              {isAdmin && (
                <form action={deleteIntegration}>
                  <input type="hidden" name="integrationId" value={integration.id} />
                  <button className="text-xs font-semibold text-red-600 hover:underline">Disconnect</button>
                </form>
              )}
            </div>

            <div className="rounded-md bg-slate-50 p-3 font-mono text-xs dark:bg-ink-800">
              <div className="text-slate-500 dark:text-zinc-400">POST webhook URL</div>
              <div className="break-all text-slate-800 dark:text-zinc-200">{baseUrl}/api/webhooks/{integration.id}</div>
              <div className="mt-2 text-slate-500 dark:text-zinc-400">Header x-quorin-secret</div>
              <div className="break-all text-slate-800 dark:text-zinc-200">{integration.webhookSecret}</div>
            </div>

            <IntegrationTester integrationId={integration.id} />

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
                  className="mt-1 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>
              <button className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800">
                Link my account
              </button>
            </form>
          </div>
        </Card>
      ))}
    </div>
  );
}
