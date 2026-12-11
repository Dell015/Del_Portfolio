"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { CHAPTER_IDS, chapterAt, type ChapterId } from "@/lib/scroll/chapters";

/**
 * Scroll context: exposes current page index, scroll progress, and lock state.
 */
interface ScrollContextValue {
  currentPage: number;
  scrollProgress: number;
  totalPages: number;
  scrollLocked: boolean;
  /** True once the visitor came back to a section (e.g. from a case study), skipping the hero intro. */
  introSkipped: boolean;
  /** Play the hero intro again (the visitor just switched to the full experience on purpose). */
  replayIntro: () => void;
  unlockScroll: () => void;
  lockScroll: () => void;
  scrollToSection: (id: string) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

// External store for scroll progress to avoid setState in scroll handler
let _scrollProgress = 0;
let _currentPage = 0;
const _listeners = new Set<() => void>();

function subscribeScroll(cb: () => void) {
  _listeners.add(cb);
  return () => { _listeners.delete(cb); };
}

/**
 * A pinned section (the About scene) is several screens tall but should count as ONE
 * page for everything else that reasons in pages (the sphere sequence, the project
 * labels). While the pin is held the page number stays at the section's start, and
 * after it the extra height is subtracted, so those thresholds keep their meaning.
 */
let _pinEl: HTMLElement | null = null;

/**
 * Set while the site itself is carrying the page somewhere, so scroll-triggered
 * behaviour such as the solar system's lock lets it pass.
 * - `until`: any site-driven move, including the one-gesture chapter glides.
 * - `jumpUntil`: only jumps (menu links, section links, a link in the address bar,
 *   keyboard focus). These skip the black hole burst and land on the finished scene;
 *   an ordinary scroll from About to Projects still plays it.
 */
export const navTransit = { until: 0, jumpUntil: 0 };
function markNavTransit() {
  navTransit.until = navTransit.jumpUntil = performance.now() + 2000;
}
/** The smooth-scroll engine for the page container (null on the server, with reduced
 *  motion, or before mount). */
let _lenis: Lenis | null = null;

/** The page's Lenis instance, for code that glides the page itself (the chapter controller). */
export function getLenis(): Lenis | null {
  return _lenis;
}

/** Section ids a link like "/#skills" can point at. "#contact" is an alias for the footer. */
const LINKABLE = new Set(["hero", "about", "projects", "skills", "background", "resume", "footer"]);
function resolveHash(raw: string): string | null {
  const id = raw === "contact" ? "footer" : raw;
  return LINKABLE.has(id) ? id : null;
}

/** Where a section link should land. On the full page "projects" means the formed
 *  solar system, further down its scroll spacer, not the section heading. */
export function landingFor(id: string): HTMLElement | null {
  if (id === "projects") return document.getElementById("projects-sphere") ?? document.getElementById("projects");
  return document.getElementById(id);
}

/**
 * Where a section link lands, in px: the same resting spot the chapter scrolling uses.
 * For About that's the built spread with its text, not the section's top (which is the
 * bare black hole before any text appears). Null when it can't be worked out.
 */
function restingSpot(el: HTMLElement): number | null {
  const container = _lenis?.options.wrapper;
  if (!(container instanceof HTMLElement)) return null;
  const id = el.id === "projects-sphere" ? "projects" : el.id;
  if (!(CHAPTER_IDS as readonly string[]).includes(id)) return null;
  return chapterAt(container, id as ChapterId)?.y ?? null;
}

/** Glide the page to an element: eased by Lenis when it runs, the browser's smooth scroll otherwise. */
function glideTo(el: HTMLElement) {
  if (!_lenis) {
    el.scrollIntoView({ behavior: "smooth" });
    return;
  }
  // Leaving a lock (the solar system): start Lenis now. Starting it later, when the
  // lock lets go mid-glide, would reset it and cancel the glide.
  if (_lenis.isStopped) _lenis.start();
  _lenis.scrollTo(restingSpot(el) ?? el, { duration: 1.1, force: true });
}

export function registerScrollPin(el: HTMLElement | null) {
  _pinEl = el;
}
function virtualPage(raw: number, viewportHeight: number) {
  if (!_pinEl) return raw;
  const start = _pinEl.offsetTop / viewportHeight;
  const extra = Math.max(0, (_pinEl.offsetHeight - viewportHeight) / viewportHeight);
  if (raw <= start) return raw;
  if (raw <= start + extra) return start;
  return raw - extra;
}


function notifyScrollListeners() {
  _listeners.forEach((cb) => cb());
}

const ScrollContext = createContext<ScrollContextValue>({
  currentPage: 0,
  scrollProgress: 0,
  totalPages: 0,
  scrollLocked: true,
  introSkipped: false,
  replayIntro: () => {},
  unlockScroll: () => {},
  lockScroll: () => {},
  scrollToSection: () => {},
  containerRef: { current: null },
});

/**
 * The scroll container and scroll controls. Does NOT re-render on scroll: most callers
 * only need `containerRef`, and re-rendering them (About, the footer, the nav...) on
 * every scroll frame was the main cause of dropped frames. Use `useScrollProgress`
 * for the live value.
 */
export function useSnapScroll(): Omit<ScrollContextValue, "scrollProgress" | "currentPage"> {
  return useContext(ScrollContext);
}

/**
 * Live scroll progress in pages (0 = hero top). Re-renders the caller as it changes,
 * but only up to `max`: past it the value stays at `max`, so a component that only
 * cares about the top of the page stops re-rendering once the visitor is further down.
 */
export function useScrollProgress(max = Infinity) {
  const get = useCallback(() => Math.min(_scrollProgress, max), [max]);
  return useSyncExternalStore(subscribeScroll, get, get);
}

/**
 * SmoothScroll, scroll container.
 * Scroll is LOCKED until the hero reveal button is clicked.
 */
// A flag on `window` lives for exactly one page load and survives this component
// remounting on navigation (module-level state does not, the dev bundler can load a second
// copy of this file). That is what tells a real load or reload apart from coming back
// from a case study.
declare global {
  interface Window {
    __introLoadHandled?: boolean;
    __leftHome?: boolean;
  }
}

/** Input that means the visitor is moving the page themselves. */
const TAKEOVER_EVENTS = ["wheel", "touchstart", "keydown", "pointerdown"] as const;

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [totalPages, setTotalPages] = useState(0);
  // Coming back to home after visiting another page skips the intro. Read from `window`
  // because this component remounts on navigation and its own state does not survive.
  const cameBack = typeof window !== "undefined" && !!window.__leftHome;
  const [lockedState, setLockedState] = useState(!cameBack);
  const [introSkipped, setIntroSkipped] = useState(cameBack);
  const pathname = usePathname();
  // Skipping the intro is for coming back from another page. Switching to the full
  // experience from the view switch is a fresh start, so the intro plays again.
  const replayIntro = useCallback(() => {
    setIntroSkipped(false);
    setLockedState(true);
  }, []);
  // Only the home page ever locks scrolling (until the immersive hero is revealed).
  const scrollLocked = lockedState && pathname === "/";

