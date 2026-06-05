"use client";

import { useEffect, useState, useCallback } from "react";
import { CURRENCY_SYMBOL, DEFAULT_CURRENCY, type Currency } from "@/lib/plans";

const KEY = "quorin_currency";
const EVENT = "quorin:currencychange";

function readStored(): Currency {
  if (typeof window === "undefined") return DEFAULT_CURRENCY;
  const v = window.localStorage.getItem(KEY);
  return v === "USD" || v === "EUR" ? v : DEFAULT_CURRENCY;
}

// Shared currency preference backed by localStorage + a window event so every
// PriceTag and the toggle stay in sync without a context provider.
export function useCurrency(): [Currency, (c: Currency) => void] {
  // Initialize to the default on both server and first client render to avoid
  // hydration mismatch; sync to stored value after mount.
  const [currency, setCurrencyState] = useState<Currency>(DEFAULT_CURRENCY);

  useEffect(() => {
    setCurrencyState(readStored());
    const onChange = () => setCurrencyState(readStored());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    window.localStorage.setItem(KEY, c);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [currency, setCurrency];
}

export function CurrencyToggle() {
  const [currency, setCurrency] = useCurrency();
  return (
    <div className="inline-flex rounded-md border border-slate-300 p-0.5 text-xs font-semibold dark:border-zinc-700">
      {(["EUR", "USD"] as Currency[]).map((c) => (
        <button
          key={c}
          onClick={() => setCurrency(c)}
          className={
            currency === c
              ? "rounded bg-brand px-2 py-1 text-white"
              : "rounded px-2 py-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          }
          aria-pressed={currency === c}
        >
          {CURRENCY_SYMBOL[c]} {c}
        </button>
      ))}
    </div>
  );
}

// Renders a plan's price in the selected currency, with the other shown faintly.
export function PriceTag({ eur, usd }: { eur: number | null; usd: number | null }) {
  const [currency] = useCurrency();
  if (eur === null || usd === null) return <span>Custom</span>;
  const primary = currency === "EUR" ? eur : usd;
  if (primary === 0) return <span>Free</span>;

  const secondaryCur: Currency = currency === "EUR" ? "USD" : "EUR";
  const secondary = currency === "EUR" ? usd : eur;

  return (
    <span>
      {CURRENCY_SYMBOL[currency]}
      {primary}
      <span className="text-sm font-normal text-slate-400 dark:text-zinc-500">/mo</span>{" "}
      <span className="text-xs font-normal text-slate-400 dark:text-zinc-500">
        (≈ {CURRENCY_SYMBOL[secondaryCur]}
        {secondary})
      </span>
    </span>
  );
}
