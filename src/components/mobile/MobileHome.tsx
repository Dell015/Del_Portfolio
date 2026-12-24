"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiArrowRight, FiArrowUpRight, FiChevronLeft, FiChevronRight, FiFacebook, FiGithub, FiLinkedin, FiPhone } from "react-icons/fi";
import { useSnapScroll } from "@/components/SmoothScroll";
import { Reveal } from "@/components/motion/Reveal";
import { EASE } from "@/components/motion/tokens";
import { CyclingText } from "@/components/hero/CyclingText";
import { ContactForm } from "@/components/footer/ContactForm";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { PhotoViewer } from "@/components/quicklook/PhotoViewer";
import { HeroDots } from "./HeroDots";
import { WorkPlanet } from "./WorkPlanet";
import { BlackHole } from "./BlackHole";
import { ALL_PIECES, FEATURED_PIECES, PartLink, PieceCard } from "./WorkPieces";
import { ALSO_USED_ICONS, TECH_ICONS } from "@/components/skills/techIcons";
import { CountUp, ScrollProgress, Starfield } from "./Ambient";
import { clamp01, prefersReducedMotion } from "./fx";
import { site, bio, contact, contactForm, resume, footer, facts, stats } from "@/lib/content/site";
import { AREAS } from "@/lib/content/areas";
import { ALSO_USED, STACK_CATEGORIES, TECH, projectsUsing } from "@/lib/content/stack";
import { background, moments, momentPhotos, type DiscoveredPhoto } from "@/lib/content/timeline";
import "@/components/quicklook/quicklook.css";
import "./mobile-fx.css";

const mono = "font-[family-name:var(--font-mono)]";
const display = "font-[family-name:var(--font-display)]";
const wrap = "mx-auto w-full max-w-3xl px-5 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/**
 * The light page: phones, small tablets, reduced motion and no WebGL. It is also the
 * server HTML, so it's what search engines and AI readers see. One column, real content
 * first, no 3D. The desktop's ideas come back in light form: a dot portrait, a small
 * solar system for the work, a backdrop of stars, a timeline that draws itself and a
 * black hole at the end. All of it moves or fades only, and rests while off screen.
 */
export function MobileHome({
  contactEnabled,
  photosBySlug,
}: {
  contactEnabled: boolean;
  photosBySlug: Record<string, DiscoveredPhoto[]>;
}) {
  const { unlockScroll } = useSnapScroll();
  // The scroll container starts locked for the desktop intro; nothing here needs that.
  useEffect(() => {
    unlockScroll();
  }, [unlockScroll]);

  return (
    <div className="light-page relative min-h-screen bg-[#0d0e11] text-text">
      <Starfield />
      <ScrollProgress />
      <main id="main" tabIndex={-1} className="relative z-10 outline-none">
        <Hero />
        <About />
        <Work />
        <Skills />
        <Track photosBySlug={photosBySlug} />
        <Resume />
      </main>
      <div className="relative z-10">
        <Contact contactEnabled={contactEnabled} />
      </div>
    </div>
  );
}

/** Words rise into place one after another, from behind a line. */
function RiseWords({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  const words = text.split(/(\s+)/);
  return (
    <span className={className}>
      {words.map((w, i) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              data-reveal=""
              className="inline-block"
              initial={reduced ? false : { y: "105%" }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, margin: "-8% 0px" }}
              transition={{ duration: 0.7, ease: EASE.out, delay: delay + i * 0.035 }}
            >
              {w}
            </motion.span>
          </span>
        ),
      )}
    </span>
  );
}

