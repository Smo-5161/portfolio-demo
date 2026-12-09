// Home page: hero, short CV, the three skills as bands, and the portfolio grid.
import Link from "next/link";
import { CV_PDF, resume } from "@/lib/documents";
import type { CSSProperties } from "react";
import Image, { type StaticImageData } from "next/image";
import { SECTION_LINES, isEmptySection } from "@/lib/portfolio-data";
import thumbWebsites from "@/public/projects/helmo-renovation/home.webp";
import thumbSaas from "@/public/projects/fobbs/home.webp";
import thumbInternal from "@/public/projects/dabi/overview.webp";
import thumbWorkshops from "@/public/projects/vibe-coding-workshop/lovable-workshop-neoma.webp";
import thumbResearch from "@/public/projects/airbus-botswana/slide-1.webp";
import thumbMarketing from "@/public/projects/rehau-recycle-for-good/slide-1.webp";
import thumbLab from "@/public/lab/clarity-click-heatmap.webp";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, profilePageJsonLd } from "@/lib/jsonld";
import { contact, formatDate, pageUpdated } from "@/lib/site";
import CvSkills from "@/components/CvSkills";
import PortfolioZoom from "@/components/PortfolioZoom";
import { AB_TEST, ctaScript } from "@/lib/ab-test";

export const metadata = pageMetadata("/");

// One muted outline colour per portfolio section, so the eight cards read as different parts.
const EDGES = ["#5f8f8a", "#9a8a6a", "#6b7ea3", "#9a7480", "#7f8f62", "#8a7a9e", "#a08560", "#5f8fa3"];

// Wording rule: describe what Antoine has actually done or trained on, never more.
const skills = [
  {
    id: "skill-search",
    label: "SEO & GEO",
    title: "Visibility on Google and in AI answers",
    text: "I structure a site so search engines and AI assistants find it, understand it and quote it.",
    proof: [
      "Site architecture and internal linking that crawlers follow",
      "Technical SEO: titles, headings, structured data, page speed",
      "GEO: content and FAQs written to be quoted by ChatGPT, Gemini or Perplexity",
      "Crawler rules for AI robots, and llms.txt",
      "Applied on a 64-page website redesign",
    ],
    link: { href: "/websites", label: "See the website case" },
  },
  {
    id: "skill-tracking",
    label: "Tracking & CRO",
    title: "Measuring what visitors do",
    text: "I set up the measurement a team needs to decide: what visitors do, where they stop, what makes them act.",
    proof: [
      "Tracking plans: conversions, key events and their parameters",
      "Google Tag Manager, GA4 and Microsoft Clarity, set up hands-on",
      "Consent handled properly, with Consent Mode v2",
      "A/B tests designed end to end, from hypothesis to analysis plan",
    ],
    link: { href: "/architecture-lab#tracking", label: "See it on this site" },
  },
  {
    id: "skill-build",
    label: "Build & transform",
    title: "Tools and prototypes for a team",
    text: "I turn a business need into a working tool quickly, and bring the people who use it along.",
    proof: [
      "Working prototypes and MVPs with Claude Code, like FOBBS",
      "Software rollouts with training: Factorial for 73 staff",
      "Business needs turned into features, like a team CRM/ERP prototype",
      "Self-taught on Odoo, n8n, Claude and Mistral",
      "A bridge between business teams and developers",
    ],
    link: { href: "/internal-tools", label: "See the internal tools" },
  },
];

type Thumb = { image: StaticImageData; alt: string };

// The skills as three bands: one verb and one small animated symbol each (search, chart, blocks).
const bands = [
  { skill: skills[0], verb: "Be found", icon: "search" },
  { skill: skills[1], verb: "Measure", icon: "chart" },
  { skill: skills[2], verb: "Build", icon: "blocks" },
] as const;

/** Symbol of a skill band; its small animation is in globals.css (.band-icon-*). */
function SkillIcon({ name }: { name: "search" | "chart" | "blocks" }) {
  if (name === "search")
    return (
      <svg viewBox="0 0 48 48" width="40" height="40">
        <circle className="ri-wave" cx="20" cy="20" r="12" />
        <circle cx="20" cy="20" r="10" />
        <path d="M 28 28 L 38 38" />
      </svg>
    );
  if (name === "chart")
    return (
      <svg viewBox="0 0 48 48" width="40" height="40">
        <path d="M 8 40 H 40" />
        <rect className="ri-bar" x="11" y="26" width="6" height="14" />
        <rect className="ri-bar" x="21" y="18" width="6" height="22" />
        <rect className="ri-bar" x="31" y="10" width="6" height="30" />
      </svg>
    );
  return (
    <svg viewBox="0 0 48 48" width="40" height="40">
      <rect className="ri-block" x="10" y="28" width="12" height="12" />
      <rect className="ri-block" x="26" y="28" width="12" height="12" />
      <rect className="ri-block" x="18" y="12" width="12" height="12" />
    </svg>
  );
}

