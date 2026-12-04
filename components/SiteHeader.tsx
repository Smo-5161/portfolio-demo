// Sticky site header: logo, two anchors and the contact button, kept on one line on phones.
import Link from "next/link";

const anchors = [
  { href: "/#profile", label: "Profile" },
  { href: "/#portfolio", label: "Portfolio" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 bg-brand-900/85 backdrop-blur-md text-white">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-brand-100 focus:px-4 focus:py-2 focus:text-ink-900"
      >
        Skip to content
      </a>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" aria-label="Antoine Smolar, home" className="flex shrink-0 items-center gap-2.5 font-extrabold tracking-tight text-white">
          <span
            aria-hidden="true"
            className="relative grid h-8 w-8 place-items-center bg-white text-xs font-bold tracking-wide text-brand-900"
          >
            AS
            <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 bg-accent-500 ring-2 ring-brand-900" />
          </span>
          {/* On narrow phones the monogram alone stands for the name, so the nav keeps one line. */}
          <span className="hidden min-[400px]:inline whitespace-nowrap">Antoine Smolar</span>
        </Link>
        <nav aria-label="Main navigation">
          <ul className="flex items-center gap-0.5 sm:gap-2 text-[15px]">
            {anchors.map((a) => (
              <li key={a.href}>
                <a
                  href={a.href}
                  className="block whitespace-nowrap px-2.5 sm:px-3 py-2.5 text-white/85 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {a.label}
                </a>
              </li>
            ))}
            <li className="ml-1">
              <a href="#contact" className="btn bg-white text-brand-900 hover:bg-brand-50 px-4!">
                Contact
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
