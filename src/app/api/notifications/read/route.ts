import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Marks notifications read. Body { ids?: string[] } — omit to mark all read.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { ids?: string[] };
  await prisma.notification.updateMany({
    where: {
      orgId: user.orgId,
      userId: user.id,
      ...(Array.isArray(body.ids) && body.ids.length ? { id: { in: body.ids } } : {}),
    },
    data: { read: true },
  });
  return NextResponse.json({ ok: true });
}
