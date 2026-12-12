/**
 * What the chat keeps in Upstash Redis: its limits, its conversations and its off switch.
 *
 *   chat:v:<visitor>:<hour>   messages from one visitor this hour (expires after the hour)
 *   chat:day:<date>           messages from everyone today, Manila time (expires after 2 days)
 *   chat:log:<conversation>   the conversation, one JSON line per message (expires after 30 days)
 *   chat:conversations        conversation ids by last activity, for browsing the logs
 *   chat:paused               set it to anything in the Upstash console to switch the chat off
 *                             at once, with no redeploy. Delete it to switch the chat back on.
 *
 * Privacy: no IP address is stored. A visitor is a salted hash that only lives for an hour.
 *
 * Without Redis the live site refuses to chat, because these caps are what keep the
 * free quota (and any bill) in check. Locally, an in-memory stand-in is used instead.
 */

import { createHash } from "node:crypto";
import { rateLimit } from "@/lib/rateLimit";
import { pipeline, redisConfigured, redisSalt } from "@/lib/redis";
import type { ChatMessage } from "./providers";

export const CHAT_LIMITS = {
  /** Messages one visitor can send per hour. */
  perVisitorPerHour: 20,
  /** Messages the whole site answers per day. The worst-case bill. */
  perDay: 300,
  /** From this many messages in an hour on, a visitor must pass the captcha. */
  captchaAfter: 3,
  /** Earlier messages sent to the AI with each question (5 questions and 5 replies). */
  keepMessages: 10,
  logDays: 30,
} as const;

const onVercel = Boolean(process.env.VERCEL_ENV);

/** False on the live site when Redis isn't set up: the chat then stays off. */
export const storeReady = redisConfigured || !onVercel;

const HOUR = 3600;
const DAY = 86400;

/** Manila date and hour, e.g. "2026-12-12" and "2026-12-12T09". The daily cap resets at midnight Manila time. */
function manilaNow() {
  const iso = new Date(Date.now() + 8 * HOUR * 1000).toISOString();
  return { date: iso.slice(0, 10), hour: iso.slice(0, 13) };
}

export function visitorId(ip: string): string {
  return createHash("sha256").update(`chat|${redisSalt}|${ip}`).digest("hex").slice(0, 24);
}

// ─── Local stand-in (dev only) ────────────────────────────────────────────────

const mem = globalThis as typeof globalThis & { __chatLogs?: Map<string, ChatMessage[]> };
const memLogs = (mem.__chatLogs ??= new Map());

// ─── Off switch ───────────────────────────────────────────────────────────────

export async function isPaused(): Promise<boolean> {
  if (!redisConfigured) return false;
  const out = await pipeline([["EXISTS", "chat:paused"]]);
  // If Redis can't be reached, fail closed: the limits can't be checked either.
  return out === null || Number(out[0]) === 1;
}

// ─── Limits ───────────────────────────────────────────────────────────────────

/** Counts a message for this visitor. Returns their count this hour, or null if it couldn't be counted. */
export async function countVisitor(visitor: string): Promise<number | null> {
  if (!redisConfigured) {
    const r = rateLimit({ key: `chat:v:${visitor}`, limit: 1_000, windowMs: HOUR * 1000 });
    return 1_000 - r.remaining;
  }
  const key = `chat:v:${visitor}:${manilaNow().hour}`;
  const out = await pipeline([
    ["INCR", key],
    ["EXPIRE", key, HOUR + 60],
  ]);
  return out ? Number(out[0]) : null;
}

/** Counts a message against the daily cap. False when the cap is reached (or Redis can't be reached). */
export async function countDay(): Promise<boolean> {
  if (!redisConfigured) {
    return rateLimit({ key: "chat:day", limit: CHAT_LIMITS.perDay, windowMs: DAY * 1000 }).allowed;
  }
  const key = `chat:day:${manilaNow().date}`;
  const out = await pipeline([
    ["INCR", key],
    ["EXPIRE", key, 2 * DAY],
  ]);
  return out !== null && Number(out[0]) <= CHAT_LIMITS.perDay;
}

// ─── Conversations ────────────────────────────────────────────────────────────

/**
 * The conversation so far, from our own log. The browser only ever sends the new
 * question, so nobody can slip in a fake earlier reply ("as you said before…").
 */
export async function loadHistory(conversation: string): Promise<ChatMessage[]> {
  const n = CHAT_LIMITS.keepMessages;
  if (!redisConfigured) return (memLogs.get(conversation) ?? []).slice(-n);

  const out = await pipeline([["LRANGE", `chat:log:${conversation}`, -n, -1]]);
  const rows = Array.isArray(out?.[0]) ? (out[0] as string[]) : [];
  return rows.flatMap((row) => {
    try {
      const m = JSON.parse(row) as { r?: string; c?: string };
      return (m.r === "user" || m.r === "assistant") && typeof m.c === "string" ? [{ role: m.r, content: m.c }] : [];
    } catch {
      return [];
    }
  });
}

/** Saves a question and its reply. `provider` is kept for Randel's own debugging only. */
export async function saveExchange(conversation: string, question: string, reply: string, provider: string) {
  if (!redisConfigured) {
    const log = memLogs.get(conversation) ?? [];
    log.push({ role: "user", content: question }, { role: "assistant", content: reply });
    memLogs.set(conversation, log);
    return;
  }
  const t = Date.now();
  const key = `chat:log:${conversation}`;
  const keep = CHAT_LIMITS.logDays * DAY;
  await pipeline([
    ["RPUSH", key, JSON.stringify({ r: "user", c: question, t }), JSON.stringify({ r: "assistant", c: reply, t, p: provider })],
    ["EXPIRE", key, keep],
    ["ZADD", "chat:conversations", t, conversation],
    ["ZREMRANGEBYSCORE", "chat:conversations", 0, t - keep * 1000],
  ]);
}
