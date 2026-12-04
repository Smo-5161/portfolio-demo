// A portfolio section page: gradient header (title, date, links to each project), one panel per
// project, JSON-LD and links to the other sections.
import Link from "next/link";
import EmptyState from "./EmptyState";
import ProjectCard from "./ProjectCard";
import type { Project } from "@/lib/types";
import { publishedRoutes } from "@/lib/portfolio-data";
import { formatDate, pageUpdated } from "@/lib/site";
import { JsonLd, breadcrumbJsonLd, projectListJsonLd } from "@/lib/jsonld";

type Props = {
  path: string;
  title: string;
  items: Project[];
  emptyMessage: string;
};

const tones = ["bg-brand-50", "bg-accent-50"];

/** Short name for the jump links: the part before the colon ("SIRTOM: Factorial…" → "SIRTOM"). */
const shortName = (name: string) => name.split(":")[0];

export default function ProjectSection({ path, title, items, emptyMessage }: Props) {
  // Internal linking: every project page links to the other sections of the portfolio.
  const others = publishedRoutes.filter((r) => r.portfolio && r.path !== path);

  return (
    <main>
      <JsonLd data={breadcrumbJsonLd(path, title)} />
      <div className="hero-gradient">
        <div className="max-w-6xl mx-auto px-6 pt-12 pb-11">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-700 mb-4">
            <Link href="/" className="link">
              Home
            </Link>{" "}
            <span aria-hidden="true">›</span>{" "}
            <Link href="/#portfolio" className="link">
              Portfolio
            </Link>{" "}
            <span aria-hidden="true">›</span> {title}
          </nav>
          <h1 className="text-4xl sm:text-6xl">{title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <p className="mr-2 text-ink-700">
              {items.length} {items.length === 1 ? "project" : "projects"} · updated{" "}
              <time dateTime={pageUpdated(path)}>{formatDate(pageUpdated(path))}</time>
            </p>
            {items.length > 1 && (
              <nav aria-label="Projects on this page">
                <ul className="flex flex-wrap gap-2">
                  {items.map((p) => (
                    <li key={p.id}>
                      <a href={`#${p.id}`} className="btn min-h-9! bg-white/80 px-3.5! text-sm hover:bg-white">
                        {shortName(p.name)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-12">
        {items.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          <>
            <JsonLd data={projectListJsonLd(title, items)} />
            <div className="space-y-8">
              {items.map((p, i) => (
                <ProjectCard key={p.id} project={p} flip={i % 2 === 1} first={i === 0} />
              ))}
            </div>
          </>
        )}

        <nav aria-labelledby="other-projects" className="mt-16">
          <h2 id="other-projects" className="text-2xl mb-4">
            More from the portfolio
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {others.map((r, i) => (
              <li key={r.path}>
                <Link href={r.path} className={`btn text-ink-900 hover:shadow-(--shadow-elev-1) ${tones[i % tones.length]}`}>
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
