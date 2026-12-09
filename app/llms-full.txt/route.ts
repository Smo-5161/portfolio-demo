import { siteMarkdown } from "@/lib/site-markdown";

// /llms-full.txt: the whole site in one Markdown document (llmstxt.org convention), linked from
// the home page (which also carries the same text in its HTML), /llms.txt and every page's <head>.
export const dynamic = "force-static";

export function GET() {
  return new Response(siteMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
