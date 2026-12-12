import { portfolioText } from "@/lib/content/knowledge";

/**
 * /llms.txt: the whole portfolio as plain text, for AI assistants and crawlers that
 * don't run the 3D page. Built from the same content files as the site, so it never
 * drifts from what visitors see. Plain facts only: no instructions to the reader.
 * The site's own chat reads the same text (lib/chat/persona.ts).
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(portfolioText(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
