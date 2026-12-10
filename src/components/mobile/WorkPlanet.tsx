"use client";

import { useEffect, useRef } from "react";
import { isLiteDevice, prefersReducedMotion, recentlyScrolled } from "./fx";

export interface PlanetItem {
  /** Colour of the area this piece belongs to. */
  color: string;
  /** Which area (index), so pieces of one area cluster into one region. */
  area: number;
  /** Faded when an area filter is on and this piece isn't in it. */
  dim: boolean;
}

type V3 = [number, number, number];

const TAU = Math.PI * 2;

/** Evenly spread points on a sphere (Fibonacci spiral). */
function fib(n: number, i: number): V3 {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const t = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(t) * r, y, Math.sin(t) * r];
}

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** Seeded random, so the planet looks the same on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * A planet made of every piece of work: a sphere of dust whose regions take the colour
 * of each area of work, one bright light per piece, and a thin ring of particles around
 * it. It turns slowly; drag sideways to spin it, tap a light to open that piece. Picking
 * a piece from outside (the arrows) turns the planet until that light faces you.
 *
 * Canvas 2D, about 2,600 particles (1,300 on weaker phones), drawn only while on screen.
 * Reduced motion: no auto-spin, and picks jump instead of turning.
 */
export function WorkPlanet({
  items,
  selected,
  onSelect,
  className,
}: {
  items: PlanetItem[];
  selected: number;
  onSelect: (i: number) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ items, selected, onSelect });
  /** Set when the selection changes, so the loop turns to face it. */
  const focusRef = useRef<number | null>(selected);

  useEffect(() => {
    stateRef.current = { items, selected, onSelect };
  }, [items, selected, onSelect]);
  useEffect(() => {
    focusRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = prefersReducedMotion();
    const lite = isLiteDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
    const rand = rng(11);

    // ── Layout on the unit sphere ────────────────────────────────────────────
    const count = stateRef.current.items.length;
    const areas = Math.max(1, ...stateRef.current.items.map((it) => it.area + 1));
    const areaCenters: V3[] = Array.from({ length: areas }, (_, a) => fib(areas, a));
    const perArea: number[] = Array(areas).fill(0);
    const pieces: V3[] = stateRef.current.items.map((it) => {
      const k = perArea[it.area]++;
      const c = areaCenters[it.area];
      // Spiral the pieces of one area around its centre.
      const ang = k * 2.4;
      const spread = 0.16 + 0.11 * Math.sqrt(k);
      const tA: V3 = norm([c[1], -c[0], 0.0001 + c[2] * 0]);
      const tB: V3 = norm([c[1] * tA[2] - c[2] * tA[1], c[2] * tA[0] - c[0] * tA[2], c[0] * tA[1] - c[1] * tA[0]]);
      return norm([
        c[0] + (tA[0] * Math.cos(ang) + tB[0] * Math.sin(ang)) * spread,
        c[1] + (tA[1] * Math.cos(ang) + tB[1] * Math.sin(ang)) * spread,
        c[2] + (tA[2] * Math.cos(ang) + tB[2] * Math.sin(ang)) * spread,
      ]);
    });
    const pieceRgb = stateRef.current.items.map((it) => hexToRgb(it.color));

    // Surface dust: each grain takes the colour of the nearest piece, fading with distance.
    const dustN = lite ? 1000 : 2000;
    const dust: { p: V3; css: string; tint: number; s: number }[] = [];
    for (let i = 0; i < dustN; i++) {
      const p = fib(dustN, i);
      let best = -2;
      let bi = 0;
      for (let k = 0; k < count; k++) {
        const d = p[0] * pieces[k][0] + p[1] * pieces[k][1] + p[2] * pieces[k][2];
        if (d > best) {
          best = d;
          bi = k;
        }
      }
      // best is cos(angle): close to 1 near a piece.
      // Tint in 5 steps, so grains share a handful of colours (fewer colour changes per frame).
      const tint = Math.round(Math.max(0, Math.min(1, (best - 0.82) / 0.16)) * 4) / 4;
      const rgb = pieceRgb[bi] ?? [255, 255, 255];
      const r = Math.round(170 * (1 - tint) + rgb[0] * tint);
      const g = Math.round(180 * (1 - tint) + rgb[1] * tint);
      const b = Math.round(200 * (1 - tint) + rgb[2] * tint);
      dust.push({ p, css: `rgb(${r},${g},${b})`, tint, s: 0.6 + rand() * 0.8 });
    }
    dust.sort((a, b) => (a.css < b.css ? -1 : a.css > b.css ? 1 : 0));

    // A tilted ring of particles.
    const ringN = lite ? 300 : 600;
    const ring = Array.from({ length: ringN }, () => ({
      a: rand() * TAU,
      r: 1.45 + rand() * 0.38 + (rand() < 0.2 ? 0.12 : 0),
      s: 0.7 + rand() * 1.1,
      speed: 0.05 + rand() * 0.05,
    }));

    // Glow sprites, one per piece colour, drawn once.
    const sprite = (rgb: [number, number, number]) => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d")!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.18, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
      grad.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.28)`);
      grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    };
    const sprites = pieceRgb.map(sprite);

    // ── View state ───────────────────────────────────────────────────────────
    let w = 0;
    let h = 0;
    let R = 1;
    let cx = 0;
    let cy = 0;
    let yaw = 0.4;
    let pitch = -0.35;
    let yawV = 0;
    let targetYaw: number | null = null;
    let targetPitch: number | null = null;
    let lastInteract = -1e9;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let lastDraw = 0;
    let projected: { x: number; y: number; z: number }[] = [];

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(w, h) * 0.3;
      cx = w / 2;
      cy = h / 2;
      buildLayers();
    };

    // The parts that never move (the glow around it, the dark body, the rim light) are
    // drawn once per size; each frame only redraws what turns.
    const atmLayer = document.createElement("canvas");
    const bodyLayer = document.createElement("canvas");
    function buildLayers() {
      for (const l of [atmLayer, bodyLayer]) {
        l.width = canvas!.width;
        l.height = canvas!.height;
      }
      const a = atmLayer.getContext("2d")!;
      a.setTransform(dpr, 0, 0, dpr, 0, 0);
      const atm = a.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.55);
      atm.addColorStop(0, "rgba(120,150,255,0.16)");
      atm.addColorStop(0.4, "rgba(209,26,42,0.07)");
      atm.addColorStop(1, "rgba(0,0,0,0)");
      a.fillStyle = atm;
      a.fillRect(0, 0, w, h);

      const b = bodyLayer.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      const body = b.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, "#1a1d26");
      body.addColorStop(1, "#08090c");
      b.fillStyle = body;
      b.beginPath();
      b.arc(cx, cy, R, 0, TAU);
      b.fill();
      // Rim light on the upper-left edge, where the "sun" is.
      const rim = b.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R * 0.6);
      rim.addColorStop(0, "rgba(190,210,255,0.75)");
      rim.addColorStop(0.5, "rgba(190,210,255,0.1)");
      rim.addColorStop(1, "rgba(190,210,255,0)");
      b.strokeStyle = rim;
      b.lineWidth = 1.5;
      b.beginPath();
      b.arc(cx, cy, R, 0, TAU);
      b.stroke();
    }
    const blit = (layer: HTMLCanvasElement) => {
      if (!layer.width || !layer.height) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const rot = (p: V3): V3 => {
      const cyw = Math.cos(yaw);
      const syw = Math.sin(yaw);
      const x1 = p[0] * cyw + p[2] * syw;
      const z1 = -p[0] * syw + p[2] * cyw;
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const y2 = p[1] * cp - z1 * sp;
      const z2 = p[1] * sp + z1 * cp;
      return [x1, y2, z2];
    };

    /** Turn so this piece faces the viewer. */
    const faceTo = (i: number) => {
      const p = pieces[i];
      if (!p) return;
      const ty = Math.atan2(-p[0], p[2]);
      // Keep the turn short: pick the target nearest the current yaw.
      let d = ty - yaw;
      d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
      targetYaw = yaw + d;
      const flat = Math.hypot(p[0], p[2]);
      targetPitch = Math.max(-0.9, Math.min(0.9, Math.atan2(p[1], flat))) - 0.12;
      if (reduced) {
        yaw = targetYaw;
        pitch = targetPitch;
        targetYaw = targetPitch = null;
      }
    };

    const ringTilt = 0.42;
    const draw = (now: number, dt: number) => {
      // Hidden (e.g. the phone page sitting behind the desktop one): nothing to draw.
      if (w < 1 || h < 1 || !canvas.width || !canvas.height) return;
      const { items: its, selected: sel } = stateRef.current;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      blit(atmLayer);

      // Ring, back half (behind the planet).
      const ringPts = ring.map((g) => {
        if (!reduced) g.a += g.speed * dt;
        const x = Math.cos(g.a) * g.r;
        const z = Math.sin(g.a) * g.r;
        // Tilt the ring around the x axis, then apply the planet's pitch for depth.
        const y = z * Math.sin(ringTilt);
        const zz = z * Math.cos(ringTilt);
        return { x: cx + x * R, y: cy + y * R, z: zz, s: g.s };
      });
      ctx.fillStyle = "rgba(255,210,190,0.5)";
      ctx.beginPath();
      for (const p of ringPts) if (p.z < 0) ctx.rect(p.x, p.y, p.s, p.s);
      ctx.fill();

      // The dark body (so back dust doesn't show through) and its rim light.
      blit(bodyLayer);

      // Dust: front-facing grains only, brighter toward the lit edge.
      ctx.globalCompositeOperation = "lighter";
      let css = "";
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const q = rot(d.p);
        if (q[2] < -0.05) continue;
        const light = 0.25 + 0.75 * Math.max(0, q[2]) * (0.6 + 0.4 * Math.max(0, -q[0] * 0.5 - q[1] * 0.5 + 0.5));
        if (d.css !== css) {
          css = d.css;
          ctx.fillStyle = css;
        }
        ctx.globalAlpha = light * (0.35 + d.tint * 0.55);
        const s = d.s * (0.8 + q[2] * 0.6);
        ctx.fillRect(cx + q[0] * R, cy + q[1] * R, s, s);
      }
      ctx.globalAlpha = 1;

      // Pieces of work.
      projected = pieces.map((p) => {
        const q = rot(p);
        return { x: cx + q[0] * R * 1.02, y: cy + q[1] * R * 1.02, z: q[2] };
      });
      const pulse = 0.5 + 0.5 * Math.sin(now / 420);
      projected.forEach((p, i) => {
        if (p.z < -0.1) return;
        const it = its[i];
        const front = Math.max(0, p.z);
        const isSel = i === sel;
        const size = (isSel ? 34 : 18) * (0.55 + front * 0.6);
        ctx.globalAlpha = (it?.dim ? 0.18 : 1) * (0.35 + front * 0.65);
        ctx.drawImage(sprites[i], p.x - size / 2, p.y - size / 2, size, size);
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // Selection ring.
      const sp = projected[sel];
      if (sp && sp.z > -0.1) {
        const c = its[sel]?.color ?? "#fff";
        ctx.strokeStyle = c;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 13 + pulse * 3, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 22 + pulse * 6, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Ring, front half.
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(255,215,195,0.85)";
      ctx.beginPath();
      for (const p of ringPts) if (p.z >= 0) ctx.rect(p.x, p.y, p.s, p.s);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    };

    const step = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (focusRef.current !== null) {
        faceTo(focusRef.current);
        focusRef.current = null;
      }
      if (targetYaw !== null && targetPitch !== null) {
        const k = 1 - Math.exp(-dt * 5);
        yaw += (targetYaw - yaw) * k;
        pitch += (targetPitch - pitch) * k;
        if (Math.abs(targetYaw - yaw) < 0.002 && Math.abs(targetPitch - pitch) < 0.002) targetYaw = targetPitch = null;
      } else if (!dragging) {
        yaw += yawV * dt;
        yawV *= Math.pow(0.08, dt);
        // Slow spin resumes a few seconds after the visitor last touched it.
        if (!reduced && now - lastInteract > 4000) yaw += 0.12 * dt;
      }
      // Full rate while it's being dragged or turning; half rate for the idle spin, while
      // the page scrolls, and on weaker phones.
      const busy = dragging || targetYaw !== null;
      if (now - lastDraw > (!busy || lite || recentlyScrolled() ? 30 : 0)) {
        draw(now, dt);
        lastDraw = now;
      }
      raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    // ── Touch: drag sideways to spin, tap a light to open it ──────────────────
    let dragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastT = 0;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      downX = lastX = e.clientX;
      downY = e.clientY;
      lastT = performance.now();
      targetYaw = targetPitch = null;
      lastInteract = lastT;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      if (Math.abs(e.clientX - downX) > 6) moved = true;
      const now = performance.now();
      const dtm = Math.max(1, now - lastT);
      yaw += (dx / (R || 1)) * 0.9;
      yawV = ((dx / (R || 1)) * 0.9 * 1000) / dtm;
      lastX = e.clientX;
      lastT = now;
      lastInteract = now;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      lastInteract = performance.now();
      if (moved || Math.abs(e.clientY - downY) > 8) return;
      // A tap: the nearest light that faces the viewer, within reach of a finger.
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = -1;
      let bestD = 30;
      projected.forEach((p, i) => {
        if (p.z < 0) return;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best >= 0) stateRef.current.onSelect(best);
    };
    const onCancel = () => {
      dragging = false;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now(), 0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(canvas);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    draw(performance.now(), 0);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
    // The layout is built once from the pieces; selection and dimming are read live from stateRef.
  }, [items.length]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} style={{ touchAction: "pan-y" }} />;
}
