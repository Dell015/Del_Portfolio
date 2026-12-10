# Portfolio redesign plan

Decisions from 10 Dec 2026. Bugs and quick fixes live in `docs/review/FIX-LIST.md`; this file covers the new direction.

---

## Decisions

| Area | Decision |
|---|---|
| Audience | Recruiters, business clients and anyone else, equally |
| Name | **Randel Serafica** everywhere |
| Domain | Later: randelserafica.com or .dev |
| Phone number | Stays on the site |
| Choice screen | **Removed.** Clean layout from the first frame |
| Desktop vs mobile | Chosen by screen size: **≥ 1024 px wide = desktop**, below = mobile. Reduced-motion users get the calm (mobile-style) motion at any size |
| Intro (desktop) | Particles scatter in, then settle into the hero |
| Hero | Keep the current title. The rotating "Developer / Designer / Team lead" word moves into the hero |
| Scrolling | Normal page scroll, smoothed with **Lenis** (smooth wheel on mouse, native momentum on touch). Replaces the custom scroll container and fixes the "clicky" wheel |
| Section changes (desktop) | Locked transitions: one scroll gesture plays the transition to the next section. Light parallax is allowed inside a section |
| Animations kept | Particle portrait, black hole, solar system, hand reveal (desktop only), plus a GitHub contribution graph |
| Quick Look cursors | Reused in one place: they draw the skills diagram on first view |
| Mobile | No 3D, no big portrait. Clean, minimal, project videos front and centre (muted autoplay when on screen) |
| Projects | Planets by area of work (6 planets, see below). Unfinished projects stay hidden |
| Tag.Ai | Lead with "party game"; the drinking angle comes later |
| Skills | Diagram linking projects ↔ tech. Categories: Languages, Frontend, Mobile, Backend & data, Design, Tools, AI. Only tech from projects shown on the site. Click a tech → its projects light up, and the reverse |
| Background | Keep the current photos |
| Resume | Hand reveal on desktop only. PDF gets updated later |
| Prices | Not shown |
| AI readability | Public: make the site easy for AI to read accurately. Private: a "portfolio drift" check that only runs on your machine |

## Open (talk later)

- OJT / what work you're open to and from when
- About: personal content, where the timeline lives
- Stats row: keep, change or drop (see note at the bottom)
- What the sun is (see note at the bottom)
- Which case study comes next
- Private check: command, skill, or both
- Testimonials, extra contact options, new timeline entries

---

## Build order

Each phase leaves the site working and deployable, so it can ship one phase at a time.

### Phase 0: Fixes that don't touch the design
From FIX-LIST P0: update Next.js, remove the RAW photos and `randel.png`, untrack private notes, make facts consistent, accessibility fixes.

### Phase 1: Foundation ✅ (10 Dec)
- Lenis smooth scrolling (on the existing scroll container, so no section had to be rewritten)
- Section links (`/#projects`, `/#contact` etc.) work on load, on hashchange and on click, in both views
- Choice screen and view switch removed; the screen size decides (≥ 1024 px with WebGL = full)
- Moved to Phase 2: the chapter controller (one gesture = one section) and moving off the custom container to window scroll, since both are tied to re-timing the scenes

### Phase 2: Desktop experience ✅ (10 Dec)
- Intro plays by itself: particles gather out of the scatter into the portrait (no "Find out" button)
- Rotating "Developer / Designer / Team Lead / Builder" word moved into the hero
- Chapter scrolling: one gesture = one section (portrait → black hole → solar system → Skills → Background → Resume → Contact); tall sections scroll normally first; trackpad momentum ignored
- GitHub contribution graph: already in Skills
- Not done: extra parallax inside chapters (the scenes already move; revisit after testing on real hardware); window scroll instead of the container (not needed now)

### Phase 3: Planets by area ✅ (10 Dec)
- New content file `lib/content/areas.ts` (draft below). One source feeds the planets, the mobile tabs, the skills diagram and what AI reads
- Planet size comes from how many parts it has
- Every part links to its case study

### Phase 4: Skills diagram ✅ (10 Dec)
- Projects on one side, tech grouped by category on the other, lines between them
- The Quick Look cursors draw it on first view (about 1 s); after that it's a normal, readable diagram
- Mobile: same data as a simple list grouped by category

### Phase 5: Mobile ✅ (10 Dec)
- Clean single column: hero text, area tabs (Mobile / Websites / Systems / Backend / Design / AI), video cards, skills list, background, contact
- Posters (still frames) until the videos exist

