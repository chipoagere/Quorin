import { prisma } from "@/lib/db";
import { planDef, storageCapBytes } from "@/lib/plans";
import type { Plan } from "@prisma/client";

// Plan-based usage + enforcement. Limits are hard caps gated by the org's plan;
// to exceed them the org must upgrade (no per-unit pay-as-you-go).
export type PlanUsage = {
  plan: Plan;
  integrations: { used: number; limit: number; atLimit: boolean };
  protocols: { used: number; limit: number; atLimit: boolean };
  storage: { usedBytes: number; capBytes: number; usedGb: number; capGb: number; atLimit: boolean };
};

export async function getPlanUsage(orgId: string): Promise<PlanUsage> {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
  const def = planDef(org.plan);

  const [integrations, protocols] = await Promise.all([
    prisma.integration.count({ where: { orgId } }),
    prisma.protocol.count({ where: { orgId, status: "ACTIVE" } }),
  ]);

  const usedBytes = Number(org.storageUsedBytes);
  const capBytes = storageCapBytes(org.plan);
  const GB = 1024 * 1024 * 1024;

  return {
    plan: org.plan,
    integrations: {
      used: integrations,
      limit: def.maxIntegrations,
      atLimit: integrations >= def.maxIntegrations,
    },
    protocols: {
      used: protocols,
      limit: def.maxProtocols,
      atLimit: protocols >= def.maxProtocols,
    },
    storage: {
      usedBytes,
      capBytes,
      usedGb: usedBytes / GB,
      capGb: def.storageGb,
      atLimit: usedBytes >= capBytes,
    },
  };
}

export async function canAddIntegration(orgId: string): Promise<boolean> {
  const usage = await getPlanUsage(orgId);
  return !usage.integrations.atLimit;
}

// Whether the org can activate one more protocol under its plan.
export async function canAddProtocol(orgId: string): Promise<boolean> {
  const usage = await getPlanUsage(orgId);
  return !usage.protocols.atLimit;
}
