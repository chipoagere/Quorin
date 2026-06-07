import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { issueReport } from "@/lib/reports/issue";

const schema = z.object({
  from: z.string().optional().nullable(),
  to: z.string().optional().nullable(),
  user: z.string().optional().nullable(),
  type: z.string().optional().nullable(),
  meaning: z.string().min(1),
  password: z.string().min(1),
});

// Issues + signs a report (admin only, re-authenticated).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const result = await issueReport({
    user: { id: user.id, name: user.name, orgId: user.orgId, role: user.role, passwordHash: user.passwordHash },
    from: parsed.data.from,
    to: parsed.data.to,
    userId: parsed.data.user,
    type: parsed.data.type,
    meaning: parsed.data.meaning,
    password: parsed.data.password,
  });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
