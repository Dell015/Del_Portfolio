"use client";

import { useEffect, useRef } from "react";
import { FiArrowUp } from "react-icons/fi";
import { useSnapScroll } from "@/components/SmoothScroll";

const R = 26;
const C = 2 * Math.PI * R;

/**
 * Back to the top: a round button whose ring shows how far down the page you are, and
 * which leans toward the cursor when it's close (a "magnetic" button). It's a plain
 * #hero link, so the site's own navigation carries the page up.
 * Everything is written straight to the DOM, so scrolling never re-renders React.
 */
export function BackToTop() {
  const { containerRef } = useSnapScroll();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  // Scroll progress on the ring.
  useEffect(() => {
    const c = containerRef.current;
    const ring = ringRef.current;
    if (!c || !ring) return;
    let raf = 0;
    let max = 1;
    const measure = () => {
      max = Math.max(1, c.scrollHeight - c.clientHeight);
    };
    const update = () => {
      raf = 0;
      ring.style.strokeDashoffset = String(C * (1 - Math.min(1, c.scrollTop / max)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    ro.observe(c);
    measure();
    update();
    c.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      c.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [containerRef]);

  // Magnetic pull toward the cursor (mouse only; skipped for reduced motion).
  useEffect(() => {
    const el = linkRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d < 120) el.style.transform = `translate(${(dx * 0.28).toFixed(1)}px, ${(dy * 0.28).toFixed(1)}px)`;
      else if (el.style.transform) el.style.transform = "";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <a
      ref={linkRef}
      href="#hero"
      aria-label="Back to the top"
      className="group relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-text transition-transform duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={R} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <circle
          ref={ringRef}
          cx="32"
          cy="32"
          r={R}
          fill="none"
          stroke="#D11A2A"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C}
        />
      </svg>
      <FiArrowUp aria-hidden="true" className="relative h-5 w-5 transition-transform duration-300 group-hover:-translate-y-1" />
    </a>
  );
}
