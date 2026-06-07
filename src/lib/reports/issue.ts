import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { audit } from "@/lib/audit";
import { auditHeadHash, verifyAuditChain } from "@/lib/audit-verify";
import { stableStringify } from "@/lib/audit-hash";
import { buildComplianceReport, type ComplianceReport, type ReportUser } from "@/lib/reports";

// Hash the JSON-normalized snapshot (Dates -> ISO strings) so the value hashed at
// issuance is identical to what's stored and re-hashed at verification time.
export function hashReport(value: unknown): string {
  const normalized = JSON.parse(JSON.stringify(value));
  return createHash("sha256").update(stableStringify(normalized)).digest("hex");
}

export type IssueResult =
  | { ok: true; reportId: string; contentHash: string }
  | { ok: false; error: string };

// Issues an immutable, signed report. Requires re-authentication (the signature
// must be authenticated, per 21 CFR 11.200). Snapshots the report, seals it with a
// content hash, binds the org's audit-chain head, and records the first signature.
export async function issueReport(params: {
  user: ReportUser & { passwordHash: string };
  from?: string | null;
  to?: string | null;
  userId?: string | null;
  type?: string | null;
  meaning: string;
  password: string;
}): Promise<IssueResult> {
  const { user, from, to, userId, type, meaning, password } = params;
  if (user.role !== "ADMIN") return { ok: false, error: "Only admins can issue reports." };

  const authed = await verifyPassword(password, user.passwordHash);
  if (!authed) return { ok: false, error: "Password incorrect — signature not applied." };

  const report = await buildComplianceReport(user, { from, to, userId, type });
  const contentHash = hashReport(report);
  const headHash = await auditHeadHash(user.orgId);

  const created = await prisma.report.create({
    data: {
      orgId: user.orgId,
      title: "Compliance Monitoring Report",
      scope: report.meta.scope,
      periodFrom: report.meta.from,
      periodTo: report.meta.to,
      generatedById: user.id,
      payload: JSON.parse(JSON.stringify(report)),
      contentHash,
      auditHeadHash: headHash,
      signatures: {
        create: {
          signerId: user.id,
          signerName: user.name,
          signerRole: user.role,
          meaning,
        },
      },
    },
  });

  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "compliance",
    event: "report.issued",
    detail: { reportId: created.id, contentHash, meaning },
  });

  return { ok: true, reportId: created.id, contentHash };
}

export type VerifyResult = {
  found: boolean;
  integrityOk?: boolean;
  report?: {
    id: string;
    orgName: string;
    title: string;
    scope: string;
    periodFrom: Date | null;
    periodTo: Date | null;
    createdAt: Date;
    contentHash: string;
    payload: ComplianceReport;
    signatures: { signerName: string; signerRole: string; meaning: string; signedAt: Date }[];
  };
  auditChain?: { ok: boolean; count: number };
};

// Independently verifies an issued report: recomputes the hash of the stored
// snapshot and compares it to the sealed contentHash, and reports the org's
// audit-chain status. Used by the public /verify/<id> page.
export async function verifyIssuedReport(id: string): Promise<VerifyResult> {
  const row = await prisma.report.findUnique({
    where: { id },
    include: { org: true, signatures: { orderBy: { signedAt: "asc" } } },
  });
  if (!row) return { found: false };

  const payload = row.payload as unknown as ComplianceReport;
  const recomputed = hashReport(payload);
  const integrityOk = recomputed === row.contentHash;
  const chain = await verifyAuditChain(row.orgId);

  return {
    found: true,
    integrityOk,
    report: {
      id: row.id,
      orgName: row.org.name,
      title: row.title,
      scope: row.scope,
      periodFrom: row.periodFrom,
      periodTo: row.periodTo,
      createdAt: row.createdAt,
      contentHash: row.contentHash,
      payload,
      signatures: row.signatures.map((s) => ({
        signerName: s.signerName,
        signerRole: s.signerRole,
        meaning: s.meaning,
        signedAt: s.signedAt,
      })),
    },
    auditChain: { ok: chain.ok, count: chain.count },
  };
}