const projects: { href: string; label: string; text: string; thumb?: Thumb }[] = [
  {
    href: "/websites",
    label: "Websites",
    text: SECTION_LINES["/websites"],
    thumb: { image: thumbWebsites, alt: "Home page of the HELMO Rénovation website" },
  },
  {
    href: "/saas",
    label: "SaaS",
    text: SECTION_LINES["/saas"],
    thumb: { image: thumbSaas, alt: "Landing page of the FOBBS MVP" },
  },
  {
    href: "/internal-tools",
    label: "Internal Tools & Digital Transformation",
    text: SECTION_LINES["/internal-tools"],
    thumb: { image: thumbInternal, alt: "Module overview of the DABI exam-prep course" },
  },
  {
    href: "/workshops",
    label: "Workshops & Talks",
    text: SECTION_LINES["/workshops"],
    thumb: { image: thumbWorkshops, alt: "Lovable workshop at NEOMA" },
  },
  {
    href: "/research",
    label: "Research & School Projects",
    text: SECTION_LINES["/research"],
    thumb: { image: thumbResearch, alt: "Title slide of the Airbus Botswana presentation" },
  },
  {
    href: "/hackathons",
    label: "Hackathons",
    text: SECTION_LINES["/hackathons"],
  },
  {
    href: "/traditional-marketing",
    label: "Traditional Marketing",
    text: SECTION_LINES["/traditional-marketing"],
    thumb: { image: thumbMarketing, alt: "Title slide of the REHAU Recycle for Good presentation" },
  },
  {
    href: "/architecture-lab",
    label: "Architecture & SEO/GEO/CRO Lab",
    text: SECTION_LINES["/architecture-lab"],
    thumb: { image: thumbLab, alt: "Clarity click heatmap of this site" },
  },
];

/** Card thumbnail: a real image from the section; an empty striped panel while the section has no project. */
function Thumbnail({ thumb, tone }: { thumb?: Thumb; tone: string }) {
  if (!thumb)
    return (
      <span
        aria-hidden="true"
        className="block h-36 bg-[repeating-linear-gradient(135deg,var(--color-ink-100)_0_12px,var(--color-surface)_12px_24px)]"
      />
    );
  return (
    <span className={`block h-36 overflow-hidden ${tone}`}>
      <Image
        src={thumb.image}
        alt={thumb.alt}
        sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 90vw"
        className="h-full w-full object-cover object-top"
      />
    </span>
  );
}

