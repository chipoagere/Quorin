import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  orgName: z.string().min(2),
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

// Registers a new lab (organization) and its first ADMIN user.
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }
  const { orgName, name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const org = await prisma.organization.create({ data: { name: orgName } });
  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
      orgId: org.id,
    },
  });

  await createSession({ userId: user.id, orgId: org.id, role: user.role });
  await audit({ orgId: org.id, actorId: user.id, category: "auth", event: "org.registered", detail: { email } });

  return NextResponse.json({ ok: true });
}
