"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type RuleDraft = {
  key: string;
  description: string;
  mode: "DETERMINISTIC" | "LLM";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  appliesTo: string;
  conditions?: unknown[];
  llmPrompt?: string;
};
type Draft = {
  code?: string;
  name: string;
  category: string;
  description: string;
  sourceUrl?: string;
  reportingStandard?: string;
  rules: RuleDraft[];
};

const card = "rounded-none border border-slate-200 bg-white p-5 shadow-sm dark:border-ink-700 dark:bg-ink-900";
const input = "mt-1 w-full rounded-none border border-slate-300 px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-100 dark:placeholder:text-zinc-500";
const btn = "rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60";
const btnGhost = "rounded-none border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-ink-700 dark:text-zinc-200 dark:hover:bg-ink-800";

export default function ProtocolTools() {
  const router = useRouter();
  const [tab, setTab] = useState<"ai" | "custom">("ai");

  return (
    <div className={card}>
      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab("ai")} className={tab === "ai" ? btn : btnGhost}>
          Find with AI
        </button>
        <button onClick={() => setTab("custom")} className={tab === "custom" ? btn : btnGhost}>
          Create custom
        </button>
      </div>
      {tab === "ai" ? <AiFinder onSaved={() => router.refresh()} /> : <CustomBuilder onSaved={() => router.refresh()} />}
    </div>
  );
}

function SaveBar({ onSave, busy, error }: { onSave: (activate: boolean) => void; busy: boolean; error: string | null }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
      <button onClick={() => onSave(true)} disabled={busy} className={btn}>
        {busy ? "Saving..." : "Save & activate"}
      </button>
      <button onClick={() => onSave(false)} disabled={busy} className={btnGhost}>
        Save as draft
      </button>
      {error && (
        <span className="text-sm text-red-600">
          {error} {error.toLowerCase().includes("limit") && <Link href="/billing" className="font-semibold underline">Upgrade</Link>}
        </span>
      )}
    </div>
  );
}

