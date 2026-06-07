"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createInvite } from "./_actions";

const input =
  "mt-1 rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
    >
      {pending ? "Sending…" : "Send invite"}
    </button>
  );
}

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded-none border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800"
    >
      {copied ? "Copied!" : "Copy link"}
    </button>
  );
}

export default function InviteForm() {
  const [state, formAction] = useActionState(createInvite, null);

  return (
    <div className="space-y-3">
      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Email</label>
          <input name="email" type="email" required placeholder="member@lab.org" className={input} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400">Role</label>
          <select name="role" defaultValue="MEMBER" className={input}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
        <SubmitButton />
      </form>

      {state && (
        <div
          className={`rounded-none p-3 text-sm ${
            state.ok
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
          }`}
        >
          <p className="font-semibold">{state.message}</p>
          {state.ok && state.link && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-white/60 px-2 py-1 text-xs dark:bg-ink-900/60">{state.link}</code>
              <CopyLink link={state.link} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
