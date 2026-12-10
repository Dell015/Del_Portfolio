import type { ReactNode } from "react";
import {
  SiExpo,
  SiFramer,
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
import { TbAtom, TbBrandReactNative, TbMapPin, TbSql } from "react-icons/tb";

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
