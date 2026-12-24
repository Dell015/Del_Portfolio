import { sites } from "./sites";

/**
 * The project solar system, by area of work. Each planet is an area someone might want
 * built ("Can he build my booking system?"), and each bright dot on it is one piece of
 * work, from one project, with proof. The same project can show up on two or three
 * planets, from a different angle each time.
 *
 * Rules (from docs/planning/REDESIGN-PLAN.md):
 * - Only polished work. Unfinished projects stay off.
 * - No "shipped", "live" or "launched" claims. Karela is in development.
 * - The ERP internship is under NDA: nothing beyond what the resume says.
 * - Planet size comes from how many pieces it has, so it grows as work is added.
 *
 * To add a piece: copy one into an area's `parts`. To add a website, add it to
 * `sites.ts`: the Websites planet reads that list.
 */

export interface AreaPart {
  /** What the piece is, in plain words. */
  name: string;
  /** The project it comes from (or, for a website, what kind of site it is). */
  from: string;
  /** Shown under the name instead of "From …", e.g. a website's kind and client. */
  context?: string;
  /** One or two sentences: what it does. */
  summary: string;
  tech: string[];
  /** Short honest state or context, e.g. "Concept", "Phase 1", "Team of 5". */
  stage?: string;
  /** A case study on this site (slug under /projects). */
  caseStudy?: string;
  /** An outside link (the site itself). */
  url?: string;
  /**
   * What the card shows on phones. `video`: a short muted loop (MP4, ~720p, under ~2 MB,
   * in public/media/). `poster`: its first frame or a still (also used while the video
   * loads). `shot`: a phone screenshot shown in a frame. With none of these the card
   * draws a poster from the project's colours.
   */
  media?: { video?: string; poster?: string; shot?: string };
}

export interface Area {
  slug: string;
  name: string;
  /** One line: who this planet is for. */
  pitch: string;
  /** Planet surface colours and the colour of its dots. */
  colorA: string;
  colorB: string;
  partColor: string;
  parts: AreaPart[];
}

const websiteParts: AreaPart[] = sites.map((s) => ({
  name: s.title,
  from: s.kind,
  context: `${s.kind} · ${s.client}`,
  summary: s.summary,
  tech: s.stack ?? [],
  stage: [s.tag, s.role].filter(Boolean).join(" · ") || undefined,
  url: s.url,
  media: s.shot ? { poster: s.shot } : undefined,
}));

