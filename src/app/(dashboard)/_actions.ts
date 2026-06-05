"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { canAddIntegration } from "@/lib/billing";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

// Connect ANY software. Provider can be any identifier; unknown providers use the
// generic webhook adapter. Gated by the plan's integration cap.
export async function createIntegration(formData: FormData) {
  const user = await requireAdmin();
  const provider = (String(formData.get("provider") || "generic").trim() || "generic").toLowerCase();
  const name = String(formData.get("name") || "").trim() || `${provider} connection`;

  if (!(await canAddIntegration(user.orgId))) {
    throw new Error("Plan integration limit reached. Upgrade your plan to connect more software.");
  }

  const integration = await prisma.integration.create({
    data: { orgId: user.orgId, provider, name },
  });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "integration",
    event: "integration.connected",
    detail: { integrationId: integration.id, provider },
  });
  revalidatePath("/integrations");
  revalidatePath("/dashboard");
}

export async function deleteIntegration(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("integrationId"));
  await prisma.integration.deleteMany({ where: { id, orgId: user.orgId } });
  await audit({ orgId: user.orgId, actorId: user.id, category: "integration", event: "integration.disconnected", detail: { integrationId: id } });
  revalidatePath("/integrations");
  revalidatePath("/dashboard");
}

// Links the current user's identity in a connected software so their actions are
// attributed to them ("add your account to your dashboard").
export async function linkAccount(formData: FormData) {
  const user = await requireUser();
  const integrationId = String(formData.get("integrationId"));
  const externalUserId = String(formData.get("externalUserId") || "").trim();
  if (!externalUserId) return;

  const integration = await prisma.integration.findFirst({
    where: { id: integrationId, orgId: user.orgId },
  });
  if (!integration) throw new Error("Integration not found");

  await prisma.integrationAccount.upsert({
    where: { integrationId_externalUserId: { integrationId, externalUserId } },
    update: { userId: user.id },
    create: { integrationId, externalUserId, userId: user.id },
  });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "integration",
    event: "account.linked",
    detail: { integrationId, externalUserId },
  });
  revalidatePath("/integrations");
}
