import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { reevaluateOrg } from "@/lib/compliance/reevaluate";
import { audit } from "@/lib/audit";

// Re-scores all of the org's stored actions against current active protocols
// (admin only). Backfills historical data after protocols change.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const summary = await reevaluateOrg(user.orgId);
  await audit({
    orgId: user.orgId,
    actorId: user.id,
    category: "compliance",
    event: "compliance.reevaluated",
    detail: summary,
  });
  return NextResponse.json({ ok: true, ...summary });
}
