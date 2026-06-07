"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-none bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark active:scale-[0.98]"
    >
      Print / Save as PDF
    </button>
  );
}
