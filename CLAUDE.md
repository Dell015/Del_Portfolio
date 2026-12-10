@AGENTS.md

# Del_Portfolio: Randel Serafica's portfolio

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind v4 · framer-motion 12 · three / R3F.
Next.js here is NOT the one in your training data. Read `node_modules/next/dist/docs/` before using an API from memory.

## Memory (required)
- At the start of every session, call the memory server's `recall` tool for this project first.
- Before answering any question about the code, call `recall_code`.
- When we make a decision, choose an approach, fix a tricky bug, or learn where something lives, call `store_memory` right away. Don't wait until the end.
- Before finishing a task, save a short note of what changed and why.
- One idea per memory. Don't save what the code already shows. Never store secrets or keys.

## How to work with Randel
- Replies are short, plain and casual. Lead with the outcome. No recaps of steps.
- He often works late and is tired. Don't make him decode long answers.
- Start working in the first reply. Only ask when the answer changes what gets built. When he says "ask me questions", list ALL questions in ONE message.
- Take design initiative. He wants a committed, distinct look, never generic or "AI-looking" (template gradients, pill cards, filler copy).
- Find the root cause, explain it in one or two sentences, then fix it. Don't patch symptoms.
- He sends screenshots. If the screenshot and his words disagree about which element, state your reading in one line, do it, and name the alternative.
- Apply his factual corrections everywhere they appear, not only where he pointed.
- Be honest about what wasn't tested (real phone, real GPU, live email). Never claim "fixed" without checking.

## Learning mode (he is upskilling)
- After a non-trivial fix or feature, add 1–3 lines: the concept behind it and why this approach beat the alternative. Keep it short.
- Prefer the approach he can maintain and understand over a clever one. If you pick a pattern he may not know, name it.
- When there's a real trade-off, give two options with a one-line recommendation instead of silently choosing.

## Verification before "done"
1. `npx tsc --noEmit` and `npx eslint <changed paths>` clean.
2. Look at the result in a browser at desktop and ~390 px phone width. Screenshots, not assumptions.
3. After touching scroll, intro or navigation, re-test first load, reload and back-navigation from a case study.
4. Before pushing, run `npx next build`. A type error that passes in dev still fails on Vercel.
5. Tell him to restart `next dev` and hard-reload when UI changed.

## Commands
- Dev: `npx next dev -p 3100` (restart it if it dies). Build: `npx next build`.
- Don't use `pkill -f` (it kills your own shell). Delete leftover test routes and scratch files you create.

