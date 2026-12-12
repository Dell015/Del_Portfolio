/**
 * Cloudflare Turnstile, the "are you human" check. The chat asks for it once a visitor
 * has sent a few messages in an hour (CHAT_LIMITS.captchaAfter).
 *
 * Env vars: TURNSTILE_SECRET_KEY (server) and NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser).
 * Without the secret the check is skipped and the other limits still apply.
 */

const SECRET = process.env.TURNSTILE_SECRET_KEY;

export const captchaConfigured = Boolean(SECRET);

export async function verifyCaptcha(token: unknown, ip: string): Promise<boolean> {
  if (!SECRET) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: SECRET, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const out = (await res.json()) as { success?: boolean };
    return out.success === true;
  } catch {
    return false;
  }
}
