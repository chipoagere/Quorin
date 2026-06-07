import type { Prisma, ComplianceStatus } from "@prisma/client";

export type ActionFilters = {
  user?: string | null; // userId (admins only)
  status?: string | null; // ComplianceStatus
  type?: string | null; // action type
  from?: string | null;
  to?: string | null;
};

const STATUSES: ComplianceStatus[] = ["COMPLIANT", "WARNING", "VIOLATION", "SKIPPED"];

function parseDate(v?: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

// Builds the Prisma `where` for the Actions list. Members are hard-scoped to their
// own activity; the `user` filter is honored only for admins.
export function buildActionWhere(
  viewer: { orgId: string; id: string; role: string },
  f: ActionFilters,
): Prisma.ActionWhereInput {
  const isAdmin = viewer.role === "ADMIN";
  const from = parseDate(f.from);
  const toRaw = parseDate(f.to);
  const to = toRaw ? new Date(toRaw.getTime() + 24 * 60 * 60 * 1000 - 1) : null;
  const status = STATUSES.includes(f.status as ComplianceStatus) ? (f.status as ComplianceStatus) : null;

  return {
    orgId: viewer.orgId,
    ...(isAdmin ? (f.user ? { userId: f.user } : {}) : { userId: viewer.id }),
    ...(f.type ? { type: f.type } : {}),
    ...(from || to ? { occurredAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    ...(status ? { results: { some: { status } } } : {}),
  };
}