## Architecture map
- Scroll: a custom container (`components/SmoothScroll.tsx`, `div.h-screen`), not window scroll. Use `containerRef.scrollTop` / `scrollIntoView`. It remounts on every navigation, so state that must survive uses `window` flags (`__leftHome`, `__introLoadHandled`). Strict mode runs effects twice. Wheel/touchpad smoothing is Lenis on that container (touch keeps native momentum). Lenis stops whenever the container's overflow is hidden (hero intro, solar system lock), so locks keep working; `glideTo()` starts it again for nav jumps. Links to sections (`/#skills`, `#contact` = footer, `#projects` = the formed system) work on load, on hashchange and on click (`landingFor()`).
- Desktop chapters (`components/ChapterScroll.tsx`, positions in `lib/scroll/chapters.ts`): one wheel/key/swipe gesture glides the page to the next resting spot (hero → About's built spread → formed solar system → Skills → Background → Resume → footer); tall sections scroll normally to their end first. Momentum after a transition is ignored until a new gesture. It listens in capture on window before everything else. The burst out of the black hole holds the page (class `overflow-hidden`) and stops the glide; ChapterScroll finishes the trip when it lets go. Hero intro plays by itself (no "Find out"); the rotating word is in the hero's top-right panel (`hero/CyclingText.tsx`).
- One continuous scroll-driven sequence on a shared canvas: hero portrait → About black hole → project solar system (`components/hero/HeroParticleCanvas.tsx`, big, careful edits). The system only forms in the real sequence.
- Solar system: planets are AREAS of work, not projects (`lib/content/areas.ts`: Mobile apps, Websites, Systems & dashboards, Backend & data, Design & motion, AI). Each bright dot is one piece of work from one project, linking to its case study or the site (`partLink`). The Websites planet reads `lib/content/sites.ts`. Planet size = number of pieces. The sun (`planet: SUN` = -1) is "All work": one node per area, and the text column lists every piece (`AllWork` in `SystemOverlay.tsx`). `lib/content/planets.ts` (per-project parts) is no longer used by the site. Scene: `components/projects/system/SolarSystem.tsx` (planets, sun, `SystemCamera` owns the camera for the whole canvas) + `SystemOverlay.tsx` (text column, orbit rail, part markers). Geometry in `lib/system/layout.ts`. Picking is screen-pixel based from window listeners (canvas stays `pointer-events: none`). Keys: ←/→ pieces, Shift+←/→ planets. Selection is kept in sessionStorage `system-selection`. The page locks on the formed system (`HeroParticleCanvas`); chapter gestures, nav links and the About/Skills buttons leave it by setting `navTransit`.
- Skills: a projects ↔ tech map (`components/skills/StackDiagram.tsx`, data in `lib/content/stack.ts`: only shown projects and the tech they really use; `ALSO_USED` for the rest). Hover/click a project or a tool to light up its links; the Quick Look crew draws it in once (kit `Build` in time mode). The Quick Look's Skills list reads the same data. `lib/content/skills.ts` is no longer used by the site.
- Resume (`components/resume/HandRevealSection.tsx`): one screen tall; the hands + card reveal plays on a timer once half the section is visible (it used to be a 400vh scroll scrub, which went black when the nav jumped there).
- Two home pages: `components/home/HomeView.tsx` picks the full experience or the light page by screen size, no picker: 1024 px and wider with WebGL gets the full experience (`DESKTOP_QUERY` in `lib/store/mode.ts`; the inline script in `app/layout.tsx` hides the light page (`.light-page`) before paint on desktop). The light page is `components/mobile/MobileHome.tsx`: phones, small tablets, no WebGL, reduced motion, and the server HTML (what crawlers and AI readers see). One calm column, no 3D: hero, about, work (area tabs from `areas.ts`, a card per piece; `WorkMedia.tsx` shows a muted loop video when `media.video` is set, else a screenshot, a still or a drawn poster), skills (from `stack.ts`), background, resume, contact. The old Quick Look page was removed; its build kit (`components/quicklook/kit.tsx`, `quicklook.css`) and `PhotoViewer` are still used. `Reveal` renders the same element on server and client (`data-reveal`, a `<noscript>` style shows it without JS); never swap element types on reduced motion, the server's hidden style sticks after hydration.
- Nav: `components/Nav.tsx` is a "viewfinder", no bar: four screen corners with red crop marks (top-left name, top-right contact + PHT time, bottom-left section index, bottom-right scroll %). Phones keep the top two and open a full-screen index from "Menu". Anything pinned near a corner must leave room: the system's About/Skills buttons sit inside them, the About caption is centred. About (`components/about/About.tsx`) is an editorial spread (headline lit word by word, serif line, dot timeline, counting numbers) scrubbed by the pin progress `p`; the plain version passes a fixed 1.
- No view switching any more: ModeGate, ViewSwitch and ViewPreview were removed in the redesign (Phase 1). Plan: `docs/planning/REDESIGN-PLAN.md`; open fixes: `docs/review/FIX-LIST.md`.
- SEO / site basics: `lib/siteUrl.ts` gives the absolute URL (NEXT_PUBLIC_SITE_URL, else Vercel's `VERCEL_PROJECT_PRODUCTION_URL`), used by metadata, sitemap and robots. Each case study sets its own canonical and has its own share image (`app/projects/[slug]/opengraph-image.tsx`). Icons: `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png` (the 8-bit R). Vercel Web Analytics loads only on Vercel (`process.env.VERCEL`), cookieless. `app/privacy/page.tsx` describes exactly what the contact form, analytics and browser storage keep: update it if any of those change.
- Case studies: `app/projects/[slug]/page.tsx`. Karela has a custom page (`components/projects/karela/`, scoped `.kz` CSS, resets via `:where()`); the other six projects use the plain template.
- Content lives in `lib/content/` (`site.ts`, `projects.ts`, `timeline.ts`, `skills.ts`). Background photos come from `public/moments/<slug>/` at build time (`#` in a filename = front photo; keep original proportions, no cropping).
- Contact: `app/api/contact/route.ts` (per-IP and global rate limits, honeypot, min fill time, Resend via `RESEND_API_KEY`). The form falls back to `mailto:` when the key is missing. The in-memory limiter is per serverless instance; add Cloudflare Turnstile if abused.
- Nothing is kept in localStorage any more (the old `site-mode-v2` key is removed on load). Only sessionStorage `system-selection`.

## Conventions
- Components in PascalCase files under `components/<area>/`. Section data goes in `lib/content/`, not inline.
- Tailwind utilities first. Scoped CSS only for big custom pages (Karela). Reuse `Reveal`, `SectionHeader`, `SpotlightCard`, `Parallax` from `components/motion/`.
- Anything animated must respect reduced motion and pause off screen. Particle canvases use fewer dots on phones.
- Wrap browser storage reads/writes in try/catch.
- Match the existing visual language (dark, red accent `#D11A2A`, mono eyebrow labels) or commit to a clearly intentional theme for that page.

## Content rules (do not break)
- Never say a project is shipped, live or launched (Karela is in development).
- The ERP internship is under NDA: no detail beyond what's on the resume.
- Don't explain where the name "Karela" comes from. Karela team: "5 members + adviser". Platform wording: "Mobile".
- Never read the Karela repo's `.env`. Never ask for or paste API keys in chat.
- Keep contact links present: GitHub, LinkedIn, Facebook (`facebook.com/randel.serafica.2024`), email.

## Git / deploy
- Don't commit or push unless asked. Deploy is Vercel from `main`; set `NEXT_PUBLIC_SITE_URL` and `RESEND_API_KEY` (Production + Preview) in Vercel env vars.
- A failed Vercel build shows its error at the BOTTOM of the log. A log copied early just stops at `next build`.

## Known open work
- Custom case studies for HIRED.PH (suggested first), Tag.Ai, Icarus, garahe, Seated, Aipon; real screenshots in place of placeholders.
- Karela "What's next" / Phase 2 text may be out of date. Ask him before changing it.
- Phone fling can't be capped. Section snapping on phones is an option, but it changes the feel, so ask first.
- Originals (RAW photos, full-size portrait, old resume) live in `_originals/` (gitignored). Never put RAW files in `public/`.