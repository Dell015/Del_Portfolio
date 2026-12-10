"use client";

import { useEffect, type ReactNode } from "react";
import { useModeStore } from "@/lib/store/mode";

/**
 * Picks which home page to show: the full experience (desktop) or the light page
 * (phones, small tablets, no WebGL, reduced motion). They are separate pages, not
 * one page with effects switched off.
 *
 * The server HTML (crawlers, no JS) is the light page. On desktop an inline script in
 * the layout hides it before the first paint (`html[data-view="full"]`); this
 * component sets the final value once the screen has been checked.
 */
export function HomeView({ full, quick }: { full: ReactNode; quick: ReactNode }) {
  const hydrated = useModeStore((s) => s.hydrated);
  const mode = useModeStore((s) => s.mode);
  const reducedMotion = useModeStore((s) => s.reducedMotion);
  const immersive = hydrated && mode === "immersive" && !reducedMotion;

  useEffect(() => {
    if (hydrated) document.documentElement.dataset.view = immersive ? "full" : "light";
  }, [hydrated, immersive]);

  return <>{immersive ? full : quick}</>;
}
