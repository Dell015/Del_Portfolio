"use client";

import { useEffect, useRef } from "react";

type P = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; a: number; heat: number };

const RADIUS = 110; // how far from the cursor particles get pushed
const PUSH = 2.6;
const SPRING = 0.045;
const DAMPING = 0.86;

/**
 * The name at the bottom of the page, made of particles: the same idea as the hero
 * portrait. Particles scatter away from the cursor (glowing red as they're pushed) and
 * spring back home. Fades toward the bottom like the old text wordmark.
 *
 * Canvas 2D, a few thousand particles, only animating while something is moving: once
 * every particle is home and the cursor is gone, it stops drawing. Nothing runs off
 * screen. Reduced motion (or no canvas) gets the plain text instead.
 */
export function ParticleWordmark({ text, className }: { text: string; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    wrap.dataset.particles = "on";

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let parts: P[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    let mouse: { x: number; y: number } | null = null;
    let disposed = false;

    const build = () => {
      const r = wrap.getBoundingClientRect();
      w = r.width;
      h = r.height;
      if (w < 10 || h < 10) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Draw the word once, off screen, at the same size as the old text wordmark.
      const off = document.createElement("canvas");
      off.width = Math.round(w);
      off.height = Math.round(h);
      const o = off.getContext("2d", { willReadFrequently: true });
      if (!o) return;
      const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
      let size = h * 1.2;
      o.font = `700 ${size}px ${family}`;
      const measured = o.measureText(text).width;
      if (measured > w * 0.96) size *= (w * 0.96) / measured;
      o.font = `700 ${size}px ${family}`;
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      o.fillStyle = "#fff";
      o.fillText(text, w / 2, h * 0.98);

      const data = o.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(3, Math.round(w / 420));
      const next: P[] = [];
      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (data[(y * off.width + x) * 4 + 3] < 128) continue;
          // Brighter at the top, fading out toward the bottom edge.
          const a = 0.06 + 0.3 * Math.pow(1 - y / off.height, 1.3);
          next.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, a, heat: 0 });
        }
      }
      parts = next;
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (p.heat > 0.02) {
          ctx.fillStyle = `rgba(255,${Math.round(235 - 160 * p.heat)},${Math.round(235 - 190 * p.heat)},${Math.min(1, p.a + p.heat * 0.7).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(245,245,245,${p.a.toFixed(3)})`;
        }
        ctx.fillRect(p.x, p.y, 1.6, 1.6);
      }
    };

    const tick = () => {
      raf = 0;
      if (!visible || disposed) return;
      let moving = false;
      for (const p of parts) {
        if (mouse) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < RADIUS * RADIUS) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / RADIUS) * PUSH;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
            p.heat = Math.min(1, p.heat + f * 0.25);
          }
        }
        p.vx = (p.vx + (p.hx - p.x) * SPRING) * DAMPING;
        p.vy = (p.vy + (p.hy - p.y) * SPRING) * DAMPING;
        p.x += p.vx;
        p.y += p.vy;
        p.heat *= 0.94;
        if (Math.abs(p.vx) > 0.02 || Math.abs(p.vy) > 0.02 || Math.abs(p.x - p.hx) > 0.3 || p.heat > 0.02) moving = true;
      }
      draw();
      // Keep going while anything moves or the cursor is over it; otherwise rest.
      if (moving || mouse) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      mouse = x > -RADIUS && x < w + RADIUS && y > -RADIUS && y < h + RADIUS ? { x, y } : null;
      if (mouse) kick();
    };
    const onLeave = () => {
      mouse = null;
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(wrap);
    const ro = new ResizeObserver(() => build());
    ro.observe(wrap);
    document.fonts?.ready.then(() => !disposed && build());
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      delete wrap.dataset.particles;
    };
  }, [text]);

  return (
    <div ref={wrapRef} aria-hidden="true" className={`group/wm relative select-none ${className ?? ""}`}>
      {/* The plain wordmark: shown until the particles take over, and for reduced motion. */}
      <p
        className="-mb-[0.18em] text-center font-[family-name:var(--font-display)] text-[15.5vw] font-bold uppercase leading-[0.8] tracking-tighter text-transparent group-data-[particles=on]/wm:invisible"
        style={{
          backgroundImage: "linear-gradient(to bottom, rgba(245,245,245,0.16), rgba(245,245,245,0.02) 85%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
        }}
      >
        {text}
      </p>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
