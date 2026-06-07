"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orgName: form.get("orgName"),
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Registration failed");
    }
  }

  const field =
    "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500";

  return (
    <main className="flex min-h-screen items-center justify-center p-6 dark:bg-ink-950">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-ink-700 dark:bg-ink-900">
        <h1 className="text-2xl font-bold text-brand dark:text-brand-light">Register your lab</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">Creates your organization and admin account</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Lab / Organization name</label>
            <input name="orgName" required className={field} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Your name</label>
            <input name="name" required className={field} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Email</label>
            <input name="email" type="email" required className={field} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300">Password (min 8 chars)</label>
            <input name="password" type="password" required minLength={8} className={field} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-60 dark:bg-white dark:text-[#1f1d1a] dark:hover:bg-white/90"
          >
            {loading ? "Creating..." : "Create lab"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-500 dark:text-zinc-400">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline dark:text-white">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
