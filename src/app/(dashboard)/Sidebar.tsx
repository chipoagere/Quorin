"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import NotificationBell from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/theme";
import LogoutButton from "@/components/LogoutButton";

export type NavItem = { href: string; label: string; icon: IconKey };

type IconKey =
  | "overview"
  | "actions"
  | "violations"
  | "integrations"
  | "protocols"
  | "reports"
  | "trends"
  | "team"
  | "audit"
  | "billing";

const ICONS: Record<IconKey, React.ReactNode> = {
  overview: <path d="M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z" />,
  actions: <path d="M4 6h16M4 12h16M4 18h10" />,
  violations: <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  integrations: <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5" />,
  protocols: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M9 13h6M9 17h6" />,
  reports: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM8 13h2v5H8v-5Zm4-3h2v8h-2v-8Zm4 5h2v3h-2v-3Z" />,
  trends: <path d="M3 3v18h18M7 14l4-4 3 3 5-6" />,
  team: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11" />,
  audit: <path d="M9 11l3 3 8-8M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />,
  billing: <path d="M2 7h20v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7Zm0 4h20M6 16h4" />,
};

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const active = pathname === item.href || pathname.startsWith(item.href + "/");
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
        active ? "bg-surface text-fg" : "text-muted hover:bg-surface/60 hover:text-fg"
      }`}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          className="absolute left-0 top-0 h-full w-0.5 bg-accent"
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 36 }}
        />
      )}
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={active ? "text-accent" : "text-muted group-hover:text-fg"}
      >
        {ICONS[item.icon]}
      </svg>
      {item.label}
    </Link>
  );
}

function Panel({
  items,
  orgName,
  userName,
  role,
  onNavigate,
}: {
  items: NavItem[];
  orgName: string;
  userName: string;
  role: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-surface-2">
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
        <span className="grid h-7 w-7 place-items-center bg-brand text-sm font-bold text-white">Q</span>
        <div className="min-w-0">
          <div className="text-sm font-bold leading-tight tracking-tight text-fg">Quorin</div>
          <div className="truncate text-xs text-muted">{orgName}</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        {items.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      {/* Footer: user + controls */}
      <div className="border-t border-border p-3">
        <div className="flex items-center justify-between gap-2 px-1.5 pb-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-fg">{userName}</div>
            <span className="inline-flex bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted ring-1 ring-border">
              {role}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <ThemeToggle />
          </div>
        </div>
        <LogoutButton />
      </div>
    </div>
  );
}

export default function Sidebar(props: {
  items: NavItem[];
  orgName: string;
  userName: string;
  role: string;
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <>
      {/* Desktop: fixed rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border lg:block print:hidden">
        <Panel {...props} />
      </aside>

      {/* Mobile: top bar + slide-in drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface-2/90 px-4 py-3 backdrop-blur-sm lg:hidden print:hidden">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center bg-brand text-sm font-bold text-white">Q</span>
          <span className="text-sm font-bold tracking-tight text-fg">Quorin</span>
        </div>
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="grid h-9 w-9 place-items-center border border-border text-muted hover:bg-surface hover:text-fg"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 w-72 border-r border-border shadow-lg"
              initial={reduce ? { x: 0 } : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "-100%" }}
              transition={{ type: "tween", ease: [0.16, 1, 0.3, 1], duration: 0.32 }}
            >
              <Panel {...props} onNavigate={() => setOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
