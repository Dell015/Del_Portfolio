/**
 * Upstash Redis over its REST API (no extra package). Shared by the visitor counter
 * and the chat.
 *
 * Env vars, from either setup:
 *   - Vercel dashboard → Storage → Upstash Redis: KV_REST_API_URL + KV_REST_API_TOKEN
 *   - Upstash directly: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 */

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const redisConfigured = Boolean(URL_ && TOKEN);

/** A secret that's already in the env. Salts hashes so stored keys can't be matched back to an IP. */
export const redisSalt = TOKEN ?? "";

/** Runs several Redis commands in one request. Returns null if Redis isn't set up or fails. */
export async function pipeline(commands: (string | number)[][]): Promise<unknown[] | null> {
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
