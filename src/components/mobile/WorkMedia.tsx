"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { AreaPart } from "@/lib/content/areas";

const mono = "font-[family-name:var(--font-mono)]";

/** Colours (and a logo, if there is one) for the drawn posters, by where the work comes from. */
const LOOKS: Record<string, { a: string; b: string; ink: string; logo?: string }> = {
  Karela: { a: "#7CF205", b: "#209F77", ink: "#08140f", logo: "/karela/karela_word-logo.png" },
  "Tag.Ai": { a: "#C93B96", b: "#FF8FCF", ink: "#1d0614" },
  "AWS NorthBound": { a: "#232F3E", b: "#FF9900", ink: "#fff" },
  "Torre de Jardin": { a: "#1f3d33", b: "#c9b37e", ink: "#fff" },
  "Own project": { a: "#0f0f0f", b: "#D11A2A", ink: "#fff" },
  "Full-stack internship": { a: "#1c1f24", b: "#4b525e", ink: "#fff" },
};
const FALLBACK = { a: "#14171c", b: "#2a3140", ink: "#fff" };

/**
 * The picture on a work card. In order: a short muted video that plays only while it's
 * on screen, a phone screenshot in a frame, a still, or a poster drawn from the
 * project's colours. Videos are added later (see `media` in lib/content/areas.ts).
 */
export function WorkMedia({ part, accent }: { part: AreaPart; accent: string }) {
  const m = part.media;
  if (m?.video) return <LoopVideo src={m.video} poster={m.poster} label={part.name} />;

  const look = LOOKS[part.from] ?? FALLBACK;
  const bg = `linear-gradient(135deg, ${look.a} 0%, ${look.b} 100%)`;

  if (m?.shot) {
    return (
      <div className="relative aspect-[16/10] overflow-hidden" style={{ background: bg }}>
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, #000 0 2px, transparent 2px 14px)" }}
        />
        <div className="absolute left-1/2 top-[12%] w-[34%] max-w-[150px] -translate-x-1/2 overflow-hidden rounded-[12px] border-2 border-black/80 shadow-[0_16px_32px_rgba(0,0,0,0.35)]">
          <Image src={m.shot} alt={`${part.from}: ${part.name}`} width={480} height={1038} sizes="150px" className="block h-auto w-full" />
        </div>
      </div>
    );
  }

  if (m?.poster) {
    return (
      <div className="relative aspect-[16/10] overflow-hidden bg-[#111]">
        <Image src={m.poster} alt={`${part.from}: ${part.name}`} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
    );
  }

  // A website: a browser window with its address, so it reads as a site at a glance.
  if (part.url && !part.caseStudy && SITE_KINDS.has(part.from)) {
    const host = part.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return (
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0b0d10] p-4" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-50"
          style={{ background: `radial-gradient(120% 90% at 100% 0%, ${accent}33, transparent 60%)` }}
        />
        <div className="relative flex h-full flex-col overflow-hidden rounded-md border border-white/15 bg-[#14171c] shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className="h-2 w-2 rounded-full bg-white/20" />
            <span className={`ml-2 truncate rounded-sm bg-white/[0.06] px-2 py-0.5 ${mono} text-[10px] text-white/55`}>{host}</span>
          </div>
          <div className="flex flex-1 flex-col justify-end p-4">
            <span className="block h-1.5 w-10" style={{ background: accent }} />
            <p className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-bold leading-[1.05] tracking-tight text-white">{part.name}</p>
            <span className="mt-2 block h-1.5 w-3/5 rounded-full bg-white/10" />
            <span className="mt-1.5 block h-1.5 w-2/5 rounded-full bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  // Drawn poster: the project's colours and its logo or name (the card below names the piece).
  const isKarela = part.from === "Karela";
  return (
    <div className="relative aspect-[16/10] overflow-hidden" style={{ background: bg }} aria-hidden="true">
      <div
        className="absolute inset-0 opacity-[0.1]"
        style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1.3px)", backgroundSize: "18px 18px" }}
      />
      {isKarela && (
        <>
          <div className="absolute inset-x-0 bottom-0 h-[30%] bg-black/20" />
          <span className="ql-sprite absolute bottom-[8%] right-[8%] [--h:120px]" />
        </>
      )}
      <div className="absolute bottom-5 left-5">
        {look.logo ? (
          <span className="inline-block bg-black/75 px-3 py-2">
            <Image src={look.logo} alt="" width={180} height={32} className="block h-5 w-auto" />
          </span>
        ) : (
          <p className="font-[family-name:var(--font-display)] text-[30px] font-bold leading-none tracking-tight" style={{ color: look.ink }}>
            {part.from}
          </p>
        )}
      </div>
      <span className="absolute right-4 top-4 block h-2 w-2 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
    </div>
  );
}

/** `from` values that mean "this is a website" (from sites.ts `kind`). */
const SITE_KINDS = new Set(["Business site", "Event site", "Landing page", "Portfolio"]);

/** A muted loop that plays only while at least half of it is on screen. */
function LoopVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div className="relative aspect-[16/10] overflow-hidden bg-[#111]">
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${label}, short demo`}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}
