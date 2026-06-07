"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { completeOnboarding } from "@/app/(dashboard)/onboarding-actions";
import { Logo } from "@/components/Logo";

const EASE = [0.16, 1, 0.3, 1] as const;

// Each stop points at a real element (data-tour=key) and teaches the workflow
// step, in the order a user actually does the work — not just "this is a button".
type Placement = "right" | "top-left";
type Stop = { key: string; step: string; title: string; body: string; placement: Placement };

const STOPS: Stop[] = [
  {
    key: "integrations",
    step: "Step 1",
    title: "Connect a tool",
    body: "Open Integrations and link the software your team already runs, like an electronic lab notebook or your code host. Quorin starts watching what happens there, no custom code needed.",
    placement: "right",
  },
  {
    key: "protocols",
    step: "Step 2",
    title: "Set your protocol",
    body: "Name a standard such as 21 CFR Part 11 and the AI drafts an editable rule set. This is what every action gets checked against, so start here once a tool is connected.",
    placement: "right",
  },
  {
    key: "actions",
    step: "Step 3",
    title: "Watch the activity",
    body: "Every event from your tools flows into Actions and is checked against your rules in real time. You can see who did what, when, and whether it passed.",
    placement: "right",
  },
  {
    key: "violations",
    step: "Step 4",
    title: "Act on a violation",
    body: "Anything that breaks a rule lands here and sends an alert (the bell, bottom-left). Open one to see the rule it broke and the evidence behind it.",
    placement: "right",
  },
  {
    key: "reports",
    step: "Step 5",
    title: "Prove compliance",
    body: "Export a signed, verifiable report for an auditor, and open Trends to track your compliance rate over time.",
    placement: "right",
  },
  {
    key: "chat",
    step: "Anytime",
    title: "Ask the assistant",
    body: "Stuck or curious? Ask in plain language and it answers from your live data, like \"which user has the most violations this week?\". That's the whole loop. You're ready.",
    placement: "top-left",
  },
];

type Phase = "idle" | "welcome" | "tour";
type Rect = { top: number; left: number; width: number; height: number };
type Pos = { left: number; top: number };

const PAD = 6;
const GAP = 14;

