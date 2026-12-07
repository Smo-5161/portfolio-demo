"use client";
// Recommendation letters on the home page: one line per letter; a click opens the letter full
// screen in the page (native <dialog>: Escape closes, focus stays inside, the page behind is
// inert). The letter text is only put in the page when opened, so nothing sits hidden in the
// HTML; the full text is indexed on /recommendation-letters.
import { useEffect, useRef, useState } from "react";
import type { Letter } from "@/lib/documents";

export default function LetterReader({ letters, pdf }: { letters: Letter[]; pdf: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const l = open !== null ? letters[open] : null;
  return (
    <>
      <ul className="plain-list">
        {letters.map((x, i) => (
          <li key={x.id}>
            <button type="button" onClick={() => setOpen(i)} className="text-left w-full group">
              <span className="block font-bold group-hover:text-brand-700 group-hover:underline">
                {x.author}, {x.role}, {x.org}
              </span>
              <span className="block text-sm text-ink-500">{x.context}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        aria-labelledby="letter-title"
        className="letter-dialog theme-light"
      >
        {l && open !== null && (
          <div className="max-w-3xl mx-auto px-6 py-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-10">
              <p className="text-sm text-ink-500">
                Letter {open + 1} of {letters.length}
              </p>
              <div className="flex gap-2">
                <button type="button" className="btn btn-secondary disabled:opacity-40" disabled={open === 0} onClick={() => setOpen(open - 1)}>
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary disabled:opacity-40"
                  disabled={open === letters.length - 1}
                  onClick={() => setOpen(open + 1)}
                >
                  Next
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setOpen(null)}>
                  Close
                </button>
              </div>
            </div>
            <h2 id="letter-title" className="text-3xl sm:text-4xl mb-2">
              {l.author}
            </h2>
            <p className="text-lg text-ink-700">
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
          </div>
        )}
      </dialog>
    </>
  );
}
