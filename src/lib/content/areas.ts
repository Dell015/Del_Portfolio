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
    pitch: "The side staff and owners log into: bookings, payments, check-ins and records.",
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
        name: "Civic report clustering",
        from: "Karela",
        summary:
          "While you move, you can report problems around you. Nearby reports are clustered on a map so the community and local government can see what keeps coming up.",
        tech: ["Supabase", "PostgreSQL + PostGIS", "ST_DWithin clustering"],
        caseStudy: "karela",
      },
      {
        name: "Secured Supabase backend",
        from: "Karela",
        summary: "The backend behind the app: row-level security, realtime updates and 15 SQL migrations.",
        tech: ["Supabase", "PostgreSQL", "Row-level security"],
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

/** Every piece of work across all areas. */
export const ALL_PARTS_COUNT = AREAS.reduce((n, a) => n + a.parts.length, 0);

/** Where a piece's link goes: its case study, the site itself, or nowhere. */
export function partLink(part: AreaPart): { href: string; label: string; external: boolean } | null {
  if (part.caseStudy) return { href: `/projects/${part.caseStudy}`, label: "Read the case study", external: false };
  if (part.url) return { href: part.url, label: "Visit the site", external: true };
  return null;
}
