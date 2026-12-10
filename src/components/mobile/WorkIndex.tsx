"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";
import { useModeStore } from "@/lib/store/mode";
import { useSnapScroll } from "@/components/SmoothScroll";
import { Reveal } from "@/components/motion/Reveal";
import { AREAS } from "@/lib/content/areas";
import { ScrollProgress, Starfield } from "./Ambient";
import { ALL_PIECES, PieceCard, display, focus } from "./WorkPieces";
import "./mobile-fx.css";

const wrap = "mx-auto w-full max-w-3xl px-5 sm:px-8";

/**
 * Every piece of work, in full, area by area: the phone page's "see everything" view.
 * Phones only. On a desktop-sized screen the full experience has its own solar system,
 * so this page sends the visitor back to the home page (it also does this if the window
 * is widened past the desktop size while it's open).
 */
export function WorkIndex() {
  const router = useRouter();
  const hydrated = useModeStore((s) => s.hydrated);
  const mode = useModeStore((s) => s.mode);
  const reducedMotion = useModeStore((s) => s.reducedMotion);
  const desktop = hydrated && mode === "immersive" && !reducedMotion;
  const { unlockScroll } = useSnapScroll();

  useEffect(() => {
    unlockScroll();
  }, [unlockScroll]);

  useEffect(() => {
    if (desktop) router.replace("/");
  }, [desktop, router]);

  if (desktop) return null;

  return (
    <div className="light-page relative min-h-screen bg-[#0d0e11] text-text">
      <Starfield />
      <ScrollProgress />
      <main id="main" tabIndex={-1} className={`relative z-10 ${wrap} pb-24 pt-28 outline-none`}>
        <Link href="/#projects" className={`m-press inline-flex items-center gap-2 text-[14px] text-white/60 ${focus}`}>
          <FiArrowLeft aria-hidden="true" /> Back to the portfolio
        </Link>
        <Reveal>
          <h1 className={`mt-8 ${display} text-[clamp(2.2rem,9vw,3.4rem)] font-bold leading-[1.02] tracking-tight`}>
            Everything I&apos;ve <span className="text-accent">built.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/60">
            {ALL_PIECES.length} pieces of work in {AREAS.length} areas. Each card is one real piece, with a link to the site or its
            case study where there is one.
          </p>
        </Reveal>

        {/* Jump to an area. */}
        <nav aria-label="Areas of work" className="sticky top-14 z-20 -mx-5 mt-8 border-y border-white/10 bg-[#0d0e11]/90 px-5 py-3 backdrop-blur-sm sm:mx-0 sm:px-0">
          <ul data-native-scroll="" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {AREAS.map((a) => (
              <li key={a.slug} className="shrink-0">
                <a
                  href={`#area-${a.slug}`}
                  className={`m-press flex items-center gap-2 border border-white/12 px-3 py-1.5 text-[13px] text-white/70 ${focus}`}
                >
                  <span aria-hidden="true" className="block h-1.5 w-1.5 rounded-full" style={{ background: a.colorB, boxShadow: `0 0 6px ${a.colorB}` }} />
                  {a.name}
                  <span className="text-white/35">{a.parts.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {AREAS.map((a, ai) => (
          <section key={a.slug} id={`area-${a.slug}`} className="scroll-mt-32 pt-14">
            <Reveal>
              <h2 className={`flex items-center gap-3 ${display} text-2xl font-bold tracking-tight text-white`}>
                <span aria-hidden="true" className="block h-2.5 w-2.5 rounded-full" style={{ background: a.colorB, boxShadow: `0 0 10px ${a.colorB}` }} />
                {a.name}
                <span className="text-[15px] font-normal text-white/35">{a.parts.length}</span>
              </h2>
              <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/55">{a.pitch}</p>
            </Reveal>
            <ul className="mt-6 grid gap-5 md:grid-cols-2">
              {ALL_PIECES.filter((p) => p.area === ai).map((p, i) => (
                <PieceCard key={p.part.name} piece={p} delay={Math.min(i, 3) * 0.05} />
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-16 border-t border-white/10 pt-6">
          <Link href="/#projects" className={`m-press inline-flex items-center gap-2 text-[14px] text-white/70 ${focus}`}>
            <FiArrowLeft aria-hidden="true" /> Back to the portfolio
          </Link>
        </div>
      </main>
    </div>
  );
}
