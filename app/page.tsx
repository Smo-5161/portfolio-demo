// Home page: hero (3D night city), CV and letters, three skills with proof, and the portfolio grid.
import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import { isEmptySection } from "@/lib/portfolio-data";
import cvPreview from "@/public/cv/cv-preview.webp";
import lettersPreview from "@/public/cv/letters-preview.webp";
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
import SkillsScroll from "@/components/SkillsScroll";
import CityHero, { CITY_SIGNS } from "@/components/CityHero";
import { AB_TEST, ctaScript } from "@/lib/ab-test";

export const metadata = pageMetadata("/");

const CV_PDF = "/cv/Antoine-Smolar-CV.pdf";
const LETTERS_PDF = "/cv/Antoine-Smolar-Recommendation-Letters.pdf";

// Description of the city picture for screen readers: what it shows, sign by sign.
const cityLabel = `Night city by a river, inspired by Chongqing. The towers in front carry the names of my skills and tools: ${Object.values(CITY_SIGNS).map((v) => v[0]).join(", ")}.`;
// Before the first paint: give the hero room for the camera flight, unless motion is reduced.
const cityScript =
  "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('city-on')";

/** Stagger index for the scroll reveal (components/Reveal.tsx). */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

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
    <main>
      <JsonLd data={profilePageJsonLd} />

      {/* Hero: night city drawn on a canvas (components/CityHero.tsx), the camera flies up and back
          as the visitor scrolls while the text stays pinned in the middle. The text is plain HTML.
          The inline script lengthens the section for the flight before the first paint (no layout
          shift); without JS or with reduced motion the hero is one screen tall. */}
      <section id="profile" aria-labelledby="profile-title" data-city className="city-hero scroll-mt-16">
        <script dangerouslySetInnerHTML={{ __html: cityScript }} />
        <div className="city-pin">
          <CityHero label={cityLabel} />
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
            <h1 id="profile-title" data-reveal className="text-6xl sm:text-8xl mb-5">
              {contact.name}
            </h1>
            <p data-reveal style={order(1)} className="text-xl sm:text-2xl text-brand-100 mb-5 max-w-2xl tracking-tight">
              {contact.tagline}
            </p>
            <p data-reveal style={order(2)} className="text-lg text-white/90 mb-8 max-w-2xl leading-relaxed">
              I make sites visible on Google and in AI answers, measure what visitors do, and build
              the tools a business runs on. Below: internships, school projects and side builds,
              with what worked and what is unfinished.
            </p>
            <div data-reveal style={order(3)} className="flex flex-wrap justify-center gap-3">
              <a href="#portfolio" className="btn bg-white text-brand-900 hover:bg-brand-50">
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

      {/* CV and letters, right after the hero. */}
      <section id="documents" aria-labelledby="documents-title" className="scroll-mt-16 hero-gradient">
        <div className="max-w-6xl mx-auto px-6 py-20 grid gap-12 lg:grid-cols-2 lg:items-center">
          {/* CV and letters: images of page 1, each linking to its PDF. The labels on the
              pages are visible text; the hover only spreads the two pages apart. */}
          <figure data-reveal className="w-full">
            <div className="doc-stack">
              <a href={LETTERS_PDF} target="_blank" rel="noopener" className="doc doc-letter">
                <Image
                  src={lettersPreview}
                  alt="First page of Antoine Smolar's recommendation letters: the letter from the founder of HELMO Rénovation"
                  sizes="(min-width: 1024px) 300px, 60vw"
                  className="h-auto w-full"
                />
                <span className="absolute right-2.5 top-2.5 bg-brand-700 px-2.5 py-1.5 text-xs font-bold text-white">
                  Letters · PDF
                </span>
              </a>
              <a href={CV_PDF} target="_blank" rel="noopener" className="doc doc-cv">
                <Image
                  src={cvPreview}
                  alt="CV of Antoine Smolar, Digital Project Manager: education at NEOMA and Akita International University, experience at AK Company, Kryptosphere AI Division, Helmo Rénovation and SIRTOM, certifications from Bloomberg, NEOMA and Harvard ManageMentor, and skills in SEO, GEO, CRO, UX/UI and no-code."
                  sizes="(min-width: 1024px) 300px, 60vw"
                  className="h-auto w-full"
                />
                <span className="absolute right-2.5 top-2.5 bg-brand-700 px-2.5 py-1.5 text-xs font-bold text-white">
                  CV · PDF
                </span>
              </a>
            </div>
          </figure>
          <div data-reveal style={order(1)}>
            <h2 id="documents-title" className="text-4xl sm:text-5xl mb-5">
              CV and letters
            </h2>
            <p className="text-lg text-ink-700 max-w-xl leading-relaxed">
              Click a page to open the PDF. Letters from Steven Brieger, Ekaterina Salnikova and Elena
              Bocchi were written for my potential Master&apos;s applications. Web versions:{" "}
              <a href="/resume" className="link">
                CV
              </a>{" "}
              ·{" "}
              <a href="/recommendation-letters" className="link">
                letters
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="skills-title">
        {/* Skills, scrollytelling like the FOBBS landing (components/SkillsScroll.tsx): on desktop the
            proof panel on the left stays in place and changes as each skill on the right reaches the
            middle of the screen. Without JS, or below desktop width, each skill shows its proof
            right under its text. */}
        <div className="max-w-6xl mx-auto px-6 pt-24 pb-8">
          <h2 id="skills-title" data-reveal className="text-4xl sm:text-5xl max-w-3xl mb-10 lg:mb-4">
            Three skills, each proven on this site.
          </h2>
          <div className="gs">
            {skills.map((s, i) => (
              <div key={s.id} id={s.id} className="gs-item">
                <div className={`gs-text${i === 0 ? " is-on" : ""}`} style={{ gridRow: i + 1 }}>
                  <p className="text-sm font-bold text-ink-500">{s.label}</p>
                  <h3 className="mt-1.5 text-3xl sm:text-4xl">{s.title}</h3>
                  <p className="mt-3 max-w-[44ch] text-lg leading-relaxed text-ink-700">{s.text}</p>
                  <a href={s.link.href} className="link mt-4 inline-block font-bold">
                    {s.link.label}
                  </a>
                </div>
                <div className={`gs-proof${i === 0 ? " is-on" : ""}`}>
                  <ul className="grid w-full max-w-md gap-2.5">
                    {s.proof.map((l) => (
                      <li key={l} className="bg-white px-4 py-3 font-bold shadow-(--shadow-elev-1)">
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
          <SkillsScroll />
        </div>
      </section>

      {/* Portfolio on a deep teal band, set apart from the profile above. */}
      <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-16 mt-16 bg-brand-900">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 id="portfolio-title" data-reveal className="text-4xl sm:text-5xl mb-10 text-white">
            Portfolio
          </h2>
          <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((p, i) => {
              const tone = i % 2 ? "bg-accent-50" : "bg-brand-50";
              return isEmptySection(p.href) ? (
                // No content yet: shown as upcoming, not linked to an empty page.
                <li key={p.href} data-reveal style={order(i % 4)}>
                  <div className="card block h-full overflow-hidden border-dashed!">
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
                <li key={p.href} data-reveal style={order(i % 4)}>
                  <Link href={p.href} className="card card-interactive block h-full overflow-hidden">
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
      </section>
    </main>
  );
}
