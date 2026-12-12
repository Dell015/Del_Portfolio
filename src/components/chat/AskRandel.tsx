"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CHAT_ERRORS, CHAT_MAX_INPUT } from "@/lib/chat/copy";
import { CHAT_LINKS, LINK_TAG_RE } from "@/lib/chat/links";
import { useChatStore } from "@/lib/store/chat";

/*
 * "Randel's AI": a terminal you can ask about the portfolio.
 *   Desktop: opened from `$ ask randel_` in the top bar (Nav), drops down under it.
 *   Phones:  a pill at the bottom of the screen, opens as a bottom sheet.
 * Replies stream in as plain text. The AI can't write links: it writes tags like
 * [[karela]], and only tags from CHAT_LINKS become buttons (lib/chat/links.ts).
 */

const mono = "font-[family-name:var(--font-mono)]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const STARTERS = ["What do you build?", "Tell me about Karela", "Are you open to work?", "Anong tech stack mo?"];

interface Line {
  id: number;
  role: "user" | "assistant" | "note";
  text: string;
  /** Still streaming in. */
  live?: boolean;
}

// ─── Small helpers ────────────────────────────────────────────────────────────

/** Session storage can throw (private mode, blocked storage). The chat works without it. */
const store = {
  get(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* not saved, fine */
    }
  },
};

