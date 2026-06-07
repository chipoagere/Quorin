import { prisma } from "@/lib/db";
import { computeEntryHash, GENESIS } from "@/lib/audit-hash";

export type ChainResult = {
  ok: boolean;
  count: number;
  brokenAtId?: string;
  headHash?: string;
};

function ordered(orgId: string) {
  return prisma.auditLog.findMany({
    where: { orgId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

// Walks the org's audit chain in order, recomputing each hash. Returns ok:false
// with the first row whose stored hash/prevHash doesn't match — i.e. evidence the
// trail was edited, reordered, or had a row deleted.
export async function verifyAuditChain(orgId: string): Promise<ChainResult> {
  const rows = await ordered(orgId);
  let prev = GENESIS;
  for (const r of rows) {
    if (r.hash == null) return { ok: false, count: rows.length, brokenAtId: r.id };
    const expected = computeEntryHash(prev, {
      orgId: r.orgId,
      actorId: r.actorId,
      category: r.category,
      event: r.event,
      detail: r.detail,
      createdAt: r.createdAt,
    });
    if (r.prevHash !== prev || r.hash !== expected) {
      return { ok: false, count: rows.length, brokenAtId: r.id };
    }
    prev = r.hash;
  }
  return { ok: true, count: rows.length, headHash: prev === GENESIS ? undefined : prev };
}

// One-time backfill: compute hashes for legacy rows that predate the hash chain,
// sealing the existing history. Idempotent — only rewrites rows missing a hash.
export async function sealLegacyAudit(orgId: string): Promise<{ sealed: number }> {
  const rows = await ordered(orgId);
  let prev = GENESIS;
  let sealed = 0;
  for (const r of rows) {
    const hash = computeEntryHash(prev, {
      orgId: r.orgId,
      actorId: r.actorId,
      category: r.category,
      event: r.event,
      detail: r.detail,
      createdAt: r.createdAt,
    });
    if (r.hash == null) {
      await prisma.auditLog.update({ where: { id: r.id }, data: { prevHash: prev, hash } });
      sealed++;
    }
    prev = hash;
  }
  return { sealed };
}

// Current head hash of the org's chain (for binding into issued reports).
export async function auditHeadHash(orgId: string): Promise<string | null> {
  const last = await prisma.auditLog.findFirst({
    where: { orgId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { hash: true },
  });
  return last?.hash ?? null;
}
