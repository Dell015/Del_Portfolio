import type { MetadataRoute } from "next";
import { hasCaseStudy, projects } from "@/lib/content/projects";
import { SITE_URL } from "@/lib/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL ?? "http://localhost:3000";
  // The site is rebuilt on every push, so the build time is when the content last changed.
  const lastModified = new Date();
  return [
    { url: base, lastModified, changeFrequency: "monthly", priority: 1 },
    ...projects.filter(hasCaseStudy).map((p) => ({
      url: `${base}/projects/${p.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${base}/work`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified, changeFrequency: "yearly", priority: 0.2 },
  ];
}
