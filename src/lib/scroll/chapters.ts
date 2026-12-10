/**
 * Where the page rests in the pinned About scene: the spread fully built and the prompt
 * showing (p = 0.87), just before the hole collapses at p = 0.9. This is the inverse of
 * `remapPin` in components/about/About.tsx for p > 0.52: keep the two in step.
 */
const ABOUT_REST_P = 0.87;
function aboutRestOffset(sectionHeight: number, viewportHeight: number) {
  const span = sectionHeight - viewportHeight;
  if (span <= 0) return 0;
  const raw = 0.12 + ((ABOUT_REST_P - 0.52) / 0.48) * 0.88;
  return raw * span;
}

/**
 * Chapters of the full (desktop) page, in order. One scroll gesture moves one chapter.
 * A chapter is a resting spot `y` (px of scroll) plus an `end`: tall sections (Skills,
 * Background) can be read with normal scrolling between `y` and `end` before the next
 * gesture moves on. Short and pinned chapters have `end === y`.
 */
export const CHAPTER_IDS = ["hero", "about", "projects", "skills", "background", "resume", "footer"] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export interface Chapter {
  id: ChapterId;
  y: number;
  end: number;
}

/** An element's top in the container's scroll coordinates. */
function topIn(container: HTMLElement, el: HTMLElement) {
  return el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
}

/** Where one chapter rests, or null if its section isn't on the page. */
export function chapterAt(container: HTMLElement, id: ChapterId): Chapter | null {
  const vh = container.clientHeight;
  const max = container.scrollHeight - vh;
  const clampY = (v: number) => Math.max(0, Math.min(max, v));

  if (id === "hero") return { id, y: 0, end: 0 };

  if (id === "about") {
    const el = document.getElementById("about");
    if (!el) return null;
    const top = topIn(container, el);
    // The pinned black-hole version is several screens tall: rest where the spread is built.
    if (el.offsetHeight > vh * 1.5) {
      const y = clampY(top + aboutRestOffset(el.offsetHeight, vh));
      return { id, y, end: y };
    }
    const y = clampY(top);
    return { id, y, end: clampY(top + Math.max(0, el.offsetHeight - vh)) };
  }

  if (id === "projects") {
    // With the 3D scene, "projects" is the formed solar system; otherwise the plain section.
    const sphere = document.getElementById("projects-sphere");
    if (sphere) {
      const y = clampY(topIn(container, sphere));
      return { id, y, end: y };
    }
  }

  const el = document.getElementById(id);
  if (!el) return null;
  const top = topIn(container, el);
  const y = clampY(top);
  // Allow a little slack so a section a few px taller than the screen doesn't count as tall.
  const extra = el.offsetHeight - vh;
  return { id, y, end: extra > 24 ? clampY(top + extra) : y };
}

/** Every chapter on the page, in scroll order (positions measured now). */
export function measureChapters(container: HTMLElement): Chapter[] {
  const out: Chapter[] = [];
  for (const id of CHAPTER_IDS) {
    const c = chapterAt(container, id);
    if (!c) continue;
    // Keep them strictly in order (a short last section clamps to the bottom of the page).
    const prev = out[out.length - 1];
    if (prev && c.y <= prev.end + 2) continue;
    out.push(c);
  }
  return out;
}
