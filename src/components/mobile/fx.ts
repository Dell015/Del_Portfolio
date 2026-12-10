"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Small helpers shared by the phone page's details.
 *
 * Rules every detail follows: animate only transform and opacity, run nothing while
 * it's off screen, give weaker phones less, and show the finished state at once for
 * reduced motion (this page is also what reduced-motion visitors get on desktop).
 */

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 4 cores or fewer, 4 GB or less, or Data Saver on: skip the extras that cost the most. */
export function isLiteDevice() {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  return cores <= 4 || memory <= 4 || nav.connection?.saveData === true;
}

/** Fires once, the first time the element comes on screen. */
export function useSeenOnce(ref: RefObject<Element | null>, threshold = 0.35) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold, seen]);
  return seen;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

let lastScrollAt = -1e9;
let trackingScroll = false;
/**
 * True if anything on the page scrolled in the last `ms`. Canvas pieces use it to draw at
 * half rate while the visitor scrolls, leaving the frame time to the scroll itself.
 */
export function recentlyScrolled(ms = 160) {
  if (!trackingScroll && typeof window !== "undefined") {
    trackingScroll = true;
    window.addEventListener(
      "scroll",
      () => {
        lastScrollAt = performance.now();
      },
      { capture: true, passive: true },
    );
  }
  return performance.now() - lastScrollAt < ms;
}
