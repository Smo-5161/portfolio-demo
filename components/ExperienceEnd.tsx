"use client";

// Closing screen of the city walk, in place of the site footer: black, the contact details,
// and a name in very large type that stays out of focus except where the pointer passes,
// under a soft halo that follows it.
import { useRef } from "react";
import { contact } from "@/lib/site";
import CookieSettingsButton from "./CookieSettingsButton";

const links = [
  { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
  { label: "Phone", value: contact.phoneDisplay, href: `tel:${contact.phoneIntl}` },
  { label: "LinkedIn", value: "linkedin.com/in/antoine-smolar", href: contact.linkedin, external: true },
];

export default function ExperienceEnd() {
  const ref = useRef<HTMLElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.classList.add("has-pointer");
  };

  return (
    <section ref={ref} className="exp-end" aria-labelledby="end-title" onPointerMove={move} onPointerLeave={() => ref.current?.classList.remove("has-pointer")}>
      <div className="exp-end-name" aria-hidden="true">
        <span className="exp-end-blur">{contact.name}</span>
        <span className="exp-end-sharp">{contact.name}</span>
      </div>
      <div className="exp-end-halo" aria-hidden="true" />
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
