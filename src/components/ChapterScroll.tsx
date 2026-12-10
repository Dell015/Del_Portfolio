"use client";

import { useEffect } from "react";
import { getLenis, navTransit, useSnapScroll } from "@/components/SmoothScroll";
import { measureChapters, type Chapter } from "@/lib/scroll/chapters";

/**
 * Chapter scrolling for the full (desktop) page: one scroll gesture plays one transition
 * to the next section, and the page is held still while it plays. The existing scenes
 * (portrait → black hole → solar system) are scroll-driven, so gliding the page between
 * resting spots plays them as timed transitions without rewriting them.
 *
 * Tall sections (Skills, Background) scroll normally until their end; the next gesture
 * (or pushing on a little further) then moves on. The solar system is the exception: the
 * page stays there until its "Back up" / "Next" buttons or the nav are used. Mouse wheel, touchpad, keyboard and touch swipes all work the same way.
 * Trackpad momentum is swallowed: a new step needs a short pause in the input.
 *
 * Rendered only on the full page. Phones and reduced motion never get it.
 */

/** Input pause that marks the start of a new gesture (trackpad momentum sends events for ~1 s). */
const GESTURE_GAP_MS = 160;
/** Deltas smaller than this (a resting finger on a touchpad) never start a chapter transition. */
const MIN_DELTA = 6;
/**
 * Pushing on past the end of a tall section in the same gesture moves on once it adds up
 * to this much, so nobody has to lift their fingers and swipe again. Small enough to feel
 * responsive, big enough that the tail of a swipe that just reached the end doesn't jump.
 */
