"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ProtocolActions({ id, status }: { id: string; status: "ACTIVE" | "DRAFT" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(next: "ACTIVE" | "DRAFT") {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/protocols/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed");
    }
  }

  async function remove() {
    if (!confirm("Delete this protocol and its rules?")) return;
    setBusy(true);
    const res = await fetch(`/api/protocols/${id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-3">
      {error && <span className="text-xs text-red-600">{error}</span>}
      {status === "ACTIVE" ? (
        <button onClick={() => setStatus("DRAFT")} disabled={busy} className="text-xs font-semibold text-slate-600 hover:underline">
          Deactivate
        </button>
      ) : (
        <button onClick={() => setStatus("ACTIVE")} disabled={busy} className="text-xs font-semibold text-brand hover:underline">
          Activate
        </button>
      )}
      <button onClick={remove} disabled={busy} className="text-xs font-semibold text-red-600 hover:underline">
        Delete
      </button>
    </div>
  );
}
