/**
 * Checks that each key the chat uses actually works, without printing any key.
 *
 *   node --env-file=.env.local scripts/check-chat-keys.mjs
 *
 * Sends each AI service one tiny question, asks Cloudflare whether the Turnstile
 * secret is real, and pings Upstash. Prints OK or the reason for each.
 * The URLs and default models match src/lib/chat/providers.ts: keep them in step.
 */

const env = process.env;

const AI = [
  {
    name: "Groq",
    key: env.GROQ_API_KEY,
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: env.GROQ_MODEL || "openai/gpt-oss-20b",
    extra: { reasoning_effort: "low", include_reasoning: false },
  },
  {
    name: "Gemini",
    key: env.GEMINI_API_KEY,
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  },
  {
    name: "OpenRouter",
    key: env.OPENROUTER_API_KEY,
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: env.OPENROUTER_MODEL || "openrouter/free",
    extra: { provider: { data_collection: "deny" }, reasoning: { exclude: true } },
  },
];

const pad = (s) => s.padEnd(12);

/** The service's own error message, without anything that could echo a key. */
async function reason(res) {
  try {
    const j = await res.json();
    const msg = j?.error?.message ?? j?.error ?? j?.message ?? "";
    return String(typeof msg === "string" ? msg : JSON.stringify(msg)).slice(0, 160);
  } catch {
    return "";
  }
}

for (const p of AI) {
  if (!p.key) {
    console.log(`${pad(p.name)} -  no key in .env.local`);
    continue;
  }
  const t = Date.now();
  try {
    const res = await fetch(p.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: p.model,
        messages: [{ role: "user", content: "Reply with just the word OK." }],
        max_tokens: 200,
        ...p.extra,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      console.log(`${pad(p.name)} x  ${res.status} with model "${p.model}": ${await reason(res)}`);
      continue;
    }
    const j = await res.json();
    const text = String(j?.choices?.[0]?.message?.content ?? "").trim().slice(0, 40);
    console.log(`${pad(p.name)} OK ${Date.now() - t} ms, model "${j?.model ?? p.model}", said: ${JSON.stringify(text)}`);
  } catch (e) {
    console.log(`${pad(p.name)} x  ${e?.name === "TimeoutError" ? "no answer in 20 s" : "couldn't connect"}`);
  }
}

// Turnstile: a made-up token with a real secret is refused as a bad token; with a bad secret, as a bad secret.
if (!env.TURNSTILE_SECRET_KEY) {
  console.log(`${pad("Turnstile")} -  no TURNSTILE_SECRET_KEY (the human check is skipped)`);
} else {
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: "test" }),
    });
    const codes = (await res.json())["error-codes"] ?? [];
    if (codes.includes("invalid-input-secret")) console.log(`${pad("Turnstile")} x  the secret key is wrong`);
    else console.log(`${pad("Turnstile")} OK secret accepted${env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "" : " (but NEXT_PUBLIC_TURNSTILE_SITE_KEY is missing)"}`);
  } catch {
    console.log(`${pad("Turnstile")} x  couldn't connect`);
  }
}

// Upstash: the chat's limits and logs live here.
const rUrl = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const rToken = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
if (!rUrl || !rToken) {
  console.log(`${pad("Upstash")} -  no Upstash vars (fine locally: the chat uses memory instead)`);
} else {
  try {
    const res = await fetch(`${rUrl}/ping`, { headers: { Authorization: `Bearer ${rToken}` } });
    console.log(res.ok ? `${pad("Upstash")} OK` : `${pad("Upstash")} x  ${res.status}`);
  } catch {
    console.log(`${pad("Upstash")} x  couldn't connect`);
  }
}

console.log(`\nCHAT_ENABLED is ${env.CHAT_ENABLED === "true" ? '"true", chat on' : "not \"true\", chat off"}. Order: ${env.CHAT_PROVIDERS || "groq,gemini,openrouter"}`);
