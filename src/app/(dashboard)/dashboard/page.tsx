import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getPlanUsage } from "@/lib/billing";
import { planDef, formatLimit } from "@/lib/plans";
import { Card, StatusBadge } from "@/components/ui";
import { Reveal, Stagger, StaggerItem, CountUp } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";

  const actionScope = isAdmin ? { orgId: user.orgId } : { orgId: user.orgId, userId: user.id };
  const resultScope = { action: actionScope };

  const [totalActions, totalChecks, violations, warnings, compliant, usage, recent] = await Promise.all([
    prisma.action.count({ where: actionScope }),
    prisma.complianceResult.count({ where: resultScope }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "VIOLATION" } }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "WARNING" } }),
    prisma.complianceResult.count({ where: { ...resultScope, status: "COMPLIANT" } }),
    getPlanUsage(user.orgId),
    prisma.complianceResult.findMany({
      where: { ...resultScope, status: { in: ["VIOLATION", "WARNING"] } },
      include: { action: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const evaluated = compliant + warnings + violations;
  const assessed = evaluated > 0;
  const complianceRate = assessed ? Math.round((compliant / evaluated) * 100) : null;
  const plan = planDef(usage.plan);

  const tiles = [
    { label: "Actions monitored", value: totalActions, tone: "fg" as const, hint: `${totalChecks} compliance checks` },
    { label: "Open violations", value: violations, tone: violations > 0 ? ("danger" as const) : ("fg" as const), hint: "high & critical failures" },
    { label: "Warnings", value: warnings, tone: warnings > 0 ? ("warning" as const) : ("fg" as const), hint: "low & medium failures" },
  ];
  const toneClass = { fg: "text-fg", danger: "text-danger", warning: "text-warning" };

  return (
    <div className="space-y-10">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-accent">Compliance overview</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg">
              {isAdmin ? `${user.org.name}` : `Welcome back, ${user.name.split(" ")[0]}`}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {isAdmin ? "Every monitored action across your organization, in real time." : "Your activity across connected software."}
            </p>
          </div>
          {isAdmin && (
            <div className="rounded-none border border-border bg-surface px-4 py-2 text-right">
              <div className="text-xs text-muted">Plan</div>
              <div className="text-sm font-semibold text-fg">{plan.name}</div>
            </div>
          )}
        </div>
      </Reveal>

      {/* Hero metric + supporting tiles */}
      <Stagger className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_2fr]">
        <StaggerItem>
          <div className="flex h-full flex-col justify-between rounded-none border border-accent/30 bg-accent/[0.08] p-6">
            <div className="text-sm font-medium text-fg">Compliance rate</div>
            <div className="mt-6 flex items-baseline gap-1">
              {assessed ? (
                <>
                  <CountUp value={complianceRate ?? 0} className="font-display text-6xl font-semibold tracking-tight text-fg tabular-nums" />
                  <span className="text-3xl font-semibold text-accent">%</span>
                </>
              ) : (
                <span className="text-3xl font-semibold tracking-tight text-muted">Not assessed</span>
              )}
            </div>
            <p className="mt-2 text-sm text-muted">
              {assessed ? `${evaluated.toLocaleString()} checks evaluated this period.` : "No applicable checks have run yet."}
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="grid h-full grid-cols-1 gap-5 sm:grid-cols-3">
            {tiles.map((t) => (
              <div key={t.label} className="flex flex-col justify-between rounded-none border border-border bg-surface p-5">
                <div className="text-sm text-muted">{t.label}</div>
                <CountUp value={t.value} className={`mt-6 font-display text-4xl font-semibold tracking-tight tabular-nums ${toneClass[t.tone]}`} />
                <div className="mt-1 text-xs text-muted/80">{t.hint}</div>
              </div>
            ))}
          </div>
        </StaggerItem>
      </Stagger>

      {/* Recent issues */}
      <Reveal>
        <Card title="Recent issues">
          {recent.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-fg">Nothing out of compliance.</p>
              <p className="mt-1 text-sm text-muted">New violations appear here in real time and ping your alerts.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      <span className="text-sm font-medium text-fg">{r.protocolCode}</span>
                      <span className="text-xs text-muted">{r.ruleKey}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{r.message}</p>
                    <p className="mt-0.5 text-xs text-muted/70">
                      {r.action.type} · {r.action.user?.name ?? r.action.externalUserId} · {r.action.occurredAt.toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </Reveal>

      {isAdmin && (
        <Reveal>
          <Card title="Plan usage">
            <div className="grid grid-cols-1 gap-6 text-sm md:grid-cols-3">
              <Usage label="Integrations" used={usage.integrations.used} limit={usage.integrations.limit} />
              <Usage label="Active protocols" used={usage.protocols.used} limit={usage.protocols.limit} />
              <Usage label="Storage (GB)" used={Number(usage.storage.usedGb.toFixed(1))} limit={usage.storage.capGb} />
            </div>
            <p className="mt-4 text-xs text-muted">
              On the <span className="font-semibold text-fg">{plan.name}</span> plan.{" "}
              <Link href="/billing" className="font-semibold text-brand hover:underline">
                Manage plan
              </Link>
            </p>
          </Card>
        </Reveal>
      )}
    </div>
  );
}

function Usage({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = limit === Infinity ? 0 : Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex justify-between font-medium text-fg">
        <span>{label}</span>
        <span className="tabular-nums text-muted">
          {used} / {limit === Infinity ? "∞" : limit}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out-expo" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