export default function Home() {
  return (
    <main className="snap-page">
      <JsonLd data={profilePageJsonLd} />

      {/* Hero: name, positioning, the two calls to action. */}
      <section id="profile" aria-labelledby="profile-title" className="hero scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6 flex min-h-[calc(100svh-4rem)] flex-col justify-center py-20">
          <h1 id="profile-title" className="text-6xl sm:text-8xl mb-5">
            {contact.name}
          </h1>
          <p className="text-xl sm:text-2xl text-ink-700 mb-5 max-w-2xl tracking-tight">
            {contact.tagline}
          </p>
          <p className="text-lg text-ink-900 mb-8 max-w-2xl leading-relaxed">
            I make sites visible on Google and in AI answers, measure what visitors do, and build
            the tools a business runs on. Below: internships, school projects and side builds,
            with what worked and what is unfinished.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#portfolio" className="btn btn-primary">
              View portfolio
            </a>
            {/* A/B test (lib/ab-test.ts): variant B swaps the wording before the first paint. */}
            <a id={AB_TEST.buttonId} href="#contact" className="btn btn-secondary" suppressHydrationWarning>
              Get in touch
            </a>
            <script dangerouslySetInnerHTML={{ __html: ctaScript }} />
          </div>
        </div>
      </section>

      {/* CV, short: what a recruiter reads in ten seconds (one line per job). The full CV is the
          PDF, one click away. */}
      {/* On a large screen the CV and the skills share one frame that holds still: the CV first,
          then the frame slides sideways to the skills, whose bands slide in one by one
          (components/CvSkills.tsx). Elsewhere the skills simply follow the CV. */}
      <div className="hz">
      <div className="hz-pin">
      <div className="hz-track">
      <section id="documents" aria-labelledby="documents-title" className="hz-panel scroll-mt-16 theme-light">
        <div className="hz-cv-inner max-w-6xl mx-auto px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-b border-stroke pb-4">
            <div>
              <h2 id="documents-title" className="text-4xl">
                CV
              </h2>
              <p className="mt-1 text-lg font-bold">
                {resume.headline} <span className="font-normal text-ink-700">· {resume.subline}</span>
              </p>
            </div>
            <p className="flex flex-wrap gap-3">
              <a href={CV_PDF} target="_blank" rel="noopener" className="btn btn-primary">
                Full CV (PDF)
              </a>
              <Link href="/recommendation-letters" className="btn btn-secondary">
                See my recommendations
              </Link>
            </p>
          </div>
          <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[1fr_2fr]">
            <div className="grid content-start gap-y-6">
              <section aria-label="Education">
                <h3 className="text-xl mb-2">Education</h3>
                <ol className="grid gap-y-3">
                  {resume.education.map((e) => (
                    <li key={e.org} className="border-t border-stroke pt-2">
                      <p className="text-sm font-bold text-ink-500">{e.period}</p>
                      <p className="mt-0.5 font-bold leading-snug">
                        {e.title} · <span className="font-normal">{e.org}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
              <section aria-label="Languages">
                <h3 className="text-xl mb-2">Languages</h3>
                <p className="border-t border-stroke pt-2 text-sm text-ink-700">
                  {resume.languages.map(([k, v]) => `${k} ${v.split(",")[0]}`).join(" · ")}
                </p>
              </section>
              <section aria-label="Certifications">
                <h3 className="text-xl mb-2">Certifications</h3>
                <p className="border-t border-stroke pt-2 text-sm text-ink-700">
                  {resume.certifications.map((c) => c.split(" (")[0]).join(" · ")}
                </p>
              </section>
            </div>
            <section aria-label="Work experience">
              <h3 className="text-xl mb-2">Work experience</h3>
              <ol className="grid gap-x-8 gap-y-5 md:grid-cols-2">
                {resume.experience.map((e) => (
                  <li key={e.org + e.title} className="border-t border-stroke pt-2">
                    <p className="text-sm font-bold text-ink-500">{e.period}</p>
                    <p className="mt-0.5 font-bold leading-snug">
                      {e.title} · <span className="font-normal">{e.org}</span>
                    </p>
                    <p className="mt-1.5 text-sm text-ink-700">{e.bullets[e.lead ?? 0]}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </section>

      {/* Skills: three bands, from the left, the right, then the left again. */}
      <section id="skills" aria-labelledby="skills-title" className="hz-panel skills-bands scroll-mt-16">
        <div className="skills-stage">
        <div className="skills-head max-w-6xl mx-auto w-full px-6 pt-20 pb-8">
          <h2 id="skills-title" className="text-4xl sm:text-5xl">
            Skills
          </h2>
        </div>
        {bands.map((b, i) => (
          <article key={b.skill.id} id={b.skill.id} className={`band ${i % 2 ? "band-from-right" : "band-from-left"}`} aria-labelledby={`${b.skill.id}-title`}>
            {/* Name and symbol on one side (alternating), the details on the other; the text
                always reads from the left. */}
            <div className={`band-pad max-w-6xl mx-auto px-6 py-10 grid gap-6 md:items-center md:gap-12 ${i % 2 ? "md:grid-cols-[1fr_15rem]" : "md:grid-cols-[15rem_1fr]"}`}>
              <div className={`flex items-center gap-4 ${i % 2 ? "md:order-2 md:flex-row-reverse md:text-right" : ""}`}>
                <span className={`band-icon band-icon-${b.icon}`} aria-hidden="true">
                  <SkillIcon name={b.icon} />
                </span>
                <div className="min-w-0">
                  <h3 id={`${b.skill.id}-title`} className="text-4xl">
                    {b.verb}
                  </h3>
                  <p className="mt-1 text-sm font-bold text-brand-700">{b.skill.label}</p>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold">{b.skill.title}</p>
                <p className="mt-1 text-ink-700">{b.skill.text}</p>
                <ul className="band-proofs mt-3 text-sm text-ink-700">
                  {b.skill.proof.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <a href={b.skill.link.href} className="link mt-3 inline-block text-sm font-bold">
                  {b.skill.link.label}
                </a>
              </div>
            </div>
          </article>
        ))}
        </div>
      </section>
      </div>
      </div>
      <CvSkills />
      </div>

      {/* Portfolio on white. */}
      <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-16 theme-light">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 id="portfolio-title" className="text-4xl sm:text-5xl mb-10">
            Portfolio
          </h2>
          <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((p, i) => {
              const tone = i % 2 ? "bg-accent-50" : "bg-brand-50";
              const edge = { "--edge": EDGES[i % EDGES.length] } as CSSProperties;
              return isEmptySection(p.href) ? (
                // No content yet: shown as upcoming, not linked to an empty page.
                <li key={p.href}>
                  <div className="card edge block h-full overflow-hidden border-dashed!" style={edge}>
                    <Thumbnail thumb={p.thumb} tone={tone} />
                    <div className="p-5">
                      {/* Badge kept outside the heading so the h3 text is just the section name. */}
                      <div className="mb-1 flex items-start justify-between gap-3">
                        <h3 className="text-lg">{p.label}</h3>
                        <span className="chip shrink-0 whitespace-nowrap mt-0.5">Coming soon</span>
                      </div>
                      <p className="text-sm text-ink-500">{p.text}</p>
                    </div>
                  </div>
                </li>
              ) : (
                <li key={p.href}>
                  <Link href={p.href} data-zoom className="card edge card-interactive block h-full overflow-hidden" style={edge}>
                    <Thumbnail thumb={p.thumb} tone={tone} />
                    <div className="p-5">
                      <h3 className="mb-1 text-lg">{p.label}</h3>
                      <p className="text-sm text-ink-700">{p.text}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-ink-500 mt-10">
            Last updated <time dateTime={pageUpdated("/")}>{formatDate(pageUpdated("/"))}</time>
          </p>
        </div>
        <PortfolioZoom />
      </section>
    </main>
  );
}
