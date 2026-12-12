/**
 * POST /api/chat: "Randel's AI", the portfolio chat.
 *
 * Request:  { conversation: "<uuid>", message: "<question>", captcha?: "<turnstile token>" }
 * Reply:    the answer as plain text, streamed as it's written.
 * Errors:   JSON { error: code, message } with the words to show (lib/chat/copy.ts).
 *
 * Checks, in order, cheapest first:
 *   1. Off switch: CHAT_ENABLED must be "true" (takes a redeploy), and the chat:paused
 *      key must not exist in Redis (instant, see lib/chat/store.ts).
 *   2. Same site only, and no obvious bots or scripts.
 *   3. One question of up to 500 characters.
 *   4. 20 messages per visitor per hour.
 *   5. The captcha, from the 4th message in an hour.
 *   6. 300 messages a day for the whole site.
 *   7. The AI services in turn (lib/chat/providers.ts). None free → "resting".
 *
 * The browser sends only the new question. Earlier messages come from our own log, so
 * a visitor can't plant a fake earlier reply. Logs keep no IP and expire after 30 days.
 */

import type { NextRequest } from "next/server";
import { captchaConfigured, verifyCaptcha } from "@/lib/chat/captcha";
import { CHAT_ERRORS, CHAT_MAX_INPUT, type ChatErrorCode } from "@/lib/chat/copy";
import { systemPrompt } from "@/lib/chat/persona";
import { streamReply } from "@/lib/chat/providers";
import { CHAT_LIMITS, countDay, countVisitor, isPaused, loadHistory, saveExchange, storeReady, visitorId } from "@/lib/chat/store";
import { getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const BOT_RE = /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|httpclient|axios|node-fetch|headless|phantom|lighthouse|pagespeed|monitor|scan/i;

/** The request is tiny. Anything bigger isn't from the chat window. */
const MAX_BODY_CHARS = 4096;

const CONVERSATION_RE = /^[a-zA-Z0-9-]{16,64}$/;

const onVercel = Boolean(process.env.VERCEL_ENV);

function fail(error: ChatErrorCode, status: number, headers?: Record<string, string>) {
  return Response.json(
    { error, message: CHAT_ERRORS[error] },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

export async function POST(req: NextRequest) {
  // 1. Off switch (env part).
  if (process.env.CHAT_ENABLED !== "true" || !storeReady) return fail("off", 503);

  // 2. Same site only. Browsers send this header on every fetch. Locally a missing
  //    header is allowed, so the route can be tested with curl.
  const site = req.headers.get("sec-fetch-site");
  if (site !== "same-origin" && (onVercel || site !== null)) return fail("forbidden", 403);
  const ua = req.headers.get("user-agent") ?? "";
  if (onVercel && (ua.length < 20 || BOT_RE.test(ua))) return fail("forbidden", 403);

  // 3. One short question.
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return fail("invalid", 413);
  let body: { conversation?: unknown; message?: unknown; captcha?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("invalid", 400);
  }
  const conversation = typeof body.conversation === "string" ? body.conversation : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!CONVERSATION_RE.test(conversation) || !message || message.length > CHAT_MAX_INPUT) return fail("invalid", 400);

  // 1. Off switch (instant part).
  if (await isPaused()) return fail("off", 503);

  // 4. Per-visitor limit.
  const ip = getClientIp(req.headers);
  const count = await countVisitor(visitorId(ip));
  if (count === null) return fail("resting", 503);
  if (count > CHAT_LIMITS.perVisitorPerHour) return fail("slow-down", 429, { "Retry-After": "3600" });

  // 5. Captcha after the first few messages.
  if (captchaConfigured && count > CHAT_LIMITS.captchaAfter && !(await verifyCaptcha(body.captcha, ip))) {
    return fail("captcha", 403);
  }

  // 6. Site-wide daily cap.
  if (!(await countDay())) return fail("resting", 503);

  // 7. Ask the AI.
  const history = await loadHistory(conversation);
  const reply = await streamReply(
    [{ role: "system", content: systemPrompt() }, ...history, { role: "user", content: message }],
    req.signal,
  );
  if (!reply) return fail("resting", 503);

  const encoder = new TextEncoder();
  let full = "";
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await reply.text.next();
      if (next.done) {
        if (full.trim()) await saveExchange(conversation, message, full, reply.provider);
        controller.close();
        return;
      }
      full += next.value;
      controller.enqueue(encoder.encode(next.value));
    },
    cancel() {
      reply.stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
