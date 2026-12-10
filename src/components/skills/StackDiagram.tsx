"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, useInView } from "framer-motion";
import {
  SiExpo,
  SiFramer,
  SiGooglegemini,
  SiGreensock,
  SiNextdotjs,
  SiPostgresql,
  SiReact,
  SiRust,
  SiSqlite,
  SiSupabase,
  SiTailwindcss,
  SiTauri,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiVitest,
} from "react-icons/si";
import { TbAtom, TbBrandReactNative, TbMapPin, TbSql } from "react-icons/tb";
import { STACK_CATEGORIES, STACK_PROJECTS, TECH, projectsUsing, type Tech } from "@/lib/content/stack";
import { Build, Cursor, Draw } from "@/components/quicklook/kit";
import "@/components/quicklook/quicklook.css";

const ICONS: Record<string, ReactNode> = {
  typescript: <SiTypescript />,
  sql: <TbSql />,
  react: <SiReact />,
  nextjs: <SiNextdotjs />,
  tailwind: <SiTailwindcss />,
  threejs: <SiThreedotjs />,
  "react-native": <TbBrandReactNative />,
  expo: <SiExpo />,
  supabase: <SiSupabase />,
  postgresql: <SiPostgresql />,
  postgis: <TbMapPin />,
  sqlite: <SiSqlite />,
  "framer-motion": <SiFramer />,
  gsap: <SiGreensock />,
  zustand: <TbAtom />,
  vitest: <SiVitest />,
  vercel: <SiVercel />,
  rust: <SiRust />,
  tauri: <SiTauri />,
  gemini: <SiGooglegemini />,
};

type Active = { type: "project" | "tech"; id: string } | null;

interface Line {
  key: string;
  project: string;
  tech: string;
  d: string;
  color: string;
}

const mono = "font-[family-name:var(--font-mono)]";

/**
 * Skills as a map: the projects in the middle, the tech they use on both sides, a line
 * for every real use. Point at (or click) a project to light up its stack, or a tech to
 * see which projects use it. On first view the Quick Look crew draws it in (about 1.5 s),
 * then it's a plain, readable diagram.
 */