### Phase 6: AI readability
- Public: `/llms.txt`, structured data for you and each project, full sitemap, every fact also in plain text
- Private: the drift check (option to be picked)

---

## Planets draft

Only polished work. Each part = one piece of work, from one project, with proof.

### 1. Mobile apps
| Part | From | One line | Tech |
|---|---|---|---|
| Running engine | Karela | Tracks runs from the phone's GPS and motion sensors and adapts to how you feel that day | React Native, Expo, react-native-maps |
| Adaptive ghost pacer | Karela | A pacing avatar that models how you tire instead of replaying your best run | TypeScript, effort decay curves |
| Offline-first runs | Karela | Runs save to the phone first and sync later, for low-end Android phones on prepaid data | expo-sqlite, Supabase Realtime |

### 2. Websites
| Part | From | One line | Link |
|---|---|---|---|
| AWS NorthBound | Event site, lead front end (team of 5) | Speakers, schedule, tickets, venue and FAQ for a student cloud event | awsscdnorth.com |
| Supreme AutoSpa | Concept | Services, gallery, reviews, hours and an online quote request | live |
| Torre de Jardin | Concept | Villas, gallery, events and a booking request flow | torre-de-hardin.vercel.app |
| Karela project site | Own project | What Karela does, a browser demo, a waitlist and a survey | live |
| Mark Rhaven Baligod | Portfolio | A chef's online portfolio: experience, dishes, contact | live |

### 3. Systems & dashboards
| Part | From | One line |
|---|---|---|
| Resort owner admin | Torre de Jardin | Rates, calendar, payments and Excel export (demo data) |
| Event staff console | AWS NorthBound | Ticket registration, a role-based staff console (payments, attendees, reports) and a phone QR check-in scanner |
| Online game rooms | Tag.Ai | Join by code or QR, one shared pot; if the host phone drops, another takes over |
| Company ERP | Internship | Worked on modules for a company-wide ERP system. Details under NDA |

### 4. Backend & data
| Part | From | One line | Tech |
|---|---|---|---|
| Cheat-proof coin ledger | Tag.Ai | Every coin change runs through server functions, so a phone can't edit its own balance | Supabase, PostgreSQL functions |
| Civic report clustering | Karela | Nearby reports are grouped on a map so repeat problems stand out | PostGIS, ST_DWithin |
| Secure backend | Karela | Row-level security, realtime updates and 15 SQL migrations | Supabase, PostgreSQL |

### 5. Design & motion
| Part | From | One line |
|---|---|---|
| Signboard UI | Tag.Ai | Big, loud, one colour per deck, made to be read across a table |
| Brand and Ani animations | Karela | The Karela look and the mascot's idle, walk and run animations |
| 3D campus map | AWS NorthBound | A Three.js map with the walking route to the venue |
| This portfolio | Own project | Particle portrait, black hole and solar system, built from scratch |

### 6. AI
| Part | From | One line | Tech |
|---|---|---|---|
| Ani, the AI coach | Karela | Coaches you before, during and after each run | Gemini 2.5 Flash |

Small for now on purpose. It grows as AI projects are finished.

---

## Notes on the open items

**Stats row.** The four numbers in About ("4 Products designed, 5 People on my biggest team, 2 Competition placements, 3 Layers I own") and the three in the full-view hero. "4 products" doesn't match the 2 projects shown, and "3 layers" is unclear. Suggestion: keep only numbers someone could check (2 placements, team of 5) or drop the row.

**The sun.** The centre of the solar system. It currently holds the small websites, which move to the Websites planet, so it's free. Options:
1. **All work:** clicking the sun lists every planet and part in one plain list (also the fallback for people who don't want to explore). *Recommended*
2. **You:** a short intro plus contact
3. **Now building:** the current featured project

**Private drift check options.**
1. **Command** (`npm run audit:portfolio`): reads the site's content files, pulls each project repo through your own GitHub login (so private repos work), compares their real dependencies and READMEs with what the site and resume list, and prints what's missing or out of date. Free, no AI, can't judge wording.
2. **Claude Code skill**, kept on your machine: you say "audit my portfolio", it runs the command above, then reads recent commits and suggests updated copy for the site and resume.
3. **Scheduled GitHub Action** in a private repo: runs weekly and opens an issue with the report.

Recommended: 1 + 2 (the skill uses the command). It's private because it runs on your machine with your login; nothing on the public site changes depending on who asks.
