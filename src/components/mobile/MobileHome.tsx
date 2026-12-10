"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { useSnapScroll } from "@/components/SmoothScroll";
import { Reveal } from "@/components/motion/Reveal";
import { CyclingText } from "@/components/hero/CyclingText";
import { ContactForm } from "@/components/footer/ContactForm";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { PhotoViewer } from "@/components/quicklook/PhotoViewer";
import { WorkMedia } from "./WorkMedia";
import { site, bio, contact, availability, resume, footer, facts } from "@/lib/content/site";
import { AREAS, partLink } from "@/lib/content/areas";
import { ALSO_USED, STACK_CATEGORIES, TECH, projectsUsing } from "@/lib/content/stack";
import { background, moments, momentPhotos, type DiscoveredPhoto } from "@/lib/content/timeline";
import "@/components/quicklook/quicklook.css";

const mono = "font-[family-name:var(--font-mono)]";
const display = "font-[family-name:var(--font-display)]";
const wrap = "mx-auto w-full max-w-3xl px-5 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

/**
 * The light page: phones, small tablets, reduced motion and no WebGL. It is also the
 * server HTML, so it's what search engines and AI readers see. Calm on purpose: one
 * column, real content first, no 3D. The work is the centre: area tabs, and a card per
 * piece of work with a short video once those are recorded (`media` in areas.ts).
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
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <About />
        <Work />
        <Skills />
        <Track photosBySlug={photosBySlug} />
        <Resume />
      </main>
      <Contact contactEnabled={contactEnabled} />
    </div>
  );
}

function SectionHead({ n, eyebrow, title, accent, intro }: { n: string; eyebrow: string; title: string; accent: string; intro?: string }) {
  return (
    <Reveal>
      <p className={`${mono} text-[11px] uppercase tracking-[0.18em] text-white/45`}>
        <span className="text-accent">{n}</span> · {eyebrow}
      </p>
      <h2 className={`mt-3 ${display} text-[clamp(2rem,8vw,3rem)] font-bold leading-[1.02] tracking-tight`}>
        {title}
        <span className="text-accent">{accent}</span>
      </h2>
      {intro && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/60">{intro}</p>}
    </Reveal>
  );
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function Hero() {
  const links = [
    { label: "GitHub", href: contact.github },
    { label: "LinkedIn", href: contact.linkedin },
    { label: "Facebook", href: contact.facebook },
  ];
  return (
    <section id="hero" data-snap-section="" className="relative overflow-hidden">
      {/* A quiet red glow instead of a 3D scene. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(209,26,42,0.55), transparent 65%)" }}
      />
      <div className={`${wrap} relative flex min-h-[92svh] flex-col justify-end pb-14 pt-28`}>
        <Reveal>
          <p className={`${mono} flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/55`}>
            <span
              aria-hidden="true"
              className={`block h-1.5 w-1.5 rounded-full ${availability.active ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-white/40"}`}
            />
            {availability.label} · Cauayan, Isabela
          </p>
          <h1 className={`mt-5 ${display} text-[clamp(2.9rem,13vw,5.5rem)] font-bold leading-[0.92] tracking-[-0.03em]`}>
            {site.name}
            <span className="sr-only">, full-stack developer: web and mobile apps with Next.js, React, TypeScript and Supabase</span>
          </h1>
          <p aria-hidden="true" className={`mt-3 ${display} text-[clamp(1.5rem,6.5vw,2.4rem)] font-semibold leading-tight text-white/90`}>
            Full-stack developer.
          </p>
          <p className={`mt-1 ${display} text-[clamp(1.25rem,5vw,1.8rem)] font-medium text-white/60`}>
            I&apos;m a <CyclingText tone="text-[#ff5a66]" />
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-white/70">{bio.short}</p>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#projects" className={`inline-flex items-center gap-2 bg-accent px-5 py-3 ${display} text-sm font-semibold text-white transition-colors hover:bg-white hover:text-black ${focus}`}>
              See the work <span aria-hidden="true">↓</span>
            </a>
            <a href="#contact" className={`inline-flex items-center gap-2 border border-white/20 px-5 py-3 ${display} text-sm font-semibold text-white transition-colors hover:border-white ${focus}`}>
              Get in touch
            </a>
          </div>
          <ul className={`mt-8 flex flex-wrap gap-x-5 gap-y-2 ${mono} text-[11px] uppercase tracking-[0.14em] text-white/50`}>
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className={`transition-colors hover:text-white ${focus}`}>
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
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
        <SectionHead n="01" eyebrow="About" title="Web and mobile apps, " accent="front end to back end." />
        <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {facts.map((f, i) => (
            <Reveal as="li" key={f} delay={i * 0.04} className="flex gap-4 py-3.5 text-[15px] text-white/75">
              <span className={`${mono} pt-0.5 text-[11px] text-white/35`}>{String(i + 1).padStart(2, "0")}</span>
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
  const [tab, setTab] = useState(0);
  const base = useId();
  const area = AREAS[tab] ?? AREAS[0]!;
  const color = area.colorB;

  // Arrow keys move between tabs (the usual tab pattern).
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (tab + (e.key === "ArrowRight" ? 1 : -1) + AREAS.length) % AREAS.length;
    setTab(next);
    document.getElementById(`${base}-tab-${next}`)?.focus();
  };

  return (
    <section id="projects" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead
          n="02"
          eyebrow="Work"
          title="Things I've "
          accent="built."
          intro="Sorted by what you might need built. Pick an area: every card is one real piece of work."
        />

        {/* Tabs scroll sideways on narrow phones. */}
        <div
          role="tablist"
          aria-label="Areas of work"
          onKeyDown={onKey}
          data-native-scroll=""
          className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {AREAS.map((a, i) => {
            const on = i === tab;
            const c = a.colorB;
            return (
              <button
                key={a.slug}
                id={`${base}-tab-${i}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls={`${base}-panel`}
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(i)}
                className={`flex shrink-0 items-center gap-2 border px-3.5 py-2 ${mono} text-[11px] uppercase tracking-[0.12em] transition-colors ${focus} ${
                  on ? "border-white/70 bg-white/[0.07] text-white" : "border-white/12 text-white/55 hover:text-white"
                }`}
              >
                <span aria-hidden="true" className="block h-1.5 w-1.5 rounded-full" style={{ background: c }} />
                {a.name}
                <span className="text-white/35">{a.parts.length}</span>
              </button>
            );
          })}
        </div>

        <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${tab}`} className="mt-6">
          <p className="max-w-xl text-[15px] leading-relaxed text-white/60">{area.pitch}</p>
          <ul key={area.slug} className="mt-6 grid gap-5 md:grid-cols-2">
            {area.parts.map((p, i) => {
              const link = partLink(p);
              return (
                <Reveal as="li" key={`${area.slug}-${p.name}`} delay={Math.min(i, 3) * 0.05} className="flex flex-col border border-white/10 bg-[#111316]">
                  <WorkMedia part={p} accent={color} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className={`flex items-center justify-between gap-3 ${mono} text-[10px] uppercase tracking-[0.14em]`}>
                      <span className="text-white/45">{p.context ?? p.from}</span>
                      {p.stage && <span style={{ color }}>{p.stage}</span>}
                    </div>
                    <h3 className={`mt-2 ${display} text-xl font-bold leading-tight tracking-tight text-white`}>{p.name}</h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-white/65">{p.summary}</p>
                    {p.tech.length > 0 && <p className={`mt-3 ${mono} text-[11px] leading-relaxed text-white/40`}>{p.tech.join(" / ")}</p>}
                    {link && (
                      <div className="mt-auto pt-4">
                        {link.external ? (
                          <a href={link.href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${mono} text-[11px] uppercase tracking-[0.14em] text-white ${focus}`}>
                            <span className="border-b pb-0.5" style={{ borderColor: color }}>{link.label}</span> ↗
                          </a>
                        ) : (
                          <Link href={link.href} className={`inline-flex items-center gap-2 ${mono} text-[11px] uppercase tracking-[0.14em] text-white ${focus}`}>
                            <span className="border-b pb-0.5" style={{ borderColor: color }}>{link.label}</span> →
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ─── Skills ──────────────────────────────────────────────────────────────────

function Skills() {
  return (
    <section id="skills" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead
          n="03"
          eyebrow="Skills"
          title="Tech I "
          accent="work with."
          intro="Only what the projects above are really built with. The number is how many of them use it."
        />
        <div className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
          {STACK_CATEGORIES.map((c, i) => (
            <Reveal key={c.key} delay={(i % 2) * 0.05}>
              <h3 className={`${mono} text-[11px] uppercase tracking-[0.18em] text-white/45`}>{c.label}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {TECH.filter((t) => t.category === c.key).map((t) => {
                  const used = projectsUsing(t.id);
                  return (
                    <li
                      key={t.id}
                      title={`Used in ${used.map((p) => p.name).join(", ")}`}
                      className={`border border-white/12 bg-[#111316] px-2.5 py-1.5 ${mono} text-[12px] text-white/85`}
                    >
                      {t.name} <span className="text-white/35">×{used.length}</span>
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className={`mt-10 border-t border-white/10 pt-5 ${mono} text-[12px] leading-relaxed text-white/55`}>
            <span className="uppercase tracking-[0.16em] text-white/40">Also worked with · </span>
            {ALSO_USED.join(" · ")}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

// ─── Track record ────────────────────────────────────────────────────────────

function Track({ photosBySlug }: { photosBySlug: Record<string, DiscoveredPhoto[]> }) {
  const rows = [...moments].reverse();
  const [open, setOpen] = useState<{ slug: string; i: number } | null>(null);
  const openMoment = open ? rows.find((m) => m.slug === open.slug) : undefined;
  return (
    <section id="background" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead n="04" eyebrow="Background" title="The track record " accent="so far." intro={background.intro} />
        <ol className="mt-10 border-l border-white/12">
          {rows.map((m, i) => {
            const photos = momentPhotos(m, photosBySlug[m.slug] ?? []);
            return (
              <Reveal as="li" key={m.slug} delay={Math.min(i, 3) * 0.04} className="relative pb-9 pl-6 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[5px] top-1.5 block h-2.5 w-2.5 rounded-full border-2 border-[#0d0e11] bg-accent" />
                <p className={`${mono} text-[10px] uppercase tracking-[0.16em] text-white/45`}>
                  {m.year ?? ""} <span className="text-accent">· {m.kind}</span>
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
                          className={`relative block h-16 w-20 overflow-hidden border border-white/12 sm:h-20 sm:w-28 ${focus}`}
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
        <SectionHead n="05" eyebrow="Resume" title="The one-page " accent="version." />
        <Reveal>
          <div className="mt-8 border border-white/12 bg-[#f4f1ea] p-6 text-[#141414]">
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
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <a
              href={hasFile ? resume.href : `mailto:${contact.email}?subject=Resume%20request`}
              {...(hasFile ? { download: resume.fileName } : {})}
              className={`inline-flex items-center gap-2 bg-accent px-5 py-3 ${display} text-sm font-semibold text-white transition-colors hover:bg-white hover:text-black ${focus}`}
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
    { label: "GitHub", value: "@Dell015", href: contact.github },
    { label: "LinkedIn", value: "randel-serafica", href: contact.linkedin },
    { label: "Facebook", value: "randel.serafica.2024", href: contact.facebook },
    { label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
  ];
  return (
    <footer id="footer" data-snap-section="" className="border-t border-white/10">
      <div className={`${wrap} py-20`}>
        <SectionHead n="06" eyebrow="Contact" title="Let's build something " accent="worth shipping." />
        <Reveal>
          <a href={`mailto:${contact.email}`} className={`mt-8 inline-block break-all border-b-2 border-accent pb-1 ${display} text-[clamp(1.2rem,5.5vw,1.9rem)] font-semibold text-white ${focus}`}>
            {contact.email}
          </a>
          <div className="mt-4">
            <CopyEmailButton />
          </div>
          <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-white ${focus}`}
                >
                  <span className={`${mono} text-[10px] uppercase tracking-[0.16em] text-white/40`}>{l.label}</span>
                  <span className="text-[15px] text-white/80">{l.value}</span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
        <div className="mt-10">
          <ContactForm enabled={contactEnabled} />
        </div>
        <div className={`mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 ${mono} text-[11px] text-white/40`}>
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