export const AREAS: Area[] = [
  {
    slug: "mobile",
    name: "Mobile apps",
    pitch: "Apps people carry around, built for real phones, including low-end Android on prepaid data.",
    colorA: "#1f7a3a",
    colorB: "#6fdc84",
    partColor: "#a8f5b6",
    parts: [
      {
        name: "Karela running app",
        from: "Karela",
        summary:
          "Tracks every run from the phone's GPS and motion sensors, paces you with a ghost that models how you tire, and saves each run on the phone first so it works on low-end Android with prepaid data.",
        tech: ["React Native", "Expo", "react-native-maps", "expo-sqlite", "Supabase"],
        stage: "Phase 1",
        caseStudy: "karela",
        media: { shot: "/karela/screens/run.webp" },
      },
    ],
  },
  {
    slug: "websites",
    name: "Websites",
    pitch: "Sites for businesses, events and people: what they offer, where to find them, how to get in touch.",
    colorA: "#1d4ed8",
    colorB: "#7aa7ff",
    partColor: "#b9d0ff",
    parts: websiteParts,
  },
  {
    slug: "systems",
    name: "Systems & dashboards",
    pitch: "The screens people use to run things: bookings, payments, check-ins, records, even a whole drive.",
    colorA: "#b45309",
    colorB: "#fbbf24",
    partColor: "#fde68a",
    parts: [
      {
        name: "Resort owner admin",
        from: "Torre de Jardin",
        summary: "The owner's side of a resort site: rates, a booking calendar, payments and an Excel export. Demo data only.",
        tech: ["Next.js", "TypeScript"],
        stage: "Concept",
        url: "https://torre-de-hardin.vercel.app",
      },
      {
        name: "Event staff console",
        from: "AWS NorthBound",
        summary:
          "Ticket registration, a role-based staff console for payments, attendees and reports, and a phone QR scanner for check-in at the door.",
        tech: ["Next.js", "React", "TypeScript"],
        stage: "Lead front end · team of 5",
        url: "https://awsscdnorth.com",
      },
      {
        name: "Online game rooms",
        from: "Tag.Ai",
        summary:
          "Friends join from their own phones with a room code or QR and play from one shared pot. If the host's phone drops, another one takes over.",
        tech: ["Supabase", "Next.js"],
        stage: "Early beta",
        caseStudy: "tag-ai",
        media: { shot: "/tagai/s-seats.webp" },
      },
      {
        name: "Game admin tools",
        from: "Tag.Ai",
        summary:
          "Admin screens to review suggested cards, confirm manual payments, handle player reports and read an audit log that can't be edited.",
        tech: ["Next.js", "Supabase", "PostgreSQL"],
        stage: "Early beta",
        caseStudy: "tag-ai",
      },
      {
        name: "Disk space dashboard",
        from: "Rhizome",
        summary:
          "A Windows desktop app that shows what's filling a drive and which app owns it, explains each finding in plain words, and lets you act on it: removed files can be restored for 30 days, and apps are removed with their own uninstaller.",
        tech: ["Tauri", "TypeScript", "Rust"],
        stage: "Early development",
      },
      {
        name: "Company ERP",
        from: "Full-stack internship",
        summary:
          "Worked on modules of an internal ERP system for a whole company, covering taxation, logistics and document handling. Details are under NDA.",
        tech: [],
        stage: "240 hours · 2026",
      },
    ],
  },
  {
    slug: "backend",
    name: "Backend & data",
    pitch: "The parts nobody sees: data that stays correct, private and quick.",
    colorA: "#6d28d9",
    colorB: "#c4b5fd",
    partColor: "#ddd6fe",
    parts: [
      {
        name: "Disk scanner and cleanup rules",
        from: "Rhizome",
        summary:
          "A Rust engine that scans a drive, works out which app owns which files, finds what uninstalled apps left behind and exact duplicates, and saves each scan to SQLite. Rules are plain files, and anything it isn't sure about is shown, never offered for removal.",
        tech: ["Rust", "SQLite", "Tauri"],
        stage: "Early development",
      },
      {
        name: "Cheat-proof coin ledger",
        from: "Tag.Ai",
        summary: "Every card costs a coin. Each coin change runs through server functions, so a phone can never edit its own balance.",
        tech: ["Supabase", "PostgreSQL functions"],
        stage: "Early beta",
        caseStudy: "tag-ai",
        media: { shot: "/tagai/s-pot.webp" },
      },
      {
        name: "Server-checked rewards",
        from: "Karela",
        summary:
          "XP, Gems, streaks and shop purchases are decided and paid by server functions, each purchase in one transaction, so the app can never give itself rewards.",
        tech: ["Supabase", "PostgreSQL functions", "Row-level security"],
        caseStudy: "karela",
      },
      {
        name: "Squads, guilds and territory",
        from: "Karela",
        summary:
          "Group play with its rules on the server: squads of 3 to 12, guilds of up to 10 squads, and monthly territory over city landmarks. For territory the phone sends only the km run inside each zone, never the route.",
        tech: ["Supabase", "PostgreSQL", "Offline queue"],
        caseStudy: "karela",
      },
      {
        name: "Secured Supabase backend",
        from: "Karela",
        summary:
          "The backend behind the app: row-level security on every table, realtime updates and over 100 SQL tests.",
        tech: ["Supabase", "PostgreSQL", "Row-level security"],
        caseStudy: "karela",
      },
    ],
  },
  {
    slug: "algorithms",
    name: "Algorithms",
    pitch: "Models built from scratch for my thesis: forecasting, clustering and filtering. Each one runs inside the app, not only on paper.",
    colorA: "#475569",
    colorB: "#cbd5e1",
    partColor: "#f1f5f9",
    parts: [
      {
        name: "AEDFM ghost pacer",
        from: "Karela",
        summary:
          "The Adaptive Effort-Decay Forecasting Model learns your baseline pace, when you start to tire and how fast you slow down from your last 28 days of runs, then races you as a ghost that follows that curve instead of replaying your best run. It recalibrates after every run.",
        tech: ["TypeScript", "Exponential decay model", "Log-linear fitting", "expo-sqlite"],
        stage: "Thesis · RQ1",
        caseStudy: "karela",
      },
      {
        name: "Crowd-based Civic Engine",
        from: "Karela",
        summary:
          "A civic report is verified only when 3 different people report the same kind of problem within 25 m and 72 hours (DBSCAN-inspired). Verified reports then lose confidence over time at a rate set per category, so stale ones fade unless someone confirms they're still there.",
        tech: ["PostgreSQL + PostGIS", "ST_DWithin", "Exponential decay", "pg_cron"],
        stage: "Thesis · RQ2",
        caseStudy: "karela",
      },
      {
        name: "Resonance System",
        from: "Karela",
        summary:
          "Estimates your stamina during a run and holds back civic prompts while you're tired, then brings them back when you slow down to cool off. It uses a speed-based stamina estimate for now.",
        tech: ["TypeScript"],
        stage: "Thesis · RQ3",
        caseStudy: "karela",
      },
      {
        name: "GPS accuracy layer",
        from: "Karela",
        summary:
          "A Kalman filter smooths each GPS fix by its reported accuracy. Jumps, standing jitter and faster-than-human speeds are thrown out, and distance stops counting in a vehicle or when the step counter shows you aren't on foot.",
        tech: ["TypeScript", "Kalman filter", "expo-location", "expo-sensors"],
        caseStudy: "karela",
      },
    ],
  },
  {
    slug: "design",
    name: "Design & motion",
    pitch: "How it looks and moves. Every project gets its own look, not a template.",
    colorA: "#be185d",
    colorB: "#f9a8d4",
    partColor: "#fbcfe8",
    parts: [
      {
        name: "Signboard UI",
        from: "Tag.Ai",
        summary: "Big, loud and one colour per deck, made to be read across a table at night.",
        tech: ["Tailwind CSS", "Framer Motion"],
        caseStudy: "tag-ai",
        media: { shot: "/tagai/s-play.webp" },
      },
      {
        name: "Karela brand and Ani",
        from: "Karela",
        summary: "The Karela look and its mascot Ani, with idle, walk and run animations.",
        tech: [],
        caseStudy: "karela",
      },
      {
        name: "3D campus map",
        from: "AWS NorthBound",
        summary: "A Three.js map of the campus with the walking route to the venue.",
        tech: ["Three.js"],
        stage: "Team of 5",
        url: "https://awsscdnorth.com",
      },
      {
        name: "This portfolio",
        from: "Own project",
        summary: "Particles that form a portrait, fall into a black hole and become this solar system. Built from scratch.",
        tech: ["Three.js", "React Three Fiber", "Framer Motion"],
      },
    ],
  },
  {
    slug: "ai",
    name: "AI",
    pitch: "AI inside the product where it helps, fast and cheap enough to run many times a day. More on the way.",
    colorA: "#0e7490",
    colorB: "#67e8f9",
    partColor: "#a5f3fc",
    parts: [
      {
        name: "AI advisor for your disk",
        from: "Rhizome",
        summary:
          "A read-only MCP server lets Claude or another AI app answer \"is this safe to delete?\" from your latest scan. Off until you switch it on, it shares only names, sizes and dates, and every question is logged.",
        tech: ["MCP", "Rust"],
        stage: "Early development",
      },
      {
        name: "Ani, the AI coach",
        from: "Karela",
        summary:
          "Talks you through each session: before you start, mid-run and after. Built for many short coaching moments, so it runs on a fast model.",
        tech: ["Gemini 2.5 Flash", "Expo Notifications"],
        stage: "Phase 1",
        caseStudy: "karela",
      },
    ],
  },
];

/** The pieces shown first, with pictures, on the phone page: the strongest work, by name. */
export const FEATURED = ["Karela running app", "Online game rooms", "AWS NorthBound"] as const;

/** Every piece of work across all areas. */
export const ALL_PARTS_COUNT = AREAS.reduce((n, a) => n + a.parts.length, 0);

/** Where a piece's link goes: its case study, the site itself, or nowhere. */
export function partLink(part: AreaPart): { href: string; label: string; external: boolean } | null {
  if (part.caseStudy) return { href: `/projects/${part.caseStudy}`, label: "Read the case study", external: false };
  if (part.url) return { href: part.url, label: "Visit the site", external: true };
  return null;
}
