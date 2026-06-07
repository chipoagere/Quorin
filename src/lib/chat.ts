import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export type ChatUser = { id: string; name: string; orgId: string; role: string };

// Builds a compact, role-scoped snapshot of the org's compliance posture for the
// assistant to reason over. Admins see the whole org; members see only their own
// activity (same boundary as the dashboard and reports).
export async function buildChatContext(user: ChatUser): Promise<string> {
  const isAdmin = user.role === "ADMIN";
  const actionScope: Prisma.ActionWhereInput = {
    orgId: user.orgId,
    ...(isAdmin ? {} : { userId: user.id }),
  };
  const resultScope: Prisma.ComplianceResultWhereInput = { action: actionScope };

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [org, totalActions, compliant, warnings, violations, recent, protocols, actionTypes, perUser] =
    await Promise.all([
      prisma.organization.findUnique({ where: { id: user.orgId } }),
      prisma.action.count({ where: actionScope }),
      prisma.complianceResult.count({ where: { ...resultScope, status: "COMPLIANT" } }),
      prisma.complianceResult.count({ where: { ...resultScope, status: "WARNING" } }),
      prisma.complianceResult.count({ where: { ...resultScope, status: "VIOLATION" } }),
      prisma.complianceResult.findMany({
        where: { ...resultScope, status: { in: ["VIOLATION", "WARNING"] } },
        include: { action: { include: { user: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.protocol.findMany({
        where: { orgId: user.orgId, status: "ACTIVE" },
        select: { code: true, name: true, _count: { select: { rules: true } } },
      }),
      prisma.action.groupBy({
        by: ["type"],
        where: actionScope,
        _count: { _all: true },
        orderBy: { _count: { type: "desc" } },
        take: 12,
      }),
      isAdmin
        ? prisma.complianceResult.groupBy({
            by: ["status"],
            where: { ...resultScope, status: { in: ["VIOLATION", "WARNING"] }, action: { ...actionScope, occurredAt: { gte: since } } },
            _count: { _all: true },
          })
        : Promise.resolve(null),
    ]);

  const evaluated = compliant + warnings + violations;
  const rate = evaluated === 0 ? "not assessed" : `${Math.round((compliant / evaluated) * 100)}%`;

  // Admin-only: violations grouped by attributed user (accountability view).
  let perUserBlock = "";
  if (isAdmin) {
    const byUser = await prisma.complianceResult.findMany({
      where: { ...resultScope, status: "VIOLATION" },
      include: { action: { include: { user: true } } },
      take: 500,
    });
    const counts = new Map<string, number>();
    for (const r of byUser) {
      const name = r.action.user?.name ?? `${r.action.externalUserId} (unlinked)`;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (ranked.length) {
      perUserBlock =
        "\nVIOLATIONS BY USER (all time):\n" + ranked.map(([n, c]) => `- ${n}: ${c}`).join("\n");
    }
  }

  const recentBlock = recent.length
    ? recent
        .map(
          (r) =>
            `- [${r.status}/${r.severity}] ${r.protocolCode} ${r.ruleKey}: ${r.message} (action: ${r.action.type}, user: ${
              r.action.user?.name ?? r.action.externalUserId
            }, ${r.action.occurredAt.toISOString().slice(0, 10)})`,
        )
        .join("\n")
    : "- none";

  return [
    `ORGANIZATION: ${org?.name ?? "—"} (plan: ${org?.plan ?? "—"})`,
    `VIEWER: ${user.name} (role: ${user.role}) — ${isAdmin ? "sees org-wide data" : "sees only their own activity"}`,
    "",
    "SUMMARY:",
    `- Actions monitored: ${totalActions}`,
    `- Compliance rate: ${rate} (compliant ${compliant}, warnings ${warnings}, violations ${violations})`,
    "",
    `ACTIVE PROTOCOLS (${protocols.length}):`,
    protocols.length
      ? protocols.map((p) => `- ${p.code ?? p.name} — ${p.name} (${p._count.rules} rules)`).join("\n")
      : "- none",
    "",
    "ACTION TYPES (most common):",
    actionTypes.length ? actionTypes.map((t) => `- ${t.type}: ${t._count._all}`).join("\n") : "- none",
    perUserBlock,
    "",
    "RECENT VIOLATIONS & WARNINGS (latest 20):",
    recentBlock,
  ].join("\n");
}

export const CHAT_SYSTEM = (context: string) =>
  [
    "You are Quorin's in-app compliance assistant for a life-science lab.",
    "Answer questions about the lab's compliance posture using ONLY the data snapshot below.",
    "Be concise and specific: cite numbers, protocol codes, rule keys, and user names from the data.",
    "If the snapshot does not contain the answer, say so plainly and suggest where in the app to look",
    "(Actions, Violations, Reports, Trends). Never invent figures. Do not claim regulatory certification;",
    "Quorin produces supporting evidence, not validation. Keep answers under ~150 words unless asked for detail.",
    "",
    "=== COMPLIANCE DATA SNAPSHOT ===",
    context,
    "=== END SNAPSHOT ===",
  ].join("\n");
