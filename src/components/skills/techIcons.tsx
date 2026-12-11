import type { ReactNode } from "react";
import {
  SiDart,
  SiExpo,
  SiFigma,
  SiFlutter,
  SiFramer,
  SiGithub,
  SiJavascript,
  SiNetlify,
  SiPython,
  SiGooglegemini,
  SiGreensock,
  SiNextdotjs,
  SiPostgresql,
  SiReact,
  SiRust,
  SiSqlite,
  SiSupabase,
  SiTailwindcss,
  SiTauri,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiVitest,
} from "react-icons/si";
import { TbAtom, TbBrandAdobePhotoshop, TbBrandCSharp, TbBrandReactNative, TbMapPin, TbSql } from "react-icons/tb";

/** One logo per tech id in lib/content/stack.ts. Shared by the desktop skills map and the phone page. */
export const TECH_ICONS: Record<string, ReactNode> = {
  typescript: <SiTypescript />,
  sql: <TbSql />,
  react: <SiReact />,
  nextjs: <SiNextdotjs />,
  tailwind: <SiTailwindcss />,
  threejs: <SiThreedotjs />,
  "react-native": <TbBrandReactNative />,
  expo: <SiExpo />,
  supabase: <SiSupabase />,
  postgresql: <SiPostgresql />,
  postgis: <TbMapPin />,
  sqlite: <SiSqlite />,
  "framer-motion": <SiFramer />,
  gsap: <SiGreensock />,
  zustand: <TbAtom />,
  vitest: <SiVitest />,
  vercel: <SiVercel />,
  rust: <SiRust />,
  tauri: <SiTauri />,
  gemini: <SiGooglegemini />,
};

/** Logos for the "also worked with" list (lib/content/stack.ts ALSO_USED), keyed by name. */
export const ALSO_USED_ICONS: Record<string, ReactNode> = {
  JavaScript: <SiJavascript />,
  Python: <SiPython />,
  "C#": <TbBrandCSharp />,
  Dart: <SiDart />,
  Flutter: <SiFlutter />,
  "Git & GitHub": <SiGithub />,
  Figma: <SiFigma />,
  Photoshop: <TbBrandAdobePhotoshop />,
  Netlify: <SiNetlify />,
};

/** Logos for the footer's "built with" list (lib/content/site.ts builtWith), keyed by name. */
export const BUILT_WITH_ICONS: Record<string, ReactNode> = {
  "Next.js": <SiNextdotjs />,
  React: <SiReact />,
  TypeScript: <SiTypescript />,
  "Three.js": <SiThreedotjs />,
  "Tailwind CSS": <SiTailwindcss />,
  "Framer Motion": <SiFramer />,
};
