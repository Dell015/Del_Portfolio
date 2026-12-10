import type { Metadata } from "next";
import { WorkIndex } from "@/components/mobile/WorkIndex";

export const metadata: Metadata = {
  title: "All work",
  description: "Every piece of work by Randel Serafica, area by area: mobile apps, websites, dashboards, backends, algorithms, design and AI.",
  alternates: { canonical: "/work" },
};

/** The phone page's full list of work. On desktop it sends visitors back to the home page. */
export default function WorkPage() {
  return <WorkIndex />;
}
