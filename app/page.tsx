// Home page: hero (3D night city), CV and letters, three skills with proof, and the portfolio grid.
import Link from "next/link";
import { resume } from "@/lib/documents";
import type { CSSProperties } from "react";
import Image, { type StaticImageData } from "next/image";
import { isEmptySection } from "@/lib/portfolio-data";
import thumbWebsites from "@/public/projects/helmo-renovation/home.webp";
import thumbSaas from "@/public/projects/fobbs/home.webp";
import thumbInternal from "@/public/projects/dabi/overview.webp";
import thumbWorkshops from "@/public/projects/vibe-coding-workshop/lovable-workshop-neoma.webp";
import thumbResearch from "@/public/projects/airbus-botswana/slide-1.webp";
import thumbMarketing from "@/public/projects/rehau-recycle-for-good/slide-1.webp";
import thumbLab from "@/public/lab/clarity-click-heatmap.webp";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, profilePageJsonLd } from "@/lib/jsonld";
import { contact } from "@/lib/site";
import { aiBots } from "@/lib/ai-bots";
import { faq } from "@/lib/faq";
import { trackingEvents } from "@/data/lab";
import SkillsSlide from "@/components/SkillsSlide";
import PortfolioZoom from "@/components/PortfolioZoom";
import CityHero, { CITY_SIGNS } from "@/components/CityHero";
import { AB_TEST, ctaScript } from "@/lib/ab-test";

export const metadata = pageMetadata("/");

const CV_PDF = "/cv/Antoine-Smolar-CV.pdf";

// Description of the city picture for screen readers: what it shows, sign by sign.
const cityLabel = `Night city by a river, inspired by Chongqing. The towers in front carry the names of my skills and tools: ${Object.values(CITY_SIGNS).map((v) => v[0]).join(", ")}.`;
// Before the first paint: give the hero room for the camera flight and clear the header over
// it, unless motion is reduced.
const cityScript =
  "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('city-on','header-clear')";


// CV blocks shown in the page, in this order.
const cvBlocks: [string, typeof resume.experience][] = [
  ["Work experience", resume.experience],
  ["Education", resume.education],
];

// One muted outline colour per portfolio section, so the eight cards read as different parts.
const EDGES = ["#5f8f8a", "#9a8a6a", "#6b7ea3", "#9a7480", "#7f8f62", "#8a7a9e", "#a08560", "#5f8fa3"];

// Counts read from the site's own data, never typed by hand.
const conversions = trackingEvents.filter((e) => e.type === "conversion").length;
const keyEvents = trackingEvents.filter((e) => e.type === "key_event").length;

// Wording rule: describe what Antoine has actually done or trained on, never more.
const skills = [
  {
    id: "skill-search",
    label: "SEO & GEO",
    title: "Visibility on Google and AI answers",
    text: "Site architecture, structured data, AI crawler rules, llms.txt, a FAQ written to be cited.",
    proof: [
      `${aiBots.length} AI crawlers allowed in robots.txt`,
      "Person and ProfilePage structured data",
      `${faq.length} sourced FAQ answers`,
      "Declared to Google Search Console and Bing Webmaster Tools",
      "Home page: PageSpeed 100 in accessibility, best practices and SEO, as of December 2026",
    ],
    link: { href: "/architecture-lab", label: "See the Lab" },
  },
  {
    id: "skill-tracking",
    label: "Tracking & CRO",
    title: "Measuring visitor behaviour",
    text: "GTM, GA4 and Clarity behind consent. Heatmap and funnel reading: fundamentals, in training.",
    proof: [
      `${conversions} conversion, ${keyEvents} key events`,
      "Live A/B test on the wording of a button",
      "Clarity heatmaps and recordings, after consent",
      "Nothing fires before consent",
    ],
    link: { href: "/architecture-lab#ab-test", label: "See the A/B test" },
  },
  {
    id: "skill-build",
    label: "Build & transform",
    title: "Tools for a team",
    text: "UI/UX and no-code with Claude Code; self-taught on Odoo, n8n and Claude/Mistral.",
    proof: [
      "FOBBS: AI SaaS MVP",
      "Factorial: HR software for all 73 staff, with training",
      "DABI: exam-prep course with AI grading",
      "ChauffeChauffe: CRM and ERP prototype",
      "Kompute: MVP for AI jobs on idle gaming GPUs",
    ],
    link: { href: "/internal-tools", label: "See the internal tools" },
  },
];

type Thumb = { image: StaticImageData; alt: string };

