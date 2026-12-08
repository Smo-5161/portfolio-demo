// The city walk: a second, more creative way through the portfolio. One tower per section, one
// lit floor per project (components/CityExperience.tsx), and a closing screen in place of the
// site footer (components/ExperienceEnd.tsx). A prototype: noindex, outside the
// sitemap and llms.txt; the classic portfolio stays the main entry.
import type { Metadata } from "next";
import CityExperience, { type WalkStation } from "@/components/CityExperience";
import ExperienceEnd from "@/components/ExperienceEnd";
import { SECTION_LINES, projectCover } from "@/lib/portfolio-data";
import { formatPeriod } from "@/lib/site";
import type { Project } from "@/lib/types";
import sites from "@/data/sites.json";
import saas from "@/data/saas.json";
import tools from "@/data/tools.json";

export const metadata: Metadata = {
  title: "A city of projects: the portfolio as a 3D walk",
  description: "A creative take on the portfolio of Antoine Smolar: fly through a night city where each tower is a section and each lit floor a project.",
  alternates: { canonical: "/experience" },
  robots: { index: false, follow: true },
};

// Towers along the avenue, deeper and deeper into the city (z), past the river.
const SECTIONS = [
  { path: "/websites", title: "Websites", label: "WEBSITES", color: "#3fe0ff", z: 90, items: sites },
  { path: "/saas", title: "SaaS", label: "SAAS", color: "#ff3fb4", z: 180, items: saas },
  { path: "/internal-tools", title: "Internal Tools", label: "TOOLS", color: "#ffc23f", z: 270, items: tools },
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
      <ExperienceEnd />
    </main>
  );
}
