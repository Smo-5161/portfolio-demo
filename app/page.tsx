// Home page: profile (hero with the CV and letters), three skill blocks with proof, and the portfolio grid.
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { isEmptySection } from "@/lib/portfolio-data";
import cvPreview from "@/public/cv/cv-preview.webp";
import lettersPreview from "@/public/cv/letters-preview.webp";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, profilePageJsonLd } from "@/lib/jsonld";
import { contact } from "@/lib/site";
import { aiBots } from "@/lib/ai-bots";
import { faq } from "@/lib/faq";
import { trackingEvents } from "@/data/lab";

export const metadata = pageMetadata("/");

const CV_PDF = "/cv/Antoine-Smolar-CV.pdf";
const LETTERS_PDF = "/cv/Antoine-Smolar-Recommendation-Letters.pdf";

// Counts read from the site's own data, never typed by hand.
const conversions = trackingEvents.filter((e) => e.type === "conversion").length;
const keyEvents = trackingEvents.filter((e) => e.type === "key_event").length;

type Skill = {
  id: string;
  label: string;
  title: string;
  text: string;
  proof: { title: string; lines: string[] };
  link: { href: string; label: string };
};

// Wording rule: describe what Antoine has actually done or trained on, never more.
const skills: Skill[] = [
  {
    id: "skill-search",
    label: "01 · SEO & GEO",
    title: "Get found by Google and quoted by AI.",
    text: "Search Engine Optimization (SEO) and Generative Engine Optimization (GEO): site architecture, structured data, AI crawler rules, llms.txt and a FAQ written to be cited.",
    proof: {
      title: "On this site",
      lines: [
        `${aiBots.length} AI crawlers allowed in robots.txt`,
        "Person and ProfilePage structured data",
        `llms.txt and ${faq.length} sourced FAQ answers`,
      ],
    },
    link: { href: "/architecture-lab", label: "See the Lab" },
  },
  {
    id: "skill-tracking",
    label: "02 · Tracking & CRO",
    title: "Measure what visitors actually do.",
    text: "Conversion Rate Optimization (CRO): GTM, GA4 and Clarity behind a consent banner, a tracking plan with key events, and a live A/B test. Heatmap and funnel reading: the fundamentals, in training.",
    proof: {
      title: "Tracking plan",
      lines: [
        `${conversions} conversion, ${keyEvents} key events`,
        "A/B test on the contact block position",
        "Nothing fires before consent",
      ],
    },
    link: { href: "/architecture-lab#ab-test", label: "See the A/B test" },
  },
  {
    id: "skill-build",
    label: "03 · Build & transform",
    title: "Ship the tools a team runs on.",
    text: "UI/UX, no-code and digital transformation: an AI SaaS MVP and this website, vibe coded with Claude Code; Factorial rolled out with team training; self-taught on Odoo, n8n and Claude/Mistral.",
    proof: {
      title: "Projects",
      lines: [
        "Omi.ai: AI SaaS MVP",
        "Factorial: HR software for all 73 staff",
        "DABI: exam-prep course with AI grading",
      ],
    },
    link: { href: "/internal-tools", label: "See the internal tools" },
  },
];

type Thumb = "browser" | "chat" | "rows" | "screen" | "chart" | "timer" | "poster" | "heatmap";

