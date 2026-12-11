"use client";

import { useSyncExternalStore } from "react";

/** Near the geographic centre of the Philippines (the clock is for the country, not a town). */
const LAT = 12.88;
const LON = 121.77;
const TZ = "Asia/Manila";
const RAD = Math.PI / 180;

// ── A shared clock that ticks every 20 s, read without re-render storms ───────────
let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((f) => f());
    }, 20_000);
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}
const getNow = () => now || Date.now();
const getServerNow = () => 0;

/** Year, month, day in Manila for a moment in time. */
function manilaDate(t: number) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
  const [y, m, d] = parts.split("-").map(Number);
  return { y, m, d };
}

/**
 * Sunrise and sunset (ms since epoch) in the Philippines on a Manila calendar day, with NOAA's
 * general solar position equations (accurate to about a minute).
 */
function sunTimes(y: number, m: number, d: number) {
  const dayStart = Date.UTC(y, m - 1, d);
  const n = Math.round((dayStart - Date.UTC(y, 0, 1)) / 86_400_000) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eq =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const ha =
    Math.acos(Math.cos(90.833 * RAD) / (Math.cos(LAT * RAD) * Math.cos(decl)) - Math.tan(LAT * RAD) * Math.tan(decl)) / RAD;
  const rise = 720 - 4 * (LON + ha) - eq; // minutes after 00:00 UTC
  const set = 720 - 4 * (LON - ha) - eq;
  return { rise: dayStart + rise * 60_000, set: dayStart + set * 60_000 };
}

/** How lit the moon is (0 to 1) and whether it's waxing, from a known new moon. */
function moonPhase(t: number) {
  const synodic = 29.530588853;
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);
  const age = ((((t - knownNew) / 86_400_000) % synodic) + synodic) % synodic;
  return { lit: (1 - Math.cos((2 * Math.PI * age) / synodic)) / 2, waxing: age < synodic / 2 };
}

function span(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

const W = 260;
const H = 118;
const CX = W / 2;
const BASE = 96;
const R = 104;

/** A point on the flattened sky arc, t from 0 (east horizon) to 1 (west horizon). */
function arcPoint(t: number) {
  const a = Math.PI * (1 - t);
  return { x: CX + Math.cos(a) * R, y: BASE - Math.sin(a) * R * 0.72 };
}

/**
 * The sky over the Philippines right now: the sun moving along its arc by day, the moon (with
 * its real phase) by night, and when the next sunrise or sunset is.
 */
export function SkyClock() {
  const t = useSyncExternalStore(subscribe, getNow, getServerNow);
  if (!t) return <div className="h-[118px]" aria-hidden="true" />;

  const today = manilaDate(t);
  const sun = sunTimes(today.y, today.m, today.d);
  const isDay = t >= sun.rise && t < sun.set;

  // Night runs from the last sunset to the next sunrise.
  let nightStart = sun.set;
  let nightEnd = sunTimes(today.y, today.m, today.d + 1).rise;
  if (t < sun.rise) {
    nightStart = sunTimes(today.y, today.m, today.d - 1).set;
    nightEnd = sun.rise;
  }
  const progress = isDay ? (t - sun.rise) / (sun.set - sun.rise) : (t - nightStart) / (nightEnd - nightStart);
  const p = arcPoint(Math.min(1, Math.max(0, progress)));
  const moon = moonPhase(t);

  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(t);
  const status = isDay
    ? `Sunset in ${span(sun.set - t)}`
    : `Sunrise in ${span(nightEnd - t)} · moon ${Math.round(moon.lit * 100)}% lit`;

  // The moon's lit part: a circle with a second, offset dark circle over it.
  const shadowShift = (moon.waxing ? -1 : 1) * moon.lit * 2 * 7;

  return (
    <figure aria-label={`${time} in the Philippines. ${status}.`} className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full max-w-[300px]" aria-hidden="true">
        <defs>
          <radialGradient id="sky-sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3d6" />
            <stop offset="35%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#ff5a1f" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sky-moon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <clipPath id="sky-above">
            <rect x="0" y="0" width={W} height={BASE} />
          </clipPath>
        </defs>
        {/* Stars at night. */}
        {!isDay &&
          [
            [28, 22],
            [64, 46],
            [96, 14],
            [150, 30],
            [188, 12],
            [214, 48],
            [238, 26],
            [120, 52],
          ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.7 : 1.1} fill="#fff" opacity={0.25 + (i % 4) * 0.12} />)}
        {/* The path across the sky, and the part already travelled. */}
        <path
          d={`M ${CX - R} ${BASE} A ${R} ${R * 0.72} 0 0 1 ${CX + R} ${BASE}`}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeDasharray="2 4"
        />
        <path
          d={`M ${CX - R} ${BASE} A ${R} ${R * 0.72} 0 0 1 ${p.x.toFixed(1)} ${p.y.toFixed(1)}`}
          fill="none"
          stroke={isDay ? "rgba(255,154,60,0.7)" : "rgba(200,210,255,0.45)"}
          strokeWidth="1.2"
        />
        {/* Horizon. */}
        <line x1="8" y1={BASE} x2={W - 8} y2={BASE} stroke="rgba(255,255,255,0.22)" />
        <g clipPath="url(#sky-above)">
          {isDay ? (
            <>
              <circle cx={p.x} cy={p.y} r="18" fill="url(#sky-sun)" />
              <circle cx={p.x} cy={p.y} r="5" fill="#fff1cf" />
            </>
          ) : (
            <>
              <circle cx={p.x} cy={p.y} r="16" fill="url(#sky-moon)" />
              <circle cx={p.x} cy={p.y} r="6.5" fill="#e9ecf5" />
              <circle cx={p.x + shadowShift} cy={p.y} r="6.6" fill="#101114" opacity={moon.lit > 0.97 ? 0 : 0.92} />
            </>
          )}
        </g>
        {/* East and west, where the sun comes up and goes down. */}
        <text x="8" y={H - 4} fontSize="8" fill="rgba(255,255,255,0.35)" fontFamily="var(--font-mono)">
          E
        </text>
        <text x={W - 14} y={H - 4} fontSize="8" fill="rgba(255,255,255,0.35)" fontFamily="var(--font-mono)">
          W
        </text>
      </svg>
      <figcaption className="mt-4">
        <span className="block font-[family-name:var(--font-mono)] text-2xl text-text tabular-nums">{time}</span>
        <span className="mt-1 block text-[13px] text-text-muted">in the Philippines · {status}</span>
      </figcaption>
    </figure>
  );
}
