import { AREAS } from "@/lib/content/areas";
import { projects, hasCaseStudy } from "@/lib/content/projects";
import { sites } from "@/lib/content/sites";
import { bio, contact, facts, site } from "@/lib/content/site";
import { ALSO_USED, TECH } from "@/lib/content/stack";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * /llms.txt: the whole portfolio as plain text, for AI assistants and crawlers that
 * don't run the 3D page. Built from the same content files as the site, so it never
 * drifts from what visitors see. Plain facts only: no instructions to the reader.
 */
export const dynamic = "force-static";

const abs = (path: string) => (SITE_URL ? `${SITE_URL}${path}` : path);

function build(): string {
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l);

  add(`# ${site.name}`, "", `> ${site.identityStatement}`, "", bio.short, "");

  add("## Facts", "");
  for (const f of facts) add(`- ${f}`);
  add("");

  add("## Contact", "");
  add(`- Email: ${contact.email}`);
  add(`- Phone: ${contact.phone}`);
  add(`- GitHub: ${contact.github}`);
  add(`- LinkedIn: ${contact.linkedin}`);
  add(`- Facebook: ${contact.facebook}`);
  add(`- Resume (PDF): ${abs("/Randel_Serafica_Resume.pdf")}`);
  add("");

  add("## Projects", "");
  for (const p of projects) {
    const link = hasCaseStudy(p) ? abs(`/projects/${p.slug}`) : p.liveUrl;
    const head = link ? `[${p.name}](${link})` : p.name;
    add(`- ${head}: ${p.plain} Role: ${p.role} (${p.teamSize}). Status: ${p.status}. Built with ${p.techStack.join(", ")}.`);
  }
  add("");

  add("## Websites", "", "Prototypes are marked as concepts; none are presented as launched.", "");
  for (const s of sites) {
    const head = s.url ? `[${s.title}](${s.url})` : s.title;
    const tags = [s.kind, s.tag, s.role].filter(Boolean).join(" · ");
    add(`- ${head} (${tags}, ${s.client}, ${s.year}): ${s.summary}`);
  }
  add("");

  add("## Work by area", "");
  for (const a of AREAS) {
    if (a.slug === "websites") continue; // listed above
    add(`### ${a.name}`, "", a.pitch, "");
    for (const part of a.parts) {
      const stage = part.stage ? ` (${part.stage})` : "";
      const tech = part.tech.length ? ` Tech: ${part.tech.join(", ")}.` : "";
      add(`- ${part.name}, from ${part.from}${stage}: ${part.summary}${tech}`);
    }
    add("");
  }

  add("## Skills", "");
  add(`- Used in the projects above: ${TECH.map((t) => t.name).join(", ")}`);
  add(`- Also worked with: ${ALSO_USED.join(", ")}`);
  add("");

  add("## Pages", "");
  add(`- [Home](${abs("/")})`);
  for (const p of projects.filter(hasCaseStudy)) add(`- [${p.name} case study](${abs(`/projects/${p.slug}`)})`);
  add(`- [Privacy](${abs("/privacy")})`);

  return lines.join("\n") + "\n";
}

export function GET() {
  return new Response(build(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