/** A random id for this tab's conversation. getRandomValues also works on plain http (LAN testing). */
function newConversationId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Splits a reply into its text and its link buttons. Unknown tags and a half-written tag are dropped. */
function parseReply(text: string) {
  const links: string[] = [];
  for (const m of text.matchAll(LINK_TAG_RE)) {
    const key = m[1]!;
    if (CHAT_LINKS[key] && !links.includes(key)) links.push(key);
  }
  const body = text
    .replace(/\[\[[^\]]*\]\]/g, "")
    .replace(/\[\[[^\]]*$/, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { body, links: links.slice(0, 2) };
}

// ─── Turnstile (the "are you human" check) ────────────────────────────────────

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileLoading: Promise<TurnstileApi> | null = null;
function loadTurnstile(): Promise<TurnstileApi> {
  turnstileLoading ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => {
      turnstileLoading = null;
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return turnstileLoading;
}

function Captcha({ onToken }: { onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | null = null;
    let gone = false;
    loadTurnstile()
      .then((t) => {
        if (gone || !ref.current) return;
        id = t.render(ref.current, { sitekey: SITE_KEY, theme: "dark", size: "flexible", callback: onToken });
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [onToken]);
  if (!SITE_KEY || failed) {
    return <p className={`${mono} text-[11px] text-white/50`}>The human check didn&apos;t load. Try again later, or use the contact form.</p>;
  }
  return <div ref={ref} className="min-h-[65px]" />;
}

// ─── The chat ─────────────────────────────────────────────────────────────────

export function AskRandel() {
  const open = useChatStore((s) => s.open);
  const setOpen = useChatStore((s) => s.setOpen);
  const setAvailable = useChatStore((s) => s.setAvailable);
  const reduce = useReducedMotion();

  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  /** The question waiting on the human check, if any. */
  const [pending, setPending] = useState<string | null>(null);

  const conversation = useRef("");
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Mount: tell the top bar the chat exists, and pick up this tab's conversation.
  useEffect(() => {
    setAvailable(true);
    conversation.current = store.get("chat:id") ?? newConversationId();
    store.set("chat:id", conversation.current);
    try {
      const saved = JSON.parse(store.get("chat:lines") ?? "[]") as Line[];
      if (Array.isArray(saved) && saved.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring this tab's chat once on mount
        setLines(saved.map((l) => ({ ...l, live: false })));
        nextId.current = Math.max(...saved.map((l) => l.id)) + 1;
      }
    } catch {
      /* nothing saved */
    }
    return () => setAvailable(false);
  }, [setAvailable]);

  // Keep this tab's chat across reloads (the server remembers it too).
  useEffect(() => {
    if (!busy) store.set("chat:lines", JSON.stringify(lines.slice(-30)));
  }, [lines, busy]);

  // Focus the input on open, hand focus back on close.
  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
      return () => clearTimeout(t);
    }
    returnFocus.current?.focus?.({ preventScroll: true });
  }, [open]);

  // Esc closes from anywhere while open (focus can sit on the page after a starter is tapped).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  // Follow the reply as it streams in.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, pending]);

  const push = useCallback((line: Omit<Line, "id">) => {
    const id = nextId.current++;
    setLines((ls) => [...ls, { ...line, id }]);
    return id;
  }, []);
  const update = useCallback((id: number, patch: Partial<Line>) => {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const send = useCallback(
    async (question: string, captcha?: string) => {
      const q = question.trim();
      if (!q || busy) return;
      setBusy(true);
      if (!captcha) push({ role: "user", text: q });
      const id = push({ role: "assistant", text: "", live: true });

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversation: conversation.current, message: q, ...(captcha ? { captcha } : {}) }),
        });

        if (!res.ok || !res.body) {
          let code = "resting";
          let message: string = CHAT_ERRORS.resting;
          try {
            const j = (await res.json()) as { error?: string; message?: string };
            code = j.error ?? code;
            message = j.message ?? message;
          } catch {
            /* keep the default */
          }
          if (code === "captcha" && SITE_KEY) {
            setLines((ls) => ls.filter((l) => l.id !== id));
            setPending(q);
          } else {
            // The server wants the human check but this build has no site key: say so instead of waiting forever.
            if (code === "captcha") message = "The human check isn't available right now. The contact form reaches me directly.";
            update(id, { role: "note", text: message, live: false });
          }
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let text = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          text += decoder.decode(value, { stream: true });
          update(id, { text });
        }
        update(id, { text, live: false });
      } catch {
        update(id, { role: "note", text: "Couldn't reach the chat. Check your connection and try again.", live: false });
      } finally {
        setBusy(false);
      }
    },
    [busy, push, update],
  );

  const onToken = useCallback(
    (token: string) => {
      const q = pending;
      setPending(null);
      if (q) void send(q, token);
    },
    [pending, send],
  );

  const submit = () => {
    if (!input.trim() || busy || pending) return;
    const q = input.slice(0, CHAT_MAX_INPUT);
    setInput("");
    void send(q);
  };

  const close = () => setOpen(false);

  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 12 } };

  return (
    <>
      {/* Phones: the pill. Desktop opens the chat from the top bar instead. */}
      {/* Stays mounted while the sheet is open (just hidden), so focus can return to it on close. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="ask-randel"
        className={`${open ? "invisible" : ""} fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-50 inline-flex min-h-[44px] items-center gap-2.5 border border-white/30 bg-[#0d0e11]/90 px-4 ${mono} text-[12px] tracking-[0.08em] text-white shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur md:hidden ${focus}`}
      >
        <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-75 motion-reduce:animate-none" />
          <span className="relative h-1.5 w-1.5 rounded-full bg-accent" />
        </span>
        <span>
          <span className="text-accent">$</span> ask randel<span aria-hidden="true" className="chat-caret">_</span>
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Phones: dim the page behind the sheet; tap it to close. */}
            <motion.div
              key="scrim"
              aria-hidden="true"
              onClick={close}
              className="fixed inset-0 z-[64] bg-black/55 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.section
              key="panel"
              id="ask-randel"
              role="dialog"
              aria-label="Randel's AI, a chat about this portfolio"
              {...panelMotion}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 bottom-0 z-[65] flex h-[min(80svh,640px)] flex-col border-t border-white/15 bg-[#0b0c0e]/[0.98] pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_60px_rgba(0,0,0,0.6)] md:inset-x-auto md:bottom-auto md:right-10 md:top-[5.75rem] md:h-[min(560px,calc(100vh-9rem))] md:w-[400px] md:border md:pb-0 md:backdrop-blur"
            >
              {/* Crop corners, like the rest of the site's frames. */}
              <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 hidden h-3 w-3 border-l border-t border-accent md:block" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 hidden h-3 w-3 border-b border-r border-accent md:block" />

              {/* Header */}
              <div className={`flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 ${mono} text-[10px] uppercase tracking-[0.16em]`}>
                <span className="flex items-center gap-2 text-white">
                  <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
                  Randel&apos;s AI
                  <span className="text-white/55">· trained on my portfolio</span>
                </span>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close the chat"
                  className={`-mr-2 flex h-9 w-9 items-center justify-center text-[16px] text-white/60 transition-colors hover:text-white ${focus}`}
                >
                  ×
                </button>
              </div>

              {/* Conversation */}
              <div
                ref={logRef}
                role="log"
                aria-busy={busy}
                aria-label="Conversation"
                data-native-scroll=""
                className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4"
              >
                <p className="text-[14px] leading-relaxed text-white/75">
                  Hi! I&apos;m an AI that answers from Randel&apos;s portfolio. Ask me about his projects, skills or availability,
                  in English or Tagalog.
                </p>
                {lines.length === 0 && (
                  <div className="flex flex-wrap gap-2">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void send(s)}
                        disabled={busy}
                        className={`border border-white/15 px-3 py-1.5 text-left ${mono} text-[11px] text-white/70 transition-colors hover:border-white/50 hover:text-white disabled:opacity-40 ${focus}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {lines.map((l) => {
                  if (l.role === "user") {
                    return (
                      <p key={l.id} className={`${mono} whitespace-pre-wrap break-words text-[13px] leading-relaxed text-white`}>
                        <span aria-hidden="true" className="mr-2 text-accent">$</span>
                        <span className="sr-only">You: </span>
                        {l.text}
                      </p>
                    );
                  }
                  if (l.role === "note") {
                    return (
                      <p key={l.id} className={`border-l border-accent/70 pl-3 ${mono} text-[12px] leading-relaxed text-white/60`}>
                        {l.text}
                      </p>
                    );
                  }
                  const { body, links } = parseReply(l.text);
                  return (
                    <div key={l.id}>
                      <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed text-white/85">
                        <span className="sr-only">Randel&apos;s AI: </span>
                        {body}
                        {l.live && <span aria-hidden="true" className="chat-caret ml-0.5 inline-block h-[1em] w-[0.5em] translate-y-[2px] bg-white/70" />}
                      </p>
                      {!l.live && links.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {links.map((key) => {
                            const link = CHAT_LINKS[key]!;
                            const external = link.href.startsWith("http") || link.href.endsWith(".pdf");
                            return (
                              <a
                                key={key}
                                href={link.href}
                                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                onClick={() => {
                                  if (window.innerWidth < 768) close();
                                }}
                                className={`inline-flex items-center gap-2 border border-white/20 px-3 py-2 ${mono} text-[11px] uppercase tracking-[0.12em] text-white transition-colors hover:border-accent ${focus}`}
                              >
                                {link.label} <span aria-hidden="true">{external ? "↗" : "→"}</span>
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {pending && (
                  <div className="space-y-2">
                    <p className={`border-l border-accent/70 pl-3 ${mono} text-[12px] leading-relaxed text-white/60`}>{CHAT_ERRORS.captcha}</p>
                    <Captcha onToken={onToken} />
                  </div>
                )}
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
                className="border-t border-white/10 px-4 pb-3 pt-3"
              >
                <div className="flex items-end gap-2 border-b border-white/10 transition-colors focus-within:border-accent">
                  <span aria-hidden="true" className={`${mono} pb-[7px] text-[14px] text-accent`}>$</span>
                  <label htmlFor="ask-randel-input" className="sr-only">
                    Your question
                  </label>
                  <textarea
                    id="ask-randel-input"
                    ref={inputRef}
                    rows={1}
                    value={input}
                    maxLength={CHAT_MAX_INPUT}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        submit();
                      }
                    }}
                    placeholder={busy ? "answering…" : "ask about my work"}
                    className={`max-h-28 min-h-[36px] flex-1 resize-none bg-transparent py-1.5 ${mono} text-[16px] text-white placeholder:text-white/30 md:text-[13px]`}
                    // The site-wide ring doesn't fit a terminal line; the row's underline turns red instead.
                    style={{ outline: "none" }}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || busy || !!pending}
                    aria-label="Send"
                    className={`flex h-9 min-w-9 items-center justify-center border border-white/20 px-2 ${mono} text-[13px] text-white transition-colors hover:border-accent disabled:opacity-30 ${focus}`}
                  >
                    ↵
                  </button>
                </div>
                <p className={`mt-2 flex justify-between gap-3 ${mono} text-[10px] leading-snug text-white/55`}>
                  <span>
                    An AI, not Randel typing live. It can get things wrong. Chats go to AI services and are kept 30 days.{" "}
                    <a href="/privacy" className="underline decoration-white/30 underline-offset-2 hover:text-white">
                      Privacy
                    </a>
                  </span>
                  {input.length > CHAT_MAX_INPUT - 100 && (
                    <span className="shrink-0 tabular-nums">
                      {input.length}/{CHAT_MAX_INPUT}
                    </span>
                  )}
                </p>
              </form>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
