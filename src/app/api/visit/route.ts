/**
 * /api/visit: the public visitor counter.
 *
 *   GET  → { total }  The number for the footer. Cached at the edge for a minute, so
 *                     the footer never hits the database more than about once a minute.
 *   POST → { total, isNew }  Counts this visitor (once per browser tab session, see
 *                     components/visitors/VisitCounter.tsx). `isNew`: this was their first
 *                     visit, so `total` is their visitor number.
 *
 * Defences against inflating the number, since anyone can call this:
 *   1. Only the live site counts: previews and local dev never write.
 *   2. Same-site only: requests from other websites are refused.
 *   3. Obvious bots, crawlers and scripts (by their browser name) are ignored.
 *   4. Each visitor counts once, ever (HyperLogLog), so reloading does nothing.
 *   5. One IP address can add at most a few new visitors a day (lib/visitors.ts).
 *   6. A short in-memory rate limit per IP, before anything reaches the database.
 */

import type { NextRequest } from "next/server";
import { getClientIp, rateLimit } from "@/lib/rateLimit";
import { getVisitorCount, recordVisit, visitorsConfigured } from "@/lib/visitors";

export const runtime = "nodejs";

const BOT_RE = /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|httpclient|axios|node-fetch|headless|phantom|lighthouse|pagespeed|monitor|scan/i;

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });

export async function GET() {
  if (!visitorsConfigured) return json({ total: null });
  const total = await getVisitorCount();
  return json(
    { total },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}

export async function POST(req: NextRequest) {
  // 1. Only the production site counts.
  if (!visitorsConfigured || process.env.VERCEL_ENV !== "production") return json({ total: null });

  // 2. Same site only. Browsers always send this header on fetch; other sites get "cross-site".
  const site = req.headers.get("sec-fetch-site");
  if (site !== "same-origin") return json({ total: null }, { status: 403 });

  // 3. Bots and scripts.
  const ua = req.headers.get("user-agent") ?? "";
  if (ua.length < 20 || BOT_RE.test(ua)) return json({ total: null });

  // 6. A quick per-IP limit before touching the database.
  const ip = getClientIp(req.headers);
  const limit = rateLimit({ key: `visit:ip:${ip}`, limit: 10, windowMs: 60_000 });
  if (!limit.allowed) return json({ total: null }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });

  // 4 and 5 happen inside recordVisit.
  const result = await recordVisit(ip, ua);
  return json(result ?? { total: null }, { headers: { "Cache-Control": "no-store" } });
}
