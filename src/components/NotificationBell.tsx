"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type Item = {
  id: string;
  title: string;
  message: string;
  status: "VIOLATION" | "WARNING" | "COMPLIANT" | "SKIPPED";
  severity: string;
  read: boolean;
  createdAt: string;
};

const POLL_MS = 20_000;

export default function NotificationBell() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const seen = useRef<Set<string> | null>(null); // null until first load (don't toast history)

  async function load() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { unread: number; items: Item[] };
      setItems(data.items);
      setUnread(data.unread);

      // Toast only genuinely new, unread violations (skip the first load).
      if (seen.current) {
        for (const n of data.items) {
          if (!seen.current.has(n.id) && !n.read && n.status === "VIOLATION") {
            toast.error(n.title, { description: n.message });
          }
        }
      }
      seen.current = new Set(data.items.map((n) => n.id));
    } catch {
      /* ignore transient poll errors */
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openPanel() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      setUnread(0);
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      router.refresh();
    }
  }

  return (
    <div className="relative">
      <button
        onClick={openPanel}
        aria-label="Notifications"
        className="relative grid h-9 w-9 place-items-center rounded-none border border-border text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-fg active:scale-[0.97]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-[18px] text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-30 mt-2 w-80 origin-top-right overflow-hidden rounded-none border border-border bg-surface shadow-lg">
            <div className="border-b border-border px-4 py-2.5 text-sm font-semibold">Alerts</div>
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">No alerts. You&apos;re all clear.</p>
            ) : (
              <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                {items.map((n) => (
                  <li key={n.id} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${n.status === "VIOLATION" ? "bg-danger" : "bg-warning"}`}
                      />
                      <span className="text-sm font-medium">{n.title}</span>
                    </div>
                    <p className="mt-0.5 pl-3.5 text-xs text-muted">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
