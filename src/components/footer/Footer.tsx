"use client";

import Link from "next/link";
import { VisitorGreeting } from "@/components/visitors/VisitCounter";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { FiArrowUpRight, FiFacebook, FiGithub, FiLinkedin, FiMail, FiPhone } from "react-icons/fi";
import {
  availability,
  builtWith,
  contact,
  contactForm,
  footer as footerContent,
  footerNav,
  site,
} from "@/lib/content/site";
import { MaskedHeading } from "@/components/motion/MaskedHeading";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import { useSnapScroll } from "@/components/SmoothScroll";
import { useModeStore } from "@/lib/store/mode";
import { ContactForm } from "./ContactForm";
import { SkyClock } from "./SkyClock";
import { ParticleWordmark } from "./ParticleWordmark";
import { BackToTop } from "./BackToTop";
import { BUILT_WITH_ICONS } from "@/components/skills/techIcons";
import { DriftParticles } from "@/components/background/DriftParticles";

const SOCIALS = [
  {
    label: "Email",
    value: contact.email,
    href: `mailto:${contact.email}`,
    Icon: FiMail,
    external: false,
  },
  {
    label: "GitHub",
    value: "@Dell015",
    href: contact.github,
    Icon: FiGithub,
    external: true,
  },
  {
    label: "LinkedIn",
    value: "randel-serafica",
    href: contact.linkedin,
    Icon: FiLinkedin,
    external: true,
  },
  {
    label: "Facebook",
    value: "randel.serafica.2024",
    href: contact.facebook,
    Icon: FiFacebook,
    external: true,
  },
  {
    label: "Phone",
    value: contact.phone,
    href: `tel:${contact.phone.replace(/\s/g, "")}`,
    Icon: FiPhone,
    external: false,
  },
] as const;

export interface FooterProps {
  /**
   * Whether `/api/contact` can deliver mail. Resolved on the server (see
   * `page.tsx`) so the form degrades to a `mailto:` link instead of failing
   * on submit.
   */
  contactEnabled?: boolean;
}

