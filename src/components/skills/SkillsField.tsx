"use client";

import { GitHubCalendar } from "react-github-calendar";
import { useIsClient } from "@/lib/hooks/useIsClient";
import { SectionHeader } from "@/components/motion/SectionHeader";
import { Reveal } from "@/components/motion/Reveal";
import { DotField } from "@/components/effects/DotField";
import { ALSO_USED, STACK_CATEGORIES, TECH } from "@/lib/content/stack";
import { StackDiagram } from "./StackDiagram";
import { ALSO_USED_ICONS } from "./techIcons";
import { SiGithub } from "react-icons/si";

const GITHUB_USERNAME = "Dell015";

export function SkillsField() {
  const isClient = useIsClient();

  return (
    <section
      id="skills"
      data-snap-section=""
      aria-labelledby="skills-heading"
      className="relative overflow-hidden py-28 md:py-36"
    >
      <DotField />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-6 md:px-10">
        <SectionHeader eyebrow="Skills" id="skills-heading">
          Tech I <em>work with.</em>
        </SectionHeader>

        <p className="-mt-4 mb-10 max-w-2xl text-text-muted">
          Every line is a real use: the projects in the middle, the tools they&apos;re built with on both sides.
        </p>

        {/* Desktop: the map. */}
        <StackDiagram />

        {/* Narrower screens: the same data as a list. */}
        <div className="grid gap-6 sm:grid-cols-2 lg:hidden">
          {STACK_CATEGORIES.map((c) => (
            <div key={c.key}>
              <h3 className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.18em] text-text-muted">{c.label}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {TECH.filter((t) => t.category === c.key).map((t) => (
                  <li key={t.id} className="border border-border bg-surface px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-text/90">
                    {t.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Reveal>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-border pt-6">
            <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.18em] text-text-muted">Also worked with</span>
            <ul className="flex flex-wrap items-center justify-center gap-2">
              {ALSO_USED.map((name) => (
                <li key={name} className="group relative">
                  {/* The logo, with its name shown on hover (and always there for screen readers). */}
                  <span
                    tabIndex={0}
                    className="flex h-10 w-10 items-center justify-center border border-border bg-surface/60 text-[18px] text-text/70 transition-colors duration-200 hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent group-focus-within:text-white"
                  >
                    <span aria-hidden="true">{ALSO_USED_ICONS[name]}</span>
                    <span className="sr-only">{name}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 whitespace-nowrap border border-border bg-[#0d0e11] px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] text-text/85 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    {name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>

      <div className="relative z-10 mx-auto mt-16 w-full max-w-6xl px-6 md:px-10">
        <Reveal>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface/60 p-6 md:p-8">
            {/* Browser-only widget (fetches contributions at runtime): rendered after hydration
                so the server HTML and the first client render match. */}
            {isClient ? (
            <GitHubCalendar
              username={GITHUB_USERNAME}
              colorScheme="dark"
              blockSize={12}
              blockMargin={4}
              fontSize={13}
              theme={{
                dark: ["#1B1F24", "#2a1f1f", "#5c2626", "#8b2d2d", "#D11A2A"],
              }}
              labels={{
                totalCount: "{{count}} contributions in the last year",
              }}
              errorMessage="The contribution graph can't load right now."
            />
            ) : (
              <div className="h-[140px]" aria-hidden="true" />
            )}
          </div>
          <a
            href={`https://github.com/${GITHUB_USERNAME}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-sm text-text-muted transition-colors duration-300 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <SiGithub className="h-4 w-4" aria-hidden="true" />
            @{GITHUB_USERNAME} on GitHub
          </a>
        </Reveal>
      </div>
    </section>
  );
}
