import { siteMarkdown } from "@/lib/site-markdown";

// /llms-full.txt: the whole site in one Markdown document (llmstxt.org convention), linked from
// the home page, /llms.txt and the <head> of every page.
export const dynamic = "force-static";

export function GET() {
  return new Response(siteMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
