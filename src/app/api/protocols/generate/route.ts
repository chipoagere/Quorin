import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { findProtocol } from "@/lib/protocols/ai";

const schema = z.object({ query: z.string().min(2) });

// AI protocol finder: researches a named protocol online and returns a draft
// rule set for review. Does not persist anything.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a protocol name to search." }, { status: 400 });

  const result = await findProtocol(parsed.data.query);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });
  return NextResponse.json({ draft: result.draft });
}
