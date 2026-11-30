// CV as an HTML page: the same content as the PDF, readable by search engines and AI tools.
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { contact, formatDate, pageUpdated } from "@/lib/site";
import { CV_PDF, resume } from "@/lib/documents";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

export const metadata = pageMetadata("/resume");

function Entries({ items }: { items: typeof resume.experience }) {
  return (
    <div className="space-y-6">
      {items.map((e) => (
        <article key={e.org + e.title}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="text-base font-semibold">
              {e.title} · {e.org}
            </h3>
            <p className="text-sm text-ink-500">{e.period}</p>
          </div>
          {e.place && <p className="text-sm italic text-ink-500">{e.place}</p>}
          <ul className="mt-2 list-disc pl-5 space-y-1 text-ink-700">
            {e.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

function Pairs({ items }: { items: [string, string][] }) {
  return (
    <ul className="space-y-1.5 text-ink-700">
      {items.map(([k, v]) => (
        <li key={k}>
          <strong className="font-medium text-ink-900">{k}:</strong> {v}
        </li>
      ))}
    </ul>
  );
}

export default function ResumePage() {
  const updated = pageUpdated("/resume");
  return (
    <main>
      <JsonLd data={breadcrumbJsonLd("/resume", "CV")} />

      <div className="hero-gradient border-b border-stroke">
        <div className="max-w-4xl mx-auto px-6 py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-500 mb-4">
            <Link href="/" className="link">
              Home
            </Link>{" "}
            <span aria-hidden="true">›</span> CV
          </nav>
          <h1 className="text-4xl mb-2">{contact.name}</h1>
          <p className="text-xl text-ink-900">{resume.headline}</p>
          <p className="text-ink-700 mt-1">{resume.subline}</p>
          <p className="text-sm text-ink-700 mt-4">
            {resume.location} ·{" "}
            <a href={`tel:${contact.phoneIntl}`} className="link">
              {contact.phoneDisplay}
            </a>{" "}
            ·{" "}
            <a href={`mailto:${contact.email}`} className="link">
              {contact.email}
            </a>{" "}
            ·{" "}
            <a href={contact.linkedin} className="link" target="_blank" rel="noopener me">
              LinkedIn
            </a>
          </p>
          <p className="text-sm text-ink-500 mt-4">
            The text of my CV as a web page. Last updated <time dateTime={updated}>{formatDate(updated)}</time>{" "}
            ·{" "}
            <a href={CV_PDF} className="link" download>
              Download the PDF
            </a>
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">
        <section aria-labelledby="education">
          <h2 id="education" className="text-2xl mb-4">Education</h2>
          <Entries items={resume.education} />
        </section>

        <section aria-labelledby="experience">
          <h2 id="experience" className="text-2xl mb-4">Work experience</h2>
          <Entries items={resume.experience} />
        </section>

        <section aria-labelledby="certifications">
          <h2 id="certifications" className="text-2xl mb-4">Certifications</h2>
          <ul className="list-disc pl-5 space-y-1 text-ink-700">
            {resume.certifications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="skills">
          <h2 id="skills" className="text-2xl mb-4">Skills</h2>
          <Pairs items={resume.skills} />
        </section>

        <section aria-labelledby="languages">
          <h2 id="languages" className="text-2xl mb-4">Languages</h2>
          <Pairs items={resume.languages} />
        </section>

        <section aria-labelledby="interests">
          <h2 id="interests" className="text-2xl mb-4">Interests & personal projects</h2>
          <Pairs items={resume.interests} />
        </section>

        <p className="text-sm text-ink-500">
          See also:{" "}
          <Link href="/recommendation-letters" className="link">
            my recommendation letters
          </Link>{" "}
          ·{" "}
          <Link href="/#portfolio" className="link">
            the portfolio
          </Link>
        </p>
      </div>
    </main>
  );
}