export function Footer({ contactEnabled = false }: FooterProps) {
  const { containerRef } = useSnapScroll();
  const reducedMotion = useModeStore((s) => s.reducedMotion);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    container: containerRef,
    offset: ["start end", "end start"],
  });

  const yDecor = useTransform(scrollYProgress, [0, 1], [50, -30]);

  return (
    <footer
      ref={sectionRef}
      id="footer"
      data-snap-section=""
      className="relative overflow-clip px-6 pt-24 pb-16 md:pt-32 md:pb-20"
    >
      {/* Gradient divider, marks the footer as a landing, not a continuation of
          the atmospheric section above it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(209,26,42,0.35) 50%, transparent 100%)",
        }}
      />

      {/* Idle life: rising embers, two slow drifting glows */}
      <DriftParticles className="pointer-events-none absolute inset-0 z-0 h-full w-full" />
      {!reducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[10%] top-[18%] h-[30rem] w-[30rem] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(209,26,42,0.14), transparent 70%)" }}
            animate={{ x: [0, 90, 20, 0], y: [0, 50, 110, 0], scale: [1, 1.15, 0.95, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -right-[8%] top-[42%] h-[26rem] w-[26rem] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(255,122,69,0.1), transparent 70%)" }}
            animate={{ x: [0, -80, -20, 0], y: [0, -70, 30, 0], scale: [1, 0.9, 1.12, 1] }}
            transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          />
        </>
      )}

      {/* Decorative parallax bloom, full bleed */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[20%] right-[8%] h-40 w-40 rounded-full"
        style={{
          y: yDecor,
          background:
            "radial-gradient(circle, rgba(209, 26, 42, 0.05) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-14 md:gap-16">
        {/* ══ STATEMENT, the one thing this page should end on ══ */}
        <div className="flex flex-col gap-8 md:gap-10">
          <motion.p
            className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.25em] text-accent"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {contactForm.eyebrow}
          </motion.p>

          <h2 className="sr-only">{footerContent.personalityLine}</h2>
          <div aria-hidden="true" className="font-[family-name:var(--font-display)] text-[clamp(2.6rem,8.4vw,7.5rem)] font-bold leading-[0.98] tracking-tighter text-text">
            <MaskedHeading as="h3">Let&apos;s build</MaskedHeading>
            <MaskedHeading as="h3" delay={0.08}>
              something <Shimmer idle={!reducedMotion}>worth</Shimmer>
            </MaskedHeading>
            <MaskedHeading as="h3" delay={0.16}>shipping.</MaskedHeading>
          </div>

          <EmailCta />
        </div>

        {/* ══ ROW 1, Identity + contact form (left) / socials (right) ══ */}
        <div className={contactEnabled ? "grid gap-12 md:grid-cols-[1.15fr_0.85fr] lg:gap-20" : "grid gap-12"}>
          {/* Left column, only when the form can actually send */}
          {contactEnabled && (
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <motion.p
              className="mb-6 max-w-md text-sm leading-relaxed text-text-muted"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              {contactForm.blurb}
            </motion.p>

            <div className="w-full max-w-md">
              <ContactForm enabled={contactEnabled} />
            </div>
          </div>
          )}

          {/* Right column, socials. Vertical stack rather than a horizontal row:
              four icon+value pairs would wrap badly in a narrow column. */}
          <div className="flex flex-col items-center md:items-start">
            <motion.p
              className="mb-5 font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.25em] text-text-muted"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              Elsewhere
            </motion.p>

            <ul className={`grid w-full gap-2.5 ${contactEnabled ? "max-w-sm" : "sm:grid-cols-3"}`}>
              {SOCIALS.filter((x) => x.label !== "Email").map(({ label, value, href, Icon, external }, i) => (
                <motion.li
                  key={label}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{
                    duration: 0.4,
                    delay: 0.1 + i * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <SpotlightCard className="rounded-xl border border-border bg-surface/40">
                  <a
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                    className="group flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Icon
                      className="h-4 w-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-accent"
                      aria-hidden="true"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.18em] text-text-muted">
                        {label}
                      </span>
                      <span className="truncate text-sm text-text-muted transition-colors duration-300 group-hover:text-text">
                        {value}
                      </span>
                    </span>
                    <FiArrowUpRight
                      className="ml-auto h-3.5 w-3.5 shrink-0 text-text-muted/0 transition-all duration-300 group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                  </SpotlightCard>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>

        <Divider />

        {/* ══ A note to the visitor: their number and the time here ══ */}
        <VisitorGreeting className="mb-10 md:mb-12" />

        {/* ══ The instrument strip: the sky right now, availability, this build ══ */}
        <motion.div
          className="relative grid border border-white/10 bg-[#0b0c0f]/70 backdrop-blur-[2px] md:grid-cols-3"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* The page's own frame marks on the corners. */}
          <span aria-hidden="true" className="absolute -left-px -top-px h-3 w-3 border-l border-t border-accent" />
          <span aria-hidden="true" className="absolute -right-px -top-px h-3 w-3 border-r border-t border-accent" />
          <span aria-hidden="true" className="absolute -bottom-px -left-px h-3 w-3 border-b border-l border-accent" />
          <span aria-hidden="true" className="absolute -bottom-px -right-px h-3 w-3 border-b border-r border-accent" />

          <div className="p-6 md:p-7">
            <p className="text-[13px] text-text-muted">Right now</p>
            <div className="mt-4">
              <SkyClock />
            </div>
          </div>

          <div className="flex flex-col border-t border-white/10 p-6 md:border-l md:border-t-0 md:p-7">
            <p className="text-[13px] text-text-muted">Availability</p>
            <p className="mt-4 flex items-center gap-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-text">
              <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
                {availability.active && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                )}
                <span className={`relative h-2.5 w-2.5 rounded-full ${availability.active ? "bg-emerald-400" : "bg-white/40"}`} />
              </span>
              {availability.label}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-text-muted">
              Internships, junior roles and freelance projects. Remote is fine.
            </p>
            <a
              href="#footer"
              className="group mt-auto inline-flex items-center gap-2 pt-6 text-[15px] text-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <span className="underline decoration-accent decoration-1 underline-offset-[6px]">Send me a message</span>
              <FiArrowUpRight aria-hidden="true" className="text-accent transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>

          <div className="flex flex-col border-t border-white/10 p-6 md:border-l md:border-t-0 md:p-7">
            <p className="text-[13px] text-text-muted">This build</p>
            <BuildInfo />
            <ul aria-label="Built with" className="mt-auto flex flex-wrap gap-2 pt-6">
              {builtWith.map((tech) => (
                <li key={tech} className="group/tech relative">
                  <span
                    tabIndex={0}
                    className="flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.03] text-[16px] text-text/70 transition-colors duration-200 hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span aria-hidden="true">{BUILT_WITH_ICONS[tech]}</span>
                    <span className="sr-only">{tech}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap border border-white/10 bg-[#0d0e11] px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] text-text/85 opacity-0 transition-opacity duration-150 group-hover/tech:opacity-100 group-focus-within/tech:opacity-100"
                  >
                    {tech}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* ══ The last line: every section, back to the top, the small print ══ */}
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {footerNav.map((link, i) => (
                  <motion.li
                    key={link.label}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <a
                      href={link.href}
                      className="group relative inline-flex min-h-[44px] items-center text-[15px] text-text-muted transition-colors duration-300 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {link.label}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 left-0 h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                      />
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <p className="mt-3 text-[13px] text-text-muted/80">
              © {new Date().getFullYear()} {site.name}. Designed and built by me, one particle at a time.
              <span className="mx-2 text-white/20">·</span>
              <Link href="/privacy" className="underline decoration-white/20 underline-offset-4 transition-colors hover:text-text">
                Privacy
              </Link>
            </p>
          </div>
          <BackToTop />
        </div>
      </div>

      {/* The name, made of particles that scatter from the cursor and spring back. */}
      <ParticleWordmark text="RANDEL" className="pointer-events-none relative mt-14 md:mt-20" />

      {/* Warm light from below */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]"
        style={{ background: "radial-gradient(70% 90% at 50% 100%, rgba(209,26,42,0.16), transparent 70%)" }}
        animate={reducedMotion ? undefined : { opacity: [0.65, 1, 0.65] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
    </footer>
  );
}

/** The accent word: a bright band sweeps across it every few seconds. */
function Shimmer({ children, idle }: { children: React.ReactNode; idle: boolean }) {
  if (!idle) {
    return <span className="font-[family-name:var(--font-serif)] font-normal italic text-accent">{children}</span>;
  }
  return (
    <motion.span
      className="font-[family-name:var(--font-serif)] font-normal italic"
      style={{
        backgroundImage: "linear-gradient(100deg, #D11A2A 35%, #ff9aa2 50%, #D11A2A 65%)",
        backgroundSize: "260% 100%",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
      animate={{ backgroundPosition: ["130% 0%", "-30% 0%"] }}
      transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut" }}
    >
      {children}
    </motion.span>
  );
}

/** The email as a large link, plus a one-click copy. */
function EmailCta() {
  return (
    <motion.div
      className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <a
        href={`mailto:${contact.email}`}
        className="group relative inline-flex items-center gap-3 break-all font-[family-name:var(--font-display)] text-xl font-semibold text-text sm:text-2xl md:text-3xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
      >
        {contact.email}
        <FiArrowUpRight
          className="h-6 w-6 shrink-0 text-accent transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
          aria-hidden="true"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-30 bg-accent transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
        />
      </a>
      <CopyEmailButton />
    </motion.div>
  );
}

/** Hairline rule that fades at both ends so it never reads as a container edge. */
function Divider() {
  return (
    <div
      aria-hidden="true"
      className="h-px w-full"
      style={{
        background:
          "linear-gradient(90deg, transparent 0%, rgba(245,245,245,0.08) 20%, rgba(245,245,245,0.08) 80%, transparent 100%)",
      }}
    />
  );
}

/**
 * Which version of the site this is: the commit it was built from and when, filled in
 * by Vercel at build time (see next.config.ts). Locally there's nothing to show.
 */
function BuildInfo() {
  const sha = process.env.NEXT_PUBLIC_BUILD_SHA;
  const built = process.env.NEXT_PUBLIC_BUILD_TIME;
  if (!sha || !built) {
    return <p className="mt-4 text-[15px] leading-relaxed text-text-muted">A local build on my machine.</p>;
  }
  const date = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(built),
  );
  return (
    <>
      <p className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-text">Deployed {date}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-text-muted">
        Running commit <span className="font-[family-name:var(--font-mono)] text-text">{sha.slice(0, 7)}</span>, built and
        shipped automatically on every push.
      </p>
    </>
  );
}
