"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const field =
  "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500";

export default function JoinForm({ code, email }: { code: string; email: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, name: form.get("name"), password: form.get("password") }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not create your account");
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Email</label>
        <input value={email} readOnly className={`${field} opacity-70`} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Your name</label>
        <input name="name" required className={field} />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Password (min 8 chars)</label>
        <input name="password" type="password" required minLength={8} className={field} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {loading ? "Creating..." : "Join organization"}
      </button>
    </form>
  );
}
