"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ALL_PARTS_COUNT, AREAS, partLink } from "@/lib/content/areas";
import { PLANETS, stepBody } from "@/lib/system/layout";
import type { SystemScreen, SystemSelection } from "./SolarSystem";

const pad = (n: number) => String(n).padStart(2, "0");

/** What the text column shows for one selectable thing: a piece of work, or an area node on the sun. */
interface Item {
  name: string;
  stage?: string;
  summary: string;
  tech: string[];
  /** Where it comes from (a project or site), shown under the name. */
  meta?: string;
  link?: { href: string; label: string; external: boolean } | null;
}

const SUN_COLOR = "#D11A2A";
const SUN_PART = "#ff8a6a";

/** The sun is "All work": one node per area. */
const SUN_ITEMS: Item[] = AREAS.map((a) => ({
  name: a.name,
  summary: a.pitch,
  tech: [],
  meta: `${a.parts.length} ${a.parts.length === 1 ? "piece" : "pieces"} of work`,
}));

interface SystemOverlayProps {
  visible: boolean;
  selection: SystemSelection;
  onPlanet: (i: number) => void;
  onPart: (i: number) => void;
  screenRef: React.MutableRefObject<SystemScreen>;
  /** Leave the system for the section above (About) or below (Skills). */
  onLeave: (to: "about" | "skills") => void;
  /** Set when the visitor tried to scroll while the system holds the page. */
  nudge?: { dir: "up" | "down"; n: number } | null;
}

/**
 * One of the two ways out of the system. Big enough to read as a button, numbered like
 * the nav index. When a blocked scroll points its way it lights up red and says why.
 */
function ExitButton({
  to,
  onClick,
  lit,
  className,
}: {
  to: "about" | "skills";
  onClick: () => void;
  lit: boolean;
  className: string;
}) {
  const up = to === "about";
  return (
    <div className={`pointer-events-none absolute flex flex-col ${className}`}>
      <button
        type="button"
        onClick={onClick}
        aria-label={up ? "Back up to About" : "Continue down to Skills"}
        className={`pointer-events-auto group relative inline-flex items-center gap-3 border px-3.5 py-2.5 text-left backdrop-blur-sm transition-[border-color,background-color,box-shadow] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent lg:px-4 lg:py-3 ${
          lit
            ? "border-accent bg-[#2a0a0e]/85 shadow-[0_0_0_1px_#D11A2A,0_10px_40px_-10px_rgba(209,26,42,0.7)]"
            : "border-white/30 bg-[#0A0C0F]/80 hover:border-white/70 hover:bg-[#14161a]/90"
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center border text-[15px] transition-colors duration-300 lg:h-9 lg:w-9 ${
            lit ? "border-accent bg-accent text-white" : "border-white/25 text-white group-hover:border-white/60"
          }`}
        >
          <span className={`transition-transform duration-300 ${up ? "group-hover:-translate-y-0.5" : "group-hover:translate-y-0.5"} ${lit ? (up ? "animate-[exitUp_0.9s_ease-in-out_infinite]" : "animate-[exitDown_0.9s_ease-in-out_infinite]") : ""}`}>
            {up ? "↑" : "↓"}
          </span>
        </span>
        <span className="block">
          <span className="block font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.18em] text-white/50 lg:text-[10px]">
            {up ? "01 · Back up" : "03 · Next"}
          </span>
          <span className="mt-0.5 block font-[family-name:var(--font-display)] text-[15px] font-bold leading-none tracking-[-0.01em] text-white lg:text-[18px]">
            {up ? "About" : "Skills"}
          </span>
        </span>
      </button>
    </div>
  );
}

/** Key for the map: what a planet, its bright dots and the sun stand for. */
function Legend() {
  const item = "flex items-center gap-2";
  return (
    <p className="flex items-center gap-5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.14em] text-white/45">
      <span className={item}>
        <span aria-hidden="true" className="block h-3 w-3 rounded-full border border-dashed border-white/50" />
        Planet = an area of work
      </span>
      <span className={item}>
        <span aria-hidden="true" className="block h-2 w-2 rounded-full bg-white/75 shadow-[0_0_6px_rgba(255,255,255,0.6)]" />
        Bright dot = one piece of work
      </span>
      <span className={item}>
        <span aria-hidden="true" className="block h-2.5 w-2.5 rounded-full bg-accent shadow-[0_0_8px_#D11A2A]" />
        Sun = all work
      </span>
    </p>
  );
}

