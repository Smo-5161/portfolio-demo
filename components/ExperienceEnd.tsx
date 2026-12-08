// Closing screen of the city walk, in place of the site footer: the contact details, shown over
// the dark Earth once the camera has pulled back into space (CityExperience).
import { contact } from "@/lib/site";
import CookieSettingsButton from "./CookieSettingsButton";

const links = [
  { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
  { label: "Phone", value: contact.phoneDisplay, href: `tel:${contact.phoneIntl}` },
  { label: "LinkedIn", value: "linkedin.com/in/antoine-smolar", href: contact.linkedin, external: true },
];

export default function ExperienceEnd({ on }: { on: boolean }) {
  return (
    <section className={`exp-end ${on ? "is-on" : ""}`} aria-labelledby="end-title" data-ui={on ? "" : undefined}>
      <div className="exp-end-body">
        <p className="exp-eyebrow">End of the walk</p>
        <h2 id="end-title" className="exp-h2 max-w-[18ch]">Let&apos;s talk about a Digital Project Manager role.</h2>
        <address className="not-italic mt-10">
          <ul className="exp-end-links">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} {...(l.external && { target: "_blank", rel: "noopener me" })}>
                  <span className="exp-eyebrow">{l.label}</span>
                  <span className="block text-lg font-bold break-all">{l.value}</span>
                </a>
              </li>
            ))}
          </ul>
        </address>
        <p className="exp-end-foot">
          <a href="/">Classic portfolio</a>
          <a href="/architecture-lab">How it&apos;s built</a>
          <a href="/faq">FAQ</a>
          <CookieSettingsButton />
          <span>
            © {new Date().getFullYear()} {contact.name}
          </span>
        </p>
      </div>
    </section>
  );
}