export function StackDiagram() {
  const root = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [lines, setLines] = useState<Line[]>([]);
  const [hover, setHover] = useState<Active>(null);
  const [pinned, setPinned] = useState<Active>(null);
  const active = hover ?? pinned;
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [drawn, setDrawn] = useState(false);

  // Lines start once the frames are drawn.
  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setDrawn(true), 1300);
    return () => clearTimeout(t);
  }, [inView]);

  const register = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) nodes.current.set(key, el);
      else nodes.current.delete(key);
    },
    [],
  );

  const sideOf = useMemo(() => {
    const m = new Map<string, "left" | "right">();
    for (const t of TECH) m.set(t.id, STACK_CATEGORIES.find((c) => c.key === t.category)!.side);
    return m;
  }, []);

  // Measure every node and draw a curve from the project card to each of its tech chips.
  const measure = useCallback(() => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const out: Line[] = [];
    for (const p of STACK_PROJECTS) {
      const pe = nodes.current.get(`p:${p.id}`);
      if (!pe) continue;
      const pr = pe.getBoundingClientRect();
      for (const tid of p.tech) {
        const te = nodes.current.get(`t:${tid}`);
        if (!te) continue;
        const tr = te.getBoundingClientRect();
        const left = sideOf.get(tid) === "left";
        const sx = (left ? pr.left : pr.right) - box.left;
        const sy = pr.top + pr.height / 2 - box.top;
        const ex = (left ? tr.right + 8 : tr.left - 8) - box.left;
        const ey = tr.top + tr.height / 2 - box.top;
        const dx = Math.abs(ex - sx) * 0.5;
        const c1 = left ? sx - dx : sx + dx;
        const c2 = left ? ex + dx : ex - dx;
        out.push({ key: `${p.id}-${tid}`, project: p.id, tech: tid, color: p.color, d: `M${sx},${sy} C${c1},${sy} ${c2},${ey} ${ex},${ey}` });
      }
    }
    setLines(out);
  }, [sideOf]);

  useLayoutEffect(() => {
    measure();
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    let alive = true;
    document.fonts?.ready.then(() => alive && measure());
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [measure]);

  // What's lit: a project and its stack, or a tech and the projects that use it.
  const lit = useMemo(() => {
    if (!active) return null;
    if (active.type === "project") {
      const p = STACK_PROJECTS.find((x) => x.id === active.id);
      return { projects: new Set([active.id]), tech: new Set(p?.tech ?? []) };
    }
    return { projects: new Set(projectsUsing(active.id).map((p) => p.id)), tech: new Set([active.id]) };
  }, [active]);

  const toggle = (a: NonNullable<Active>) =>
    setPinned((cur) => (cur && cur.type === a.type && cur.id === a.id ? null : a));

  const summary = useMemo(() => {
    if (!active) return "";
    if (active.type === "project") {
      const p = STACK_PROJECTS.find((x) => x.id === active.id);
      const names = (p?.tech ?? []).map((id) => TECH.find((t) => t.id === id)?.name).filter(Boolean);
      return `${p?.name} uses ${names.join(", ")}.`;
    }
    const t = TECH.find((x) => x.id === active.id);
    const used = projectsUsing(active.id).map((p) => p.name);
    return `${t?.name} is used in ${used.join(", ")}.`;
  }, [active]);

  const techColumn = (side: "left" | "right") => (
    <div className={`flex flex-col gap-5 ${side === "left" ? "items-end text-right" : "items-start text-left"}`}>
      {STACK_CATEGORIES.filter((c) => c.side === side).map((c) => (
        <div key={c.key} data-a={`g-${c.key}`} className={`flex flex-col gap-1.5 ${side === "left" ? "items-end" : "items-start"}`}>
          <p className={`${mono} text-[10px] uppercase tracking-[0.18em] text-white/40`}>{c.label}</p>
          {TECH.filter((t) => t.category === c.key).map((t) => (
            <TechChip
              key={t.id}
              tech={t}
              side={side}
              refFn={register(`t:${t.id}`)}
              state={!lit ? "idle" : lit.tech.has(t.id) ? "on" : "off"}
              pressed={pinned?.type === "tech" && pinned.id === t.id}
              onEnter={() => setHover({ type: "tech", id: t.id })}
              onLeave={() => setHover(null)}
              onClick={() => toggle({ type: "tech", id: t.id })}
            />
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <Build mode="time" play={inView} duration={1.2} className="hidden lg:block">
      <div ref={root} className="relative grid grid-cols-[1fr_minmax(16rem,19rem)_1fr] items-center gap-x-20 py-4">
        {/* Lines sit under the chips and cards. */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          {lines.map((l, i) => {
            const on = lit ? lit.projects.has(l.project) && lit.tech.has(l.tech) : false;
            return (
              <motion.path
                key={l.key}
                d={l.d}
                fill="none"
                stroke={l.color}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0, strokeWidth: 1 }}
                animate={{
                  pathLength: drawn ? 1 : 0,
                  opacity: !drawn ? 0 : lit ? (on ? 0.9 : 0.05) : 0.22,
                  strokeWidth: on ? 1.6 : 1,
                }}
                transition={{
                  pathLength: { duration: 0.7, delay: drawn && !lit ? (i % 12) * 0.03 : 0, ease: [0.22, 1, 0.36, 1] },
                  opacity: { duration: 0.25 },
                }}
              />
            );
          })}
        </svg>

        {techColumn("left")}

        <div data-a="projects" className="relative flex flex-col gap-3">
          <p className={`${mono} text-center text-[10px] uppercase tracking-[0.18em] text-white/40`}>Projects</p>
          {STACK_PROJECTS.map((p) => {
            const state = !lit ? "idle" : lit.projects.has(p.id) ? "on" : "off";
            const pressed = pinned?.type === "project" && pinned.id === p.id;
            return (
              <div
                key={p.id}
                ref={register(`p:${p.id}`)}
                data-a={`p-${p.id}`}
                className="relative flex items-stretch border bg-[#0d0e11]/90 transition-[border-color,opacity] duration-200"
                style={{
                  borderColor: state === "on" ? p.color : "rgba(255,255,255,0.12)",
                  opacity: state === "off" ? 0.35 : 1,
                }}
              >
                <button
                  type="button"
                  aria-pressed={pressed}
                  onMouseEnter={() => setHover({ type: "project", id: p.id })}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover({ type: "project", id: p.id })}
                  onBlur={() => setHover(null)}
                  onClick={() => toggle({ type: "project", id: p.id })}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span aria-hidden="true" className="block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color, boxShadow: `0 0 10px ${p.color}` }} />
                  <span className="min-w-0">
                    <span className="block font-[family-name:var(--font-display)] text-[15px] font-semibold leading-tight text-white">{p.name}</span>
                    <span className={`mt-0.5 block ${mono} text-[10px] uppercase tracking-[0.12em] text-white/45`}>
                      {p.kind} · {p.tech.length} tools
                    </span>
                  </span>
                </button>
                {p.href &&
                  (p.external ? (
                    <a
                      href={p.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${p.name}`}
                      className="flex items-center border-l border-white/10 px-3 text-white/45 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      ↗
                    </a>
                  ) : (
                    <Link
                      href={p.href}
                      aria-label={`${p.name} case study`}
                      className="flex items-center border-l border-white/10 px-3 text-white/45 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      →
                    </Link>
                  ))}
              </div>
            );
          })}
        </div>

        {techColumn("right")}
      </div>

      <p className={`mt-4 h-5 text-center ${mono} text-[11px] tracking-[0.06em] text-white/60`} aria-live="polite">
        {summary || "Point at a project or a tool. Click to keep it lit."}
      </p>

      {/* The crew draws the frames in, then the lines follow. */}
      <Draw target="g-language" at={0.02} len={0.22} who="code" cursor={false} />
      <Draw target="g-frontend" at={0.1} len={0.24} who="design" />
      <Draw target="g-mobile" at={0.22} len={0.2} who="motion" cursor={false} />
      <Draw target="projects" at={0.06} len={0.34} who="randel" size />
      <Draw target="g-backend" at={0.14} len={0.24} who="code" />
      <Draw target="g-design" at={0.26} len={0.2} who="motion" cursor={false} />
      <Draw target="g-tools" at={0.34} len={0.2} who="qa" cursor={false} />
      <Draw target="g-ai" at={0.42} len={0.18} who="copy" />
      <Cursor
        who="randel"
        keys={[
          { at: 0.45, to: "p-karela", x: 0.6, y: 0.5 },
          { at: 0.62, to: "p-tag-ai", x: 0.4, y: 0.5, click: true },
          // Ends early enough to fade out before the build finishes (it leaves 0.08 after its last key).
          { at: 0.84, to: "g-backend", x: 0.2, y: 0.4 },
        ]}
      />
    </Build>
  );
}

function TechChip({
  tech,
  side,
  refFn,
  state,
  pressed,
  onEnter,
  onLeave,
  onClick,
}: {
  tech: Tech;
  side: "left" | "right";
  refFn: (el: HTMLElement | null) => void;
  state: "idle" | "on" | "off";
  pressed: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClick: () => void;
}) {
  const used = projectsUsing(tech.id).length;
  return (
    <button
      ref={refFn}
      type="button"
      aria-pressed={pressed}
      aria-label={`${tech.name}, used in ${used} ${used === 1 ? "project" : "projects"}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={onClick}
      className={`group inline-flex items-center gap-2 border px-2.5 py-1.5 ${mono} text-[12px] transition-[border-color,color,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        side === "left" ? "flex-row-reverse" : ""
      } ${state === "on" ? "border-white/60 bg-white/[0.06] text-white" : "border-white/12 bg-[#0d0e11]/90 text-white/80"}`}
      style={{ opacity: state === "off" ? 0.3 : 1 }}
    >
      <span aria-hidden="true" className="text-[15px] text-white/85">
        {ICONS[tech.id]}
      </span>
      <span>{tech.name}</span>
      <span aria-hidden="true" className="text-[10px] text-white/35">
        ×{used}
      </span>
    </button>
  );
}