function rectOf(key: string): Rect | null {
  const el = document.querySelector(`[data-tour="${key}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

export default function ProductTour({
  firstName,
  autoStart,
}: {
  firstName: string;
  autoStart: boolean;
}) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(autoStart ? "welcome" : "idle");
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const stop = STOPS[idx];
  const last = idx === STOPS.length - 1;

  // Let returning users replay from the sidebar help button.
  useEffect(() => {
    function onReplay() {
      setIdx(0);
      setPhase("welcome");
    }
    window.addEventListener("quorin:tour", onReplay);
    return () => window.removeEventListener("quorin:tour", onReplay);
  }, []);

  // Track the target element's position (step changes, resize, scroll).
  const measure = useCallback(() => {
    if (phase !== "tour") return;
    setRect(rectOf(STOPS[idx].key));
  }, [phase, idx]);

  useLayoutEffect(() => {
    measure();
    if (phase !== "tour") return;
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [measure, phase]);

  // Position the card from the measured target + the card's own size.
  useLayoutEffect(() => {
    if (phase !== "tour" || !cardRef.current) return;
    const c = cardRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!rect) {
      setPos({ left: (vw - c.width) / 2, top: (vh - c.height) / 2 });
      return;
    }
    if (stop.placement === "top-left") {
      setPos({
        left: Math.max(GAP, rect.left + rect.width - c.width),
        top: Math.max(GAP, rect.top - c.height - GAP),
      });
      return;
    }
    let left = rect.left + rect.width + GAP;
    let top = rect.top;
    if (left + c.width > vw - GAP) {
      left = Math.max(GAP, rect.left);
      top = rect.top + rect.height + GAP;
    }
    top = Math.min(top, vh - c.height - GAP);
    setPos({ left, top: Math.max(GAP, top) });
  }, [rect, phase, idx, stop.placement]);

  function finish() {
    setPhase("idle");
    setPos(null);
    void completeOnboarding();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase === "idle") return;
      if (e.key === "Escape") finish();
      if (phase === "tour" && (e.key === "ArrowRight" || e.key === "Enter"))
        setIdx((v) => (v === STOPS.length - 1 ? v : v + 1));
      if (phase === "tour" && e.key === "ArrowLeft") setIdx((v) => Math.max(0, v - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  return (
    <AnimatePresence>
      {phase === "welcome" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-welcome-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 print:hidden"
        >
          <motion.div
            className="absolute inset-0 bg-fg/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="relative w-full max-w-md border border-border bg-surface p-7 shadow-lg"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <Logo className="h-8 w-8 text-fg" />
            <h2
              id="tour-welcome-title"
              className="mt-4 font-semibold tracking-tight text-fg [font-size:var(--step-h2)]"
            >
              Welcome to Quorin, {firstName}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Quorin watches your tools and flags anything that breaks your rules. Take a
              quick tour and I'll show you how to set it up, in five steps and about a minute.
            </p>
            <div className="mt-7 flex items-center gap-2">
              <button
                onClick={() => {
                  setIdx(0);
                  setPhase("tour");
                }}
                className="bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
              >
                Show me how
              </button>
              <button
                onClick={finish}
                className="px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-fg"
              >
                I'll explore on my own
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {phase === "tour" && (
        <div className="fixed inset-0 z-[70] print:hidden" aria-live="polite">
          {/* Spotlight: a transparent box casting a huge shadow dims everything but
              the target. When there's no target (mobile), dim the whole screen. */}
          {rect ? (
            <motion.div
              className="pointer-events-none fixed ring-2 ring-accent"
              initial={false}
              animate={{
                top: rect.top - PAD,
                left: rect.left - PAD,
                width: rect.width + PAD * 2,
                height: rect.height + PAD * 2,
              }}
              transition={reduce ? { duration: 0 } : { duration: 0.42, ease: EASE }}
              style={{ boxShadow: "0 0 0 9999px rgba(10,11,16,0.62)" }}
            />
          ) : (
            <div className="absolute inset-0 bg-[rgba(10,11,16,0.62)]" />
          )}

          {/* Coachmark card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={idx}
              ref={cardRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tour-step-title"
              className="fixed z-[71] w-[min(92vw,21rem)] border border-border bg-surface shadow-lg"
              style={{
                left: pos?.left ?? -9999,
                top: pos?.top ?? -9999,
                visibility: pos ? "visible" : "hidden",
              }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="bg-accent/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-accent">
                    {stop.step}
                  </span>
                  <span className="text-[11px] font-medium tabular-nums text-muted">
                    {idx + 1} / {STOPS.length}
                  </span>
                </div>
                <h3
                  id="tour-step-title"
                  className="mt-3 font-semibold tracking-tight text-fg [font-size:var(--step-h3)]"
                >
                  {stop.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{stop.body}</p>

                <div className="mt-5 flex items-center justify-between gap-2">
                  <button
                    onClick={finish}
                    className="text-xs font-medium text-muted transition-colors hover:text-fg"
                  >
                    Skip tour
                  </button>
                  <div className="flex items-center gap-2">
                    {idx > 0 && (
                      <button
                        onClick={() => setIdx((v) => Math.max(0, v - 1))}
                        className="border border-border bg-surface px-3.5 py-1.5 text-sm font-semibold text-fg transition hover:bg-surface-2 active:scale-[0.98]"
                      >
                        Back
                      </button>
                    )}
                    <button
                      onClick={() => (last ? finish() : setIdx((v) => v + 1))}
                      className="bg-brand px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
                    >
                      {last ? "Finish" : "Next"}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
}