/** "fransiscos-coffee.vercel.app" from a full link, so visitors see where the button goes. */
function hostOf(href: string) {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The column's main link: a case study (client-side route), contact (hash link) or an outside site. */
function CtaLink({
  cta,
  className,
  style,
  children,
}: {
  cta: { href: string; external: boolean };
  className: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  if (cta.external) {
    return (
      <a href={cta.href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
        {children}
      </a>
    );
  }
  if (cta.href.startsWith("/#")) {
    // A plain hash link, so the site's scroll handling treats it as navigation.
    return (
      <a href={cta.href} className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link href={cta.href} className={className} style={style}>
      {children}
    </Link>
  );
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
      {dir === "left" ? <path d="M10 3 5 8l5 5" /> : <path d="m6 3 5 5-5 5" />}
    </svg>
  );
}

/**
 * The sun's text column: every area and every piece of work in one plain list, so
 * nobody has to explore the planets to find something. Picking a piece flies there.
 */
function AllWork({ selectedArea, onPick }: { selectedArea: number; onPick: (area: number, part: number) => void }) {
  return (
    <div
      data-native-scroll=""
      className="pointer-events-auto mt-6 max-h-[46vh] min-h-0 overflow-y-auto border-t border-dashed border-white/15 pr-2 pt-4 [scrollbar-width:thin]"
    >
      <ul className="space-y-4">
        {AREAS.map((a, i) => {
          const col = PLANETS[i]?.colorA ?? "#fff";
          const on = i === selectedArea;
          return (
            <li key={a.slug}>
              <button
                type="button"
                onClick={() => onPick(i, 0)}
                className="group flex w-full items-center gap-2 text-left font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                style={{ color: on ? "#fff" : "rgba(255,255,255,0.7)" }}
              >
                <span aria-hidden="true" className="block h-2 w-2 shrink-0 rounded-full" style={{ background: col, boxShadow: on ? `0 0 10px ${col}` : "none" }} />
                {a.name}
                <span className="text-white/35">{pad(a.parts.length)}</span>
              </button>
              <ul className="mt-1.5 space-y-0.5 border-l border-white/10 pl-4">
                {a.parts.map((pt, j) => (
                  <li key={`${a.slug}-${pt.name}`}>
                    <button
                      type="button"
                      onClick={() => onPick(i, j)}
                      className="group flex w-full items-baseline justify-between gap-3 py-0.5 text-left text-[13px] text-white/65 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span>{pt.name}</span>
                      <span className="shrink-0 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.1em] text-white/35 group-hover:text-white/60">
                        {pt.from}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Words and controls for the project solar system. The wrapper is pointer
 * transparent; only buttons and links opt back in. While the system is showing the
 * page is locked, so the About and Skills buttons are the ways out.
 */
export function SystemOverlay({ visible, selection, onPlanet, onPart, screenRef, onLeave, nudge }: SystemOverlayProps) {
  // Which exit a blocked scroll pointed at, shown for a moment.
  const [lit, setLit] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    if (!nudge) return;
    // Defer so the highlight isn't set synchronously inside the effect.
    const on = setTimeout(() => setLit(nudge.dir), 0);
    const off = setTimeout(() => setLit(null), 2600);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
  }, [nudge]);
  useEffect(() => {
    if (visible) return;
    const t = setTimeout(() => setLit(null), 0);
    return () => clearTimeout(t);
  }, [visible]);

  // The sun (planet -1) is selectable too: it is "All work", one node per area.
  const isSun = selection.planet < 0;
  const area = AREAS[selection.planet] ?? AREAS[0]!;
  const parts: Item[] = isSun
    ? SUN_ITEMS
    : area.parts.map((p) => ({
        name: p.name,
        stage: p.stage,
        summary: p.summary,
        tech: p.tech,
        meta: p.context ?? `From ${p.from}`,
        link: partLink(p),
      }));
  const part = parts[selection.part] ?? parts[0];
  const layout = PLANETS[selection.planet] ?? PLANETS[0]!;
  const c0 = isSun ? SUN_COLOR : layout.colorA;
  const c1 = isSun ? SUN_PART : layout.partColor;
  const total = AREAS.length;
  const bodyKey = isSun ? "sun" : area.slug;
  const partWord = isSun ? "Area" : "Piece";

  // Heading for the selected body.
  const eyebrow = isSun
    ? `The sun · ${pad(total)} areas · ${pad(ALL_PARTS_COUNT)} pieces`
    : `Planet ${pad(selection.planet + 1)} / ${pad(total)}`;
  const title = isSun ? "All work" : area.name;
  const pitch = isSun ? "Every piece of work in one list. Pick one to fly to it." : area.pitch;
  const statusLine = isSun
    ? "Each dot on the ring is an area"
    : `${parts.length} ${parts.length === 1 ? "piece" : "pieces"} of work`;
  // The column's main link belongs to the selected piece: its case study or the site itself.
  const cta = isSun ? null : (part?.link ?? null);

  // ── Labels pinned to the part orbs (positions come from the canvas each frame) ──
  const markerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tagRef = useRef<HTMLDivElement>(null);
  const selRef = useRef(selection);
  useEffect(() => {
    selRef.current = selection;
  }, [selection]);

  useEffect(() => {
    if (!visible) return;
    let raf = 0;
    const tick = () => {
      const s = screenRef.current;
      const sel = selRef.current;
      markerRefs.current.forEach((el, i) => {
        if (!el) return;
        const p = s.parts[i];
        const show = s.ready && !!p && p.front;
        el.style.opacity = show ? (i === sel.part ? "0" : "1") : "0";
        el.style.pointerEvents = show && i !== sel.part ? "auto" : "none";
        if (p) el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      });
      const tag = tagRef.current;
      const p = s.parts[sel.part];
      if (tag) {
        const show = s.ready && !!p;
        tag.style.opacity = show ? "1" : "0";
        if (p) {
          tag.style.transform = `translate(${p.x}px, ${p.y}px)`;
          // Put the name on whichever side has room. Phones show the name in the
          // sheet below, so the ring alone marks the part there.
          const vw = window.innerWidth;
          const need = 70 + (tag.textContent?.length ?? 20) * 7.6;
          tag.dataset.flip = String(vw - p.x < need && p.x > vw - p.x);
          tag.dataset.compact = String(vw < 640);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, screenRef]);

  const prevPlanet = () => onPlanet(stepBody(selection.planet, -1));
  const nextPlanet = () => onPlanet(stepBody(selection.planet, 1));
  const prevPart = () => onPart((selection.part - 1 + parts.length) % parts.length);
  const nextPart = () => onPart((selection.part + 1) % parts.length);

  const btn =
    "sys-arrow pointer-events-auto inline-flex h-9 w-9 items-center justify-center border border-white/30 bg-[#0A0C0F]/85 text-white transition-colors duration-200 hover:border-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  const partTicks = (
    <div className="flex items-center gap-1.5" role="group" aria-label="Parts">
      {parts.map((pt, i) => (
        <button
          key={pt.name}
          type="button"
          onClick={() => onPart(i)}
         
          aria-label={`${pad(i + 1)} ${pt.name}`}
          aria-current={i === selection.part ? "true" : undefined}
          className="pointer-events-auto group flex h-6 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span
            className="block h-[3px] transition-all duration-300"
            style={{
              width: i === selection.part ? 22 : 8,
              background: i === selection.part ? c0 : "rgba(255,255,255,0.28)",
            }}
          />
        </button>
      ))}
    </div>
  );

  const partBody = part && (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${bodyKey}-${selection.part}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center justify-between gap-3 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.16em]">
          <span className="text-white/45">
            {`${partWord} ${pad(selection.part + 1)} / ${pad(parts.length)}`}
          </span>
          {part.stage && <span style={{ color: c1 }}>[ {part.stage} ]</span>}
        </div>
        <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold leading-tight tracking-tight text-white">
          {part.name}
        </p>
        {part.meta && (
          <p className="mt-1.5 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.12em] text-white/50">
            {part.meta}
          </p>
        )}
        <p className="mt-2 text-[13px] leading-relaxed text-white/65">{part.summary}</p>
        {part.tech.length > 0 && (
          <p className="mt-3 font-[family-name:var(--font-mono)] text-[11px] leading-relaxed text-white/45">
            {part.tech.join(" / ")}
          </p>
        )}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      data-system-ui=""
      className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-700"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {/* Spoken summary of the current planet and part */}
      <p className="sr-only" aria-live="polite">
        {title}, {partWord.toLowerCase()} {selection.part + 1} of {parts.length}: {part?.name}. {part?.summary}
      </p>

      {/* ── Markers on the planet ─────────────────────────────────────────── */}
      {parts.map((pt, i) => (
        <button
          key={`${bodyKey}-${pt.name}`}
          ref={(el) => {
            markerRefs.current[i] = el;
          }}
          type="button"
          tabIndex={-1}
          onClick={() => onPart(i)}
         
          aria-label={pt.name}
          className="absolute left-0 top-0 flex h-7 w-7 items-center justify-center font-[family-name:var(--font-mono)] text-[9px] text-white/70 opacity-0 transition-opacity duration-300"
        >
          <span className="translate-x-[14px] -translate-y-[12px]">{pad(i + 1)}</span>
        </button>
      ))}
      <div ref={tagRef} aria-hidden="true" className="group absolute left-0 top-0 opacity-0 transition-opacity duration-300">
        <span className="absolute -left-[13px] -top-[13px] block h-[26px] w-[26px] rounded-full border" style={{ borderColor: c0 }} />
        <span
          className="absolute left-[13px] top-0 block h-px w-10 group-data-[compact=true]:hidden group-data-[flip=true]:left-auto group-data-[flip=true]:right-[13px]"
          style={{ background: `linear-gradient(to right, ${c0}, transparent)` }}
        />
        <span className="absolute left-[58px] -top-[9px] whitespace-nowrap font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-white group-data-[compact=true]:hidden group-data-[flip=true]:left-auto group-data-[flip=true]:right-[58px]">
          {pad(selection.part + 1)} · {part?.name}
        </span>
      </div>


      {/* ── Ways out: scrolling is locked while the system shows ─────────── */}
      <ExitButton
        to="about"
        lit={lit === "up"}
        onClick={() => onLeave("about")}
        className="left-4 top-[4.25rem] lg:left-auto lg:right-10 lg:top-[6.75rem] xl:right-14"
      />
      <ExitButton
        to="skills"
        lit={lit === "down"}
        onClick={() => onLeave("skills")}
        className="right-4 top-[4.25rem] lg:bottom-[6rem] lg:right-10 lg:top-auto xl:right-14"
      />
      {/* Said once a blocked scroll happens: why nothing moved, and where to click. */}
      <AnimatePresence>
        {lit && (
          <motion.p
            key={lit}
            role="status"
            initial={{ opacity: 0, y: lit === "up" ? -6 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className={`pointer-events-none absolute z-10 max-w-[15rem] border border-white/15 bg-[#0A0C0F]/90 px-3 py-2 font-[family-name:var(--font-mono)] text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/80 ${
              lit === "up"
                ? "left-4 top-[8.25rem] lg:left-auto lg:right-10 lg:top-[11.25rem] xl:right-14"
                : "right-4 top-[8.25rem] text-right lg:bottom-[10.5rem] lg:right-10 lg:top-auto xl:right-14"
            }`}
          >
            Scrolling is paused on the work. {lit === "up" ? "Use ↑ About to go back up." : "Use Skills ↓ to keep going."}
          </motion.p>
        )}
      </AnimatePresence>

      {/* ── Desktop: text column ─────────────────────────────────────────── */}
      {/* Kept between the top bar and the section index in the bottom-left corner, so a
          long list scrolls inside its own box instead of running under the index. */}
      <div className="absolute bottom-[11rem] left-10 top-[7rem] hidden w-[23rem] flex-col justify-center lg:flex xl:left-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={bodyKey}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* The lighter planet colour, so the label stays readable on the dark sky. */}
            <p className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.18em]" style={{ color: isSun ? c0 : layout.colorB }}>
              {eyebrow}
            </p>
            <h3 className="mt-3 font-[family-name:var(--font-display)] text-5xl font-bold leading-[0.95] tracking-[-0.03em] text-white">
              {title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-white/60">{pitch}</p>
            <p className="mt-3 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.12em] text-white/40">
              {statusLine}
            </p>
          </motion.div>
        </AnimatePresence>

        {isSun ? (
          <AllWork selectedArea={selection.part} onPick={(i, j) => {
            onPlanet(i);
            onPart(j);
          }} />
        ) : (
          <div className="mt-6 border-t border-dashed border-white/15 pt-5">{partBody}</div>
        )}

        {!isSun && parts.length > 1 && (
          <div className="mt-5 flex items-center gap-3">
            <button type="button" onClick={prevPart} aria-label={`Previous ${partWord.toLowerCase()}`} className={btn}>
              <Arrow dir="left" />
            </button>
            <button type="button" onClick={nextPart} aria-label={`Next ${partWord.toLowerCase()}`} className={btn}>
              <Arrow dir="right" />
            </button>
            <div className="ml-1">{partTicks}</div>
          </div>
        )}

        {cta && (
          <CtaLink
            cta={cta}
            className="pointer-events-auto group relative mt-6 inline-flex w-fit self-start items-stretch border border-[var(--cta)] bg-[color-mix(in_srgb,var(--cta)_14%,#0A0C0F)] font-[family-name:var(--font-mono)] uppercase text-white shadow-[0_0_20px_-8px_var(--cta)] transition-[background-color,box-shadow] duration-300 hover:bg-[color-mix(in_srgb,var(--cta)_26%,#0A0C0F)] hover:shadow-[0_0_32px_-6px_var(--cta)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            style={{ "--cta": c0 } as React.CSSProperties}
          >
            {/* Corner ticks, like the page's own frame. */}
            <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t border-white" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b border-r border-white" />
            {/* A soft light that sweeps across on hover. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[420%]" />
            </span>
            <span className="relative flex flex-col justify-center gap-1 py-2.5 pl-4 pr-5">
              <span className="text-[9px] tracking-[0.22em] text-white/50">
                {cta.external ? "Open the project" : "Read more"}
              </span>
              <span className="text-[12px] tracking-[0.16em]">{cta.label}</span>
              {cta.external && hostOf(cta.href) && (
                <span className="text-[10px] normal-case tracking-[0.02em] text-white/55">{hostOf(cta.href)}</span>
              )}
            </span>
            <span
              aria-hidden="true"
              className="relative flex w-11 items-center justify-center border-l border-[var(--cta)] bg-[color-mix(in_srgb,var(--cta)_30%,transparent)] text-[14px] transition-colors duration-300 group-hover:bg-[var(--cta)]"
            >
              <span className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                {cta.external ? "↗" : "→"}
              </span>
            </span>
          </CtaLink>
        )}
      </div>

      {/* ── Desktop: orbit rail (planet switcher) ────────────────────────── */}
      <div className="absolute inset-x-0 bottom-7 hidden flex-col items-center gap-3 lg:flex">
        <Legend />
        <div className="flex items-center gap-4">
          <button type="button" onClick={prevPlanet} aria-label="Previous planet" className={btn}>
            <Arrow dir="left" />
          </button>
          <div className="relative flex items-center gap-1" role="group" aria-label="Planets">
            <span aria-hidden="true" className="absolute inset-x-3 top-1/2 h-px bg-white/12" />
            <button
              type="button"
              onClick={() => onPlanet(-1)}
              aria-current={isSun ? "true" : undefined}
              aria-label={`The sun: all work, ${ALL_PARTS_COUNT} pieces`}
              className="pointer-events-auto relative mr-3 flex items-center gap-2 bg-[#0A0C0F] px-3 py-2 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              style={{ color: isSun ? "#fff" : "rgba(209,26,42,0.9)" }}
            >
              <span
                className="block rounded-full bg-accent transition-all duration-300"
                style={{ width: isSun ? 11 : 9, height: isSun ? 11 : 9, boxShadow: isSun ? "0 0 16px #D11A2A" : "0 0 8px #D11A2A" }}
              />
              All work
              <span className="text-white/45">{pad(ALL_PARTS_COUNT)}</span>
            </button>
            {AREAS.map((p, i) => {
              const active = i === selection.planet;
              const col = PLANETS[i]?.colorA ?? "#fff";
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => onPlanet(i)}
                  aria-label={`${p.name}, ${p.parts.length} ${p.parts.length === 1 ? "piece" : "pieces"}`}
                  title={p.name}
                  aria-current={active ? "true" : undefined}
                  className="pointer-events-auto relative flex items-center gap-2 bg-[#0A0C0F] px-2.5 py-2 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  style={{ color: active ? "#fff" : "rgba(255,255,255,0.45)" }}
                >
                  <span
                    className="block rounded-full transition-all duration-300"
                    style={{
                      width: active ? 10 : 7,
                      height: active ? 10 : 7,
                      background: col,
                      boxShadow: active ? `0 0 14px ${col}` : "none",
                      opacity: active ? 1 : 0.6,
                    }}
                  />
                  {/* With seven planets every name only fits on very wide screens (it ran into the
                      corner nav at 1440 px); otherwise just the selected one. */}
                  <span className={active ? "" : "hidden min-[1680px]:inline"}>{p.name}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={nextPlanet} aria-label="Next planet" className={btn}>
            <Arrow dir="right" />
          </button>
        </div>
      </div>

      {/* ── Phones and tablets: sheet under the planet ───────────────────── */}
      <div className="absolute inset-x-3 bottom-3 lg:hidden">
        <div className="border border-white/12 bg-[#0A0C0F]/88 p-4 backdrop-blur-xl" style={{ borderTopColor: c0 }}>
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={prevPlanet} aria-label="Previous planet" className={btn}>
              <Arrow dir="left" />
            </button>
            <div className="min-w-0 text-center">
              <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.16em]" style={{ color: c0 }}>
                {eyebrow}
              </p>
              <p className="mt-1 truncate font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white">
                {title}
              </p>
              <p className="mt-1 font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.12em] text-white/40">
                {isSun ? "Each dot on the ring is an area" : "Planet = an area · dots = pieces of work"}
              </p>
            </div>
            <button type="button" onClick={nextPlanet} aria-label="Next planet" className={btn}>
              <Arrow dir="right" />
            </button>
          </div>
          <div className="mt-3 border-t border-dashed border-white/15 pt-3 [&_p:nth-of-type(2)]:line-clamp-3">{partBody}</div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {parts.length > 1 && (
                <>
                  <button type="button" onClick={prevPart} aria-label={`Previous ${partWord.toLowerCase()}`} className={btn}>
                    <Arrow dir="left" />
                  </button>
                  <button type="button" onClick={nextPart} aria-label={`Next ${partWord.toLowerCase()}`} className={btn}>
                    <Arrow dir="right" />
                  </button>
                </>
              )}
            </div>
            {cta && (
              <CtaLink
                cta={cta}
                className="pointer-events-auto inline-flex items-center gap-2 border border-[var(--cta)] bg-[color-mix(in_srgb,var(--cta)_16%,transparent)] px-3 py-2 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-white shadow-[0_0_14px_-6px_var(--cta)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                style={{ "--cta": c0 } as React.CSSProperties}
              >
                {cta.external ? cta.label : "Case study"} {cta.external ? "↗" : "→"}
              </CtaLink>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
