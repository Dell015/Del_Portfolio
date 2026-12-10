"use client";

import { site } from "@/lib/content/site";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { useModeStore } from "@/lib/store/mode";
import { useSnapScroll } from "@/components/SmoothScroll";
import { useDeviceCapability } from "@/lib/hooks/useDeviceCapability";
import { HeroStatic } from "./HeroStatic";
import dynamic from "next/dynamic";

// Three.js + postprocessing is the heaviest thing on the page and is only needed in
// Immersive mode. Loading it on demand keeps it out of the Clean-mode first load.
const HeroParticleCanvas = dynamic(
  () => import("./HeroParticleCanvas").then((m) => m.HeroParticleCanvas),
  { ssr: false },
);
import { AboutHeroText } from "@/components/about/AboutHeroText";
import {
  sampleImageToPoints,
  generateProceduralCloud,
  normalizeCloudCount,
  type PointCloud,
} from "@/lib/particles/sampleImageToPoints";

/** Particles per device tier. Weak GPUs/CPUs get a lighter cloud, not a stutter. */
const PARTICLE_COUNT = { high: 80000, low: 28000 } as const;
const PORTRAIT_SRC = "/images/randel.webp";

export function Hero() {
  const mode = useModeStore((s) => s.mode);
  const reducedMotion = useModeStore((s) => s.reducedMotion);
  const { tier, webglAvailable } = useDeviceCapability();
  // Immersive needs WebGL; without it (or while the probe hasn't run) show the static hero.
  const isImmersive = mode === "immersive" && !reducedMotion && webglAvailable;
  const particleCount = tier === "low" ? PARTICLE_COUNT.low : PARTICLE_COUNT.high;
  const setParticlesActive = useModeStore((st) => st.setParticlesActive);
  const { unlockScroll, lockScroll, containerRef, introSkipped } = useSnapScroll();

  const [clouds, setClouds] = useState<{
    cloudA: PointCloud;
    cloudB: PointCloud;
  } | null>(null);
  const [error, setError] = useState(false);
  // If the GPU drops the particle canvas's context (it can when canvases are created and
  // destroyed quickly, e.g. switching views), rebuild the canvas instead of giving up on
  // the particles for good. Only after a few failed rebuilds does the hero go static.
  const [canvasKey, setCanvasKey] = useState(0);
  const rebuilds = useRef(0);
  const handleFatal = useCallback(() => {
    if (rebuilds.current >= 2) {
      setError(true);
      return;
    }
    rebuilds.current += 1;
    setCanvasKey(rebuilds.current);
  }, []);
  const [revealTriggered, setRevealTriggered] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const introDoneRef = useRef(false);

  // Immersive intro: the page is held at the top until "Find out" is pressed.
  // Re-lock whenever Immersive is (re)entered, switching over from Clean leaves
  // the scroll container unlocked otherwise, and release for every other case
  // (Clean mode, no WebGL, or a particle failure).
  useEffect(() => {
    if (!isImmersive || error) {
      unlockScroll();
      return;
    }
    if (!introDoneRef.current && !introSkipped) {
      containerRef.current?.scrollTo({ top: 0 });
      lockScroll();
    }
  }, [isImmersive, error, introSkipped, unlockScroll, lockScroll, containerRef]);

  useEffect(() => {
    if (!isImmersive) return;

    let cancelled = false;

    async function loadClouds() {
      try {
        const rawCloudA = await sampleImageToPoints(PORTRAIT_SRC, {
          targetCount: particleCount,
          alphaThreshold: 20,
        });
        if (cancelled) return;

        const cloudA = normalizeCloudCount(rawCloudA, particleCount);
        const cloudB = normalizeCloudCount(
          generateProceduralCloud(particleCount, "scatter"),
          particleCount
        );

        setClouds({ cloudA, cloudB });
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to load portrait:", err);
        setError(true);
      }
    }

    loadClouds();
    return () => { cancelled = true; };
  }, [isImmersive, particleCount]);

  // Tell the rest of the page whether the shared particle canvas is really there
  // (the Projects section swaps sphere <-> grid on this).
  const particlesMounted = isImmersive && !error && clouds !== null;
  useEffect(() => {
    setParticlesActive(particlesMounted);
    return () => setParticlesActive(false);
  }, [particlesMounted, setParticlesActive]);

  const handleRevealClick = useCallback(() => {
    setRevealTriggered(true);
    // Fade out text early, before particles finish forming
    setTimeout(() => {
      setRevealed(true);
    }, 1200);
  }, []);

  // The intro plays by itself: once the particles are ready they gather out of the
  // scatter into the portrait. No button to press first.
  useEffect(() => {
    if (!clouds || introSkipped || revealTriggered) return;
    const t = setTimeout(handleRevealClick, 350);
    return () => clearTimeout(t);
  }, [clouds, introSkipped, revealTriggered, handleRevealClick]);

  const handleRevealComplete = useCallback(() => {
    setRevealed(true);
    introDoneRef.current = true;
    setTimeout(() => unlockScroll(), 600);
  }, [unlockScroll]);

  if (!isImmersive || error) {
    return <HeroStatic />;
  }

  const heading = (
    <h1 className="sr-only">{site.name}, full-stack developer: web and mobile apps with Next.js, React, TypeScript and Supabase</h1>
  );

  // The particles are still loading: hold a quiet dark screen (the intro starts from
  // nothing) instead of flashing the static hero for a moment.
  if (!clouds) {
    return (
      <section id="hero" data-snap-section="" className="relative h-screen">
        {heading}
      </section>
    );
  }

  return (
    <section
      id="hero"
      data-snap-section=""
      className="relative flex h-screen flex-col items-center justify-center"
    >
      {/* Particle canvas, persists through all sections (fixed position) */}
      <HeroParticleCanvas
        key={canvasKey}
        cloudA={clouds.cloudA}
        cloudB={clouds.cloudB}
        // Coming back to a section (e.g. from a case study) skips the intro: show the finished scene at once.
        revealTriggered={revealTriggered || introSkipped}
        // A rebuilt canvas comes back already formed, not replaying the intro.
        instantReveal={introSkipped || (canvasKey > 0 && revealed)}
        onRevealComplete={handleRevealComplete}
        maxDpr={tier === "low" ? 1 : 1.75}
        onFatalError={handleFatal}
      />

      {heading}
      {/* The hero copy arrives as the particles settle into the portrait. */}
      {(revealed || introSkipped) && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        >
          <AboutHeroText
            visible={true}
            onPhotoVisible={() => {
              introDoneRef.current = true;
              setTimeout(() => unlockScroll(), 400);
            }}
          />
        </motion.div>
      )}
    </section>
  );
}