  // Disable browser scroll restoration and force scroll to top on mount.
  // This prevents the particle system from rendering in a stale mid-scroll state on reload.
  // A #hash in the URL is kept: it is a deep link (e.g. "/#projects" from a case
  // study's back link) and the effect below scrolls to it.
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    // Reset external scroll store
    _scrollProgress = 0;
    _currentPage = 0;
    notifyScrollListeners();
  }, []);

  // Count sections on mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const sections = container.querySelectorAll<HTMLElement>("[data-snap-section]");
    setTotalPages(sections.length);
  }, []);

  // When navigating back to home page with a hash, unlock scroll and scroll to section.
  // The very first run is a page load or reload, not a navigation: a leftover "#projects"
  // from an earlier nav click must not skip the intro, so the hash is dropped and the
  // page starts at the very top.
  useEffect(() => {
    const initialLoad = !window.__introLoadHandled;
    window.__introLoadHandled = true;
    if (pathname !== "/") {
      window.__leftHome = true;
      return;
    }

    // Reloading always starts at the top with the intro, even if the address still has a
    // "#resume" from an earlier nav click. Opening a shared "/#skills" link still lands there.
    const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const reloaded = initialLoad && navEntry?.type === "reload";
    const linked = reloaded ? null : resolveHash(window.location.hash.slice(1));
    if ((initialLoad || !window.__leftHome) && !linked) {
      // A reload, or a load with no section in the URL: drop the "#hash"
      // so the page starts at the very top.
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      return;
    }
    // From here: back from a case study, or a link straight to a section ("/#skills").
    // Both skip the intro and land on that section.

    // Back on home after visiting another page: skip the intro. The URL hash is applied
    // by the router after this effect runs, so it is read inside the timer.
    let settle: ReturnType<typeof setInterval> | undefined;
    const timer = setTimeout(() => {
      setIntroSkipped(true);
      setLockedState(false);
      // The case study's only way home is "Back to projects", so land there. The page
      // is still changing height right after the intro is skipped, so keep nudging
      // until the section sits at the top (or give up after ~3s). With the 3D sphere on
      // the page, "projects" means the formed sphere, further down its scroll spacer.
      const hash = resolveHash(window.location.hash.slice(1)) ?? "projects";
      let tries = 0;
      // Reaching the spot once isn't the end: the particles load later and make About
      // much taller. So it runs the full ~3s, unless the visitor takes over first.
      settle = setInterval(() => {
        const el = landingFor(hash);
        tries++;
        // Counts as the site's own navigation, so the resume snap and the solar
        // system lock don't pull the page back while it lands.
        markNavTransit();
        if (el && Math.abs(el.getBoundingClientRect().top) >= 2) {
          el.scrollIntoView({ behavior: "auto" });
        }
        if (tries > 20) stopSettling();
      }, 150);
      TAKEOVER_EVENTS.forEach((type) => window.addEventListener(type, stopSettling, { passive: true }));
    }, 200);

    function stopSettling() {
      clearInterval(settle);
      TAKEOVER_EVENTS.forEach((type) => window.removeEventListener(type, stopSettling));
    }

    return () => {
      clearTimeout(timer);
      stopSettling();
    };
  }, [pathname]);

  // Smooth scrolling (Lenis). A mouse wheel reports big steps (~100px) that the browser
  // applies as jumps, which feels "clicky". Lenis eases wheel and touchpad input toward a
  // target instead; touch keeps the phone's own momentum. It runs on this container, so
  // everything that reads `containerRef` keeps working.
  //
  // Locks: the hero intro and the solar system hold the page by setting the container's
  // overflow to hidden. Lenis stops while that is the case, so it never moves a locked page.
  useEffect(() => {
    const container = containerRef.current;
    const content = container?.firstElementChild;
    if (!container || !content) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      wrapper: container,
      content,
      eventsTarget: container,
      lerp: 0.1,
      autoRaf: true,
      allowNestedScroll: true,
      // Let these scroll natively: text areas, sideways strips, anything opted out.
      prevent: (node) => !!node.closest?.("textarea, [data-native-scroll], .overflow-x-auto, .tg-shots"),
      virtualScroll: () => getComputedStyle(container).overflowY !== "hidden",
    });
    _lenis = lenis;

    // Follow the lock: stop (dropping any glide in flight) when the page locks, start again
    // when it unlocks. Only real changes count: Lenis toggles its own classes on the
    // container too, and those must not stop a glide it just started.
    let wasLocked: boolean | null = null;
    const syncLock = () => {
      const locked = getComputedStyle(container).overflowY === "hidden";
      if (locked === wasLocked) return;
      wasLocked = locked;
      if (locked) lenis.stop();
      else lenis.start();
    };
    const mo = new MutationObserver(syncLock);
    mo.observe(container, { attributes: true, attributeFilter: ["class", "style"] });
    syncLock();

    // Code elsewhere sometimes moves the page itself (the solar system settle, exits,
    // re-pinning). If that happens mid-glide, hand over instead of fighting it.
    const onScroll = () => {
      if (lenis.isScrolling !== "smooth") return;
      if (Math.abs(container.scrollTop - lenis.animatedScroll) > 3) {
        lenis.scrollTo(container.scrollTop, { immediate: true, force: true });
      }
    };
    container.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      mo.disconnect();
      container.removeEventListener("scroll", onScroll);
      lenis.destroy();
      if (_lenis === lenis) _lenis = null;
    };
  }, []);

  // Track scroll position, updates external store, NOT React state
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const scrollTop = container!.scrollTop;
        const viewportHeight = container!.clientHeight;
        if (viewportHeight === 0) { ticking = false; return; }

        const rawPage = virtualPage(scrollTop / viewportHeight, viewportHeight);
        _scrollProgress = rawPage;
        _currentPage = Math.round(rawPage);
        notifyScrollListeners();
        ticking = false;
      });
    }

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  const unlockScroll = useCallback(() => {
    setLockedState(false);
  }, []);

  const lockScroll = useCallback(() => {
    setLockedState(true);
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const el = landingFor(resolveHash(id) ?? id);
    if (el) {
      markNavTransit();
      glideTo(el);
    }
  }, []);

  // The hash changed without a click (typed into the address bar, back/forward):
  // go to that section the same way a nav link does.
  useEffect(() => {
    function onHashChange() {
      const id = resolveHash(window.location.hash.slice(1));
      const el = id ? landingFor(id) : null;
      if (!el) return;
      setIntroSkipped(true);
      setLockedState(false);
      markNavTransit();
      requestAnimationFrame(() => glideTo(el));
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Handle anchor clicks
  useEffect(() => {
    function handleHashClick(e: MouseEvent) {
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;

      let id: string | null = null;
      if (href.startsWith("/#")) id = href.slice(2);
      else if (href.startsWith("#")) id = href.slice(1);

      if (id) {
        const el = landingFor(resolveHash(id) ?? id);
        if (el && containerRef.current) {
          e.preventDefault();
          window.history.pushState(null, "", `#${id}`);
          markNavTransit();
          glideTo(el);
        }
      }
    }

    document.addEventListener("click", handleHashClick);
    return () => document.removeEventListener("click", handleHashClick);
  }, []);

  return (
    <ScrollContext.Provider
      value={{
        currentPage: _currentPage,
        scrollProgress: _scrollProgress,
        totalPages,
        scrollLocked,
        introSkipped,
        replayIntro,
        unlockScroll,
        lockScroll,
        scrollToSection,
        containerRef,
      }}
    >
      <div
        ref={containerRef}
        // The gutter is always reserved, so locking (overflow hidden) never shifts the page sideways.
        className={`relative h-screen [scrollbar-gutter:stable] ${scrollLocked ? "overflow-hidden" : "overflow-y-auto"}`}
      >
        {/* Lenis scrolls this one inner element. */}
        <div>{children}</div>
      </div>
    </ScrollContext.Provider>
  );
}