const EDGE_PUSH_PX = 180;
/** Hero ↔ About: the portrait turning into the black hole plays slower than a plain move. */
const ABOUT_GLIDE_S = 2.4;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function isTyping(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

/** A dialog (photo viewer, menu) is open: leave input alone. */
function dialogOpen() {
  return !!document.querySelector('[aria-modal="true"], [role="dialog"][data-state="open"]');
}

export function ChapterScroll() {
  const { containerRef } = useSnapScroll();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let glideEnd = 0;
    let lastInput = 0;
    /**
     * A pause in the input arms the next gesture. The first real movement of that gesture
     * uses it up: that one may start a chapter transition. Tiny deltas (a touchpad swipe
     * starts with a few) never use it up, so they can't swallow the swipe.
     */
    let armed = true;
    /** How far this gesture has pushed past the edge of the current chapter. */
    let push = 0;
    let pushDir = 0;
    /** The gesture that started the last transition: the rest of it (momentum) is ignored. */
    let spent = false;
    /** Where the current transition is headed, until it arrives. */
    let pending: number | null = null;

    /**
     * The page itself is holding still: the hero intro, or the burst out of the black
     * hole (the solar system forming). Input waits; a transition the burst interrupted
     * carries on once it lets go (see the observer below).
     */
    const heldByPage = () => container.classList.contains("overflow-hidden");

    /**
     * The solar system has locked the page (it sets the container's overflow inline). Its
     * own handlers then block the input and light up the "Back up" / "Next" button the
     * visitor needs, so this controller stays out of the way entirely.
     */
    const heldBySystem = () => container.style.overflowY === "hidden";

    const position = () => {
      const lenis = getLenis();
      return lenis && lenis.isScrolling ? lenis.targetScroll : container.scrollTop;
    };

    /** The chapter the page is in (the last one whose resting spot is at or above it). */
    const current = (chapters: Chapter[], s: number) => {
      let i = 0;
      for (let k = 0; k < chapters.length; k++) if (chapters[k].y <= s + 4) i = k;
      return i;
    };

    const glide = (y: number, seconds?: number) => {
      const lenis = getLenis();
      const from = container.scrollTop;
      const vh = container.clientHeight || 1;
      const dist = Math.abs(y - from);
      if (dist < 2) return;
      const dur = seconds ?? Math.min(1.8, Math.max(1.0, 0.85 + (dist / vh) * 0.22));
      glideEnd = performance.now() + dur * 1000;
      spent = true;
      // Counts as the site's own navigation: the solar system lock and the resume snap let it pass.
      navTransit.until = glideEnd + 600;
      pending = y;
      if (!lenis) {
        container.scrollTo({ top: y, behavior: "smooth" });
        return;
      }
      if (lenis.isStopped) lenis.start();
      lenis.scrollTo(y, {
        duration: dur,
        easing: easeInOutCubic,
        force: true,
        onComplete: () => {
          if (pending === y) pending = null;
        },
      });
    };

    /** Scroll inside a tall chapter, clamped to it. */
    const nudge = (to: number) => {
      pending = null;
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(to, { programmatic: false, force: true });
      else container.scrollTop = to;
    };

    /**
     * Move one step. `amount` is how far a free scroll inside a tall chapter goes;
     * `fresh` says whether this input may start a chapter transition.
     */
    const step = (dir: 1 | -1, amount: number, fresh: boolean) => {
      // Input during a transition (or while the page holds still) is part of the gesture
      // that started it; its momentum must not keep scrolling afterwards. Only a new
      // gesture, after a pause, counts again.
      if (performance.now() < glideEnd || heldByPage()) {
        spent = true;
        return;
      }
      if (fresh) spent = false;
      if (spent) return;
      const chapters = measureChapters(container);
      if (!chapters.length) return;
      const s = position();
      const i = current(chapters, s);
      const c = chapters[i];
      // The solar system holds the page: it's left only through its own "Back up" / "Next"
      // buttons (or the nav), so scrolling there never carries anyone past it by accident.
      if (c.id === "projects" && document.getElementById("projects-sphere") && s <= c.end + 4) return;
      if (fresh || dir !== pushDir) push = 0;
      pushDir = dir;
      /** At the edge: a new gesture moves on at once; the same gesture once it has pushed far enough. */
      const pushedThrough = () => {
        if (fresh) return true;
        push += amount;
        return push >= EDGE_PUSH_PX;
      };

      if (dir > 0) {
        if (s < c.end - 4) {
          push = 0;
          return nudge(Math.min(c.end, s + amount));
        }
        if (!pushedThrough()) return;
        push = 0;
        const next = chapters[i + 1];
        if (next) glide(next.y, c.id === "hero" && next.id === "about" ? ABOUT_GLIDE_S : undefined);
        return;
      }
      if (s > c.y + 4 && s <= c.end + 4) {
        push = 0;
        return nudge(Math.max(c.y, s - amount));
      }
      if (!pushedThrough()) return;
      push = 0;
      // Between chapters (e.g. partway into About's pin): settle back on this one.
      if (s > c.end + 4) return glide(c.end);
      const prev = chapters[i - 1];
      if (prev) glide(prev.end, c.id === "about" && prev.id === "hero" ? ABOUT_GLIDE_S : undefined);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || dialogOpen()) return; // pinch-zoom, open dialogs
      if (heldBySystem()) {
        spent = true;
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways strips keep working
      const t = e.target;
      if (t instanceof Element && t.closest("textarea, [data-native-scroll]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      // When the input happened, not when the page got round to it: on a busy frame,
      // events of one swipe arrive late and bunched, and must not look like new gestures.
      const now = e.timeStamp || performance.now();
      if (now - lastInput > GESTURE_GAP_MS) armed = true;
      lastInput = now;
      const delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * container.clientHeight : e.deltaY;
      if (delta === 0) return;
      // Small deltas still scroll inside a tall section (smooth on a touchpad), but only a
      // real movement may move on to the next chapter, and only once per gesture.
      const fresh = armed && Math.abs(delta) >= MIN_DELTA;
      if (fresh) armed = false;
      step(delta > 0 ? 1 : -1, Math.abs(delta), fresh);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || dialogOpen()) return;
      if (heldBySystem()) return;
      const vh = container.clientHeight;
      const onControl = e.target instanceof HTMLElement && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName);
      let dir: 1 | -1 | 0 = 0;
      let amount = 0;
      if (e.key === "ArrowDown") [dir, amount] = [1, 120];
      else if (e.key === "ArrowUp") [dir, amount] = [-1, 120];
      else if (e.key === "PageDown") [dir, amount] = [1, vh * 0.85];
      else if (e.key === "PageUp") [dir, amount] = [-1, vh * 0.85];
      else if (e.key === " " && !onControl) [dir, amount] = [e.shiftKey ? -1 : 1, vh * 0.85];
      else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (performance.now() < glideEnd || heldByPage()) return;
        const chapters = measureChapters(container);
        const target = e.key === "Home" ? chapters[0] : chapters[chapters.length - 1];
        if (target) glide(target.y);
        return;
      }
      if (!dir) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      step(dir, amount, !e.repeat || performance.now() > glideEnd + 400);
    };

    // Touch screens on desktop-sized displays: a swipe is one step.
    let touchY = 0;
    let touchStart = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
      touchStart = touchY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (heldBySystem()) return;
      const t = e.target;
      if (t instanceof Element && t.closest("textarea, [data-native-scroll]")) return;
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
      const y = e.touches[0]?.clientY ?? touchY;
      const dy = touchY - y;
      touchY = y;
      // Inside a tall chapter the finger moves the page directly.
      if (Math.abs(dy) > 0) step(dy > 0 ? 1 : -1, Math.abs(dy), false);
    };
    const onTouchEnd = () => {
      if (heldBySystem()) return;
      const dy = touchStart - touchY;
      if (Math.abs(dy) > 50) step(dy > 0 ? 1 : -1, 0, true);
    };

    // Crossing the black hole's collapse sets off the burst, which holds the page while
    // the solar system forms and stops the glide where it is. When the page lets go,
    // finish the trip.
    let resume = 0;
    let wasHeld = heldByPage();
    const mo = new MutationObserver(() => {
      // Only the moment the page lets go counts (Lenis toggles its own classes here too).
      const held = heldByPage();
      const released = wasHeld && !held;
      wasHeld = held;
      if (!released || pending === null) return;
      window.clearTimeout(resume);
      resume = window.setTimeout(() => {
        if (pending !== null && !heldByPage() && Math.abs(container.scrollTop - pending) > 4) {
          glideEnd = 0;
          glide(pending);
        }
      }, 120);
    });
    mo.observe(container, { attributes: true, attributeFilter: ["class"] });

    // Capture on window, registered once at mount: runs before the page's other listeners
    // (the solar system lock, Lenis), so one place decides what a gesture does.
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
    return () => {
      mo.disconnect();
      window.clearTimeout(resume);
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("touchstart", onTouchStart, { capture: true });
      window.removeEventListener("touchmove", onTouchMove, { capture: true });
      window.removeEventListener("touchend", onTouchEnd, { capture: true });
    };
  }, [containerRef]);

  return null;
}
