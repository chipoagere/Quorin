import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { canAddProtocol } from "@/lib/billing";

const patchSchema = z.object({ status: z.enum(["ACTIVE", "DRAFT"]) });

async function ownedProtocol(orgId: string, id: string) {
  return prisma.protocol.findFirst({ where: { id, orgId } });
}

// Activate / deactivate a protocol. Activating counts against the plan cap.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const { id } = await params;
  const protocol = await ownedProtocol(user.orgId, id);
  if (!protocol) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  if (parsed.data.status === "ACTIVE" && protocol.status !== "ACTIVE" && !(await canAddProtocol(user.orgId))) {
    return NextResponse.json(
      { error: "Plan protocol limit reached. Upgrade to activate more.", code: "LIMIT" },
      { status: 402 },
    );
  }

  await prisma.protocol.update({ where: { id }, data: { status: parsed.data.status } });
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "protocol",
    event: parsed.data.status === "ACTIVE" ? "protocol.activated" : "protocol.deactivated",
    detail: { protocolId: id },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const { id } = await params;
  const protocol = await ownedProtocol(user.orgId, id);
  if (!protocol) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.protocol.delete({ where: { id } });
  await audit({ orgId: user.orgId, actorId: user.id, category: "protocol", event: "protocol.deleted", detail: { protocolId: id } });
  return NextResponse.json({ ok: true });
}