function RulePreview({ rules }: { rules: RuleDraft[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {rules.map((r, i) => (
        <li key={i} className="rounded-none bg-slate-50 p-2 text-xs dark:bg-ink-800">
          <span className="font-semibold">{r.key}</span> · {r.severity} · {r.mode} · applies to{" "}
          <code>{r.appliesTo}</code>
          <div className="text-slate-500">{r.description}</div>
          {r.mode === "DETERMINISTIC" && r.conditions ? (
            <code className="text-slate-400">{JSON.stringify(r.conditions)}</code>
          ) : (
            <span className="text-slate-400">{r.llmPrompt}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

async function postProtocol(draft: Draft, source: "AI_GENERATED" | "CUSTOM", activate: boolean): Promise<string | null> {
  const res = await fetch("/api/protocols", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ draft, source, activate }),
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return data.error ?? "Failed to save protocol";
}

function AiFinder({ onSaved }: { onSaved: () => void }) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setError(null);
    setDraft(null);
    setSearching(true);
    const res = await fetch("/api/protocols/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    setSearching(false);
    if (res.ok) {
      const data = await res.json();
      setDraft(data.draft);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "AI search failed");
    }
  }

  async function save(activate: boolean) {
    if (!draft) return;
    setSaving(true);
    const err = await postProtocol(draft, "AI_GENERATED", activate);
    setSaving(false);
    if (err) setError(err);
    else {
      setDraft(null);
      setQuery("");
      onSaved();
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">
        Search for a compliance protocol or standard
      </label>
      <p className="text-xs text-slate-400">
        e.g. &ldquo;ISO 15189&rdquo;, &ldquo;FDA 21 CFR Part 11&rdquo;, &ldquo;CLIA personnel requirements&rdquo;
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && query.length > 1 && search()}
          placeholder="Protocol name..."
          className={input}
        />
        <button onClick={search} disabled={searching || query.length < 2} className={btn}>
          {searching ? "Researching..." : "Search"}
        </button>
      </div>
      {error && !draft && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {draft && (
        <div className="mt-4 rounded-none border border-slate-200 p-4 dark:border-ink-700">
          <div className="text-xs font-semibold uppercase tracking-wide text-brand">AI draft — review before saving</div>
          <h3 className="mt-1 text-lg font-bold">{draft.name}</h3>
          <div className="text-sm text-slate-500">
            {draft.category} {draft.code ? `· ${draft.code}` : ""}
          </div>
          <p className="mt-1 text-sm text-slate-600">{draft.description}</p>
          {draft.sourceUrl && (
            <a href={draft.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-brand underline">
              source
            </a>
          )}
          {draft.reportingStandard && (
            <p className="mt-2 rounded-none bg-slate-50 p-2 text-xs text-slate-600 dark:bg-ink-800 dark:text-zinc-300">
              <span className="font-semibold">Reporting standard:</span> {draft.reportingStandard}
            </p>
          )}
          <RulePreview rules={draft.rules} />
          <SaveBar onSave={save} busy={saving} error={error} />
        </div>
      )}
    </div>
  );
}

function CustomBuilder({ onSaved }: { onSaved: () => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [category, setCategory] = useState("General");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState<RuleDraft[]>([
    { key: "", description: "", mode: "DETERMINISTIC", severity: "MEDIUM", appliesTo: "*", conditions: [] },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateRule(i: number, patch: Partial<RuleDraft>) {
    setRules((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addRule() {
    setRules((rs) => [...rs, { key: "", description: "", mode: "DETERMINISTIC", severity: "MEDIUM", appliesTo: "*", conditions: [] }]);
  }
  function removeRule(i: number) {
    setRules((rs) => rs.filter((_, idx) => idx !== i));
  }

  async function save(activate: boolean) {
    setError(null);
    if (!name.trim()) return setError("Name is required");
    // Validate/parse condition JSON for deterministic rules.
    const parsedRules: RuleDraft[] = [];
    for (const r of rules) {
      if (!r.key.trim() || !r.description.trim()) return setError("Each rule needs a key and description");
      if (r.mode === "DETERMINISTIC") {
        let conditions: unknown[] = [];
        const raw = (r as RuleDraft & { conditionsText?: string }).conditionsText;
        if (raw && raw.trim()) {
          try {
            conditions = JSON.parse(raw);
            if (!Array.isArray(conditions)) throw new Error();
          } catch {
            return setError(`Rule "${r.key}": conditions must be a JSON array`);
          }
        }
        parsedRules.push({ ...r, conditions, llmPrompt: undefined });
      } else {
        if (!r.llmPrompt?.trim()) return setError(`Rule "${r.key}": LLM rules need a prompt`);
        parsedRules.push({ ...r, conditions: undefined });
      }
    }

    setSaving(true);
    const draft: Draft = { name, code: code || undefined, category, description, rules: parsedRules };
    const err = await postProtocol(draft, "CUSTOM", activate);
    setSaving(false);
    if (err) setError(err);
    else onSaved();
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Code (optional)</label>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="LAB_SOP_01" className={input} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Category</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} className={input} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={input} />
        </div>
      </div>

      <div className="space-y-3">
        {rules.map((r, i) => (
          <div key={i} className="rounded-none border border-slate-200 p-3 dark:border-ink-700">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-400">Rule {i + 1}</span>
              {rules.length > 1 && (
                <button onClick={() => removeRule(i)} className="text-xs text-red-600 hover:underline">
                  remove
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
              <input placeholder="key" value={r.key} onChange={(e) => updateRule(i, { key: e.target.value })} className={input} />
              <input placeholder="applies to (type or *)" value={r.appliesTo} onChange={(e) => updateRule(i, { appliesTo: e.target.value })} className={input} />
              <select value={r.severity} onChange={(e) => updateRule(i, { severity: e.target.value as RuleDraft["severity"] })} className={input}>
                <option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option>
              </select>
              <select value={r.mode} onChange={(e) => updateRule(i, { mode: e.target.value as RuleDraft["mode"] })} className={input}>
                <option value="DETERMINISTIC">Deterministic</option>
                <option value="LLM">LLM</option>
              </select>
            </div>
            <input placeholder="description" value={r.description} onChange={(e) => updateRule(i, { description: e.target.value })} className={input} />
            {r.mode === "DETERMINISTIC" ? (
              <textarea
                placeholder='conditions JSON, e.g. [{"field":"metadata.signed","operator":"truthy"}]'
                onChange={(e) => updateRule(i, { conditionsText: e.target.value } as Partial<RuleDraft>)}
                className={`${input} font-mono`}
                rows={2}
              />
            ) : (
              <textarea
                placeholder="LLM compliance question"
                value={r.llmPrompt ?? ""}
                onChange={(e) => updateRule(i, { llmPrompt: e.target.value })}
                className={input}
                rows={2}
              />
            )}
          </div>
        ))}
        <button onClick={addRule} className={btnGhost}>+ Add rule</button>
      </div>

      <SaveBar onSave={save} busy={saving} error={error} />
    </div>
  );
}
