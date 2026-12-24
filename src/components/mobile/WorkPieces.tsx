"use client";

import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";
import { Reveal } from "@/components/motion/Reveal";
import { WorkMedia } from "./WorkMedia";
import { AREAS, FEATURED, partLink, type AreaPart } from "@/lib/content/areas";

export const mono = "font-[family-name:var(--font-mono)]";
export const display = "font-[family-name:var(--font-display)]";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

export interface Piece {
  part: AreaPart;
  area: number;
  /** Position inside its area, from 0. */
  index: number;
  color: string;
}

/** Every piece of work, area by area, in the order the site lists them. */
export const ALL_PIECES: Piece[] = AREAS.flatMap((a, area) => a.parts.map((part, index) => ({ part, area, index, color: a.colorB })));

/** The strongest pieces, in the order of `FEATURED` (lib/content/areas.ts). */
export const FEATURED_PIECES: Piece[] = FEATURED.flatMap((name) => ALL_PIECES.find((p) => p.part.name === name) ?? []);

export function hostOf(href: string) {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The same link card as the desktop solar system: label, address, arrow square. */
export function PartLink({ part, color }: { part: AreaPart; color: string }) {
  const link = partLink(part);
  if (!link) return null;
  const host = link.external ? hostOf(link.href) : "";
  const className = `m-press group relative flex w-full items-stretch border text-white ${focus}`;
  const style = {
    borderColor: color,
    background: `color-mix(in srgb, ${color} 12%, #0d0e11)`,
    boxShadow: `0 0 18px -8px ${color}`,
  } as React.CSSProperties;
  const body = (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t border-white" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b border-r border-white" />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-3 pl-4 pr-3">
        <span className={`${display} text-[15px] font-semibold`}>{link.label}</span>
        {host && <span className={`truncate ${mono} text-[11px] text-white/50`}>{host}</span>}
      </span>
      <span
        aria-hidden="true"
        className="flex w-12 items-center justify-center border-l text-[15px]"
        style={{ borderColor: color, background: `color-mix(in srgb, ${color} 30%, transparent)` }}
      >
        {link.external ? <FiArrowUpRight /> : "→"}
      </span>
    </>
  );
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      {body}
    </a>
  ) : (
    <Link href={link.href} className={className} style={style}>
      {body}
    </Link>
  );
}

/** A full card for one piece: media, where it's from, what it does, the stack and its link. */
export function PieceCard({ piece, delay = 0 }: { piece: Piece; delay?: number }) {
  const { part: p, color } = piece;
  return (
    <Reveal as="li" delay={delay} className="relative flex flex-col bg-[#111316]/90">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 border" style={{ borderColor: `color-mix(in srgb, ${color} 28%, transparent)` }} />
      <div aria-hidden="true" className="h-[2px] w-full" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
      <WorkMedia part={p} accent={color} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className={`${display} text-xl font-bold leading-tight tracking-tight text-white`}>{p.name}</h3>
        <p className="mt-1.5 text-[13px] text-white/50">
          {p.context ?? p.from}
          {p.stage && <span style={{ color }}> · {p.stage}</span>}
        </p>
        <p className="mt-2 text-[14px] leading-relaxed text-white/65">{p.summary}</p>
        {p.tech.length > 0 && <p className={`mt-3 ${mono} text-[11px] leading-relaxed text-white/40`}>{p.tech.join(" / ")}</p>}
        <div className="mt-auto pt-5">
          <PartLink part={p} color={color} />
        </div>
      </div>
    </Reveal>
  );
}
