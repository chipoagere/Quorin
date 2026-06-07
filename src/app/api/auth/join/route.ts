import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  password: z.string().min(8),
});

// Accepts an invite: validates the code, creates the member user in the invite's
// org, marks the invite used, and signs the new user in.
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { code, name, password } = parsed.data;

  const invite = await prisma.invite.findUnique({ where: { code } });
  if (!invite) return NextResponse.json({ error: "Invite not found" }, { status: 404 });
  if (invite.acceptedAt) return NextResponse.json({ error: "This invite has already been used" }, { status: 409 });
  if (invite.expiresAt < new Date()) return NextResponse.json({ error: "This invite has expired" }, { status: 410 });

  const existing = await prisma.user.findUnique({ where: { email: invite.email } });
  if (existing) return NextResponse.json({ error: "This email already has an account" }, { status: 409 });

  const user = await prisma.user.create({
    data: {
      email: invite.email,
      name,
      passwordHash: await hashPassword(password),
      role: invite.role,
      orgId: invite.orgId,
    },
  });

  await prisma.invite.update({
    where: { id: invite.id },
    data: { acceptedAt: new Date(), acceptedById: user.id },
  });

  await createSession({ userId: user.id, orgId: user.orgId, role: user.role });
  await audit({ orgId: invite.orgId, actorId: user.id, category: "auth", event: "invite.accepted", detail: { email: invite.email } });

  return NextResponse.json({ ok: true });
}
