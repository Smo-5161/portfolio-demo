// Site footer, on navy: the contact details (phone, email, LinkedIn), then the utility links.
// Behind them, the name very large and faint, bending around the pointer (components/Lens.tsx).
// #contact is the target of every "Get in touch" link.
import { REPO_URL, contact } from "@/lib/site";
import CookieSettingsButton from "./CookieSettingsButton";
import Lens from "./Lens";

const items = [
  { label: "Phone", value: contact.phoneDisplay, href: `tel:${contact.phoneIntl}` },
  { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
  { label: "LinkedIn", value: "linkedin.com/in/antoine-smolar", href: contact.linkedin, external: true },
];

const utility = "underline underline-offset-2 hover:text-ink-900";

export default function SiteFooter() {
  return (
    <footer className="theme-dark relative overflow-hidden">
      <Lens>
        <svg className="footer-mark" viewBox="0 0 1000 150" aria-hidden="true" focusable="false">
          <text x="0" y="150" fontSize="190" textLength="1000" lengthAdjust="spacingAndGlyphs">
            {contact.name}
          </text>
        </svg>
      </Lens>
      <div className="relative max-w-6xl mx-auto px-6">
        <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16 pt-16 pb-12">
          <h2 id="contact-title" className="text-4xl sm:text-5xl mb-8">
            Contact
          </h2>
          <address className="not-italic">
            <ul className="grid gap-3 sm:grid-cols-3">
              {items.map((i) => (
                <li key={i.label}>
                  <a
                    href={i.href}
                    {...(i.external && { target: "_blank", rel: "noopener me" })}
                    className="block border-t border-stroke py-4 transition-colors hover:text-brand-700"
                  >
                    <span className="block text-sm text-ink-500 mb-1">{i.label}</span>
                    <span className="block font-semibold break-all">{i.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </section>
        <p className="flex flex-wrap gap-x-5 gap-y-2 border-t border-stroke pt-5 pb-28 text-sm text-ink-700">
          <span>
            © {new Date().getFullYear()} {contact.name}
          </span>
          <span>
            Vibe-coded with Claude under my direction.{" "}
            <a href="/architecture-lab" className={utility}>
              How it&apos;s built
            </a>
          </span>
          <a href="/faq" className={utility}>
            FAQ
          </a>
          <a href={REPO_URL} target="_blank" rel="noopener" className={utility}>
            Source code
          </a>
          <CookieSettingsButton />
        </p>
      </div>
    </footer>
  );
}
