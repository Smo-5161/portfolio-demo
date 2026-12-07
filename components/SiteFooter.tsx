// Site footer: one light section with the contact details (phone, email, LinkedIn) on
// top and the utility links below. #contact is the target of every "Get in touch" link.
import { REPO_URL, contact } from "@/lib/site";
import CookieSettingsButton from "./CookieSettingsButton";

const items = [
  { label: "Phone", value: contact.phoneDisplay, href: `tel:${contact.phoneIntl}` },
  { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
  { label: "LinkedIn", value: "linkedin.com/in/antoine-smolar", href: contact.linkedin, external: true },
];

const utility = "underline underline-offset-2 hover:text-ink-900";

export default function SiteFooter() {
  return (
    <footer className="theme-light">
      <div className="rule-draw" aria-hidden="true" />
      <div className="max-w-6xl mx-auto px-6">
        <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16 pt-14 pb-10">
          <h2 id="contact-title" className="text-3xl sm:text-4xl mb-8 max-w-[22ch]">
            Let&apos;s talk about a Digital Project Manager role.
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
                    <span className="block text-xs font-bold text-ink-500 mb-1">{i.label}</span>
                    <span className="block font-bold break-all">{i.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </section>
        <p className="flex flex-wrap gap-4 border-t border-ink-900/10 pt-5 pb-10 text-xs text-ink-700">
          <span>
            © {new Date().getFullYear()} {contact.name}
          </span>
          <span>
            Vibe-coded with Claude under my direction ·{" "}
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