const projects: { href: string; label: string; text: string; thumb: Thumb }[] = [
  {
    href: "/websites",
    label: "Websites",
    text: "A 64-page website redesign built for search visibility and conversion.",
    thumb: "browser",
  },
  {
    href: "/saas",
    label: "SaaS",
    text: "Software products taken from idea to MVP.",
    thumb: "chat",
  },
  {
    href: "/internal-tools",
    label: "Internal Tools & Digital Transformation",
    text: "An HR software rollout, a CRM/ERP prototype and an exam-prep course with AI grading.",
    thumb: "rows",
  },
  {
    href: "/workshops",
    label: "Workshops & Talks",
    text: "Workshops and conferences I have led on AI, vibe coding and growth.",
    thumb: "screen",
  },
  {
    href: "/research",
    label: "Research & School Projects",
    text: "Research and school projects: the question, the method and the deliverable.",
    thumb: "chart",
  },
  {
    href: "/hackathons",
    label: "Hackathons",
    text: "Challenges tackled in limited time: the team, the prototype and the outcome.",
    thumb: "timer",
  },
  {
    href: "/traditional-marketing",
    label: "Traditional Marketing",
    text: "The human side of marketing: brand, events, partnerships and field campaigns.",
    thumb: "poster",
  },
  {
    href: "/architecture-lab",
    label: "Architecture & SEO/GEO/CRO Lab",
    text: "Behind the scenes of this site: tracking, structured data and metrics.",
    thumb: "heatmap",
  },
];

/** Card thumbnail: a small decorative drawing of the section, same style on every card. */
function Thumbnail({ thumb }: { thumb: Thumb }) {
  return (
    <span aria-hidden="true" className="relative block h-36 overflow-hidden bg-(image:--gradient-band) p-5">
      {drawings[thumb]}
    </span>
  );
}

const sheet = "block h-full rounded-lg bg-white shadow-(--shadow-elev-1)";
const line = "block h-1.5 rounded bg-ink-100";

const drawings: Record<Thumb, ReactNode> = {
  // Websites: a browser window and a phone
  browser: (
    <>
      <span className={`${sheet} mr-12 overflow-hidden`}>
        <span className="flex gap-1 bg-ink-100 px-2 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
          <span className="h-1.5 w-1.5 rounded-full bg-ink-300" />
          <span className="h-1.5 w-1.5 rounded-full bg-ink-300" />
        </span>
        <span className="grid grid-cols-[2fr_1fr] gap-2 p-2.5">
          <span className="grid gap-1.5">
            <span className="h-2 w-4/5 rounded bg-brand-700" />
            <span className={line} />
            <span className={`${line} w-3/4`} />
            <span className="h-4 w-2/5 rounded bg-accent-500" />
          </span>
          <span className="rounded bg-brand-100" />
        </span>
      </span>
      <span className="absolute right-5 bottom-4 h-20 w-11 rounded-lg border-[3px] border-ink-900 bg-white" />
    </>
  ),
  // SaaS: a chat with an AI assistant
  chat: (
    <>
      <span className="ml-auto block h-6 w-3/5 rounded-xl rounded-br-sm bg-ink-900" />
      <span className="mt-2.5 block h-11 w-4/5 rounded-xl rounded-bl-sm bg-white" />
      <span className="mt-2.5 flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-700" />
        <span className="h-1.5 w-1.5 rounded-full bg-brand-700/60" />
        <span className="h-1.5 w-1.5 rounded-full bg-brand-700/30" />
      </span>
    </>
  ),
  // Internal tools: a table of records with statuses
  rows: (
    <span className={`${sheet} grid content-start gap-2 p-3`}>
      {["bg-brand-700", "bg-accent-500", "bg-brand-700", "bg-ink-300"].map((c, i) => (
        <span key={i} className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c}`} />
          <span className={`${line} flex-1`} />
          <span className="h-1.5 w-8 rounded bg-brand-100" />
        </span>
      ))}
    </span>
  ),
  // Workshops: a presentation screen and an audience
  screen: (
    <>
      <span className="mx-auto block h-16 w-3/4 rounded-md bg-white p-2.5 shadow-(--shadow-elev-1)">
        <span className="block h-2 w-1/2 rounded bg-brand-700" />
        <span className={`${line} mt-2`} />
        <span className={`${line} mt-1.5 w-2/3`} />
      </span>
      <span className="mt-4 flex justify-center gap-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-5 w-5 rounded-full ${i % 2 ? "bg-accent-500" : "bg-brand-700"}`} />
        ))}
      </span>
    </>
  ),
  // Research: a report page with a bar chart
  chart: (
    <span className={`${sheet} mx-6 p-3`}>
      <span className="block h-2 w-1/2 rounded bg-brand-700" />
      <span className="mt-3 flex h-14 items-end gap-2">
        {["h-1/3", "h-2/3", "h-1/2", "h-full", "h-3/4"].map((h, i) => (
          <span key={i} className={`flex-1 rounded-t ${h} ${i === 3 ? "bg-accent-500" : "bg-brand-100"}`} />
        ))}
      </span>
    </span>
  ),
  // Hackathons: a stopwatch (limited time)
  timer: (
    <span className="mx-auto mt-1 block h-24 w-24 rounded-full border-[6px] border-white bg-white/60 relative">
      <span className="absolute left-1/2 top-2 h-8 w-1.5 -translate-x-1/2 rounded bg-ink-900" />
      <span className="absolute left-1/2 top-1/2 h-1.5 w-7 -translate-y-1/2 rounded bg-accent-500" />
    </span>
  ),
  // Traditional marketing: a campaign poster
  poster: (
    <span className={`${sheet} mx-auto w-28 p-3`}>
      <span className="block h-10 rounded bg-accent-100" />
      <span className="mt-2 block h-2 w-3/4 rounded bg-brand-700" />
      <span className={`${line} mt-1.5`} />
      <span className="mt-2 block h-3 w-1/2 rounded-full bg-accent-500" />
    </span>
  ),
  // Lab: a page with a click heatmap
  heatmap: (
    <span className={`${sheet} relative mx-6 overflow-hidden p-3`}>
      <span className="block h-2 w-1/2 rounded bg-ink-100" />
      <span className={`${line} mt-2 w-3/4`} />
      <span className="absolute left-[18%] top-[45%] h-12 w-12 rounded-full bg-[radial-gradient(circle,#e8995b_0%,#f9dfc9_45%,transparent_70%)]" />
      <span className="absolute right-[20%] top-[25%] h-9 w-9 rounded-full bg-[radial-gradient(circle,#145c63_0%,#d3e8e6_45%,transparent_70%)]" />
    </span>
  ),
};

