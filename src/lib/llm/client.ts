import Anthropic from "@anthropic-ai/sdk";

// Provider-agnostic LLM layer. Resolution order:
//   1. LLM_BASE_URL set  -> OpenAI-compatible (OpenRouter / Groq / Ollama / etc.)
//   2. ANTHROPIC_API_KEY -> Anthropic (supports live web search)
//   3. otherwise         -> not configured (AI features degrade gracefully)
//
// Configure a free backend in .env, e.g. OpenRouter:
//   LLM_BASE_URL=https://openrouter.ai/api/v1
//   LLM_MODEL=meta-llama/llama-3.3-70b-instruct:free
//   LLM_API_KEY=<your free key>

export type LlmProvider = "openai" | "anthropic" | null;

// Local servers (Ollama, LM Studio) don't need a key; hosted ones do.
function openAiUsable(): boolean {
  if (!process.env.LLM_BASE_URL) return false;
  if (process.env.LLM_API_KEY) return true;
  return /localhost|127\.0\.0\.1/.test(process.env.LLM_BASE_URL);
}

export function resolveProvider(): LlmProvider {
  if (openAiUsable()) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

export function llmConfigured(): boolean {
  return resolveProvider() !== null;
}

// Only the Anthropic provider has a built-in web search tool.
export function supportsWebSearch(): boolean {
  return resolveProvider() === "anthropic";
}

export type CompleteOptions = {
  system: string;
  user: string;
  maxTokens?: number;
  webSearch?: boolean; // honored only when the provider supports it
};

export class LlmNotConfiguredError extends Error {
  constructor() {
    super("No LLM provider configured. Set LLM_BASE_URL (+ LLM_API_KEY, LLM_MODEL) or ANTHROPIC_API_KEY.");
    this.name = "LlmNotConfiguredError";
  }
}

// Returns the model's text output for a single-turn system+user prompt.
export async function complete(opts: CompleteOptions): Promise<string> {
  const provider = resolveProvider();
  if (provider === "openai") return completeOpenAI(opts);
  if (provider === "anthropic") return completeAnthropic(opts);
  throw new LlmNotConfiguredError();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function completeOpenAI({ system, user, maxTokens = 1024 }: CompleteOptions): Promise<string> {
  const baseUrl = process.env.LLM_BASE_URL!.replace(/\/$/, "");
  const apiKey = process.env.LLM_API_KEY || "not-needed"; // local servers (Ollama) ignore this

  // LLM_MODEL may be a comma-separated fallback chain. OpenRouter routes to the
  // first available model in `models`, which makes flaky free tiers usable.
  const models = (process.env.LLM_MODEL || "meta-llama/llama-3.3-70b-instruct:free")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  // OpenRouter allows at most 3 models in the fallback array.
  const chain = models.slice(0, 3);
  const body = JSON.stringify({
    model: chain[0],
    ...(chain.length > 1 ? { models: chain } : {}),
    max_tokens: maxTokens,
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  // Retry transient capacity errors (429/502/503) with backoff before giving up.
  const RETRYABLE = new Set([429, 502, 503]);
  let lastDetail = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await sleep(1200 * attempt);
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Recommended (optional) attribution headers for OpenRouter.
        "HTTP-Referer": process.env.LLM_SITE_URL || "https://quorin.app",
        "X-Title": "Quorin",
      },
      body,
    });

    if (res.ok) {
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return data.choices?.[0]?.message?.content ?? "";
    }

    lastDetail = (await res.text().catch(() => "")).slice(0, 300);
    if (!RETRYABLE.has(res.status)) {
      throw new Error(`LLM request failed (${res.status}): ${lastDetail}`);
    }
  }

  throw new Error(
    `LLM busy: all free models are rate-limited right now. Try again in a moment, or add credits/another key. (${lastDetail})`,
  );
}

async function completeAnthropic({ system, user, maxTokens = 1024, webSearch }: CompleteOptions): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

  const response = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    ...(webSearch ? { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }] } : {}),
    messages: [{ role: "user", content: user }],
  });

  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

// Pulls the first JSON object out of a model response (handles ```json fences).
export function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) return "{}";
  return candidate.slice(start, end + 1);
}
