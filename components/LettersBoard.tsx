"use client";
// Recommendation letters as a grid of cards, like the portfolio. A click (or the letter's #id in
// the URL) shows the letter in front of the rest, with arrows to the previous and next letter
// (native <dialog>: Escape closes, focus stays inside). Every letter's full text is rendered on
// the server, one <dialog> per letter, so it is in the HTML for robots that do not run
// JavaScript; the click only opens it. The disclosure of a link between an author and me is
// shown on the card and above the letter.
import { useEffect, useRef, useState } from "react";
import type { Letter } from "@/lib/documents";

const EDGES = ["#5f8f8a", "#9a8a6a", "#6b7ea3", "#9a7480", "#7f8f62", "#8a7a9e"];

export default function LettersBoard({ letters, pdf }: { letters: Letter[]; pdf: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialogs = useRef<(HTMLDialogElement | null)[]>([]);

  // Open the letter named in the URL (#helmo, #sirtom…), e.g. from a project page.
  useEffect(() => {
    const i = letters.findIndex((l) => `#${l.id}` === window.location.hash);
    if (i >= 0) setOpen(i);
  }, [letters]);

  useEffect(() => {
    dialogs.current.forEach((d, i) => {
      if (!d) return;
      if (i === open) {
        if (!d.open) d.showModal();
        d.scrollTop = 0;
      } else if (d.open) d.close();
    });
    if (open !== null) history.replaceState(null, "", `#${letters[open].id}`);
  }, [open, letters]);

  const close = () => {
    setOpen(null);
    history.replaceState(null, "", window.location.pathname);
  };

  return (
    <>
      <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {letters.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-haspopup="dialog"
              className="card edge card-interactive flex h-full w-full flex-col p-5 text-left"
              style={{ "--edge": EDGES[i % EDGES.length] } as React.CSSProperties}
            >
              <span className="text-sm text-ink-500">{x.date}</span>
              <span className="mt-2 block text-lg font-bold leading-snug">{x.author}</span>
              <span className="block text-sm text-ink-700">
                {x.role}, {x.org}
              </span>
              <span className="mt-3 block text-sm text-ink-700">{x.context}</span>
              {x.disclosure && <span className="mt-3 block text-xs font-bold text-ink-900">Family link disclosed</span>}
              <span className="link mt-auto pt-4 font-bold">Read the letter</span>
            </button>
          </li>
        ))}
      </ul>

      {letters.map((l, i) => (
        <dialog
          key={l.id}
          id={l.id}
          ref={(el) => {
            dialogs.current[i] = el;
          }}
          onClose={() => setOpen((o) => (o === i ? null : o))}
          aria-labelledby={`${l.id}-title`}
          className="letter-dialog"
        >
          <article className="max-w-3xl mx-auto px-6 py-10">
            <div className="flex items-center justify-between gap-3 mb-8">
              <p className="text-sm text-ink-500">
                Letter {i + 1} of {letters.length}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous letter"
                  className="btn btn-secondary px-3! disabled:opacity-40"
                  disabled={i === 0}
                  onClick={() => setOpen(i - 1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Next letter"
                  className="btn btn-secondary px-3! disabled:opacity-40"
                  disabled={i === letters.length - 1}
                  onClick={() => setOpen(i + 1)}
                >
                  →
                </button>
                <button type="button" className="btn btn-primary" onClick={close}>
                  Close
                </button>
              </div>
            </div>
            {l.disclosure && <p className="mb-6 border-l-2 border-brand-700 pl-4 text-ink-900">{l.disclosure}</p>}
            <h2 id={`${l.id}-title`} className="text-3xl sm:text-4xl">
              {l.author}
            </h2>
            <p className="text-lg text-ink-700 mt-1">
              {l.role}, {l.org}
            </p>
            <p className="text-sm text-ink-500 mt-1">
              {l.date} · {l.context}
            </p>
            {l.note && <p className="text-sm text-ink-500 mt-2 italic">{l.note}</p>}
            <div className="mt-8 space-y-4 text-lg leading-relaxed text-ink-700">
              {l.paragraphs.map((p, j) => (
                <div key={j}>
                  <p>{p}</p>
                  {l.list && l.list.after === j && (
                    <ul className="plain-list mt-2">
                      {l.list.items.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <p className="text-ink-900">
                <strong>{l.author}</strong>
                <br />
                {l.role}, {l.org}
              </p>
            </div>
            <p className="text-sm text-ink-500 mt-8">
              Signed version, with the author&apos;s contact details:{" "}
              <a href={`${pdf}#page=${l.page}`} className="link" target="_blank" rel="noopener">
                PDF, page {l.page}
              </a>
            </p>
          </article>
        </dialog>
      ))}
    </>
  );
}