export default function Home() {
  return (
    <main>
      <JsonLd data={profilePageJsonLd} />

      {/* Section 1: Profile */}
      <section id="profile" aria-labelledby="profile-title" className="scroll-mt-16">
        <div className="hero-gradient">
          <div className="max-w-6xl mx-auto px-6 pt-14 pb-12 sm:pt-20 sm:pb-16 grid gap-12 lg:grid-cols-[3fr_2fr] lg:items-center">
            <div>
              <h1 id="profile-title" className="text-5xl sm:text-7xl mb-4">
                {contact.name}
              </h1>
              <p className="text-xl sm:text-2xl text-ink-900 mb-6 max-w-2xl tracking-tight">{contact.tagline}</p>
              <p className="text-lg text-ink-700 mb-8 max-w-2xl leading-relaxed">
                I combine marketing and product building: making a site visible on Google and in
                generative AI, measuring what visitors do, and building the apps and tools a
                business runs on. This portfolio gathers my internships, school projects and side
                builds, with what worked and what is still unfinished.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="#portfolio" className="btn btn-primary">
                  View portfolio
                </a>
                <a href="#contact" className="btn btn-secondary">
                  Get in touch
                </a>
              </div>
            </div>

            {/* CV and letters: images of page 1, each linking to its PDF. The labels on the
                pages are visible text; the hover only spreads the two pages apart. */}
            <figure className="w-full">
              <div className="doc-stack">
                <a href={LETTERS_PDF} target="_blank" rel="noopener" className="doc doc-letter">
                  <Image
                    src={lettersPreview}
                    alt="First page of Antoine Smolar's recommendation letters: the letter from the founder of HELMO Rénovation"
                    sizes="(min-width: 1024px) 300px, 60vw"
                    className="h-auto w-full"
                  />
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-brand-700 px-2.5 py-1.5 text-xs font-bold text-white">
                    Letters · PDF
                  </span>
                </a>
                <a href={CV_PDF} target="_blank" rel="noopener" className="doc doc-cv">
                  <Image
                    src={cvPreview}
                    alt="CV of Antoine Smolar, Digital Project Manager: education at NEOMA and Akita International University, experience at AK Company, Kryptosphere AI Division, Helmo Rénovation and SIRTOM, certifications from Bloomberg, NEOMA and Harvard ManageMentor, and skills in SEO, GEO, CRO, UX/UI and no-code."
                    priority
                    sizes="(min-width: 1024px) 300px, 60vw"
                    className="h-auto w-full"
                  />
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-brand-700 px-2.5 py-1.5 text-xs font-bold text-white">
                    CV · PDF
                  </span>
                </a>
              </div>
              <figcaption className="mx-auto max-w-sm text-center text-xs leading-relaxed text-ink-700">
                This portfolio serves both employers and my potential Master&apos;s applications:
                the letters from Steven Brieger, Ekaterina Salnikova and Elena Bocchi were written
                for those applications. Also as web pages:{" "}
                <a href="/resume" className="link">
                  CV
                </a>{" "}
                ·{" "}
                <a href="/recommendation-letters" className="link">
                  recommendation letters
                </a>
                .
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Skills: heading on the left, vertically centred next to the three stacked blocks (desktop). */}
        <div className="max-w-6xl mx-auto px-6 pt-24 pb-8 grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:items-center">
          <div>
            <p className="eyebrow mb-3">Expertise</p>
            <h2 id="skills-title" className="text-4xl sm:text-5xl">
              Three things I can do for a team, each with proof on this site.
            </h2>
          </div>
          <ol className="grid gap-6">
            {skills.map((s) => (
              <li key={s.id} id={s.id} className="reveal card p-6 sm:p-8">
                <p className="text-sm font-bold text-ink-500">{s.label}</p>
                <h3 className="mt-2 text-2xl sm:text-3xl">{s.title}</h3>
                <p className="mt-3 text-ink-700 leading-relaxed">{s.text}</p>
                <div className="mt-5 rounded-2xl bg-(image:--gradient-band) p-4 sm:p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-700">{s.proof.title}</p>
                  <ul className="mt-2 grid gap-2">
                    {s.proof.lines.map((l) => (
                      <li key={l} className="rounded-xl bg-white px-3.5 py-2.5 text-sm font-bold">
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
                <a href={s.link.href} className="link mt-4 inline-block text-sm font-bold">
                  {s.link.label} →
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Section 2: Portfolio */}
      <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6 pt-20 pb-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">Work</p>
              <h2 id="portfolio-title" className="text-4xl sm:text-5xl">
                Portfolio
              </h2>
            </div>
            <p className="max-w-md text-ink-700">
              Internships, school projects and side builds, with my role and the result.
            </p>
          </div>
          <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((p) =>
              isEmptySection(p.href) ? (
                // No content yet: shown as upcoming, not linked to an empty page.
                <li key={p.href} className="reveal">
                  <div className="card block h-full overflow-hidden border-dashed!">
                    <Thumbnail thumb={p.thumb} />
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
                <li key={p.href} className="reveal">
                  <Link href={p.href} className="card card-interactive block h-full overflow-hidden">
                    <Thumbnail thumb={p.thumb} />
                    <div className="p-5">
                      <div className="mb-1 flex items-start justify-between gap-3">
                        <h3 className="text-lg">{p.label}</h3>
                        <span aria-hidden="true" className="mt-0.5 text-brand-700">
                          →
                        </span>
                      </div>
                      <p className="text-sm text-ink-700">{p.text}</p>
                    </div>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>
    </main>
  );
}
