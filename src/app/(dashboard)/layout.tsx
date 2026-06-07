import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Sidebar, { type NavItem } from "./Sidebar";
import ChatWidget from "@/components/ChatWidget";
import ProductTour from "@/components/ProductTour";

const NAV: (NavItem & { adminOnly?: boolean })[] = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/actions", label: "Actions", icon: "actions" },
  { href: "/violations", label: "Violations", icon: "violations" },
  { href: "/integrations", label: "Integrations", icon: "integrations" },
  { href: "/protocols", label: "Protocols", icon: "protocols" },
  { href: "/reports", label: "Reports", icon: "reports" },
  { href: "/reports/trends", label: "Trends", icon: "trends" },
  { href: "/team", label: "Team", icon: "team", adminOnly: true },
  { href: "/audit", label: "Audit Log", icon: "audit", adminOnly: true },
  { href: "/billing", label: "Billing", icon: "billing", adminOnly: true },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items: NavItem[] = NAV.filter((item) => !item.adminOnly || user.role === "ADMIN").map(
    ({ href, label, icon }) => ({ href, label, icon }),
  );

  return (
    <div className="min-h-screen bg-bg">
      <Sidebar items={items} orgName={user.org.name} userName={user.name} role={user.role} />
      <div className="app-main">
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </div>
      <ChatWidget />
      <ProductTour firstName={user.name.split(" ")[0]} autoStart={!user.onboardedAt} />
    </div>
  );
}
