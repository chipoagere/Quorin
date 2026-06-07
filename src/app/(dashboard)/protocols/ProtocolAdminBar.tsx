"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const btnGhost =
  "rounded-none border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800";

// Admin shortcuts: load the standardized framework protocols, and re-score all
// existing actions against current active protocols.
export default function ProtocolAdminBar() {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "load" | "reeval">(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function call(which: "load" | "reeval") {
    setBusy(which);
    setMsg(null);
    const url = which === "load" ? "/api/protocols/standards" : "/api/protocols/reevaluate";
    const res = await fetch(url, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (res.ok) {
      setMsg(
        which === "load"
          ? `Loaded ${data.added} standard protocol(s)${data.skipped?.length ? `, ${data.skipped.length} already present` : ""}.`
          : `Re-evaluated ${data.actions} actions → ${data.results} checks, ${data.violations} violations.`,
      );
      router.refresh();
    } else {
      setMsg(data.error ?? "Action failed");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => call("load")} disabled={busy !== null} className={btnGhost}>
        {busy === "load" ? "Loading…" : "Load standard protocols"}
      </button>
      <button onClick={() => call("reeval")} disabled={busy !== null} className={btnGhost}>
        {busy === "reeval" ? "Re-evaluating…" : "Re-evaluate now"}
      </button>
      {msg && <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">{msg}</span>}
    </div>
  );
}
