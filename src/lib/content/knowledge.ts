import { AREAS } from "@/lib/content/areas";
import { projects, hasCaseStudy } from "@/lib/content/projects";
import { sites } from "@/lib/content/sites";
import { bio, contact, facts, site } from "@/lib/content/site";
import { ALSO_USED, TECH } from "@/lib/content/stack";
import { moments } from "@/lib/content/timeline";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * Everything on the site as plain text, built from the content files so it never
 * drifts from what visitors see. Used by /llms.txt and by the chat (lib/chat/persona.ts).
 * Plain facts only: no instructions to the reader.
 */

const abs = (path: string) => (SITE_URL ? `${SITE_URL}${path}` : path);

/** The portfolio as one plain-text document. Served at /llms.txt and given to the chat as its knowledge. */
export function portfolioText(): string {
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

  add("## Background", "");
  for (const m of [...moments].reverse()) {
    const when = m.year ? `${m.year}, ` : "";
    const note = m.note ? ` ${m.note}` : "";
    add(`- ${m.title} (${when}${m.kind}): ${m.subtitle}.${note}`);
  }
  add("");

  add("## Pages", "");
  add(`- [Home](${abs("/")})`);
  for (const p of projects.filter(hasCaseStudy)) add(`- [${p.name} case study](${abs(`/projects/${p.slug}`)})`);
  add(`- [Privacy](${abs("/privacy")})`);

  return lines.join("\n") + "\n";
}
