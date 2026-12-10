"use client";

import { useEffect, useRef } from "react";
import { useSnapScroll } from "@/components/SmoothScroll";
import { clamp01, prefersReducedMotion, useSeenOnce } from "./fx";

/** Same stars on the server and in the browser (a seeded random), so nothing jumps on load. */
function stars(seed: number, count: number, w: number, h: number, alpha: [number, number]) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = alpha[0] + rnd() * (alpha[1] - alpha[0]);
    out.push(`${Math.round(rnd() * w)}px ${Math.round(rnd() * h)}px rgba(255,255,255,${a.toFixed(2)})`);
  }
  return out.join(",");
}

// Two tiles, each twice the screen height so the slow drift loops seamlessly.
const TILE_W = 1024;
const TILE_H = 900;
const FAR = stars(7, 150, TILE_W, TILE_H, [0.12, 0.35]);
const NEAR = stars(31, 50, TILE_W, TILE_H, [0.35, 0.7]);

/**
 * Faint stars behind the whole phone page, the desktop's space backdrop in miniature.
 * Each layer is one 1px element with its stars as box-shadows: painted once, then only
 * moved (transform) and faded (opacity) by CSS, which phones do on the GPU for free.
 */
export function Starfield() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="mobile-stars mobile-stars--far">
        <span style={{ boxShadow: FAR }} />
        <span style={{ boxShadow: FAR, top: TILE_H }} />
      </div>
      <div className="mobile-stars mobile-stars--near">
        <span style={{ boxShadow: NEAR, width: 2, height: 2 }} />
        <span style={{ boxShadow: NEAR, width: 2, height: 2, top: TILE_H }} />
      </div>
    </div>
  );
}

/** Thin red line across the top that fills as you scroll down the page. */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const { containerRef } = useSnapScroll();
  useEffect(() => {
    const c = containerRef.current;
    const bar = barRef.current;
    if (!c || !bar) return;
    let raf = 0;
    let top = c.scrollTop;
    // The page height only changes on resize or new content, so it's measured then,
    // not on every scroll frame.
    let max = 1;
    const measure = () => {
      max = Math.max(1, c.scrollHeight - c.clientHeight);
    };
    const update = () => {
      raf = 0;
      bar.style.transform = `scaleX(${clamp01(top / max).toFixed(4)})`;
    };
    const onScroll = () => {
      top = c.scrollTop;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    ro.observe(c);
    if (c.firstElementChild) ro.observe(c.firstElementChild);
    measure();
    update();
    c.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      c.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [containerRef]);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-white/[0.06]">
      <div ref={barRef} className="h-full origin-left bg-accent shadow-[0_0_8px_rgba(209,26,42,0.8)]" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

/**
 * A number that counts up from 0 the first time it scrolls into view. Writes the text
 * directly (no re-render per frame). The real number is in the HTML from the start,
 * so crawlers and reduced motion see it as is.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useSeenOnce(ref, 0.6);
  // Start from 0 in the browser; the server HTML keeps the real number.
  useEffect(() => {
    const el = ref.current;
    if (el && Number.isFinite(Number(value)) && !prefersReducedMotion()) el.textContent = "0";
  }, [value]);
  useEffect(() => {
    const el = ref.current;
    const end = Number(value);
    if (!seen || !el || !Number.isFinite(end) || prefersReducedMotion()) return;
    const dur = 900 + end * 40;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = clamp01((now - t0) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(end * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
