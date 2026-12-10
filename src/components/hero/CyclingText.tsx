"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

/** Words that cycle in the hero headline. */
const CYCLING_WORDS = ["Developer", "Designer", "Team Lead", "Builder"] as const;

/**
 * Cycling word, each word rises out of a clipped line box while the previous
 * one leaves upward. Opacity is left alone on purpose: the motion of the mask
 * is the whole effect, which keeps it calm over a moving particle field.
 */
/** `tone` sets the word's colour (default: the accent red). */
export function CyclingText({ tone = "text-accent" }: { tone?: string }) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % CYCLING_WORDS.length), 3200);
    return () => clearInterval(id);
  }, [reduced]);

  const longest = CYCLING_WORDS.reduce((a, b) => (a.length > b.length ? a : b));

  return (
    <span className={`relative inline-flex h-[1.12em] overflow-hidden align-bottom ${tone}`}>
      {/* Reserves the widest word's width so nothing around it shifts */}
      <span className="invisible whitespace-nowrap" aria-hidden="true">
        {longest}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={CYCLING_WORDS[index]}
          className="absolute inset-0 flex items-center justify-center whitespace-nowrap"
          initial={{ y: "100%" }}
          animate={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
        >
          {CYCLING_WORDS[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
