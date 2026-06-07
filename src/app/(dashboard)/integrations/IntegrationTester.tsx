"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Fires sample events at this integration so the user can watch the dashboard,
// violations, and audit log populate without configuring external software.
export default function IntegrationTester({ integrationId }: { integrationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setMsg(null);
    const res = await fetch(`/api/integrations/${integrationId}/test`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setMsg(`Sent ${data.ingested} events · ${data.violations} violations · ${data.warnings} warnings`);
      router.refresh();
    } else {
      setMsg(data.error ?? "Failed to send test events");
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={send}
        disabled={busy}
        className="rounded-none border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white disabled:opacity-60 dark:text-brand-light"
      >
        {busy ? "Sending..." : "Send test events"}
      </button>
      {msg && <span className="text-xs text-slate-500 dark:text-zinc-400">{msg}</span>}
    </div>
  );
}
