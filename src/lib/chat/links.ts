import { hasCaseStudy, projects } from "@/lib/content/projects";
import { contact, resume } from "@/lib/content/site";

/**
 * The only links the chat can show. The AI never writes web addresses: it writes a
 * tag like [[karela]], and the chat window turns a tag from this list into a button.
 * Any other tag, or any address it writes anyway, stays plain text.
 */
export const CHAT_LINKS: Record<string, { label: string; href: string }> = {
  ...Object.fromEntries(
    projects.filter(hasCaseStudy).map((p) => [p.slug, { label: `${p.name} case study`, href: `/projects/${p.slug}` }]),
  ),
  work: { label: "All my work", href: "/work" },
  contact: { label: "Contact form", href: "/#contact" },
  resume: { label: "Resume (PDF)", href: resume.href },
  github: { label: "GitHub", href: contact.github },
  linkedin: { label: "LinkedIn", href: contact.linkedin },
};

/** Matches a link tag in a reply, e.g. [[karela]]. */
export const LINK_TAG_RE = /\[\[([a-z0-9-]+)\]\]/g;
