"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { syncIntegrationNow } from "../_actions";

function Inner() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-none border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800"
    >
      {pending ? "Syncing…" : "Sync now"}
    </button>
  );
}

// Manually pulls events from the integration's API and shows the result inline.
export default function SyncButton({ integrationId }: { integrationId: string }) {
  const [state, formAction] = useActionState(syncIntegrationNow, null);
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="integrationId" value={integrationId} />
      <Inner />
      {state && (
        <span className={`text-xs font-semibold ${state.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}
