// One project: a panel with an image beside the summary (title, description, links); the full case
// is folded in a native <details>, so the text stays in the server HTML for Google and LLMs.
import Image from "next/image";
import { formatPeriod } from "@/lib/site";
import { projectCover } from "@/lib/portfolio-data";
import type { Project } from "@/lib/types";
import SlideTranscript from "./SlideTranscript";
import SlideViewer from "./SlideViewer";
import MetalTeaser from "./MetalTeaser";

const panels = ["bg-brand-50", "bg-accent-50"];

export default function ProjectCard({
  project: p,
  flip = false,
  first = false,
}: {
  project: Project;
  flip?: boolean;
  /** First project on the page: its image is usually the largest content in view, so it loads first. */
  first?: boolean;
}) {
  // A link to a page of this site (e.g. /experience) opens in place, without the ↗.
  const internal = p.url?.startsWith("/");
  const host = p.url && !internal ? new URL(p.url).host.replace(/^www\./, "") : null;
  const cover = projectCover(p);
  const [type, ...topics] = p.scope ?? [];
  const hasCase = !!(p.context || p.work || p.design || p.seoScores || p.gallery || p.slides || p.note);

  return (
    <article id={p.id} data-project-id={p.id} className="card theme-light p-3 sm:p-4 scroll-mt-20">
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div
          className={`grid min-h-64 place-items-center p-6 sm:p-8 ${panels[flip ? 1 : 0]} ${flip ? "lg:order-2" : ""}`}
        >
          {p.teaser ? (
            <MetalTeaser mark={p.teaser.mark} />
          ) : cover ? (
            <a
              href={cover.src}
              target="_blank"
              rel="noopener"
              className="relative block aspect-[16/10] w-full overflow-hidden bg-paper shadow-(--shadow-elev-2)"
            >
              <Image src={cover.src} alt={cover.alt} fill priority={first} fetchPriority={first ? "high" : undefined} sizes="(min-width: 1024px) 500px, 90vw" className="object-cover object-top" />
            </a>
          ) : (
            // No image for this project (the note says why): the note takes its place.
            <p className="max-w-sm bg-panel p-5 text-sm leading-relaxed text-ink-700 shadow-(--shadow-elev-2)">
              {p.note ?? "No screenshots for this project."}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-center gap-4 px-2 py-2 sm:px-3">
          {(p.period || p.duration || type) && (
            <p className="text-sm font-bold text-brand-700">
              {p.period && (
                // <time> takes one date, not a period: the machine-readable date is the start.
                <time dateTime={p.period.start}>{formatPeriod(p.period)}</time>
              )}
              {p.duration && ` (${p.duration})`}
              {(p.period || p.duration) && type && " · "}
              {type}
            </p>
          )}
          <h2 className="text-3xl sm:text-4xl">{p.name}</h2>
          {p.description && <p className="text-lg leading-relaxed text-ink-700">{p.description}</p>}
          {(topics.length > 0 || p.stack) && (
            <p className="text-sm text-ink-500">
              {[...topics, ...(p.stack ?? [])].join(", ")}
            </p>
          )}
          {(p.url || p.links) && (
            <div className="flex flex-wrap gap-2.5">
              {p.url && (
                <a href={p.url} className="btn btn-primary" {...(!internal && { target: "_blank", rel: "noopener" })}>
                  {p.urlLabel ?? `Visit ${host}`} {!internal && <span aria-hidden="true">↗</span>}
                </a>
              )}
              {p.links?.map((l) => (
                <a key={l.url} href={l.url} className="btn btn-secondary" target="_blank" rel="noopener">
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Nothing to unfold for a project that is not public yet. */}
      {hasCase && (
      <details className="group/details mx-2 mt-5 border-t border-stroke sm:mx-3" data-track="project-details">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 font-bold text-brand-700 [&::-webkit-details-marker]:hidden">
          <span>
            Read the full case<span className="sr-only">: {p.name}</span>
          </span>
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center border border-stroke bg-panel transition-transform group-open/details:rotate-180"
          >
            ↓
          </span>
        </summary>
        <div className="space-y-10 pb-4 pt-2">
          {p.context && (
            <section aria-labelledby={`${p.id}-context`}>
              <h3 id={`${p.id}-context`} className="text-xl mb-3">
                Context
              </h3>
              <div className="space-y-3 text-ink-700 leading-relaxed max-w-3xl">
                {p.context.map((c, i) => (
                  <p key={i}>{c}</p>
                ))}
              </div>
            </section>
          )}

          {p.gallery && (
            <section aria-labelledby={`${p.id}-gallery`}>
              <h3 id={`${p.id}-gallery`} className="text-xl mb-3">
                {p.gallery.title}
              </h3>
              <ul className={`grid gap-4 ${p.gallery.items.length === 1 ? "max-w-md" : "items-start sm:grid-cols-2 lg:grid-cols-3"}`}>
                {p.gallery.items.map((g) => (
                  <li key={g.alt}>
                    <figure>
                      {g.src ? (
                        <a href={g.src} target="_blank" rel="noopener" className="block overflow-hidden border border-stroke">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={g.src} alt={g.alt} width={g.width} height={g.height} loading="lazy" className="h-auto w-full" />
                        </a>
                      ) : (
                        <div className="grid aspect-[4/3] place-items-center border border-dashed border-ink-300 bg-brand-50 text-sm text-ink-500">
                          Image coming soon
                        </div>
                      )}
                      {g.caption && <figcaption className="mt-2 text-sm text-ink-500">{g.caption}</figcaption>}
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.slides && (
            <section aria-labelledby={`${p.id}-slides`}>
              <h3 id={`${p.id}-slides`} className="text-xl mb-3">
                {p.slides.title}
              </h3>
              <SlideViewer
                title={`${p.name}: ${p.slides.title}`}
                slides={p.slides.images}
                labels={p.slides.transcript?.map((t) => t.title)}
                pdf={p.slides.pdf}
              />
              {p.slides.transcript && <SlideTranscript id={p.id} slides={p.slides.transcript} />}
            </section>
          )}

          {p.work && (
            <section aria-labelledby={`${p.id}-work`}>
              <h3 id={`${p.id}-work`} className="text-xl mb-4">
                What I did
              </h3>
              <ul className="grid gap-3 md:grid-cols-2">
                {p.work.map((w) => (
                  <li key={w.title} className="bg-surface p-5">
                    <h4 className="text-base mb-1.5">{w.title}</h4>
                    {w.text && <p className="text-sm text-ink-700 leading-relaxed">{w.text}</p>}
                    {w.points && (
                      <ul className="plain-list mt-2 text-sm text-ink-700 leading-relaxed">
                        {w.points.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.seoScores && (
            <section aria-labelledby={`${p.id}-seo`}>
              <h3 id={`${p.id}-seo`} className="text-xl mb-3">
                SEO scores
              </h3>
              {p.seoScores.length === 0 ? (
                <p className="border border-dashed border-ink-300 bg-brand-50 p-6 text-center text-ink-500">
                  SEO score screenshots coming soon.
                </p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {p.seoScores.map((s) => (
                    <li key={s.label} className="bg-surface p-4">
                      <p className="font-bold">{s.label}</p>
                      {(s.before || s.after) && (
                        <p className="text-sm text-ink-700">
                          {s.before && <>Before: {s.before} </>}
                          {s.after && <>After: {s.after}</>}
                        </p>
                      )}
                      {s.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.image} alt={`Screenshot: ${s.label}`} className="mt-3 border border-stroke" />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {p.design && (
            <section aria-labelledby={`${p.id}-design`}>
              <h3 id={`${p.id}-design`} className="text-xl mb-2">
                Visual identity
              </h3>
              <p className="text-sm text-ink-700 leading-relaxed mb-4 max-w-3xl">{p.design.summary}</p>
              <ul className="flex flex-wrap gap-3">
                {p.design.palette.map((c) => (
                  <li key={c.hex} className="flex items-center gap-2 text-xs">
                    <span
                      aria-hidden="true"
                      className="block w-6 h-6 border border-stroke"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>
                      <strong>{c.name}</strong> <code className="text-ink-500">{c.hex}</code>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.note && cover && <p className="text-xs text-ink-500 italic">{p.note}</p>}
        </div>
      </details>
      )}
    </article>
  );
}
