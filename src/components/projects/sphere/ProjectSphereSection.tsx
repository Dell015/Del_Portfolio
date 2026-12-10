"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useScrollProgress } from "@/components/SmoothScroll";
import { projects, hasCaseStudy } from "@/lib/content/projects";
import { disarmBurstTitle, getBurstTitle, subscribeBurstTitle } from "@/lib/hooks/useVirtualScroll";
import { useIsClient } from "@/lib/hooks/useIsClient";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * ProjectSphereSection, scroll spacer that drives the project solar system.
 *
 * The particles themselves are drawn by HeroParticleCanvas (one shared canvas).
 * This section provides the scroll height for those phases, the heading, the
 * and a plain-text list so the content is reachable by keyboard,
 * screen readers and crawlers, not only through the 3D planets.
 */
export function ProjectSphereSection() {
  // Capped at 3: the title is gone for good by 2.95, so nothing changes past it.
  const scrollProgress = useScrollProgress(3);

  const isClient = useIsClient();
  // The title comes in as the black hole bursts (the page is held still then) and fades
  // out while the page carries on down to the planets.
  const burst = useSyncExternalStore(subscribeBurstTitle, getBurstTitle, () => 0);
  const headingOpacity = burst * (1 - clamp01((scrollProgress - 2.4) / 0.5));
  useEffect(() => {
    if (scrollProgress > 2.95) disarmBurstTitle();
  }, [scrollProgress]);


  return (
    <section
      id="projects"
      data-snap-section=""
      aria-labelledby="projects-heading"
    >
      <h2 id="projects-heading" className="sr-only">
        Projects
      </h2>

      {/* Screen-reader / crawler list. Hidden until a keyboard user tabs into it: then it
          shows as a small panel, so the focused link is never invisible. */}
      <ul className="sr-only focus-within:not-sr-only focus-within:fixed focus-within:left-10 focus-within:top-32 focus-within:z-[70] focus-within:max-w-sm focus-within:space-y-2 focus-within:border focus-within:border-border focus-within:bg-surface focus-within:p-4 focus-within:text-sm focus-within:text-text-muted [&_a]:text-text [&_a]:underline [&_a]:underline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-accent">
        {projects.map((p) => (
          <li key={p.slug}>
            {hasCaseStudy(p) ? (
              <a href={`/projects/${p.slug}`}>
                {p.name}: {p.plain} ({p.status})
              </a>
            ) : (
              <>
                {p.name}: {p.plain} ({p.building ? "still being built" : p.status})
              </>
            )}
          </li>
        ))}
      </ul>

      {/* Tall scroll spacer, drives sphere phases via scrollProgress */}
      <div className="relative h-[300vh]">
        {/* Where the system parks (and where "Back to projects" lands). 200vh is the last spot where the sticky screen still fills the viewport, so the next section can't peek in. */}
        <div id="projects-sphere" aria-hidden="true" className="absolute top-[200vh] h-0 w-0" />
        <div className="pointer-events-none sticky top-0 h-screen w-full" />
      </div>

      {/* Drawn over the whole screen: when the hole bursts, this section isn't on screen yet. */}
      {isClient &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[15] flex flex-col items-center justify-center"
            style={{ opacity: headingOpacity, visibility: headingOpacity > 0 ? "visible" : "hidden" }}
          >
            <p className="mb-4 font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.18em] text-accent">
              Projects
            </p>
            <p className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-text md:text-5xl lg:text-6xl">
              Things I&apos;ve <span className="text-accent">built.</span>
            </p>
          </div>,
          document.body,
        )}
    </section>
  );
}