const projects: { href: string; label: string; text: string; thumb?: Thumb }[] = [
  {
    href: "/websites",
    label: "Websites",
    text: "64-page website redesign, built for search and conversion.",
    thumb: { image: thumbWebsites, alt: "Home page of the HELMO Rénovation website" },
  },
  {
    href: "/saas",
    label: "SaaS",
    text: "Software products, from idea to MVP.",
    thumb: { image: thumbSaas, alt: "Landing page of the FOBBS MVP" },
  },
  {
    href: "/internal-tools",
    label: "Internal Tools & Digital Transformation",
    text: "HR software rollout, CRM/ERP prototype, exam-prep course with AI grading.",
    thumb: { image: thumbInternal, alt: "Module overview of the DABI exam-prep course" },
  },
  {
    href: "/workshops",
    label: "Workshops & Talks",
    text: "Workshops and talks I led on AI, vibe coding and growth.",
    thumb: { image: thumbWorkshops, alt: "Lovable workshop at NEOMA" },
  },
  {
    href: "/research",
    label: "Research & School Projects",
    text: "The question, the method, the deliverable.",
    thumb: { image: thumbResearch, alt: "Title slide of the Airbus Botswana presentation" },
  },
  {
    href: "/hackathons",
    label: "Hackathons",
    text: "Timed challenges: the team, the prototype, the outcome.",
  },
  {
    href: "/traditional-marketing",
    label: "Traditional Marketing",
    text: "Brand, events, partnerships and field campaigns.",
    thumb: { image: thumbMarketing, alt: "Title slide of the REHAU Recycle for Good presentation" },
  },
  {
    href: "/architecture-lab",
    label: "Architecture & SEO/GEO/CRO Lab",
    text: "How this site is built: tracking, structured data, metrics.",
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

      {/* Hero: night city drawn on a canvas (components/CityHero.tsx), the camera flies up and back
          as the visitor scrolls while the text stays pinned in the middle. The text is plain HTML.
          The inline script lengthens the section for the flight before the first paint (no layout
          shift); without JS or with reduced motion the hero is one screen tall. */}
      <section id="profile" aria-labelledby="profile-title" data-city className="city-hero scroll-mt-16">
        <script dangerouslySetInnerHTML={{ __html: cityScript }} />
        <div className="city-pin">
          <CityHero label={cityLabel} />
          <div className="city-text relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
            <h1 id="profile-title" className="text-6xl sm:text-8xl mb-5">
              {contact.name}
            </h1>
            <p className="text-xl sm:text-2xl text-[#c4ccca] mb-5 max-w-2xl tracking-tight">
              {contact.tagline}
            </p>
            <p className="text-lg text-white/90 mb-8 max-w-2xl leading-relaxed">
              I make sites visible on Google and in AI answers, measure what visitors do, and build
              the tools a business runs on. Below: internships, school projects and side builds,
              with what worked and what is unfinished.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a href="#portfolio" className="btn btn-primary">
                View portfolio
              </a>
              {/* A/B test (lib/ab-test.ts): variant B swaps the wording before the first paint. */}
              <a id={AB_TEST.buttonId} href="#contact" className="btn border border-white text-white hover:bg-white/10" suppressHydrationWarning>
                Get in touch
              </a>
              <script dangerouslySetInnerHTML={{ __html: ctaScript }} />
            </div>
          </div>
          <p className="city-hint">Scroll</p>
        </div>
      </section>

      {/* CV, written into the page (same content as the PDF, from lib/documents.ts), right after
          the hero. The PDF stays available as a download. */}
      <section id="documents" aria-labelledby="documents-title" className="scroll-mt-16 theme-light city-next">
        <div className="rule-draw" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-6 py-20 grid gap-12 lg:grid-cols-[16rem_1fr]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 id="documents-title" className="text-4xl sm:text-5xl mb-3">
              CV
            </h2>
            <p className="text-lg text-ink-900">{resume.headline}</p>
            <p className="text-sm text-ink-700 mt-1">{resume.location}</p>
            <p className="text-sm mt-5 flex flex-wrap gap-x-4 gap-y-1">
              <a href={CV_PDF} className="link" download>
                Download the PDF
              </a>
              <Link href="/recommendation-letters" className="link">
                Recommendation letters
              </Link>
            </p>
          </div>
          <div className="space-y-14">
            {cvBlocks.map(([title, items]) => (
              <div key={title}>
                <h3 className="text-2xl mb-2">{title}</h3>
                <ol>
                  {items.map((e) => (
                    <li key={e.org + e.title} className="grid gap-x-8 gap-y-1 border-t border-stroke py-5 sm:grid-cols-[9rem_1fr]">
                      <p className="text-sm font-bold text-ink-500">{e.period}</p>
                      <div>
                        <p className="font-bold text-lg leading-snug">
                          {e.title} · {e.org}
                        </p>
                        {e.place && <p className="text-sm text-ink-500">{e.place}</p>}
                        <ul className="plain-list mt-3 text-ink-700">
                          {e.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <div className="grid gap-10 sm:grid-cols-2">
              <div>
                <h3 className="text-2xl mb-3">Certifications</h3>
                <ul className="plain-list text-ink-700">
                  {resume.certifications.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-2xl mb-3">Languages</h3>
                <ul className="plain-list text-ink-700">
                  {resume.languages.map(([k, v]) => (
                    <li key={k}>
                      <strong className="text-ink-900">{k}:</strong> {v}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="skills-title">
        <div className="rule-draw" aria-hidden="true" />
        {/* Skills (components/SkillsSlide.tsx): on desktop the block is pinned, one card fills the
            screen and the cards slide from right to left with the scroll; one wheel gesture moves
            one card. Without JS, with reduced motion or on narrow screens, the cards sit in a row that
            scrolls sideways by touch. */}
        <div className="hs">
          <div className="hs-pin">
            <div className="max-w-6xl mx-auto w-full px-6">
              <h2 id="skills-title" className="text-4xl sm:text-5xl mb-8">
                Skills
              </h2>
            </div>
            <ul className="hs-track">
              {skills.map((s) => (
                <li key={s.id} id={s.id} className="hs-card card">
                  <div>
                    <p className="text-sm font-bold text-ink-500">{s.label}</p>
                    <h3 className="mt-1.5 text-3xl sm:text-4xl">{s.title}</h3>
                    <p className="mt-3 max-w-[44ch] text-lg leading-relaxed text-ink-700">{s.text}</p>
                    <a href={s.link.href} className="link mt-4 inline-block font-bold">
                      {s.link.label}
                    </a>
                  </div>
                  <ul className="plain-list text-ink-900 font-bold">
                    {s.proof.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
          <SkillsSlide />
        </div>
      </section>

      {/* Portfolio on a slightly lighter night panel. */}
      <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-16 bg-panel border-t border-stroke">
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
        </div>
        <PortfolioZoom />
      </section>
    </main>
  );
}
