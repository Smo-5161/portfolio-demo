// Recommendation letters as an HTML page: the full text, readable by search engines and AI tools.
// The signed PDF stays the reference version and holds the authors' contact details, which are
// deliberately not repeated here as plain text.
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { formatDate, pageUpdated } from "@/lib/site";
import { LETTERS_PDF, letters } from "@/lib/documents";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

export const metadata = pageMetadata("/recommendation-letters");

export default function LettersPage() {
  const updated = pageUpdated("/recommendation-letters");
  return (
    <main>
      <JsonLd data={breadcrumbJsonLd("/recommendation-letters", "Recommendation letters")} />

      <div className="page-band">
        <div className="max-w-4xl mx-auto px-6 py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-500 mb-4">
            <Link href="/" className="link">
              Home
            </Link>{" "}
            <span aria-hidden="true">›</span> Recommendation letters
          </nav>
          <h1 className="text-4xl sm:text-6xl mb-4">Recommendation letters</h1>
          <p className="text-ink-700 max-w-2xl">
            The full text of the {letters.length} letters I received from employers and professors. The
            signed versions, with each author&apos;s contact details for verification, are in the{" "}
            <a href={LETTERS_PDF} className="link" target="_blank" rel="noopener">
              PDF
            </a>
            . The letters from Steven Brieger, Ekaterina Salnikova and Elena Bocchi were written for potential Master&apos;s applications: this portfolio
            serves both employers and Master&apos;s admissions.
          </p>
          <p className="text-sm text-ink-500 mt-3">
            Last updated <time dateTime={updated}>{formatDate(updated)}</time>
          </p>
          <nav aria-label="Letters" className="mt-5 flex flex-wrap gap-2">
            {letters.map((l, i) => (
              <a key={l.id} href={`#${l.id}`} className="chip">
                {i + 1}. {l.org === "NEOMA Business School" ? l.author : l.org}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        {letters.map((l, i) => (
          <article key={l.id} id={l.id} className="card overflow-hidden scroll-mt-20">
            <header className="px-6 py-4 bg-brand-50">
              <h2 className="text-lg">
                {i + 1}. {l.author}, {l.role}, {l.org}
              </h2>
              <p className="text-sm text-ink-700 mt-1">
                {l.date} · {l.context}
              </p>
              {l.note && <p className="text-xs text-ink-500 mt-1 italic">{l.note}</p>}
            </header>
            <div className="px-6 py-5 space-y-3 text-ink-700 leading-relaxed">
              {l.paragraphs.map((p, j) => (
                <div key={j}>
                  <p>{p}</p>
                  {l.list && l.list.after === j && (
                    <ul className="plain-list mt-2">
                      {l.list.items.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <p className="text-ink-900">
                <strong className="font-bold">{l.author}</strong>
                <br />
                {l.role}, {l.org}
              </p>
              <p className="text-xs text-ink-500">
                <a href={`${LETTERS_PDF}#page=${l.page}`} className="link" target="_blank" rel="noopener">
                  Signed version (PDF, page {l.page})
                </a>
              </p>
            </div>
          </article>
        ))}

        <p className="text-center">
          <a href={LETTERS_PDF} className="btn btn-primary" download>
            Download the original PDF
          </a>
        </p>

        <p className="text-sm text-ink-500">
          See also:{" "}
          <Link href="/resume" className="link">
            my CV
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
