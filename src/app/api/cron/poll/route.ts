import { NextResponse } from "next/server";
import { pollAllDue } from "@/lib/integrations/poll";

// Polls every due integration. Intended for an external scheduler (cron / Vercel
// Cron / GitHub Actions). Guard with CRON_SECRET if set; in dev it's open.
//   POST /api/cron/poll   Header: x-cron-secret: <CRON_SECRET>
export async function POST(req: Request) {
  const expected = process.env.CRON_SECRET;
  if (expected && req.headers.get("x-cron-secret") !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await pollAllDue();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/poll] failed", err);
    return NextResponse.json({ error: "Poll failed" }, { status: 500 });
  }
}
