// Contact block (phone, email, LinkedIn). Rendered once per page; the A/B test only moves it
// visually (CSS order, see globals.css), so every visitor and crawler gets the same HTML.
import { contact } from "@/lib/site";

export default function ContactBlock() {
  const items = [
    { label: "Phone", value: contact.phoneDisplay, href: `tel:${contact.phoneIntl}` },
    { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { label: "LinkedIn", value: "linkedin.com/in/antoine-smolar", href: contact.linkedin, external: true },
  ];

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-16 px-2 sm:px-4 pt-16 pb-2">
      <div data-reveal className="max-w-[86rem] mx-auto rounded-[28px] bg-(image:--gradient-band) px-6 sm:px-14 py-12 sm:py-16">
        <h2 id="contact-title" className="contact-title text-3xl sm:text-4xl mb-8 max-w-[22ch]">
          Let&apos;s talk about a Digital Project Manager role.
        </h2>
        <address className="not-italic">
          <ul className="grid gap-3 sm:grid-cols-3">
            {items.map((i) => (
              <li key={i.label}>
                <a
                  href={i.href}
                  {...(i.external && { target: "_blank", rel: "noopener me" })}
                  className="block rounded-2xl bg-white p-4 transition-shadow hover:shadow-(--shadow-elev-1)"
                >
                  <span className="block text-xs font-bold text-ink-500 mb-1">{i.label}</span>
                  <span className="block font-bold break-all">{i.value}</span>
                </a>
              </li>
            ))}
          </ul>
        </address>
      </div>
    </section>
  );
}
