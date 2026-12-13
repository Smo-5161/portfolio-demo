// The whole site as one Markdown document (/llms-full.txt, and the end of the home page): the home page, the CV, every
// project with its full case, the recommendation letters, the FAQ and the Lab's data. Built
// from the same data files as the pages, so it never drifts from them. For AI assistants and
// readers that do not run JavaScript or do not crawl every page.
import { CV_PDF, LETTERS_PDF, letters, resume } from "./documents";
import { faq } from "./faq";
import { HERO, selectedWork, skills } from "./home";
import { SECTION_LINES, publishedRoutes } from "./portfolio-data";
import { REPO_URL, SITE_UPDATED, SITE_URL, contact, formatDate, formatPeriod, routeInfo } from "./site";
import type { Project } from "./types";
import { screenshots, trackingEvents } from "@/data/lab";
import sites from "@/data/sites.json";
import saas from "@/data/saas.json";
import tools from "@/data/tools.json";
import workshops from "@/data/workshops.json";
import research from "@/data/research.json";
import hackathons from "@/data/hackathons.json";
import marketing from "@/data/traditional-marketing.json";

const SECTIONS: [string, Project[]][] = [
  ["/websites", sites as Project[]],
  ["/saas", saas as Project[]],
  ["/internal-tools", tools as Project[]],
  ["/workshops", workshops as Project[]],
  ["/research", research as Project[]],
  ["/hackathons", hackathons as Project[]],
  ["/traditional-marketing", marketing as Project[]],
];

const url = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path === "/" ? "" : path}`);
const list = (items: string[] | undefined) => (items?.length ? items.map((i) => `- ${i}`).join("\n") : "");
const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n");

/** One project: every field of its case, in the order the page shows them. */
function project(p: Project, path: string) {
  const facts = [
    p.period && `When: ${formatPeriod(p.period)}`,
    p.duration && `Duration: ${p.duration}`,
    p.url && `Link: ${url(p.url)}`,
    ...(p.links ?? []).map((l) => `${l.label}: ${url(l.url)}`),
    p.stack !== undefined && p.stack.length > 0 && `Tools: ${p.stack.join(", ")}`,
  ].filter(Boolean) as string[];
  const slides = p.slides?.transcript?.map((s, k) =>
    join(
      `#### Slide ${k + 1}: ${s.title}`,
      s.list === "ol" ? s.text.map((t, i) => `${i + 1}. ${t}`).join("\n") : s.text.join("\n\n"),
      s.table && [`| ${s.table.head.join(" | ")} |`, `|${s.table.head.map(() => " --- |").join("")}`, ...s.table.rows.map((r) => `| ${r.join(" | ")} |`)].join("\n"),
    ),
  );
  return join(
    `### ${p.name}`,
    `Page: ${url(`${path}#${p.id}`)}`,
    facts.length > 0 && list(facts),
    p.description,
    p.context !== undefined && p.context.length > 0 && join("**Context**", list(p.context)),
    p.scope !== undefined && p.scope.length > 0 && join("**Scope**", list(p.scope)),
    ...(p.work ?? []).map((w) => join(`**${w.title}**`, w.text, list(w.points))),
    p.design && join("**Design**", p.design.summary, list(p.design.palette.map((c) => `${c.name} ${c.hex}: ${c.role}`)), p.design.fontFamily && `Font: ${p.design.fontFamily}`),
    p.seoScores !== undefined && p.seoScores.length > 0 && join("**Scores**", list(p.seoScores.map((s) => `${s.label}: ${[s.before && `before ${s.before}`, s.after && `after ${s.after}`].filter(Boolean).join(", ")}`))),
    p.gallery && join(`**${p.gallery.title}**`, list(p.gallery.items.map((i) => i.caption ?? i.alt))),
    p.slides && join(`**Slides: ${p.slides.title}**`, p.slides.pdf && `PDF: ${url(p.slides.pdf)}`, ...(slides ?? [])),
    p.note && `Note: ${p.note}`,
  );
}

type Entry = (typeof resume.experience)[number];
const entry = (e: Entry) => join(`### ${e.title}, ${e.org}`, `${e.period}${e.place ? `, ${e.place}` : ""}`, list(e.bullets));
const pairs = (items: [string, string][]) => list(items.map(([k, v]) => `${k}: ${v}`));

export function siteMarkdown() {
  return join(
    `# ${contact.name}: the whole portfolio in one document`,
    `> ${contact.tagline}. ${HERO.line}`,
    `Site: ${SITE_URL}. Last updated ${formatDate(SITE_UPDATED)}. Every page of the site, in Markdown, built from the same data as the pages. Short index: ${url("/llms.txt")}. Source code: ${REPO_URL}.`,

    "## Contact",
    list([`Email: ${contact.email}`, `Phone: ${contact.phoneIntl}`, `LinkedIn: ${contact.linkedin}`]),

    "## Home",
    list([HERO.next, HERO.today]),
    "### Selected work",
    ...selectedWork.map((w) => join(`#### ${w.name}`, w.meta, w.text, `Case: ${url(w.href)}`)),
    "### Expertise",
    ...skills.map((s) => join(`#### ${s.label}`, s.text, `Seen in: ${s.cases.map((c) => `${c.label} (${url(c.href)})`).join(", ")}`)),

    "## CV",
    `${resume.headline}. ${resume.subline}. ${resume.location}. PDF: ${url(CV_PDF)}`,
    "### Work experience",
    ...resume.experience.map(entry),
    "### Education",
    ...resume.education.map(entry),
    "### Certifications",
    list(resume.certifications),
    "### Languages",
    pairs(resume.languages),
    "### Skills",
    pairs(resume.skills),
    "### Interests and personal projects",
    pairs(resume.interests),

    ...SECTIONS.map(([path, items]) =>
      join(
        `## Portfolio: ${routeInfo(path).label}`,
        `${SECTION_LINES[path] ?? ""} Page: ${url(path)}`,
        items.length ? items.map((p) => project(p, path)).join("\n\n") : "No project yet.",
      ),
    ),

    "## Recommendation letters",
    `Full text of the ${letters.length} letters. Signed versions, with the authors' contact details, in the PDF: ${url(LETTERS_PDF)}`,
    ...letters.map((l) =>
      join(
        `### ${l.author}, ${l.role}, ${l.org}`,
        `${l.date}. ${l.context}`,
        l.disclosure,
        l.note,
        ...l.paragraphs.map((p, i) => (l.list && l.list.after === i ? join(p, list(l.list.items)) : p)),
      ),
    ),

    "## FAQ",
    ...faq.map((f) => join(`### ${f.question}`, f.answer, `Sources: ${f.sources.map((s) => `[${s.label}](${s.url})`).join(", ")}`)),

    "## Lab: how this site is built",
    `Full detail, with the code links: ${url("/architecture-lab")}`,
    "### Pages",
    list(publishedRoutes.map((r) => `${r.label} (${url(r.path)}): ${r.description}`)),
    "### Tracking plan",
    list(trackingEvents.map((e) => `${e.name} (${e.type}, ${e.status}): ${e.trigger}. Parameters: ${e.params.join(", ") || "none"}`)),
    "### Measurements",
    list(screenshots.filter((s) => s.image).map((s) => `${s.title}${s.date ? ` (${s.date})` : ""}: ${s.alt ?? s.description}${s.note ? ` ${s.note}` : ""}`)),
  ) + "\n";
}
