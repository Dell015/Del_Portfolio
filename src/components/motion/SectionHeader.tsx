"use client";

import { MaskedHeading } from "./MaskedHeading";

interface SectionHeaderProps {
  /** Kept for callers; no longer rendered (small caps labels above headings read as filler). */
  eyebrow?: string;
  /** Heading content. Wrap emphasised words in <em>, it is styled as the accent. */
  children: React.ReactNode;
  id?: string;
  className?: string;
}

/**
 * H2 only. The heading slides up out of a clipped line box (a "masked
 * line reveal"), no letter-by-letter animation, no blur, no overshoot.
 */
export function SectionHeader({ children, id, className = "" }: SectionHeaderProps) {
  return (
    <header className={`mb-12 md:mb-16 ${className}`}>
      <MaskedHeading
        id={id}
        className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-text md:text-5xl lg:text-6xl [&_em]:not-italic [&_em]:text-accent"
      >
        {children}
      </MaskedHeading>
    </header>
  );
}
