"use client";

import { useEffect, useRef } from "react";
import { isLiteDevice, prefersReducedMotion, recentlyScrolled } from "./fx";

const TAU = Math.PI * 2;

/**
 * A black hole to end the phone page, drawn the way the famous renders show one:
 * - a tilted accretion disk of particles orbiting faster near the centre, hotter
 *   (whiter) inside and redder outside, brighter on the side moving toward you;
 * - the far side of the disk bent by gravity into a bright arc over the top and a
 *   fainter one under the bottom (gravitational lensing);
 * - a thin photon ring right at the edge of the shadow, and the shadow itself.
 *
 * Canvas 2D, about 2,400 particles (1,200 on weaker phones), only while on screen.
 * Reduced motion: drawn once, still.
 */
export function BlackHole({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = prefersReducedMotion();
    const lite = isLiteDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);

    let s = 5;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };

    // Disk particles: radius in units of the shadow radius (1 = event horizon's shadow).
    const N = lite ? 1200 : 2400;
    const parts = Array.from({ length: N }, () => {
      // More particles near the inner edge.
      const r = 1.5 + Math.pow(rnd(), 1.7) * 2.9;
      return {
        a: rnd() * TAU,
        r,
        // Keplerian-ish: inner orbits faster.
        w: 0.9 / Math.pow(r, 1.5),
        size: 0.5 + rnd() * 1.1,
        jitter: (rnd() - 0.5) * 0.06,
      };
    });

    /** Colour by radius: white-gold inside, orange, then deep red at the rim. */
    const colorAt = (r: number) => {
      const t = Math.min(1, (r - 1.55) / 2.6);
      const R = 255;
      const G = Math.round(235 - t * 175);
      const B = Math.round(200 - t * 180);
      return [R, G, B] as const;
    };
    // Pre-made colour strings for 12 radius bands.
    const bands = Array.from({ length: 12 }, (_, i) => {
      const [r, g, b] = colorAt(1.55 + (i / 11) * 2.6);
      return `rgb(${r},${g},${b})`;
    });
    const bandOf = (r: number) => Math.min(11, Math.max(0, Math.round(((r - 1.55) / 2.6) * 11)));
    parts.sort((p, q) => bandOf(p.r) - bandOf(q.r));

    let w = 0;
    let h = 0;
    let cx = 0;
    let cy = 0;
    let U = 1; // shadow radius in px
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let lastDraw = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = w / 2;
      cy = h / 2;
      U = Math.min(w, h) * 0.11;
      buildLayers();
    };

    const TILT = 0.19; // how flat the disk looks (0 = edge-on)
    const IN = 1.5; // inner edge of the disk, in shadow radii
    const OUT = 4.4; // outer edge

    /** Hot inside, cooling outward: white-gold, orange, deep red, then nothing. */
    const diskGradient = (c: CanvasRenderingContext2D, r0: number, r1: number, strength: number) => {
      const g = c.createRadialGradient(0, 0, r0, 0, 0, r1);
      g.addColorStop(0, `rgba(255,246,220,${0.95 * strength})`);
      g.addColorStop(0.12, `rgba(255,200,120,${0.85 * strength})`);
      g.addColorStop(0.35, `rgba(255,120,50,${0.5 * strength})`);
      g.addColorStop(0.7, `rgba(190,30,30,${0.22 * strength})`);
      g.addColorStop(1, "rgba(120,10,20,0)");
      return g;
    };

    /** The side turning toward you is brighter (Doppler beaming): fade the right side. */
    const beaming = (c: CanvasRenderingContext2D, r: number, amount: number) => {
      c.globalCompositeOperation = "destination-out";
      const g = c.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.55, `rgba(0,0,0,${amount * 0.35})`);
      g.addColorStop(1, `rgba(0,0,0,${amount})`);
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
    };

    /** Half of an elliptical ring: the flat disk seen at an angle. `front` = the half nearer to you. */
    const diskHalf = (c: CanvasRenderingContext2D, front: boolean, strength: number) => {
      c.save();
      c.translate(cx, cy);
      c.scale(1, TILT);
      c.beginPath();
      if (front) {
        c.arc(0, 0, OUT * U, 0, Math.PI);
        c.arc(0, 0, IN * U, Math.PI, 0, true);
      } else {
        c.arc(0, 0, OUT * U, Math.PI, TAU);
        c.arc(0, 0, IN * U, TAU, Math.PI, true);
      }
      c.closePath();
      c.clip();
      c.fillStyle = diskGradient(c, IN * U, OUT * U, strength);
      c.fillRect(-OUT * U, -OUT * U, OUT * U * 2, OUT * U * 2);
      beaming(c, OUT * U, 0.55);
      c.restore();
    };

    /** The far side of the disk, bent by gravity into arcs hugging the shadow. */
    const lensArc = (c: CanvasRenderingContext2D, top: boolean, r0: number, r1: number, strength: number) => {
      c.save();
      c.translate(cx, cy);
      c.beginPath();
      if (top) {
        c.arc(0, 0, r1 * U, Math.PI, TAU);
        c.arc(0, 0, r0 * U, TAU, Math.PI, true);
      } else {
        c.arc(0, 0, r1 * U, 0, Math.PI);
        c.arc(0, 0, r0 * U, Math.PI, 0, true);
      }
      c.closePath();
      c.clip();
      c.fillStyle = diskGradient(c, r0 * U, r1 * U, strength);
      c.fillRect(-r1 * U, -r1 * U, r1 * U * 2, r1 * U * 2);
      beaming(c, r1 * U, 0.45);
      c.restore();
    };

    const sparkle = (front: boolean, alpha: number) => {
      let band = -1;
      for (let i = 0; i < N; i++) {
        const p = parts[i];
        const sn = Math.sin(p.a);
        if (front ? sn <= 0 : sn > 0) continue;
        const b = bandOf(p.r);
        if (b !== band) {
          band = b;
          ctx.fillStyle = bands[b];
        }
        const cs = Math.cos(p.a);
        const x = cx + cs * p.r * U;
        const y = cy + sn * p.r * U * TILT + p.jitter * U * 0.5;
        ctx.globalAlpha = alpha * (0.5 + 0.5 * -cs) * (1.2 - (p.r - IN) / 3.6);
        ctx.fillRect(x, y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    // Everything that doesn't move is drawn once per size into two layers: what sits
    // behind the shadow, and the shadow plus the near half of the disk in front of it.
    // Each frame then only adds the orbiting sparkles between and over them.
    const back = document.createElement("canvas");
    const front = document.createElement("canvas");
    const buildLayers = () => {
      for (const layer of [back, front]) {
        layer.width = canvas.width;
        layer.height = canvas.height;
      }
      const b = back.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const glow = b.createRadialGradient(cx, cy, U * 0.8, cx, cy, U * 5.4);
      glow.addColorStop(0, "rgba(255,140,60,0.3)");
      glow.addColorStop(0.35, "rgba(209,26,42,0.13)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      b.fillStyle = glow;
      b.fillRect(0, 0, w, h);
      b.globalCompositeOperation = "lighter";
      // Far side: lensed over the top (bright, wide) and under the bottom (thin, faint).
      lensArc(b, true, 1.06, 1.95, 0.95);
      b.globalCompositeOperation = "lighter";
      lensArc(b, false, 1.06, 1.3, 0.4);
      b.globalCompositeOperation = "lighter";
      // Back half of the flat disk.
      diskHalf(b, false, 0.75);

      const f = front.getContext("2d")!;
      f.setTransform(dpr, 0, 0, dpr, 0, 0);
      f.fillStyle = "#000";
      f.beginPath();
      f.arc(cx, cy, U, 0, TAU);
      f.fill();
      f.globalCompositeOperation = "lighter";
      f.lineWidth = 5;
      f.strokeStyle = "rgba(255,130,60,0.2)";
      f.beginPath();
      f.arc(cx, cy, U * 1.07, 0, TAU);
      f.stroke();
      diskHalf(f, true, 1);
    };

    const draw = (now: number) => {
      // Hidden (e.g. the phone page sitting behind the desktop one): nothing to draw.
      if (w < 1 || h < 1 || !canvas.width || !canvas.height || !back.width || !front.width) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(back, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      sparkle(false, 0.45);
      ctx.globalCompositeOperation = "source-over";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(front, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Photon ring, gently pulsing.
      ctx.globalCompositeOperation = "lighter";
      const ringPulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 700);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(255,226,190,${(0.7 + ringPulse * 0.25).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, U * 1.03, 0, TAU);
      ctx.stroke();
      sparkle(true, 0.7);
      ctx.globalCompositeOperation = "source-over";
    };

    const step = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const p of parts) p.a += p.w * dt * 1.6;
      // Half rate on weaker phones and while the page is scrolling, full rate otherwise.
      if (now - lastDraw > (lite || recentlyScrolled() ? 30 : 0)) {
        draw(now);
        lastDraw = now;
      }
      raf = requestAnimationFrame(step);
    };

    resize();
    draw(performance.now());
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(canvas);
    if (reduced) return () => ro.disconnect();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
