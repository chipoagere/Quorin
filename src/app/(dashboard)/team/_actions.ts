"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sendEmail, inviteEmailHtml } from "@/lib/email";
import type { Role } from "@prisma/client";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

async function joinBaseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host") ?? "localhost:4000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export type InviteState = { ok: boolean; message: string; link?: string } | null;

// Creates a single-use, 7-day invite for a new member and emails it (falling back
// to a copyable link the admin can share manually).
export async function createInvite(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const admin = await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = (String(formData.get("role") ?? "MEMBER") === "ADMIN" ? "ADMIN" : "MEMBER") as Role;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Enter a valid email address." };
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { ok: false, message: "That email already has an account." };

  const invite = await prisma.invite.create({
    data: {
      orgId: admin.orgId,
      email,
      role,
      invitedById: admin.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const link = `${await joinBaseUrl()}/join/${invite.code}`;
  const org = await prisma.organization.findUnique({ where: { id: admin.orgId } });
  const result = await sendEmail({
    to: email,
    subject: `You're invited to ${org?.name ?? "Quorin"}`,
    html: inviteEmailHtml(org?.name ?? "Quorin", link),
  });

  await audit({
    orgId: admin.orgId,
    actorId: admin.id,
    category: "auth",
    event: "invite.created",
    detail: { email, role, emailed: result.sent },
  });
  revalidatePath("/team");

  return {
    ok: true,
    message: result.sent ? `Invite emailed to ${email}.` : `Invite created — copy the link to share (email not configured).`,
    link,
  };
}

export async function revokeInvite(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("inviteId"));
  await prisma.invite.deleteMany({ where: { id, orgId: admin.orgId, acceptedAt: null } });
  await audit({ orgId: admin.orgId, actorId: admin.id, category: "auth", event: "invite.revoked", detail: { inviteId: id } });
  revalidatePath("/team");
}

export async function removeMember(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  if (userId === admin.id) throw new Error("You can't remove yourself.");

  const target = await prisma.user.findFirst({ where: { id: userId, orgId: admin.orgId } });
  if (!target) throw new Error("Member not found.");
  if (target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { orgId: admin.orgId, role: "ADMIN" } });
    if (adminCount <= 1) throw new Error("Can't remove the last admin.");
  }

  // Their integrations are kept (ownerId set null via schema) so the admin retains
  // visibility; the user record and sessions go away.
  await prisma.user.delete({ where: { id: userId } });
  await audit({ orgId: admin.orgId, actorId: admin.id, category: "auth", event: "member.removed", detail: { userId, email: target.email } });
  revalidatePath("/team");
}
