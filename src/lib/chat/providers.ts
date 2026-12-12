/**
 * The AI services behind the chat, tried in order. If one is missing its key, refuses
 * (out of free quota, down, bad request) or doesn't start answering in time, the next
 * one gets the same request. Visitors never see which one answered.
 *
 * All three speak the OpenAI chat format, so one small client covers them.
 *
 * Env vars:
 *   CHAT_PROVIDERS      order to try, default "groq,gemini,openrouter"
 *   GROQ_API_KEY        console.groq.com
 *   GEMINI_API_KEY      aistudio.google.com
 *   OPENROUTER_API_KEY  openrouter.ai
 *   GROQ_MODEL / GEMINI_MODEL / OPENROUTER_MODEL  optional, to change a model without a code change
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Provider {
  id: string;
  url: string;
  key: string | undefined;
  model: string;
  /** Extra request fields only this service understands. */
  extra?: Record<string, unknown>;
  headers?: Record<string, string>;
}

/** Upper limit on reply length, in tokens. Keeps replies short and the free quota lasting. */
const MAX_TOKENS = 600;

/** If no text has arrived by then, give up on this service and try the next one. */
const FIRST_TEXT_MS = 12_000;

/** A whole reply never takes longer than this. */
const TOTAL_MS = 25_000;

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://del-portfolio-two.vercel.app";

const KNOWN: Record<string, () => Provider> = {
  groq: () => ({
    id: "groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    key: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
    // gpt-oss thinks before it answers. Keep that short and out of the reply.
    extra: { temperature: 0.4, reasoning_effort: "low", include_reasoning: false },
  }),
  gemini: () => ({
    id: "gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    key: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  }),
  openrouter: () => ({
    id: "openrouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    key: process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_MODEL || "openrouter/free",
    // Only route to hosts whose policy says they don't keep or train on prompts.
    extra: { provider: { data_collection: "deny" }, reasoning: { exclude: true } },
    headers: { "HTTP-Referer": SITE, "X-Title": "Randel Serafica portfolio" },
  }),
};

/** The services to try, in order, from CHAT_PROVIDERS. Unknown names are ignored. */
export function configuredProviders(): Provider[] {
  const order = (process.env.CHAT_PROVIDERS || "groq,gemini,openrouter").split(",").map((s) => s.trim().toLowerCase());
  return order.flatMap((id) => (KNOWN[id] ? [KNOWN[id]()] : []));
}

/** Reads an OpenAI-style event stream and yields the reply's text pieces. */
async function* readStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      buf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        let event: { error?: unknown; choices?: { delta?: { content?: unknown } }[] };
        try {
          event = JSON.parse(data);
        } catch {
          continue;
        }
        if (event.error) throw new Error("stream error");
        const text = event.choices?.[0]?.delta?.content;
        if (typeof text === "string" && text) yield text;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export interface Reply {
  /** Which service answered. For the private logs only, never shown to visitors. */
  provider: string;
  /** The reply's text, piece by piece. */
  text: AsyncGenerator<string>;
  /** Stops the reply early (the visitor left). */
  stop: () => void;
}

/**
 * Asks each service in turn until one starts answering. Returns null when none can:
 * no keys, all out of free quota, or all failing. Then the chat says it's resting.
 *
 * Switching only happens before the first word. Once a reply has started, a
 * mid-reply failure just ends it, so a visitor never sees two answers glued together.
 */
export async function streamReply(
  messages: ChatMessage[],
  signal?: AbortSignal,
  providers: Provider[] = configuredProviders(),
): Promise<Reply | null> {
  for (const p of providers) {
    if (!p.key) continue;
    if (signal?.aborted) return null;

    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const firstTimer = setTimeout(() => ctrl.abort(), FIRST_TEXT_MS);
    const totalTimer = setTimeout(() => ctrl.abort(), TOTAL_MS);
    const cleanup = () => {
      clearTimeout(firstTimer);
      clearTimeout(totalTimer);
      signal?.removeEventListener("abort", onAbort);
    };

    try {
      const res = await fetch(p.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json", ...p.headers },
        body: JSON.stringify({ model: p.model, messages, stream: true, max_tokens: MAX_TOKENS, ...p.extra }),
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok || !res.body) {
        // Status only: never the visitor's text.
        console.warn(`[chat] ${p.id} refused: ${res.status}`);
        res.body?.cancel().catch(() => {});
        cleanup();
        continue;
      }

      const pieces = readStream(res.body);
      const first = await pieces.next();
      clearTimeout(firstTimer);
      if (first.done) {
        console.warn(`[chat] ${p.id} sent an empty reply`);
        cleanup();
        continue;
      }

      const text = (async function* () {
        try {
          yield first.value;
          yield* pieces;
        } catch {
          // A failure mid-reply ends the reply where it is.
        } finally {
          cleanup();
        }
      })();
      return { provider: p.id, text, stop: () => ctrl.abort() };
    } catch (err) {
      cleanup();
      if (signal?.aborted) return null;
      console.warn(`[chat] ${p.id} failed: ${err instanceof Error ? err.name : "error"}`);
    }
  }
  return null;
}
