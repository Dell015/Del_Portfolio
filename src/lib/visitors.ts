/**
 * The public visitor counter, stored in Upstash Redis over its REST API (no extra package).
 *
 * Privacy: visitors are counted in a HyperLogLog, which keeps only a fixed-size
 * statistical summary. No IP address, hash or identifier can be read back out of it.
 * The only other key is a per-day spam guard keyed by a salted hash, which expires
 * after a day.
 *
 * Env vars, from either setup:
 *   - Vercel dashboard → Storage → Upstash Redis: KV_REST_API_URL + KV_REST_API_TOKEN
 *   - Upstash directly: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 * Without them the counter quietly does nothing and the footer shows no number.
 */

import { createHash } from "node:crypto";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const visitorsConfigured = Boolean(URL_ && TOKEN);

/** One key for the whole count. Renaming it starts the count again from zero. */
const KEY = "portfolio:visitors";

/** Runs several Redis commands in one request. Returns null if Redis isn't set up or fails. */
async function pipeline(commands: (string | number)[][]): Promise<unknown[] | null> {
  if (!URL_ || !TOKEN) return null;
  try {
    const res = await fetch(`${URL_}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    return out.map((r) => (r.error ? null : r.result));
  } catch {
    return null;
  }
}

/** Salted, so the stored spam-guard keys can't be matched back to an address. */
function fingerprint(ip: string, userAgent: string) {
  const salt = TOKEN ?? "";
  return createHash("sha256").update(`${salt}|${ip}|${userAgent}`).digest("hex").slice(0, 32);
}

/**
 * One address can add at most this many new "visitors" a day. Normal people never
 * get close; someone looping requests with fake browser names stops counting after it.
 */
const MAX_NEW_PER_IP_PER_DAY = 5;

/**
 * Counts a visit. Returns the total and whether this visitor was new (then the total is
 * their visitor number), or null when it couldn't be counted (not set up, error).
 */
export async function recordVisit(ip: string, userAgent: string): Promise<{ total: number; isNew: boolean } | null> {
  const ipKey = `portfolio:guard:${fingerprint(ip, "")}`;
  const guard = await pipeline([
    ["INCR", ipKey],
    ["EXPIRE", ipKey, 86400],
  ]);
  if (!guard) return null;
  if (Number(guard[0]) > MAX_NEW_PER_IP_PER_DAY) {
    const total = await getVisitorCount();
    return total === null ? null : { total, isNew: false };
  }
  const out = await pipeline([
    ["PFADD", KEY, fingerprint(ip, userAgent)],
    ["PFCOUNT", KEY],
  ]);
  // PFADD answers 1 when the count moved, which is (almost always) a new visitor.
  return out ? { total: Number(out[1]), isNew: Number(out[0]) === 1 } : null;
}

/** The current total of unique visitors, or null if it can't be read. */
export async function getVisitorCount(): Promise<number | null> {
  const out = await pipeline([["PFCOUNT", KEY]]);
  return out ? Number(out[0]) : null;
}
