// The city walk: a second, more creative way through the portfolio. From the Earth seen from
// space down into the streets and back out, one tower per section, one lit floor per project,
// and the contact details at the end in place of the footer (components/CityExperience.tsx).
// A prototype: noindex, outside the sitemap and llms.txt; the classic portfolio stays the main
// entry.
import type { Metadata } from "next";
import CityExperience, { type WalkStation } from "@/components/CityExperience";
import { SECTION_LINES, projectCover } from "@/lib/portfolio-data";
import { formatPeriod } from "@/lib/site";
import type { Project } from "@/lib/types";
import sites from "@/data/sites.json";
import saas from "@/data/saas.json";
import tools from "@/data/tools.json";
import workshops from "@/data/workshops.json";
import research from "@/data/research.json";
import marketing from "@/data/traditional-marketing.json";

export const metadata: Metadata = {
  title: "The portfolio as a 3D city walk",
  description: "A creative take on the portfolio of Antoine Smolar: from the Earth seen from space down into a night city where each tower is a section and each lit floor a project.",
  alternates: { canonical: "/experience" },
  robots: { index: false, follow: true },
};

// One tower per section that has projects, met in this order along the route through the city.
// Hackathons joins once it has a project.
const SECTIONS = [
  { path: "/websites", title: "Websites", label: "WEBSITES", color: "#3fe0ff", items: sites },
  { path: "/saas", title: "SaaS", label: "SAAS", color: "#ff3fb4", items: saas },
  { path: "/internal-tools", title: "Internal Tools", label: "TOOLS", color: "#ffc23f", items: tools },
  { path: "/workshops", title: "Workshops & Talks", label: "WORKSHOPS", color: "#5cf2a0", items: workshops },
  { path: "/research", title: "Research & School Projects", label: "RESEARCH", color: "#a98bff", items: research },
  { path: "/traditional-marketing", title: "Traditional Marketing", label: "MARKETING", color: "#ff5c7a", items: marketing },
];

const stations: WalkStation[] = SECTIONS.map(({ items, ...s }) => ({
  ...s,
  line: SECTION_LINES[s.path],
  projects: (items as Project[]).map((p) => ({
    id: p.id,
    name: p.name,
    short: p.name.split(":")[0],
    period: p.period ? formatPeriod(p.period) : "",
    description: p.description ?? "",
    cover: projectCover(p),
    href: `${s.path}#${p.id}`,
    url: p.url,
    urlLabel: p.urlLabel,
  })),
}));

export default function ExperiencePage() {
  return (
    <main className="exp-page">
      <CityExperience stations={stations} />
    </main>
  );
}
