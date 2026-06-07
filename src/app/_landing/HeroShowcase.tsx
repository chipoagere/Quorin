"use client";

import Link from "next/link";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { ThemeToggle } from "@/components/theme";

const EASE = [0.16, 1, 0.3, 1] as const;

export function HeroShowcase({ loggedIn }: { loggedIn: boolean }) {
  const reduce = useReducedMotion();

  // Pointer position, normalized to [-0.5, 0.5] across the stage.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 55, damping: 18, mass: 0.7 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  // The laptop tilts toward the cursor; panels drift at varying depths.
  const rotY = useTransform(sx, [-0.5, 0.5], [7, -7]);
  const rotX = useTransform(sy, [-0.5, 0.5], [-5, 5]);

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }
  function handleLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <section className="relative isolate overflow-hidden bg-[#0b0b10] text-white">
      {/* Photographic backdrop: snow-lit Alps above a valley at dusk. */}
      <div className="absolute inset-0 -z-20">
        <img
          src="/landscape.jpg"
          alt="Snow-lit alpine peaks above a valley town at dusk"
          className={`h-full w-full object-cover ${reduce ? "" : "q-pan"}`}
          fetchPriority="high"
        />
      </div>
      {/* Scrims: darken for legibility, warm the cool dusk back toward brand. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0b0b10]/80 via-[#0b0b10]/55 to-[#0b0b10]/92" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_85%_15%,rgba(252,170,45,0.16),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#0b0b10] to-transparent" />

      {/* Overlay nav */}
      <header className="relative z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="text-xl font-semibold tracking-tight text-white">Quorin</span>
          <nav className="flex items-center gap-3 text-sm sm:gap-5">
            <a href="#features" className="hidden text-white/70 transition-colors hover:text-white sm:inline">Features</a>
            <a href="#pricing" className="hidden text-white/70 transition-colors hover:text-white sm:inline">Pricing</a>
            <ThemeToggle />
            {loggedIn ? (
              <Link href="/dashboard" className="rounded-md bg-white px-3.5 py-2 font-semibold text-[#1f1d1a] transition hover:bg-white/90 active:scale-[0.98] sm:px-4">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden text-white/70 transition-colors hover:text-white sm:inline">Sign in</Link>
                <Link href="/register" className="rounded-md bg-white px-3.5 py-2 font-semibold text-[#1f1d1a] transition hover:bg-white/90 active:scale-[0.98] sm:px-4">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Stage */}
      <div
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-28 pt-10 lg:grid-cols-[0.92fr_1.08fr] lg:pb-32 lg:pt-16"
      >
        {/* Copy */}
        <motion.div
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } }}
        >
          <HeroLine>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-[#fcaa2d]" />
              Real-time lab compliance
            </span>
          </HeroLine>
          <HeroLine>
            <h1 className="mt-5 font-display font-semibold leading-[1.02] tracking-[-0.035em] text-white [font-size:var(--step-display)]">
              Compliance that watches your lab in real time
            </h1>
          </HeroLine>
          <HeroLine>
            <p className="mt-6 max-w-md text-pretty text-white/75 [font-size:var(--step-lead)] [line-height:1.55]">
              Quorin connects to your lab software, checks every action against your protocols,
              and flags problems the moment they happen.
            </p>
          </HeroLine>
          <HeroLine>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={loggedIn ? "/dashboard" : "/register"}
                className="rounded-lg bg-[#fcaa2d] px-6 py-3 font-semibold text-[#1f1d1a] shadow-[0_8px_30px_-8px_rgba(252,170,45,0.6)] transition hover:brightness-[1.04] active:scale-[0.98]"
              >
                {loggedIn ? "Open dashboard" : "Start free"}
              </Link>
              <a
                href="#features"
                className="rounded-lg border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/10 active:scale-[0.98]"
              >
                See how it works
              </a>
            </div>
          </HeroLine>
          <HeroLine>
            <p className="mt-4 text-sm text-white/55">Free for one integration, one protocol, and 15 GB.</p>
          </HeroLine>
        </motion.div>

        {/* Device + floating panels */}
        <motion.div
          className="relative [perspective:1400px]"
          initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
        >
          <motion.div
            style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
            className="relative mx-auto w-full max-w-xl"
          >
            <Laptop />
          </motion.div>

          {/* Floating glass panels — each parallaxes at its own depth, idles on a float. */}
          <Floaty sx={sx} sy={sy} depth={42} className="absolute -right-1 top-0 hidden w-56 sm:block sm:-right-6 lg:w-60">
            <div className="glass-dark q-float rounded-none p-4" style={floatVars(8, 0)}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white/70">Compliance rate</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> live
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-display text-4xl font-semibold tracking-tight text-white tabular-nums">98</span>
                <span className="text-xl font-semibold text-[#fcaa2d]">%</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-none bg-white/15">
                <div className="h-full w-[98%] rounded-none bg-[#fcaa2d]" />
              </div>
            </div>
          </Floaty>

          <Floaty sx={sx} sy={sy} depth={64} className="absolute -left-2 bottom-6 hidden w-60 sm:block sm:-left-8 lg:w-64">
            <div className="glass-dark q-float rounded-none p-4" style={floatVars(9.5, 1.2)}>
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-none bg-rose-500/20 text-rose-300">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">New violation</p>
                  <p className="mt-0.5 text-xs leading-snug text-white/65">Edit recorded without a reason · 21 CFR 11.10(e)</p>
                </div>
              </div>
            </div>
          </Floaty>

          <Floaty sx={sx} sy={sy} depth={28} className="absolute right-6 bottom-16 hidden w-auto sm:block">
            <div className="glass-dark q-float flex items-center gap-2 rounded-none px-3.5 py-2" style={floatVars(7, 2.4)}>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="text-xs font-medium text-white/85">Synced 2s ago</span>
            </div>
          </Floaty>
        </motion.div>
      </div>
    </section>
  );
}

