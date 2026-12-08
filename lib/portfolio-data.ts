// Which portfolio sections have content yet (empty ones are noindex, left out of the sitemap
// and llms.txt, "Coming soon" on the home page), and the image that stands for a project.
import { routes } from "./site";
import type { Project } from "./types";
import tools from "@/data/tools.json";
import workshops from "@/data/workshops.json";
import research from "@/data/research.json";
import hackathons from "@/data/hackathons.json";
import marketing from "@/data/traditional-marketing.json";

const counts: Record<string, number> = {
  "/internal-tools": tools.length,
  "/workshops": workshops.length,
  "/research": research.length,
  "/hackathons": hackathons.length,
  "/traditional-marketing": marketing.length,
};

export const isEmptySection = (path: string) => counts[path] === 0;

/** Routes that are indexable and worth pointing robots and LLMs to. */
export const publishedRoutes = routes.filter((r) => !isEmptySection(r.path));

/** A project's main image: the cover, else the first gallery image, else the first slide. */
export function projectCover(p: Project) {
  if (p.cover) return p.cover;
  const g = p.gallery?.items.find((i) => i.src);
  if (g?.src) return { src: g.src, alt: g.alt };
  if (p.slides?.images[0]) return { src: p.slides.images[0], alt: `First slide: ${p.slides.title}` };
  return null;
}

/** One line per portfolio section, shown on its home card and in the city walk. */
export const SECTION_LINES: Record<string, string> = {
  "/websites": "64-page website redesign, built for search and conversion, and this portfolio as a 3D city walk.",
  "/saas": "Software products, from idea to MVP.",
  "/internal-tools": "HR software rollout, CRM/ERP prototype, exam-prep course with AI grading.",
  "/workshops": "Workshops and talks I led on AI, vibe coding and growth.",
  "/research": "The question, the method, the deliverable.",
  "/hackathons": "Timed challenges: the team, the prototype, the outcome.",
  "/traditional-marketing": "Brand, events, partnerships and field campaigns.",
  "/architecture-lab": "How this site is built: tracking, structured data, metrics.",
};
