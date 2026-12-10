/**
 * The skills diagram: which tech each shown project actually uses. Only projects that
 * are on the site (polished work) and only tech they really use, so every line in the
 * diagram can be backed up in an interview.
 *
 * To add a project: add it to STACK_PROJECTS with the ids of its tech.
 * To add tech: add it to TECH (and an icon in components/skills/StackDiagram.tsx).
 * Websites without a known stack (in sites.ts) are left out until their stack is filled in.
 */

export const STACK_CATEGORIES = [
  { key: "language", label: "Languages", side: "left" },
  { key: "frontend", label: "Frontend", side: "left" },
  { key: "mobile", label: "Mobile", side: "left" },
  { key: "backend", label: "Backend & data", side: "right" },
  { key: "design", label: "Design & motion", side: "right" },
  { key: "tools", label: "Tools", side: "right" },
  { key: "ai", label: "AI", side: "right" },
] as const;

export type StackCategory = (typeof STACK_CATEGORIES)[number]["key"];

export interface Tech {
  id: string;
  name: string;
  category: StackCategory;
}

export const TECH: Tech[] = [
  { id: "typescript", name: "TypeScript", category: "language" },
  { id: "sql", name: "SQL", category: "language" },
  { id: "rust", name: "Rust", category: "language" },

  { id: "react", name: "React", category: "frontend" },
  { id: "nextjs", name: "Next.js", category: "frontend" },
  { id: "tailwind", name: "Tailwind CSS", category: "frontend" },
  { id: "threejs", name: "Three.js", category: "frontend" },

  { id: "react-native", name: "React Native", category: "mobile" },
  { id: "expo", name: "Expo", category: "mobile" },

  { id: "supabase", name: "Supabase", category: "backend" },
  { id: "postgresql", name: "PostgreSQL", category: "backend" },
  { id: "postgis", name: "PostGIS", category: "backend" },
  { id: "sqlite", name: "SQLite", category: "backend" },

  { id: "framer-motion", name: "Framer Motion", category: "design" },
  { id: "gsap", name: "GSAP", category: "design" },

  { id: "zustand", name: "Zustand", category: "tools" },
  { id: "vitest", name: "Vitest", category: "tools" },
  { id: "vercel", name: "Vercel", category: "tools" },
  { id: "tauri", name: "Tauri", category: "tools" },

  { id: "gemini", name: "Gemini API", category: "ai" },
];

export interface StackProject {
  id: string;
  name: string;
  /** What it is, in two or three words. */
  kind: string;
  color: string;
  /** Case study on this site, or the live site. */
  href?: string;
  external?: boolean;
  tech: string[];
}

export const STACK_PROJECTS: StackProject[] = [
  {
    id: "karela",
    name: "Karela",
    kind: "Mobile app · team lead",
    color: "#7DD87F",
    href: "/projects/karela",
    tech: ["typescript", "sql", "threejs", "react-native", "expo", "supabase", "postgresql", "postgis", "sqlite", "gemini"],
  },
  {
    id: "tag-ai",
    name: "Tag.Ai",
    kind: "Web game · solo",
    color: "#FF8FCF",
    href: "/projects/tag-ai",
    tech: ["typescript", "sql", "react", "nextjs", "tailwind", "supabase", "postgresql", "framer-motion", "zustand", "vitest", "vercel"],
  },
  {
    id: "aws-northbound",
    name: "AWS NorthBound",
    kind: "Event site · team of 5",
    color: "#FFB547",
    href: "https://awsscdnorth.com",
    external: true,
    tech: ["typescript", "react", "nextjs", "threejs"],
  },
  {
    id: "torre-de-jardin",
    name: "Torre de Jardin",
    kind: "Resort site · concept",
    color: "#7AA7FF",
    href: "https://torre-de-hardin.vercel.app",
    external: true,
    tech: ["typescript", "nextjs", "gsap", "vercel"],
  },
  {
    id: "rhizome",
    name: "Rhizome",
    kind: "Desktop app · solo",
    color: "#2EC4D6",
    tech: ["rust", "typescript", "sqlite", "tauri"],
  },
  {
    id: "portfolio",
    name: "This portfolio",
    kind: "Own project",
    color: "#D11A2A",
    tech: ["typescript", "react", "nextjs", "tailwind", "threejs", "framer-motion", "zustand", "vercel"],
  },
];

/** Other tools from school, competitions and the resume, not tied to a project shown here. */
export const ALSO_USED = ["JavaScript", "Python", "C#", "Dart", "Flutter", "Git & GitHub", "Figma", "Photoshop", "Netlify"];

/** Which shown projects use a piece of tech. */
export function projectsUsing(techId: string): StackProject[] {
  return STACK_PROJECTS.filter((p) => p.tech.includes(techId));
}
