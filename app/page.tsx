// Home page: hero, selected work (carousel), expertise, the portfolio grid and the CV. The
// footer (components/SiteFooter.tsx) carries a recommendation and the contact details. On phones the long lists become swipe rows (.rail in globals.css). The footer (components/SiteFooter.tsx) carries the contact details.
import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { CV_PDF, resume } from "@/lib/documents";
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
import BendCanvas from "@/components/BendCanvas";
import WorkCarousel, { type WorkSlide } from "@/components/WorkCarousel";
import PortfolioZoom from "@/components/PortfolioZoom";
import RevealOnce from "@/components/RevealOnce";
import SkillMotif from "@/components/SkillMotif";
import { AB_TEST, ctaScript } from "@/lib/ab-test";
import { HERO, selectedWork, skills } from "@/lib/home";

export const metadata = pageMetadata("/");

/** Screenshots of the selected projects (texts in lib/home.ts). */
const WORK_IMAGES: Record<string, WorkSlide["image"]> = {
  "helmo-renovation": { src: thumbWebsites, alt: "Home page of the Helmo Rénovation website" },
  fobbs: { src: thumbSaas, alt: "Landing page of the FOBBS MVP" },
};
const WORK: WorkSlide[] = selectedWork.map((w) => ({ ...w, image: WORK_IMAGES[w.id] }));

type Thumb = { image: StaticImageData; alt: string };

const projects: { href: string; label: string; text: string; count: string; thumb?: Thumb }[] = [
  { href: "/websites", label: "Websites", text: SECTION_LINES["/websites"], count: "2 projects", thumb: { image: thumbWebsites, alt: "Home page of the HELMO Rénovation website" } },
  { href: "/saas", label: "SaaS", text: SECTION_LINES["/saas"], count: "2 projects", thumb: { image: thumbSaas, alt: "Landing page of the FOBBS MVP" } },
  { href: "/internal-tools", label: "Internal Tools & Digital Transformation", text: SECTION_LINES["/internal-tools"], count: "3 projects", thumb: { image: thumbInternal, alt: "Module overview of the DABI exam-prep course" } },
  { href: "/workshops", label: "Workshops & Talks", text: SECTION_LINES["/workshops"], count: "1 project", thumb: { image: thumbWorkshops, alt: "Lovable workshop at NEOMA" } },
  { href: "/research", label: "Research & School Projects", text: SECTION_LINES["/research"], count: "2 projects", thumb: { image: thumbResearch, alt: "Title slide of the Airbus Botswana presentation" } },
  { href: "/hackathons", label: "Hackathons", text: SECTION_LINES["/hackathons"], count: "Coming soon" },
  { href: "/traditional-marketing", label: "Traditional Marketing", text: SECTION_LINES["/traditional-marketing"], count: "2 projects", thumb: { image: thumbMarketing, alt: "Title slide of the REHAU Recycle for Good presentation" } },
  { href: "/architecture-lab", label: "Architecture & SEO/GEO/CRO Lab", text: SECTION_LINES["/architecture-lab"], count: "How this site works", thumb: { image: thumbLab, alt: "Clarity click heatmap of this site" } },
];

type Entry = (typeof resume.experience)[number];

/** A titled part of a CV tab (certifications, languages). */
function CvBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="mb-4 text-2xl">{title}</h3>
      {children}
    </section>
  );
}

