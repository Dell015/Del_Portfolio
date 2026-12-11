"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocalTime } from "@/lib/hooks/useLocalTime";

const SESSION_KEY = "pv-counted";
/** This browser's visitor number, kept so a returning visitor is greeted as one. */
const NUMBER_KEY = "pv-number";

// ── A tiny shared store: the counter fills it, the greeting reads it ──────────────
type Visit = { total: number | null; mine: number | null; returning: boolean };
let visit: Visit = { total: null, mine: null, returning: false };
const listeners = new Set<() => void>();
const setVisit = (next: Visit) => {
  visit = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getVisit = () => visit;
const getNoVisit = (): Visit => ({ total: null, mine: null, returning: false });
/** Once per page load (development mode runs effects twice on purpose). */
let started = false;

function readStored(): number | null {
  try {
    const n = Number(localStorage.getItem(NUMBER_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/**
 * Counts this visit once per browser tab session (reloads and moving between pages
 * don't count again), and works out this visitor's number for the greeting. Sits in
 * the root layout, so every page and the phone version count. Renders nothing.
 */
export function VisitCounter() {
  useEffect(() => {
    if (started) return;
    started = true;
    const stored = readStored();
    let counted = false;
    try {
      counted = Boolean(sessionStorage.getItem(SESSION_KEY));
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Storage blocked (private mode, strict settings): count once per load.
    }
    const finish = (total: number | null, isNew: boolean) => {
      if (!total || total < 1) return;
      if (isNew && !stored) {
        try {
          localStorage.setItem(NUMBER_KEY, String(total));
        } catch {
          // Can't remember the number; the greeting still works for this visit.
        }
        setVisit({ total, mine: total, returning: false });
      } else if (!visit.mine) {
        setVisit({ total, mine: stored, returning: stored !== null });
      }
    };
    const getTotal = () =>
      fetch("/api/visit")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { total?: number | null } | null) => finish(d?.total ?? null, false))
        .catch(() => {});

    if (counted) {
      getTotal();
      return;
    }
    fetch("/api/visit", { method: "POST", keepalive: true })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { total?: number | null; isNew?: boolean } | null) => {
        // Not counted (local dev, a preview, blocked): still show the public total.
        if (typeof d?.total === "number") finish(d.total, Boolean(d.isNew));
        else getTotal();
      })
      .catch(() => getTotal());
  }, []);
  return null;
}

/**
 * A number whose digits roll up into place, like an odometer: each digit is a column of
 * 0 to 9 that slides (transform only) to its value. Starts at all zeros, then rolls.
 */
function RollingNumber({ value }: { value: number }) {
  const text = value.toLocaleString("en-US");
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <span className="relative inline-flex tabular-nums">
      <span className="sr-only">{text}</span>
      {text.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} aria-hidden="true" className="relative inline-block h-[1.1em] overflow-hidden leading-[1.1em]">
            <span
              className="flex flex-col transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                transform: `translateY(-${shown ? Number(ch) * 1.1 : 0}em)`,
                transitionDelay: `${(text.length - i) * 80}ms`,
              }}
            >
              {Array.from({ length: 10 }, (_, d) => (
                <span key={d} className="h-[1.1em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

/** "1:34 AM" → 1, "1:34 PM" → 13. */
function hour24(time: string) {
  const m = time.match(/^(\d{1,2}):\d{2}\s*([AP]M)/i);
  if (!m) return null;
  const h = Number(m[1]) % 12;
  return m[2].toUpperCase() === "PM" ? h + 12 : h;
}

/** A line about what time it is here, in my voice. */
function timeLine(time: string | null) {
  if (!time) return null;
  const h = hour24(time);
  if (h === null) return null;
  if (h < 5) return `It's ${time} here in the Philippines, and I'm probably still up. Message me anytime.`;
  if (h < 12) return `Good morning from the Philippines, where it's ${time}. My inbox is always open.`;
  if (h < 18) return `Good afternoon from the Philippines, where it's ${time}. Say hi anytime.`;
  return `Good evening from the Philippines. It's ${time} here, and I'm probably still coding. Message me anytime.`;
}

/**
 * A short note to whoever is reading, near the end of the page:
 * - first visit: "You're visitor #121." and a line about the time here;
 * - coming back: "Welcome back, visitor #87." and how many people have been here.
 * Shows nothing until the count is in, so a missing database leaves no gap.
 */
export function VisitorGreeting({ className }: { className?: string }) {
  const { total, mine, returning } = useSyncExternalStore(subscribe, getVisit, getNoVisit);
  const time = useLocalTime("Asia/Manila");
  if (!total) return null;
  const line = timeLine(time);

  return (
    <section aria-label="A note for you" className={className}>
      <p className="font-[family-name:var(--font-display)] text-[clamp(1.75rem,3.2vw,2.6rem)] font-bold leading-[1.1] tracking-tight text-text">
        {mine ? (
          <>
            {returning ? "Welcome back, visitor " : "You're visitor "}
            <span className="text-accent">
              #<RollingNumber value={mine} />
            </span>
            .
          </>
        ) : (
          <>
            You&apos;re one of <span className="text-accent"><RollingNumber value={total} /></span>{" "}
            {total === 1 ? "person" : "people"} who found this page.
          </>
        )}
      </p>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-text-muted">
        {line}
        {mine && (
          <>
            {line ? " " : ""}
            {returning || total > mine
              ? `${total.toLocaleString("en-US")} ${total === 1 ? "person has" : "people have"} been here so far.`
              : "Thanks for stopping by."}
          </>
        )}
      </p>
    </section>
  );
}
