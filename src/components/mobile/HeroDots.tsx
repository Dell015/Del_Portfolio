"use client";

import { useEffect, useRef } from "react";
import { useSnapScroll } from "@/components/SmoothScroll";
import { clamp01, isLiteDevice, prefersReducedMotion } from "./fx";

const SRC = "/images/randel.webp";

type Dot = {
  /** Resting spot, in CSS px inside the canvas. */
  x: number;
  y: number;
  /** Where it flies in from. */
  sx: number;
  sy: number;
  /** Colour bucket (index into the palette). */
  b: number;
  /** Radius: brighter parts of the photo get bigger dots, like a halftone print. */
  r: number;
  /** Intro stagger: how late this dot starts flying in (0 to 0.35 of the intro). */
  delay: number;
};

const BUCKETS = 10;
const INTRO_MS = 1900;

/**
 * The phone version of the desktop portrait: the photo rebuilt from dots on a 2D canvas.
 * Dots fly in and settle on load, ripple out from a tap, and the portrait rises and
 * fades as the hero scrolls away. Once settled it is drawn once and left alone; a slow
 * CSS "breathing" on the canvas keeps it alive without redrawing.
 *
 * Kept light: about 4,200 dots (2,200 on weaker phones), sized by the photo's brightness like a
 * halftone print and drawn batched
 * by colour, redrawn only during the intro and a tap ripple, never while scrolling. Reduced motion gets the finished portrait, drawn once.
 */
