/**
 * The public visitor counter, stored in Upstash Redis over its REST API (no extra package).
 *
 * Privacy: visitors are counted in a HyperLogLog, which keeps only a fixed-size
 * statistical summary. No IP address, hash or identifier can be read back out of it.
 * The only other key is a per-day spam guard keyed by a salted hash, which expires
 * after a day.
 *
 * Env vars: see lib/redis.ts. Without them the counter quietly does nothing and the footer shows no number.
 */

import { createHash } from "node:crypto";
import { pipeline, redisConfigured, redisSalt } from "@/lib/redis";

export const visitorsConfigured = redisConfigured;

/** One key for the whole count. Renaming it starts the count again from zero. */
const KEY = "portfolio:visitors";

/** Salted, so the stored spam-guard keys can't be matched back to an address. */
function fingerprint(ip: string, userAgent: string) {
  return createHash("sha256").update(`${redisSalt}|${ip}|${userAgent}`).digest("hex").slice(0, 32);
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
