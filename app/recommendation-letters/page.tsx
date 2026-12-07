// Recommendation letters: one card per letter (author, context); each opens in front of the page.
// The signed PDF stays the reference version and holds the authors' contact details, which are
// deliberately not repeated here as plain text.
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { formatDate, pageUpdated } from "@/lib/site";
import { LETTERS_PDF, letters } from "@/lib/documents";
import { JsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import LettersBoard from "@/components/LettersBoard";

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
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12 space-y-10">
        <LettersBoard letters={letters} pdf={LETTERS_PDF} />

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
