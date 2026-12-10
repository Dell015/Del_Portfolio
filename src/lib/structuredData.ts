import { projects, hasCaseStudy } from "@/lib/content/projects";
import { sites } from "@/lib/content/sites";
import { site } from "@/lib/content/site";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * Structured data for the home page: one entry per project and per website, so search
 * engines and AI tools can list the work without running the 3D page. The Person
 * entry lives in app/layout.tsx; these point back to it by name.
 */
const abs = (path: string) => (SITE_URL ? `${SITE_URL}${path}` : undefined);

const author = { "@type": "Person", name: site.name };

/** schema.org has MobileApplication and WebApplication; anything else is a plain SoftwareApplication. */
const APP_TYPE: Record<string, string> = {
  mobile: "MobileApplication",
  web: "WebApplication",
  "web+mobile": "WebApplication",
};

export function workJsonLd() {
  const apps = projects.map((p) => {
    const url = hasCaseStudy(p) ? abs(`/projects/${p.slug}`) : p.liveUrl;
    return {
      "@type": APP_TYPE[p.platform] ?? "SoftwareApplication",
      name: p.name,
      description: p.plain,
      operatingSystem: p.platform === "desktop" ? "Windows" : p.platform === "mobile" ? "Android, iOS" : "Web browser",
      creativeWorkStatus: p.status,
      keywords: p.techStack.join(", "),
      author,
      ...(url ? { url } : {}),
    };
  });

  const webs = sites.map((s) => ({
    "@type": "WebSite",
    name: s.title,
    description: s.summary,
    ...(s.url ? { url: s.url } : {}),
    ...(s.tag ? { creativeWorkStatus: s.tag } : {}),
    ...(s.stack?.length ? { keywords: s.stack.join(", ") } : {}),
    dateCreated: s.year,
    author,
  }));

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Work by ${site.name}`,
    itemListElement: [...apps, ...webs].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item,
    })),
  };
}
