// Sticky site header: name, the home sections, and the CV. On phones only the name, Contact
// and the CV stay, on one line.
import Link from "next/link";
import { CV_PDF } from "@/lib/documents";

const anchors = [
  { href: "/#work", label: "Work" },
  { href: "/#expertise", label: "Expertise" },
  { href: "/#portfolio", label: "Portfolio" },
  { href: "/#experience", label: "Experience" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-stroke bg-surface/95 text-ink-900 backdrop-blur-sm transition-[background-color,border-color,transform] duration-300">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-brand-50 focus:px-4 focus:py-2 focus:text-ink-900"
      >
        Skip to content
      </a>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" aria-label="Antoine Smolar, home" className="whitespace-nowrap font-display text-lg font-semibold text-ink-900">
          Antoine Smolar
        </Link>
        <nav aria-label="Main navigation">
          <ul className="flex items-center gap-1 text-[15px] font-medium">
            {anchors.map((a) => (
              <li key={a.href} className="hidden lg:block">
                <a href={a.href} className="block whitespace-nowrap px-3 py-2.5 text-ink-700 transition-colors hover:text-ink-900">
                  {a.label}
                </a>
              </li>
            ))}
            <li>
              <a href="#contact" className="block whitespace-nowrap px-3 py-2.5 text-ink-700 transition-colors hover:text-ink-900">
                Contact
              </a>
            </li>
            <li className="ml-1">
              <a href={CV_PDF} target="_blank" rel="noopener" className="btn btn-secondary px-4!">
                CV (PDF)
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
