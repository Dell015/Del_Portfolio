"use client";

import { create } from "zustand";

/**
 * Which home page to show. There is no picker any more: the screen decides.
 * - "immersive": the full experience (desktop, 1024 px and wider, with WebGL)
 * - "clean": the light page (phones, small tablets, no WebGL)
 * Reduced motion always gets the light page (HomeView checks `reducedMotion`).
 */
export type Mode = "clean" | "immersive";

/** Must match the inline script in `app/layout.tsx` that hides the light page early. */
export const DESKTOP_QUERY = "(min-width: 1024px)";

interface ModeState {
  mode: Mode;
  reducedMotion: boolean;
  hydrated: boolean;
  /** True while the hero's particle canvas is mounted. The Projects section
   *  reads this to choose between the 3D sphere and the plain grid. */
  particlesActive: boolean;
  setParticlesActive: (active: boolean) => void;
  hydrate: () => () => void;
}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export const useModeStore = create<ModeState>((set) => ({
  mode: "clean",
  reducedMotion: false,
  hydrated: false,
  particlesActive: false,
  setParticlesActive: (particlesActive) => set({ particlesActive }),

  hydrate: () => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const webgl = hasWebGL();
    const pick = (): Mode => (desktop.matches && webgl ? "immersive" : "clean");

    set({ mode: pick(), reducedMotion: motion.matches, hydrated: true });

    // The old first-visit choice is no longer used.
    try {
      localStorage.removeItem("site-mode-v2");
    } catch {
      // storage unavailable
    }

    // Crossing 1024 px (resizing the window, rotating a tablet) swaps the page.
    const onDesktop = () => set({ mode: pick() });
    const onMotion = (e: MediaQueryListEvent) => set({ reducedMotion: e.matches });
    desktop.addEventListener("change", onDesktop);
    motion.addEventListener("change", onMotion);
    return () => {
      desktop.removeEventListener("change", onDesktop);
      motion.removeEventListener("change", onMotion);
    };
  },
}));