function SectionHead({ title, accent, intro }: { title: string; accent: string; intro?: string }) {
  return (
    <div>
      <h2 className={`${display} text-[clamp(2rem,8vw,3rem)] font-bold leading-[1.02] tracking-tight`}>
        <RiseWords text={title.trim()} />{" "}
        <RiseWords text={accent} className="text-accent" delay={0.12} />
      </h2>
      {intro && (
        <Reveal delay={0.15}>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/60">{intro}</p>
        </Reveal>
      )}
    </div>
  );
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function Hero() {
  const links = [
    { label: "GitHub", href: contact.github, Icon: FiGithub },
    { label: "LinkedIn", href: contact.linkedin, Icon: FiLinkedin },
    { label: "Facebook", href: contact.facebook, Icon: FiFacebook },
  ];
  return (
    <section id="hero" data-snap-section="" className="relative overflow-hidden">
      {/* A quiet red glow behind the portrait. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(209,26,42,0.55), transparent 65%)" }}
      />
      {/* The portrait, rebuilt from dots. Tap it for a ripple. */}
      <div className="m-portrait-breathe absolute inset-x-0 top-12 h-[54svh]">
        <HeroDots className="m-hero-dots absolute inset-0 h-full w-full" />
      </div>
      <div className={`${wrap} relative flex min-h-[100svh] flex-col justify-end pb-12 pt-[46svh] md:pb-44`}>
        <h1 className={`${display} text-[clamp(2.9rem,13vw,5.5rem)] font-bold leading-[0.92] tracking-[-0.03em]`}>
          <RiseWords text={site.name} delay={0.2} />
          <span className="sr-only">, full-stack developer: web and mobile apps with Next.js, React, TypeScript and Supabase</span>
        </h1>
        <Reveal delay={0.35}>
          <p aria-hidden="true" className={`mt-3 ${display} text-[clamp(1.5rem,6.5vw,2.4rem)] font-semibold leading-tight text-white/90`}>
            Full-stack developer.
          </p>
          <p className={`mt-1 ${display} text-[clamp(1.25rem,5vw,1.8rem)] font-medium text-white/60`}>
            I&apos;m a <CyclingText tone="text-[#ff5a66]" inline fit />
          </p>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/70">{bio.short}</p>
        </Reveal>
        <Reveal delay={0.45}>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#projects"
              className={`m-press m-sheen m-glow inline-flex items-center gap-2 bg-accent px-5 py-3 ${display} text-sm font-semibold text-white ${focus}`}
            >
              See the work <span aria-hidden="true">↓</span>
            </a>
            <a href="#contact" className={`m-press inline-flex items-center gap-2 border border-white/25 bg-white/[0.03] px-5 py-3 ${display} text-sm font-semibold text-white ${focus}`}>
              Get in touch
            </a>
          </div>
          <div className="mt-7">
            <ul className="flex flex-wrap gap-2">
              {links.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={`m-press flex h-10 w-10 items-center justify-center border border-white/15 bg-white/[0.03] text-white/80 ${focus}`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── About ───────────────────────────────────────────────────────────────────

function About() {
  return (
    <section id="about" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="Web and mobile apps," accent="front end to back end." />
        <dl className="mt-8 grid grid-cols-2 border-l border-t border-white/10">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06} className="border-b border-r border-white/10 p-4">
              <dt className="sr-only">{s.label}</dt>
              <dd className={`${display} text-4xl font-bold leading-none text-white`}>
                <CountUp value={s.value} />
                <span className="text-accent">.</span>
              </dd>
              <p aria-hidden="true" className="mt-2 text-[13px] leading-snug text-white/50">
                {s.label}
              </p>
            </Reveal>
          ))}
        </dl>
        <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {facts.map((f, i) => (
            <Reveal as="li" key={f} delay={i * 0.04} className="flex gap-4 py-3.5 text-[15px] text-white/75">
              <span className={`${mono} pt-0.5 text-[11px] text-accent-text`}>{String(i + 1).padStart(2, "0")}</span>
              {f}
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ─── Work ────────────────────────────────────────────────────────────────────

function Work() {
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const list = filter === null ? ALL_PIECES.map((_, i) => i) : ALL_PIECES.flatMap((p, i) => (p.area === filter ? [i] : []));
  const pos = Math.max(0, list.indexOf(sel));
  const piece = ALL_PIECES[sel] ?? ALL_PIECES[0]!;
  const area = AREAS[piece.area]!;
  const items = useMemo(() => ALL_PIECES.map((p) => ({ color: p.color, area: p.area, dim: filter !== null && p.area !== filter })), [filter]);

  const step = (d: number) => setSel(list[(pos + d + list.length) % list.length] ?? 0);
  const pickArea = (a: number | null) => {
    setFilter(a);
    if (a !== null && ALL_PIECES[sel]?.area !== a) setSel(ALL_PIECES.findIndex((p) => p.area === a));
  };
  const onPlanetPick = useCallback((i: number) => {
    setSel(i);
    setFilter((f) => (f !== null && ALL_PIECES[i]?.area !== f ? null : f));
  }, []);

  const arrow = `m-press m-glow flex h-11 w-11 shrink-0 items-center justify-center border border-white/30 bg-[#0d0e11]/80 text-white ${focus}`;
  const glowWhite = { "--glow": "rgba(255,255,255,0.3)" } as React.CSSProperties;

  return (
    <section id="projects" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="Things I've"
          accent="built."
          intro="Start with these three. Everything else is on the planet below."
        />

        {/* The strongest work first, with pictures: most visitors won't explore the planet. */}
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {FEATURED_PIECES.map((p, i) => (
            <PieceCard key={p.part.name} piece={p} delay={i * 0.05} />
          ))}
        </ul>

        <Reveal className="mt-16">
          <h3 className={`${display} text-2xl font-bold tracking-tight text-white`}>All {ALL_PIECES.length} pieces</h3>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/60">
            Each light is one piece, coloured by its area. Tap a light, or pick an area.
          </p>
        </Reveal>

        {/* The planet of work. */}
        <Reveal className="relative -mx-5 mt-6 sm:mx-0">
          <WorkPlanet items={items} selected={sel} onSelect={onPlanetPick} className="block aspect-square max-h-[78svh] w-full" />
          <p aria-hidden="true" className="pointer-events-none absolute bottom-3 right-5 text-[12px] text-white/35">
            Drag to spin, tap a light
          </p>
        </Reveal>

        {/* Areas: show one area's lights, or all. */}
        <div data-native-scroll="" role="group" aria-label="Filter by area" className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
          {[null, ...AREAS.map((_, i) => i)].map((ai) => {
            const on = filter === ai;
            const a = ai === null ? null : AREAS[ai]!;
            const c = a ? a.colorB : "#ffffff";
            return (
              <button
                key={a?.slug ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => pickArea(ai)}
                className={`m-press flex shrink-0 items-center gap-2 border px-3 py-1.5 text-[13px] transition-colors ${focus} ${
                  on ? "text-white" : "border-white/12 text-white/55"
                }`}
                style={on ? { borderColor: c, background: `color-mix(in srgb, ${c} 14%, transparent)` } : undefined}
              >
                {a && <span aria-hidden="true" className="block h-1.5 w-1.5 rounded-full" style={{ background: c, boxShadow: on ? `0 0 8px ${c}` : undefined }} />}
                {a ? a.name : "All"}
                <span className="text-white/35">{a ? a.parts.length : ALL_PIECES.length}</span>
              </button>
            );
          })}
        </div>

        {/* The open piece. */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => step(-1)} aria-label="Previous piece of work" className={arrow} style={glowWhite}>
            <FiChevronLeft aria-hidden="true" />
          </button>
          <p className={`${mono} text-center text-[12px] text-white/45`}>
            <span className="text-white">{pos + 1}</span> of {list.length}
          </p>
          <button type="button" onClick={() => step(1)} aria-label="Next piece of work" className={arrow} style={glowWhite}>
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
        <div aria-live="polite" className="relative mt-4 min-h-[19rem]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={sel}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE.out }}
              className="relative border bg-[#111316]/90 p-5"
              style={{ borderColor: `color-mix(in srgb, ${piece.color} 35%, transparent)` }}
            >
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, ${piece.color}, transparent)` }} />
              <h3 className={`${display} text-2xl font-bold leading-tight tracking-tight text-white`}>{piece.part.name}</h3>
              <p className="mt-1.5 text-[13px] text-white/50">
                <span style={{ color: piece.color }}>{area.name}</span> · {piece.part.context ?? piece.part.from}
                {piece.part.stage && <> · {piece.part.stage}</>}
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-white/70">{piece.part.summary}</p>
              {piece.part.tech.length > 0 && <p className={`mt-3 ${mono} text-[11px] leading-relaxed text-white/40`}>{piece.part.tech.join(" / ")}</p>}
              <div className="mt-5">
                <PartLink part={piece.part} color={piece.color} />
              </div>
            </motion.article>
          </AnimatePresence>
        </div>

        <Reveal className="mt-6">
          <Link href="/work" className={`m-press m-sheen flex items-center justify-between gap-4 border border-white/25 bg-white/[0.04] px-5 py-4 ${focus}`}>
            <span className={`${display} text-lg font-semibold text-white`}>
              See all {ALL_PIECES.length} pieces in detail
            </span>
            <FiArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Skills ──────────────────────────────────────────────────────────────────

function Skills() {
  const [cat, setCat] = useState<string>(STACK_CATEGORIES[0].key);
  const [picked, setPicked] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const top = useMemo(
    () =>
      [...TECH]
        .map((t) => ({ t, n: projectsUsing(t.id).length }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 5),
    [],
  );
  const max = top[0]?.n || 1;
  const tiles = TECH.filter((t) => t.category === cat);
  const open = picked ? TECH.find((t) => t.id === picked) : undefined;

  return (
    <section id="skills" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="Tech I"
          accent="work with."
          intro="Only what the projects above are really built with. Tap one to see where it's used."
        />

        {/* What the work leans on most. */}
        <Reveal className="mt-10">
          <h3 className={`${display} text-lg font-semibold text-white`}>What I reach for most</h3>
          <ul className="mt-4 space-y-3">
            {top.map(({ t, n }, i) => (
              <li key={t.id} className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/12 bg-white/[0.03] text-[15px] text-white/85">
                  {TECH_ICONS[t.id]}
                </span>
                <span className="w-24 shrink-0 text-[14px] text-white/85">{t.name}</span>
                <span className="relative h-1.5 flex-1 bg-white/[0.06]">
                  <motion.span
                    data-reveal=""
                    className="absolute inset-y-0 left-0 origin-left bg-accent shadow-[0_0_8px_rgba(209,26,42,0.7)]"
                    style={{ width: `${(n / max) * 100}%` }}
                    initial={reduced ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: EASE.out, delay: i * 0.08 }}
                  />
                </span>
                <span className={`w-14 shrink-0 text-right ${mono} text-[11px] text-white/45`}>
                  {n} {n === 1 ? "app" : "apps"}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* Everything else, one group at a time. */}
        <Reveal className="mt-12">
          <div data-native-scroll="" role="tablist" aria-label="Tech groups" className="-mx-5 flex gap-1 overflow-x-auto border-b border-white/10 px-5 [scrollbar-width:none]">
            {STACK_CATEGORIES.map((c) => {
              const on = c.key === cat;
              return (
                <button
                  key={c.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setCat(c.key);
                    setPicked(null);
                  }}
                  className={`relative shrink-0 px-3 py-2.5 text-[13px] transition-colors ${focus} ${on ? "text-white" : "text-white/45"}`}
                >
                  {c.label}
                  {on && <motion.span layoutId="m-skill-tab" className="absolute inset-x-2 -bottom-px h-[2px] bg-accent" />}
                </button>
              );
            })}
          </div>
          <ul role="tabpanel" className="mt-5 grid grid-cols-3 gap-2">
            {tiles.map((t, i) => {
              const n = projectsUsing(t.id).length;
              const on = picked === t.id;
              return (
                <motion.li
                  key={t.id}
                  data-reveal=""
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EASE.out, delay: i * 0.04 }}
                >
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked(on ? null : t.id)}
                    className={`m-press flex h-full w-full flex-col items-center gap-2 border px-2 py-4 text-center transition-colors ${focus} ${
                      on ? "border-accent bg-accent/10" : "border-white/10 bg-[#111316]/90"
                    }`}
                  >
                    <span aria-hidden="true" className={`text-[22px] ${on ? "text-white" : "text-white/80"}`}>
                      {TECH_ICONS[t.id]}
                    </span>
                    <span className="text-[12px] leading-tight text-white/85">{t.name}</span>
                    <span className={`${mono} text-[10px] text-white/35`}>×{n}</span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
          <div aria-live="polite">
            {open && (
              <motion.p
                key={open.id}
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE.out }}
                className={`mt-4 border-l-2 border-accent pl-3 ${mono} text-[11px] leading-relaxed text-white/65`}
              >
                <span className="text-white/40">{open.name} is used in </span>
                {projectsUsing(open.id)
                  .map((p) => p.name)
                  .join(" · ")}
              </motion.p>
            )}
          </div>
        </Reveal>

        <Reveal>
          <details className="group mt-10 border-t border-white/10 pt-5">
            <summary className={`flex cursor-pointer list-none items-center justify-between text-[14px] text-white/60 ${focus}`}>
              Also worked with ({ALSO_USED.length})
              <span aria-hidden="true" className="text-accent transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <ul className="mt-4 grid grid-cols-3 gap-2">
              {ALSO_USED.map((name) => (
                <li key={name} className="flex flex-col items-center gap-2 border border-white/10 bg-[#111316]/90 px-2 py-3.5 text-center">
                  <span aria-hidden="true" className="text-[20px] text-white/75">
                    {ALSO_USED_ICONS[name]}
                  </span>
                  <span className="text-[12px] leading-tight text-white/70">{name}</span>
                </li>
              ))}
            </ul>
          </details>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Track record ────────────────────────────────────────────────────────────

/**
 * The timeline line fills as you scroll down it, and each dot lights up when the line
 * reaches it. One position read per scroll frame, only while the list is on screen.
 */
function useTimelineFill(listRef: React.RefObject<HTMLOListElement | null>, fillRef: React.RefObject<HTMLDivElement | null>) {
  const { containerRef } = useSnapScroll();
  useEffect(() => {
    const list = listRef.current;
    const fill = fillRef.current;
    const c = containerRef.current;
    if (!list || !fill || !c) return;
    const items = Array.from(list.children) as HTMLElement[];
    if (prefersReducedMotion()) {
      fill.style.transform = "scaleY(1)";
      items.forEach((el) => el.setAttribute("data-lit", ""));
      return;
    }
    let raf = 0;
    let onScreen = false;
    // Where each item sits in the list, measured on resize rather than every frame.
    let offsets: number[] = [];
    let height = 1;
    const measure = () => {
      offsets = items.map((el) => el.offsetTop);
      height = Math.max(1, list.offsetHeight);
    };
    const update = () => {
      raf = 0;
      const reach = window.innerHeight * 0.62 - list.getBoundingClientRect().top;
      fill.style.transform = `scaleY(${clamp01(reach / height).toFixed(4)})`;
      items.forEach((el, i) => {
        const lit = offsets[i] + 8 <= reach;
        if (lit !== el.hasAttribute("data-lit")) el.toggleAttribute("data-lit", lit);
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    measure();
    const onScroll = () => {
      if (onScreen && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) onScroll();
    });
    io.observe(list);
    c.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      ro.disconnect();
      c.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [listRef, fillRef, containerRef]);
}

function Track({ photosBySlug }: { photosBySlug: Record<string, DiscoveredPhoto[]> }) {
  const rows = [...moments].reverse();
  const [open, setOpen] = useState<{ slug: string; i: number } | null>(null);
  const openMoment = open ? rows.find((m) => m.slug === open.slug) : undefined;
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  useTimelineFill(listRef, fillRef);
  return (
    <section id="background" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="The track record" accent="so far." intro={background.intro} />
        <div className="relative mt-10">
          <div aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-px bg-white/12" />
          <div ref={fillRef} aria-hidden="true" className="m-track-fill absolute bottom-0 left-0 top-0 w-px bg-accent shadow-[0_0_8px_rgba(209,26,42,0.8)]" />
          <ol ref={listRef}>
            {rows.map((m, i) => {
              const photos = momentPhotos(m, photosBySlug[m.slug] ?? []);
              return (
                <Reveal as="li" key={m.slug} delay={Math.min(i, 3) * 0.04} className="relative pb-9 pl-6 last:pb-0">
                  <span aria-hidden="true" className="m-track-dot absolute -left-[5px] top-1.5 block h-2.5 w-2.5 rounded-full border-2 border-[#0d0e11] bg-accent" />
                  <p className="text-[13px] text-white/45">
                    {m.year ?? ""} <span className="text-accent-text">· {m.kind}</span>
                  </p>
                  <h3 className={`mt-1.5 ${display} text-lg font-semibold leading-snug text-white`}>{m.title}</h3>
                  <p className="mt-0.5 text-[14px] leading-snug text-white/55">{m.subtitle}</p>
                  {m.note && <p className="mt-2 text-[14px] leading-relaxed text-white/65">{m.note}</p>}
                  {photos.length > 0 && (
                    <ul className="mt-3 flex gap-2">
                      {photos.slice(0, 3).map((ph, k) => (
                        <li key={ph.src}>
                          <button
                            type="button"
                            onClick={() => setOpen({ slug: m.slug, i: k })}
                            aria-label={`Open photos: ${m.title}`}
                            className={`m-press relative block h-16 w-20 overflow-hidden border border-white/12 sm:h-20 sm:w-28 ${focus}`}
                          >
                            <Image src={ph.src} alt={ph.alt} fill sizes="112px" className="object-cover" />
                            {k === 2 && photos.length > 3 && (
                              <span className={`absolute inset-0 flex items-center justify-center bg-black/55 ${mono} text-[11px] text-white`}>
                                +{photos.length - 3}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
      {openMoment && open && (
        <PhotoViewer
          title={openMoment.title}
          photos={momentPhotos(openMoment, photosBySlug[openMoment.slug] ?? [])}
          start={open.i}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

// ─── Resume ──────────────────────────────────────────────────────────────────

function Resume() {
  const hasFile = (resume.href as string) !== "#";
  return (
    <section id="resume" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="The one-page" accent="version." />
        <Reveal>
          <div className="relative mt-10">
            {/* A soft red light under the page, like the desktop's glow behind the hands. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 -bottom-6 top-10 opacity-60 blur-2xl"
              style={{ background: "radial-gradient(closest-side, rgba(209,26,42,0.55), transparent)" }}
            />
            <div className="m-float relative">
              <div className="m-sheen border border-white/12 bg-[#f4f1ea] p-6 text-[#141414] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
                <p className={`${display} text-xl font-bold`}>{site.name}</p>
                <p className={`${mono} text-[11px] uppercase tracking-[0.14em] text-black/55`}>
                  {resume.preview.role} · {resume.preview.location}
                </p>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  {resume.preview.blocks.map((b) => (
                    <div key={b.label}>
                      <dt className={`${mono} text-[10px] uppercase tracking-[0.16em] text-[#D11A2A]`}>{b.label}</dt>
                      {b.lines.map((l) => (
                        <dd key={l} className="text-[14px] leading-snug text-black/80">
                          {l}
                        </dd>
                      ))}
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={hasFile ? resume.href : `mailto:${contact.email}?subject=Resume%20request`}
              {...(hasFile ? { download: resume.fileName } : {})}
              className={`m-press m-sheen m-glow inline-flex items-center gap-2 bg-accent px-5 py-3 ${display} text-sm font-semibold text-white ${focus}`}
            >
              {hasFile ? resume.ctaLabel : resume.requestLabel} <span aria-hidden="true">↓</span>
            </a>
            <span className={`${mono} text-[11px] text-white/45`}>{resume.meta}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Contact ─────────────────────────────────────────────────────────────────

function Contact({ contactEnabled }: { contactEnabled: boolean }) {
  const links = [
    { label: "GitHub", value: "@Dell015", href: contact.github, Icon: FiGithub },
    { label: "LinkedIn", value: "randel-serafica", href: contact.linkedin, Icon: FiLinkedin },
    { label: "Facebook", value: "randel.serafica.2024", href: contact.facebook, Icon: FiFacebook },
    { label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}`, Icon: FiPhone },
  ];
  return (
    <footer id="footer" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead title="Let's build something" accent="worth shipping." intro={contactForm.quote} />
        <Reveal>
          <a
            href={`mailto:${contact.email}`}
            className={`m-sheen mt-8 inline-block break-all border-b-2 border-accent pb-1 ${display} text-[clamp(1.2rem,5.5vw,1.9rem)] font-semibold text-white ${focus}`}
          >
            {contact.email}
          </a>
          <div className="mt-4">
            <CopyEmailButton />
          </div>
          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {links.map(({ label, value, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`m-press group flex items-center gap-4 py-3.5 ${focus}`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/12 bg-white/[0.03] text-white/75">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="sr-only">{label}: </span>
                  <span className="truncate text-[15px] text-white/80">{value}</span>
                  <FiArrowUpRight aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-accent" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
        <div className="mt-10">
          <ContactForm enabled={contactEnabled} />
        </div>

        {/* The page ends where the desktop's story starts: a black hole. */}
        <Reveal className="mt-16 flex flex-col items-center text-center">
          <BlackHole className="block aspect-square w-full max-w-[420px]" />
          <p className="-mt-4 text-[14px] text-white/50">That&apos;s everything. Thanks for scrolling.</p>
          <a href="#hero" className={`m-press mt-3 text-[14px] text-white/75 underline decoration-accent underline-offset-4 ${focus}`}>
            Back to the top ↑
          </a>
        </Reveal>

        {/* The phone page is the light version: a note, in my words, about the full one. */}
        <Reveal className="mt-16">
          <aside aria-labelledby="desktop-note" className="relative px-1 py-6">
            {/* The page's own frame marks, instead of a boxed card. */}
            <span aria-hidden="true" className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent" />
            <span aria-hidden="true" className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent" />
            <div className="px-4">
              <h3 id="desktop-note" className={`${display} text-[clamp(1.5rem,6.5vw,2rem)] font-bold leading-[1.08] tracking-tight text-white`}>
                There&apos;s a <span className="text-accent">bigger</span> version of this.
              </h3>
              <DesktopStory />
              <p className="mt-5 text-[15px] leading-relaxed text-white/65">
                I built this portfolio for a big screen first. On a computer, the portrait at the top breaks into particles, falls into a
                black hole, and comes out the other side as a solar system of my work you can explore. Phones get this lighter cut so it
                stays quick.
              </p>
              <p className="mt-4 font-[family-name:var(--font-serif)] text-[26px] italic leading-none text-white/85">Randel</p>
              <ShareLink />
            </div>
          </aside>
        </Reveal>

        <div className={`mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 ${mono} text-[11px] text-white/40`}>
          <span>
            © {new Date().getFullYear()} {site.name} · {footer.personalityLine}
          </span>
          <Link href="/privacy" className={`underline decoration-white/20 underline-offset-4 hover:text-white ${focus}`}>
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}

/** The desktop's three acts, drawn small: portrait, black hole, solar system. */
function DesktopStory() {
  // A head-and-shoulders made of dots, the same idea as the hero.
  const dots: [number, number][] = [];
  for (let y = 6; y <= 50; y += 4) {
    for (let x = 4; x <= 52; x += 4) {
      const head = ((x - 28) / 11) ** 2 + ((y - 20) / 14) ** 2 <= 1;
      const shoulders = y >= 38 && ((x - 28) / 24) ** 2 + ((y - 56) / 18) ** 2 <= 1;
      if (head || shoulders) dots.push([x, y]);
    }
  }
  const label = "text-[12px] text-white/45";
  return (
    <figure aria-label="On a computer: your portrait turns to particles, collapses into a black hole, then opens into a solar system of the work." className="mt-6">
      <div aria-hidden="true" className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
        <svg viewBox="0 0 56 56" className="mx-auto h-14 w-14">
          {dots.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.3} fill="#e8e6e3" opacity={0.35 + ((x * 7 + y * 3) % 10) / 16} />
          ))}
        </svg>
        <svg viewBox="0 0 24 8" className="h-2 w-6">
          <path d="M0 4h20m-3-3 3 3-3 3" fill="none" stroke="#D11A2A" strokeWidth="1" className="m-note-flow" />
        </svg>
        <svg viewBox="0 0 56 56" className="mx-auto h-14 w-14">
          <ellipse cx="28" cy="22" rx="15" ry="9" fill="none" stroke="#ffb36b" strokeOpacity="0.55" strokeWidth="3" />
          <ellipse cx="28" cy="28" rx="25" ry="5" fill="none" stroke="#ff7a3d" strokeWidth="2.5" />
          <circle cx="28" cy="28" r="10" fill="#000" stroke="#ffd9b0" strokeWidth="1" />
          <path d="M3 28a25 5 0 0 0 50 0" fill="none" stroke="#ffcf8a" strokeWidth="2.5" />
        </svg>
        <svg viewBox="0 0 24 8" className="h-2 w-6">
          <path d="M0 4h20m-3-3 3 3-3 3" fill="none" stroke="#D11A2A" strokeWidth="1" className="m-note-flow" />
        </svg>
        <svg viewBox="0 0 56 56" className="mx-auto h-14 w-14">
          {[10, 17, 24].map((r) => (
            <ellipse key={r} cx="28" cy="28" rx={r} ry={r * 0.42} fill="none" stroke="#ffffff" strokeOpacity="0.2" strokeDasharray="1.5 2" />
          ))}
          <circle cx="28" cy="28" r="4" fill="#ff4d5a" />
          <circle cx="38" cy="26" r="1.8" fill="#4ade80" />
          <circle cx="12" cy="31" r="2.2" fill="#60a5fa" />
          <circle cx="46" cy="33" r="2" fill="#fbbf24" />
        </svg>
      </div>
      <figcaption aria-hidden="true" className="mt-2 grid grid-cols-[1fr_auto_1fr_auto_1fr] gap-2 text-center">
        <span className={label}>Particles</span>
        <span className="w-6" />
        <span className={label}>Collapse</span>
        <span className="w-6" />
        <span className={label}>Your work</span>
      </figcaption>
    </figure>
  );
}

const subscribeNever = () => () => {};
const getHost = () => window.location.host;
const getNoHost = () => "";

/** Send this page to yourself to open on a computer: the share sheet where there is one, else copy the link. */
function ShareLink() {
  const [copied, setCopied] = useState(false);
  // The address shows only in the browser (the server doesn't know which domain it's on).
  const host = useSyncExternalStore(subscribeNever, getHost, getNoHost);
  const onClick = async () => {
    const url = window.location.origin + "/";
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    try {
      if (nav.share) {
        await nav.share({ title: site.name, text: "Open this on a computer for the full portfolio", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The visitor closed the share sheet, or copying isn't allowed: nothing to do.
    }
  };
  return (
    <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-white/10 pt-4">
      {host && <span className={`${mono} text-[11px] text-white/40`}>{host}</span>}
      <button
        type="button"
        onClick={onClick}
        className={`m-press inline-flex items-center gap-1.5 text-[14px] text-white underline decoration-accent decoration-1 underline-offset-[6px] ${focus}`}
      >
        {copied ? "Link copied" : "Send it to your computer"} <FiArrowUpRight aria-hidden="true" className="text-accent" />
      </button>
    </div>
  );
}
