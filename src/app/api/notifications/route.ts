import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Recent notifications + unread count for the current user (admins also see
// org-wide alerts addressed to admins).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const where = { orgId: user.orgId, userId: user.id };
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.notification.count({ where: { ...where, read: false } }),
  ]);

  return NextResponse.json({
    unread,
    items: items.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      status: n.status,
      severity: n.severity,
      read: n.read,
      createdAt: n.createdAt,
    })),
  });
}