export function HeroDots({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { containerRef } = useSnapScroll();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const lite = isLiteDevice();
    const target = lite ? 4000 : 8000;
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);

    let dots: Dot[] = [];
    let palette: string[] = [];
    /** Index where each colour bucket starts (dots are sorted by bucket). */
    let starts: number[] = [];
    let w = 0;
    let h = 0;
    let size = 2;
    let raf = 0;
    let visible = true;
    let onScreen = true;
    let tabShown = true;
    let started = 0;
    let lastDraw = 0;
    let scatter = 0;
    let ripple: { x: number; y: number; t: number } | null = null;
    let disposed = false;
    let img: HTMLImageElement | null = null;

    const build = () => {
      if (!img) return;
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      if (w < 10 || h < 10) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fit the photo's height to the canvas, centred on the face (it sits right of centre).
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = h / ih;
      const drawnW = iw * scale;
      const offX = w / 2 - drawnW * 0.56;

      // Only sample the part of the photo that lands on screen, so every dot counts.
      const srcX0 = Math.max(0, -offX / scale);
      const srcX1 = Math.min(iw, (w - offX) / scale);
      const srcW = Math.max(1, srcX1 - srcX0);
      const sample = document.createElement("canvas");
      const sw = 380;
      const sh = Math.round((ih / srcW) * sw);
      sample.width = sw;
      sample.height = sh;
      const sctx = sample.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;
      sctx.drawImage(img, srcX0, 0, srcW, ih, 0, 0, sw, sh);
      const data = sctx.getImageData(0, 0, sw, sh).data;
      // Stretch the contrast over the photo's own range of brightness (ignoring the
      // darkest and brightest 3%), so the face's shading carries the likeness.
      const lums: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 40) lums.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      }
      const opaque = lums.length;
      lums.sort((a, b) => a - b);
      const lo = lums[Math.floor(opaque * 0.02)] ?? 0;
      const hi = lums[Math.floor(opaque * 0.995)] ?? 255;
      const span = Math.max(1, hi - lo);
      const step = Math.max(1, Math.sqrt(opaque / target));
      const pxPerSample = (srcW * scale) / sw;
      size = Math.max(0.55, step * pxPerSample * 0.55);

      const next: Dot[] = [];
      let row = 0;
      for (let y = 0; y < sh; y += step, row++) {
        // Every other row shifted half a step, and a little jitter, so it reads as
        // scattered dots rather than a screen grid.
        for (let x = (row % 2) * step * 0.5; x < sw; x += step) {
          const xi = Math.min(sw - 1, Math.floor(x));
          const yi = Math.min(sh - 1, Math.floor(y));
          const k = (yi * sw + xi) * 4;
          if (data[k + 3] <= 40) continue;
          const raw = 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
          const lum = Math.pow(clamp01((raw - lo) / span), 1.25);
          const jx = (Math.random() - 0.5) * step * 0.22;
          const jy = (Math.random() - 0.5) * step * 0.22;
          const px = offX + srcX0 * scale + (x + jx) * pxPerSample;
          const py = ((y + jy) / sh) * h;
          const ang = Math.random() * Math.PI * 2;
          const r = Math.max(w, h) * (0.45 + Math.random() * 0.5);
          next.push({
            x: px,
            y: py,
            sx: w / 2 + Math.cos(ang) * r,
            sy: h * 0.45 + Math.sin(ang) * r,
            b: Math.min(BUCKETS - 1, Math.floor(lum * BUCKETS)),
            r: size * (0.3 + lum * 0.7),
            delay: Math.random() * 0.35,
          });
        }
      }
      next.sort((a, b) => a.b - b.b);
      starts = Array.from({ length: BUCKETS + 1 }, () => next.length);
      for (let i = next.length - 1; i >= 0; i--) starts[next[i].b] = i;
      for (let b = BUCKETS - 1; b >= 0; b--) starts[b] = Math.min(starts[b], starts[b + 1]);
      dots = next;
      // Dark parts of the photo (hair, the jacket) stay visible as dim dots; the
      // brightest ones pick up a touch of the site's red.
      palette = Array.from({ length: BUCKETS }, (_, i) => {
        const t = i / (BUCKETS - 1);
        const a = 0.18 + t * 0.77;
        const r = Math.round(120 + t * 130);
        const g = Math.round(118 + t * 116);
        const bl = Math.round(126 + t * 104);
        return `rgba(${r},${g},${bl},${a.toFixed(2)})`;
      });
    };

    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const intro = reduced ? 1 : clamp01((now - started) / INTRO_MS);
      const rp = ripple;
      const rpAge = rp ? (now - rp.t) / 1000 : 0;
      const rpRadius = rpAge * 420;
      for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = palette[b];
        ctx.beginPath();
        for (let i = starts[b]; i < starts[b + 1]; i++) {
          const d = dots[i];
          const p = ease(clamp01((intro - d.delay) / (1 - d.delay)));
          let x = d.sx + (d.x - d.sx) * p;
          let y = d.sy + (d.y - d.sy) * p;
          if (rp && rpAge < 1.2) {
            const dx = d.x - rp.x;
            const dy = d.y - rp.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const band = 1 - Math.min(1, Math.abs(dist - rpRadius) / 60);
            if (band > 0) {
              const push = band * 14 * (1 - rpAge / 1.2);
              x += (dx / dist) * push;
              y += (dy / dist) * push;
            }
          }
          ctx.moveTo(x + d.r, y);
          ctx.arc(x, y, d.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      if (rp && rpAge >= 1.2) ripple = null;
      return intro < 1 || ripple !== null;
    };

    const loop = (now: number) => {
      raf = 0;
      if (disposed || !visible || !dots.length) return;
      const busy = now - started < INTRO_MS + 50 || ripple !== null;
      // Full frame rate for the intro and a tap ripple only.
      if (busy) {
        draw(now);
        lastDraw = now;
        raf = requestAnimationFrame(loop);
      } else if (lastDraw < started + INTRO_MS) {
        // One last frame with every dot in place, then nothing until a tap.
        draw(now);
        lastDraw = now;
      }
    };
    const kick = () => {
      if (!raf && visible && !disposed) raf = requestAnimationFrame(loop);
    };

    // Scrolling away: the whole portrait rises, spreads and fades. Done with a CSS
    // transform on the canvas (the GPU moves it), so no dots are redrawn while scrolling.
    let pending = false;
    const applyScatter = () => {
      pending = false;
      const sc = scatter;
      canvas.style.transform = sc > 0 ? `translate3d(0, ${(-sc * 70).toFixed(1)}px, 0) scale(${(1 + sc * 0.3).toFixed(3)})` : "";
      canvas.style.opacity = sc > 0 ? String(Math.max(0, 1 - sc * 1.15).toFixed(3)) : "";
    };
    const onScroll = () => {
      const c = containerRef.current;
      // Nothing to do once the hero is off screen (the IntersectionObserver says so).
      if (!c || reduced || !onScreen) return;
      const next = clamp01(c.scrollTop / (h * 1.2 || 1));
      if (Math.abs(next - scatter) < 0.002) return;
      scatter = next;
      if (!pending) {
        pending = true;
        requestAnimationFrame(applyScatter);
      }
    };

    const onTap = (e: PointerEvent) => {
      if (reduced) return;
      const r = canvas.getBoundingClientRect();
      ripple = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      kick();
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      visible = onScreen && tabShown;
      if (visible) kick();
    });
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      build();
      if (!raf) draw(performance.now());
    });

    const image = new Image();
    image.decoding = "async";
    image.src = SRC;
    image
      .decode()
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        img = image;
        build();
        started = performance.now();
        ro.observe(canvas);
        if (reduced) draw(started);
        else kick();
      });

    const container = containerRef.current;
    container?.addEventListener("scroll", onScroll, { passive: true });
    canvas.addEventListener("pointerdown", onTap);
    const onVis = () => {
      tabShown = document.visibilityState === "visible";
      visible = onScreen && tabShown;
      if (visible) kick();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      container?.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("pointerdown", onTap);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [containerRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