function HeroLine({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}
    >
      {children}
    </motion.div>
  );
}

// Wrapper that translates with the pointer at a given depth (px of travel),
// leaving the inner element free to run its own CSS idle-float.
function Floaty({
  sx,
  sy,
  depth,
  className,
  children,
}: {
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  depth: number;
  className?: string;
  children: React.ReactNode;
}) {
  const x = useTransform(sx, [-0.5, 0.5], [depth, -depth]);
  const y = useTransform(sy, [-0.5, 0.5], [depth * 0.6, -depth * 0.6]);
  return (
    <motion.div style={{ x, y }} className={className}>
      {children}
    </motion.div>
  );
}

function floatVars(dur: number, delay: number): React.CSSProperties {
  return {
    // consumed by the .q-float keyframe
    ["--float-dur" as string]: `${dur}s`,
    ["--float-delay" as string]: `${delay}s`,
    ["--float-dist" as string]: "7px",
  };
}

/* ---- The laptop running the Quorin dashboard ---- */

function Laptop() {
  return (
    <div className="select-none" style={{ transform: "translateZ(0)" }}>
      {/* Lid: dark bezel + screen */}
      <div className="rounded-[16px] bg-gradient-to-b from-[#23242a] to-[#0c0d10] p-[3px] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.8)]">
        <div className="rounded-[14px] bg-[#0a0b0e] p-2.5">
          {/* camera */}
          <div className="mx-auto mb-1.5 h-1 w-1 rounded-full bg-white/20" />
          <div className="overflow-hidden rounded-none ring-1 ring-white/5">
            <DashboardScreen />
          </div>
        </div>
      </div>
      {/* Base / hinge */}
      <div className="relative mx-auto -mt-px h-3 w-[103%] -translate-x-[1.5%] rounded-b-[10px] bg-gradient-to-b from-[#2a2b31] via-[#191a1f] to-[#0c0d10] shadow-[0_18px_30px_-12px_rgba(0,0,0,0.7)]">
        <div className="absolute left-1/2 top-0 h-1.5 w-24 -translate-x-1/2 rounded-b-lg bg-black/50" />
      </div>
      {/* contact shadow */}
      <div className="mx-auto mt-3 h-6 w-[78%] rounded-[100%] bg-black/40 blur-xl" />
    </div>
  );
}

function DashboardScreen() {
  const issues = [
    { code: "21 CFR 11.10(e)", msg: "Edit recorded without a reason", tone: "danger" as const },
    { code: "ISO 15189 5.8", msg: "Result released before review", tone: "warning" as const },
  ];
  return (
    <div className="grid grid-cols-[112px_1fr] bg-[#101116] text-white">
      {/* mini sidebar — mirrors the app's real left nav (replaces the old top bar) */}
      <div className="flex flex-col border-r border-white/8">
        <div className="flex items-center gap-2 border-b border-white/8 px-3 py-2.5 text-[11px] font-semibold">
          <span className="grid h-5 w-5 place-items-center bg-[#fcaa2d] text-[10px] font-bold text-[#1f1d1a]">Q</span>
          Quorin
        </div>
        <div className="flex flex-col gap-0.5 py-2">
          {[
            { g: "▦", label: "Overview" },
            { g: "≣", label: "Actions" },
            { g: "△", label: "Violations" },
            { g: "◇", label: "Protocols" },
            { g: "▤", label: "Reports" },
            { g: "◈", label: "Trends" },
          ].map((it, i) => (
            <span
              key={it.label}
              className={`relative flex items-center gap-2 px-3 py-1.5 text-[11px] ${
                i === 0 ? "bg-white/[0.06] text-white" : "text-white/40"
              }`}
            >
              {i === 0 && <span className="absolute left-0 top-0 h-full w-0.5 bg-[#fcaa2d]" />}
              <span className={i === 0 ? "text-[#fcaa2d]" : ""}>{it.g}</span>
              {it.label}
            </span>
          ))}
        </div>
      </div>

      {/* main */}
      <div className="space-y-3 p-4">
          <div className="grid grid-cols-[1.1fr_2fr] gap-3">
            <div className="rounded-none border border-[#fcaa2d]/25 bg-[#fcaa2d]/[0.08] p-3">
              <div className="text-[11px] text-white/65">Compliance rate</div>
              <div className="mt-2 flex items-baseline gap-0.5">
                <span className="font-display text-3xl font-semibold tabular-nums">98</span>
                <span className="text-lg font-semibold text-[#fcaa2d]">%</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { k: "Actions", v: "1,284" },
                { k: "Violations", v: "2", warn: true },
                { k: "Warnings", v: "5" },
              ].map((t) => (
                <div key={t.k} className="rounded-none border border-white/8 bg-white/[0.03] p-3">
                  <div className="text-[10px] text-white/50">{t.k}</div>
                  <div className={`mt-2 font-display text-xl font-semibold tabular-nums ${t.warn ? "text-rose-300" : "text-white"}`}>{t.v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-none border border-white/8 bg-white/[0.02] p-3">
            <div className="mb-2 text-[11px] font-semibold text-white/70">Recent issues</div>
            <ul className="space-y-2">
              {issues.map((r) => (
                <li key={r.code} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-[12px] text-white/85">{r.msg}</div>
                    <div className="text-[10px] text-white/45">{r.code}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-none px-2 py-0.5 text-[10px] font-semibold ${
                      r.tone === "danger" ? "bg-rose-500/15 text-rose-300" : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {r.tone === "danger" ? "Violation" : "Warning"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
  );
}

