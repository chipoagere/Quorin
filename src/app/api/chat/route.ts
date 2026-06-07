import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { complete, llmConfigured } from "@/lib/llm/client";
import { buildChatContext, CHAT_SYSTEM } from "@/lib/chat";

export const dynamic = "force-dynamic";

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  if (!llmConfigured()) {
    return NextResponse.json(
      { reply: "The AI assistant is not configured on this instance. Ask an admin to set an LLM provider (ANTHROPIC_API_KEY or LLM_BASE_URL)." },
      { status: 200 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as { messages?: Msg[] };
  const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser?.content?.trim()) {
    return NextResponse.json({ error: "EMPTY_MESSAGE" }, { status: 400 });
  }

  const context = await buildChatContext(user);
  const transcript = messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  try {
    const reply = await complete({
      system: CHAT_SYSTEM(context),
      user: `Conversation so far:\n${transcript}\n\nAnswer the user's latest message.`,
      maxTokens: 700,
    });
    return NextResponse.json({ reply: reply.trim() || "I couldn't generate a response. Try rephrasing." });
  } catch (err) {
    console.error("[api/chat] failed", err);
    return NextResponse.json(
      { reply: "The assistant is busy right now (the model may be rate-limited). Try again in a moment." },
      { status: 200 },
    );
  }
}