/** A dated CV entry: period and place, title and organisation, then every bullet. */
function CvEntry({ entry: e }: { entry: Entry }) {
  return (
    <article className="border-t border-stroke pt-4">
      <p className="text-sm text-ink-500">
        {e.period}
        {e.place && `, ${e.place}`}
      </p>
      <h4 className="mt-1 font-sans text-lg font-semibold text-ink-900">{e.title}</h4>
      <p className="text-[15px] font-medium text-brand-700">{e.org}</p>
      <ul className="plain-list mt-3 text-[15px] leading-relaxed text-ink-700">
        {e.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </article>
  );
}

/** Label and value pairs (languages, skills, interests); in two columns from md when asked. */
function CvPairs({ items, columns = false }: { items: [string, string][]; columns?: boolean }) {
  return (
    <dl className={`grid gap-3 text-[15px] ${columns ? "md:grid-cols-2 md:gap-x-12" : ""}`}>
      {items.map(([k, v]) => (
        <div key={k} className="grid gap-1 border-t border-stroke pt-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="font-semibold text-ink-900">{k}</dt>
          <dd className="text-ink-700">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Card thumbnail: a real image from the section; a striped panel while the section has no project. */
function Thumbnail({ thumb }: { thumb?: Thumb }) {
  if (!thumb)
    return (
      <span
        aria-hidden="true"
        className="block h-36 border-b border-stroke bg-[repeating-linear-gradient(135deg,var(--color-ink-100)_0_12px,var(--color-panel)_12px_24px)]"
      />
    );
  return (
    <span className="block h-36 overflow-hidden border-b border-stroke">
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
      <RevealOnce />

      {/* Hero: positioning, name, one sentence, the two calls to action.
          Behind it, a fine grid that bends under the pointer. */}
      <section id="profile" aria-labelledby="profile-title" className="relative overflow-hidden scroll-mt-16">
        <BendCanvas kind="grid" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 sm:py-28">
          <div className="reveal-once">
            <p className="mb-4 text-ink-500">{contact.tagline}</p>
            <h1 id="profile-title" className="text-5xl sm:text-7xl">
              {contact.name}
            </h1>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-700">{HERO.line}</p>
            {/* Early in the HTML on purpose: an AI reader that stops partway through the page still
                finds the whole site. */}
            <p className="mt-4 text-ink-700">
              The whole site in one text file:{" "}
              <a href="/llms-full.txt" className="link">
                llms-full.txt
              </a>{" "}
              (summary:{" "}
              <a href="/llms.txt" className="link">
                llms.txt
              </a>
              ).
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <a href="#work" className="btn btn-primary">
                See selected work
              </a>
              {/* A/B test (lib/ab-test.ts): variant B swaps the wording before the first paint. */}
              <a id={AB_TEST.buttonId} href="#contact" className="link font-semibold" suppressHydrationWarning>
                Get in touch
              </a>
              <script dangerouslySetInnerHTML={{ __html: ctaScript }} />
            </div>
          </div>
        </div>
      </section>

      {/* Selected work: one project at a time, filling the section. */}
      <section id="work" aria-labelledby="work-title" aria-roledescription="carousel" className="scroll-mt-16 border-t border-stroke bg-panel">
        <h2 id="work-title" className="sr-only">
          Selected work
        </h2>
        <div className="reveal-once">
          <WorkCarousel slides={WORK} />
        </div>
      </section>

      {/* Expertise: four cards in a row, each with a small looping drawing and the skill's name. Like every
          block of this page, they appear one after the other on first scroll and then stay (RevealOnce). Each card is a
          native <details>: the sentence and the cases are in the HTML and open on click. On
          phones the cards sit in a swipe row (.rail). */}
      <section id="expertise" aria-labelledby="expertise-title" className="scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6 py-14 sm:py-24">
          <h2 id="expertise-title" className="reveal-once text-4xl sm:text-5xl">
            Expertise
          </h2>
          <ul className="rail mt-8 md:mt-12 md:grid md:grid-cols-2 md:gap-8 lg:grid-cols-4 lg:items-start">
            {skills.map((s) => (
              <li key={s.id} id={s.id} className="skill reveal-once">
                <details className="group">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="block aspect-[4/3] border border-stroke bg-panel">
                      <SkillMotif motif={s.motif} />
                    </span>
                    <span className="mt-5 flex items-start justify-between gap-3">
                      <h3 className="text-2xl group-hover:underline group-hover:underline-offset-4">{s.label}</h3>
                      <Chevron />
                    </span>
                  </summary>
                  <p className="mt-2 text-ink-700">{s.text}</p>
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                    {s.cases.map((c) => (
                      <Link key={c.href} href={c.href} className="link">
                        {c.label}
                      </Link>
                    ))}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Portfolio: the eight sections, on navy. */}
      <section id="portfolio" aria-labelledby="portfolio-title" className="theme-dark scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6 py-14 sm:py-24">
          <h2 id="portfolio-title" className="reveal-once text-4xl sm:text-5xl">
            Portfolio
          </h2>
          <ul className="rail mt-9 md:grid md:auto-rows-fr md:gap-5 md:grid-cols-2 lg:grid-cols-4">
            {projects.map((p) => {
              const body = (
                <>
                  <Thumbnail thumb={p.thumb} />
                  <span className="flex flex-1 flex-col gap-1.5 p-5">
                    <h3 className="text-lg">{p.label}</h3>
                    <span className="text-sm text-ink-700">{p.text}</span>
                    <span className="mt-auto pt-2 text-[13px] text-ink-500">{p.count}</span>
                  </span>
                </>
              );
              return (
                <li key={p.href} className="reveal-once">
                  {isEmptySection(p.href) ? (
                    // No content yet: shown as upcoming, not linked to an empty page.
                    <div className="card flex h-full flex-col overflow-hidden border-dashed!">{body}</div>
                  ) : (
                    <Link href={p.href} data-zoom className="card flex h-full flex-col overflow-hidden transition-colors hover:border-brand-700">
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-10 text-sm text-ink-500">
            Last updated <time dateTime={pageUpdated("/")}>{formatDate(pageUpdated("/"))}</time>
          </p>
        </div>
        <PortfolioZoom />
      </section>

      {/* CV, in full (same content as the PDF, from lib/documents.ts), one part at a time in
          native <details> sharing name="cv" (opening one closes the others): work experience,
          education, certifications and languages, skills, interests. All of it is in the HTML.
          From md, CSS lays the summaries out as a row of tabs (.cv-tabs in globals.css); where
          the browser can't, and on phones, they stay an accordion. */}
      <section id="experience" aria-labelledby="experience-title" className="scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6 py-14 sm:py-24">
          <div className="reveal-once flex flex-wrap items-end justify-between gap-6 border-b border-stroke pb-6">
            <div>
              <h2 id="experience-title" className="text-4xl sm:text-5xl">
                CV
              </h2>
              <p className="mt-3 text-lg text-ink-900">{resume.headline}</p>
              <p className="mt-1 text-ink-500">{resume.subline}</p>
            </div>
            <p className="flex flex-wrap gap-3">
              <a href={CV_PDF} target="_blank" rel="noopener" className="btn btn-primary">
                Download the CV (PDF)
              </a>
              <Link href="/recommendation-letters" className="btn btn-secondary">
                Recommendation letters
              </Link>
            </p>
          </div>

          <div className="cv-tabs reveal-once mt-2">
            <span className="cv-tabline" aria-hidden="true" />
            <details name="cv" open className="group border-b border-stroke">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-2xl">Work experience</h3>
                <Chevron />
              </summary>
              <div className="pb-8">
                <div className="rail md:grid md:gap-x-12 md:gap-y-8 md:grid-cols-2">
                  {resume.experience.map((e) => (
                    <CvEntry key={e.org} entry={e} />
                  ))}
                </div>
              </div>
            </details>
            <details name="cv" className="group border-b border-stroke">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-2xl">Education</h3>
                <Chevron />
              </summary>
              <div className="pb-8">
                <div className="grid gap-8 md:grid-cols-2 md:gap-x-12">
                  {resume.education.map((e) => (
                    <CvEntry key={e.org} entry={e} />
                  ))}
                </div>
              </div>
            </details>
            <details name="cv" className="group border-b border-stroke">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-2xl">Certifications and languages</h3>
                <Chevron />
              </summary>
              <div className="pb-8">
                <div className="grid gap-10 md:grid-cols-2 md:gap-x-12">
                  <CvBlock title="Certifications">
                    <ul className="plain-list text-[15px] text-ink-700">
                      {resume.certifications.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </CvBlock>
                  <CvBlock title="Languages">
                    <CvPairs items={resume.languages} />
                  </CvBlock>
                </div>
              </div>
            </details>
            <details name="cv" className="group border-b border-stroke">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-2xl">Skills</h3>
                <Chevron />
              </summary>
              <div className="pb-8">
                <CvPairs items={resume.skills} columns />
              </div>
            </details>
            <details name="cv" className="group border-b border-stroke">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-2xl">Interests and personal projects</h3>
                <Chevron />
              </summary>
              <div className="pb-8">
                <CvPairs items={resume.interests} columns />
              </div>
            </details>
          </div>
        </div>
      </section>

    </main>
  );
}

/** The open/closed marker of a <details> (rotates when open). */
function Chevron() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-1.5 shrink-0 text-brand-700 transition-transform group-open:rotate-180">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
