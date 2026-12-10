"use client";

import { motion, useReducedMotion } from "framer-motion";
import { DURATION, EASE, VIEWPORT_ONCE } from "./tokens";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Seconds. Use small steps (0.06–0.1) to stagger siblings. */
  delay?: number;
  /** Rise distance in px. Kept small on purpose. */
  y?: number;
  as?: "div" | "li" | "p" | "span" | "section" | "article";
}

/**
 * Fade-and-rise entrance, fired once when the element enters the viewport.
 * Opacity + transform only (compositor-friendly, no blur/filter animation).
 *
 * Always the same element on server and client: switching to a plain element for
 * reduced motion used to leave the server's hidden style (opacity 0) in place after
 * hydration, so the content never showed. Reduced motion now appears at once instead.
 * `data-reveal` lets the layout's <noscript> style show everything without JS.
 */
export function Reveal({ children, className, delay = 0, y = 16, as = "div" }: RevealProps) {
  const reduced = useReducedMotion();
  const Tag = motion[as];

  if (reduced) {
    return (
      <Tag data-reveal="" className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0 }}>
        {children}
      </Tag>
    );
  }

  return (
    <Tag
      data-reveal=""
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: DURATION.base, delay, ease: EASE.out }}
    >
      {children}
    </Tag>
  );
}
