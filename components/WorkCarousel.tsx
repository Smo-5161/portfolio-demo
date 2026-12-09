"use client";
// Home, selected work: one project at a time, filling the section (screenshot on the left,
// details on the right), with previous/next buttons, the arrow keys and a swipe on touch
// screens. Every slide is in the server HTML; the hidden ones are inert, so the keyboard and
// screen readers only meet the project on screen.
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";

export type WorkSlide = {
  id: string;
  name: string;
  meta: string;
  text: string;
  href: string;
  cta: string;
  image: StaticImageData;
  alt: string;
};

export default function WorkCarousel({ slides }: { slides: WorkSlide[] }) {
  const [i, setI] = useState(0);
  const start = useRef<number | null>(null);
  const n = slides.length;
  const go = (k: number) => setI(Math.max(0, Math.min(n - 1, k)));

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(i - 1);
        if (e.key === "ArrowRight") go(i + 1);
      }}
      onPointerDown={(e) => { if (e.pointerType !== "mouse") start.current = e.clientX; }}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="overflow-hidden">
        <div className="work-track" style={{ transform: `translateX(${-i * 100}%)` }}>
          {slides.map((s, k) => (
            <article
              key={s.id}
              id={`work-${s.id}`}
              data-project-id={s.id}
              aria-roledescription="slide"
              aria-label={`${k + 1} of ${n}: ${s.name}`}
              inert={k !== i}
              className="grid w-full shrink-0 lg:grid-cols-[7fr_5fr] lg:min-h-[40rem]"
            >
              <div className="relative aspect-[16/10] lg:aspect-auto">
                <Image
                  src={s.image}
                  alt={s.alt}
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="flex flex-col justify-center px-6 pt-10 pb-28 sm:px-12 lg:px-16">
                <p className="eyebrow">Selected work</p>
                <h3 className="mt-3 text-4xl sm:text-5xl">{s.name}</h3>
                <p className="mt-2 text-sm text-ink-500">{s.meta}</p>
                <p className="mt-5 max-w-md text-lg text-ink-700">{s.text}</p>
                <a href={s.href} className="btn btn-primary mt-7 self-start">
                  {s.cta}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="absolute right-6 bottom-8 flex items-center gap-3 sm:right-12 lg:right-16">
        <p className="min-w-14 text-sm text-ink-500" aria-live="polite">
          {i + 1} of {n}
        </p>
        <button type="button" className="grid size-12 place-items-center border border-stroke bg-surface text-ink-900 transition-colors hover:border-brand-700 disabled:opacity-35" aria-label="Previous project" onClick={() => go(i - 1)} disabled={i === 0}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <button type="button" className="grid size-12 place-items-center border border-stroke bg-surface text-ink-900 transition-colors hover:border-brand-700 disabled:opacity-35" aria-label="Next project" onClick={() => go(i + 1)} disabled={i === n - 1}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}
