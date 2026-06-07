import { prisma } from "@/lib/db";
import type { ComplianceStatus, Severity, Prisma } from "@prisma/client";

// Aggregates a standardized compliance report for a period and scope. Admins get
// the whole org; members get only their own activity (same rule as the dashboard).

export type ReportUser = { id: string; name: string; orgId: string; role: string };

export type RuleStat = {
  ruleKey: string;
  total: number;
  compliant: number;
  warning: number;
  violation: number;
  skipped: number;
};
export type ProtocolStat = {
  protocolCode: string;
  total: number;
  violation: number;
  warning: number;
  rate: number; // % compliant of evaluated (non-skipped)
  rules: RuleStat[];
};
export type Finding = {
  occurredAt: Date;
  user: string;
  type: string;
  integration: string;
  protocolCode: string;
  ruleKey: string;
  severity: Severity;
  status: ComplianceStatus;
  evaluatedBy: string;
  message: string;
};

export type Framework = {
  code: string;
  name: string;
  description: string;
  sourceUrl: string | null;
  reportingStandard: string | null;
  ruleCount: number;
};

export type ComplianceReport = {
  meta: {
    reportId: string;
    orgName: string;
    generatedAt: Date;
    preparedBy: string;
    scope: string;
    from: Date | null;
    to: Date | null;
  };
  frameworks: Framework[];
  summary: {
    actionsMonitored: number;
    totalChecks: number;
    compliant: number;
    warnings: number;
    violations: number;
    complianceRate: number | null; // null = not assessed (no applicable checks)
    bySeverity: Record<Severity, number>;
  };
  protocols: ProtocolStat[];
  findings: Finding[];
  audit: { createdAt: Date; category: string; event: string; detail: unknown }[];
};

function parseDate(v?: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export async function buildComplianceReport(
  user: ReportUser,
  opts: { from?: string | null; to?: string | null; userId?: string | null; type?: string | null },
): Promise<ComplianceReport> {
  const isAdmin = user.role === "ADMIN";
  const from = parseDate(opts.from);
  // `to` is inclusive of the whole day.
  const toRaw = parseDate(opts.to);
  const to = toRaw ? new Date(toRaw.getTime() + 24 * 60 * 60 * 1000 - 1) : null;

  const occurredAt: Prisma.DateTimeFilter | undefined =
    from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } : undefined;

  // Admins may scope a report to a single member for accountability; members are
  // always scoped to themselves regardless of any userId passed.
  const scopedUserId = isAdmin ? opts.userId || null : user.id;
  const type = opts.type || null;

  const actionScope: Prisma.ActionWhereInput = {
    orgId: user.orgId,
    ...(scopedUserId ? { userId: scopedUserId } : {}),
    ...(type ? { type } : {}),
    ...(occurredAt ? { occurredAt } : {}),
  };
  const resultScope: Prisma.ComplianceResultWhereInput = { action: actionScope };

  const [org, actionsMonitored, results, activeProtocols, auditLogs] = await Promise.all([
    prisma.organization.findUnique({ where: { id: user.orgId } }),
    prisma.action.count({ where: actionScope }),
    prisma.complianceResult.findMany({
      where: resultScope,
      include: { action: { include: { user: true, integration: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.protocol.findMany({
      where: { orgId: user.orgId, status: "ACTIVE" },
      include: { _count: { select: { rules: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.auditLog.findMany({
      where: {
        orgId: user.orgId,
        ...(scopedUserId ? { actorId: scopedUserId } : {}),
        ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
  ]);

  const bySeverity: Record<Severity, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  let compliant = 0;
  let warnings = 0;
  let violations = 0;

  // Group by protocol then rule.
  const protocolMap = new Map<string, ProtocolStat>();
  const findings: Finding[] = [];

  for (const r of results) {
    if (r.status === "COMPLIANT") compliant++;
    else if (r.status === "WARNING") warnings++;
    else if (r.status === "VIOLATION") violations++;
    if (r.status === "VIOLATION" || r.status === "WARNING") {
      bySeverity[r.severity]++;
      findings.push({
        occurredAt: r.action.occurredAt,
        user: r.action.user?.name ?? `${r.action.externalUserId} (unlinked)`,
        type: r.action.type,
        integration: r.action.integration.name,
        protocolCode: r.protocolCode,
        ruleKey: r.ruleKey,
        severity: r.severity,
        status: r.status,
        evaluatedBy: r.evaluatedBy,
        message: r.message,
      });
    }

    let p = protocolMap.get(r.protocolCode);
    if (!p) {
      p = { protocolCode: r.protocolCode, total: 0, violation: 0, warning: 0, rate: 0, rules: [] };
      protocolMap.set(r.protocolCode, p);
    }
    p.total++;
    if (r.status === "VIOLATION") p.violation++;
    if (r.status === "WARNING") p.warning++;

    let rule = p.rules.find((x) => x.ruleKey === r.ruleKey);
    if (!rule) {
      rule = { ruleKey: r.ruleKey, total: 0, compliant: 0, warning: 0, violation: 0, skipped: 0 };
      p.rules.push(rule);
    }
    rule.total++;
    if (r.status === "COMPLIANT") rule.compliant++;
    else if (r.status === "WARNING") rule.warning++;
    else if (r.status === "VIOLATION") rule.violation++;
    else rule.skipped++;
  }

  const protocols = [...protocolMap.values()].map((p) => {
    const evaluated = p.rules.reduce((n, r) => n + r.compliant + r.warning + r.violation, 0);
    const ok = p.rules.reduce((n, r) => n + r.compliant, 0);
    p.rate = evaluated === 0 ? 100 : Math.round((ok / evaluated) * 100);
    return p;
  });

  const totalChecks = results.length;
  const evaluated = compliant + warnings + violations;
  // Honest: when nothing applicable was evaluated, the rate is "not assessed" (null),
  // never a misleading 100%.
  const complianceRate = evaluated === 0 ? null : Math.round((compliant / evaluated) * 100);

  findings.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());

  const generatedAt = new Date();
  const reportId = `QR-${generatedAt.toISOString().slice(0, 10).replace(/-/g, "")}-${user.orgId.slice(-5).toUpperCase()}`;

  // Scope label: org-wide, a specific member (admin accountability report), or self.
  let scopeLabel = isAdmin ? "Organization-wide" : user.name;
  if (isAdmin && scopedUserId) {
    const scopedUser = await prisma.user.findUnique({ where: { id: scopedUserId }, select: { name: true } });
    scopeLabel = scopedUser ? `${scopedUser.name} (individual)` : "Selected user";
  }
  if (type) scopeLabel += ` · ${type}`;

  const frameworks: Framework[] = activeProtocols.map((p) => ({
    code: p.code ?? p.name,
    name: p.name,
    description: p.description,
    sourceUrl: p.sourceUrl,
    reportingStandard: p.reportingStandard,
    ruleCount: p._count.rules,
  }));

  return {
    meta: {
      reportId,
      orgName: org?.name ?? "Organization",
      generatedAt,
      preparedBy: user.name,
      scope: scopeLabel,
      from,
      to: toRaw,
    },
    frameworks,
    summary: { actionsMonitored, totalChecks, compliant, warnings, violations, complianceRate, bySeverity },
    protocols,
    findings,
    audit: auditLogs.map((l) => ({ createdAt: l.createdAt, category: l.category, event: l.event, detail: l.detail })),
  };
}
