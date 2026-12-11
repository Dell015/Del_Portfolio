"use client";

import { useEffect, useState, type ReactNode } from "react";

const SESSION_KEY = "pv-counted";

/**
 * Counts this visit once per browser tab session (reloads and moving between pages
 * don't count again). Sits in the root layout, so every page and the phone version
 * count. Renders nothing.
 */
export function VisitCounter() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Storage blocked (private mode, strict settings): still count, just once per load.
    }
    fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}

/**
 * "2,318 people have visited". Shows nothing until there's a real number, so a missing
 * database or a failed request leaves no gap or "0". `after` (e.g. a separator) shows only
 * with the number.
 */
export function VisitorCount({ className, after }: { className?: string; after?: ReactNode }) {
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    // A short wait, so this visit has usually been counted first.
    const t = setTimeout(() => {
      fetch("/api/visit")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { total?: number | null } | null) => {
          if (alive && typeof d?.total === "number" && d.total > 0) setTotal(d.total);
        })
        .catch(() => {});
    }, 1500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  if (total === null) return null;
  return (
    <>
      <span className={className}>
        {total.toLocaleString("en-US")} {total === 1 ? "person has" : "people have"} visited
      </span>
      {after}
    </>
  );
}
