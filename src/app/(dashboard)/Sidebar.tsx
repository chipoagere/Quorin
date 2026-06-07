"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import NotificationBell from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/theme";
import LogoutButton from "@/components/LogoutButton";
import { Logo } from "@/components/Logo";

export type NavItem = { href: string; label: string; icon: IconKey };

const RAIL_KEY = "quorin_sidebar";

// Applies the saved collapsed state before first paint (no flash, no hydration
// mismatch — the markup is identical; only CSS reads the attribute).
export const sidebarInitScript = `
(function(){try{
  var v = localStorage.getItem('${RAIL_KEY}');
  document.documentElement.setAttribute('data-sidebar', v === 'collapsed' ? 'collapsed' : 'expanded');
}catch(e){}})();
`;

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
      title={item.label}
      data-tour={item.icon}
      aria-current={active ? "page" : undefined}
      className={`rail-item group relative flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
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
        className={`shrink-0 ${active ? "text-accent" : "text-muted group-hover:text-fg"}`}
      >
        {ICONS[item.icon]}
      </svg>
      <span className="rail-label">{item.label}</span>
    </Link>
  );
}

function CollapseToggle() {
  function toggle() {
    const el = document.documentElement;
    const next = el.getAttribute("data-sidebar") === "collapsed" ? "expanded" : "collapsed";
    el.setAttribute("data-sidebar", next);
    try {
      localStorage.setItem(RAIL_KEY, next);
    } catch {}
  }
  return (
    <button
      onClick={toggle}
      title="Collapse sidebar"
      aria-label="Collapse sidebar"
      className="rail-item group flex w-full items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface/60 hover:text-fg"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="rail-collapse-icon shrink-0"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span className="rail-label">Collapse</span>
    </button>
  );
}

function Panel({
  items,
  orgName,
  userName,
  role,
  onNavigate,
  collapsible,
}: {
  items: NavItem[];
  orgName: string;
  userName: string;
  role: string;
  onNavigate?: () => void;
  collapsible?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-surface-2">
      {/* Brand */}
      <div className="rail-brand flex items-center gap-2.5 border-b border-border px-5 py-4">
        <Logo className="h-7 w-7 shrink-0 text-fg" />
        <div className="rail-label min-w-0">
          <div className="text-sm font-bold leading-tight tracking-tight text-fg">Quorin</div>
          <div className="truncate text-xs text-muted">{orgName}</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3">
        {items.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} />
        ))}
        {collapsible && <CollapseToggle />}
      </nav>

      {/* Footer: user + controls */}
      <div className="border-t border-border p-3">
        <div className="rail-label min-w-0 px-1.5 pb-2">
          <div className="truncate text-sm font-medium text-fg">{userName}</div>
          <span className="inline-flex bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted ring-1 ring-border">
            {role}
          </span>
        </div>
        <div className="rail-actions flex items-center gap-1.5">
          <NotificationBell />
          <ThemeToggle />
          <button
            onClick={() => window.dispatchEvent(new Event("quorin:tour"))}
            aria-label="Take the product tour"
            title="Take the product tour"
            className="rounded-none border border-border p-2 text-muted transition-colors hover:bg-surface hover:text-fg"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 0 1 4.5 1.5c0 1.5-2 2-2 3" />
              <path d="M12 17h.01" />
            </svg>
          </button>
          <LogoutButton />
        </div>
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
      <aside className="app-rail fixed inset-y-0 left-0 z-30 hidden border-r border-border lg:block print:hidden">
        <Panel {...props} collapsible />
      </aside>

      {/* Mobile: top bar + slide-in drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface-2/90 px-4 py-3 backdrop-blur-sm lg:hidden print:hidden">
        <div className="flex items-center gap-2">
          <Logo className="h-7 w-7 text-fg" />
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
