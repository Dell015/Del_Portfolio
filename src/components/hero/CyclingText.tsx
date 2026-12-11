"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

/** Words that cycle in the hero headline. */
const CYCLING_WORDS = ["Developer", "Designer", "Team Lead", "Builder"] as const;

const EASE = [0.65, 0, 0.35, 1] as const;

/**
 * Cycling word: each word rises out of a clipped line box while the previous one leaves
 * upward. Opacity is left alone on purpose: the motion of the mask is the whole effect,
 * which keeps it calm over a moving particle field.
 *
 * - `tone`: the word's colour (default: the accent red).
 * - `inline`: sits the word on the same baseline as the text before it and starts it
 *   right after that text, for use in a sentence ("I'm a Developer"). Without it the
 *   word is centred in its box.
 * - `fit`: the box takes the width of the current word, gliding between words, so no
 *   gap is left next to a short word. Use it in right-aligned or centred lines, where a
 *   fixed-width box would leave a hole.
 */
export function CyclingText({
  tone = "text-accent",
  inline = false,
  fit = false,
}: {
  tone?: string;
  inline?: boolean;
  fit?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const measureRef = useRef<HTMLSpanElement>(null);
  const [widths, setWidths] = useState<number[] | null>(null);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % CYCLING_WORDS.length), 3200);
    return () => clearInterval(id);
  }, [reduced]);

  // Measure every word once fonts are in (and again if the size changes).
  useEffect(() => {
    const box = measureRef.current;
    if (!fit || !box) return;
    const ro = new ResizeObserver(() => {
      setWidths(Array.from(box.children).map((el) => (el as HTMLElement).getBoundingClientRect().width));
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [fit]);

  const longest = CYCLING_WORDS.reduce((a, b) => (a.length > b.length ? a : b));
  const width = fit && widths ? widths[index] : undefined;

  return (
    <span
      className={`relative inline-flex overflow-hidden ${inline ? "h-[1.2em] align-baseline leading-[1.2]" : "h-[1.12em] align-bottom"} ${tone}`}
      style={
        width !== undefined
          ? { width, transition: reduced ? undefined : `width 0.7s cubic-bezier(${EASE.join(",")})` }
          : undefined
      }
    >
      {/* Reserves the widest word's width so nothing around it shifts (until `fit` takes over). */}
      <span className="invisible whitespace-nowrap" aria-hidden="true">
        {longest}
      </span>
      {fit && (
        // Every word, laid out invisibly, just to measure its width.
        <span ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 flex">
          {CYCLING_WORDS.map((w) => (
            <span key={w} className="whitespace-nowrap">
              {w}
            </span>
          ))}
        </span>
      )}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={CYCLING_WORDS[index]}
          className={`absolute inset-0 flex whitespace-nowrap ${inline ? "items-start justify-start" : "items-center justify-center"}`}
          initial={{ y: "100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {CYCLING_WORDS[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
