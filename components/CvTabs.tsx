"use client";
// Home CV: one part at a time, in tabs (WAI-ARIA tabs pattern: arrow keys, Home and End move
// between tabs). Every panel is rendered on the server, so the whole CV is in the HTML; the
// panels not chosen carry the hidden attribute and open in one click.
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type CvTab = { id: string; label: string; content: ReactNode };

export default function CvTabs({ tabs }: { tabs: CvTab[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const k = next > last ? 0 : next < 0 ? last : next;
    setActive(k);
    buttons.current[k]?.focus();
  };

  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Parts of the CV" onKeyDown={onKey} className="rail-tabs flex gap-x-8 overflow-x-auto border-b border-stroke">
        {tabs.map((t, k) => (
          <button
            key={t.id}
            ref={(el) => {
              buttons.current[k] = el;
            }}
            id={`cv-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={k === active}
            aria-controls={`cv-panel-${t.id}`}
            tabIndex={k === active ? 0 : -1}
            onClick={() => setActive(k)}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-3 font-semibold transition-colors ${
              k === active ? "border-brand-700 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, k) => (
        <div key={t.id} id={`cv-panel-${t.id}`} role="tabpanel" aria-labelledby={`cv-tab-${t.id}`} hidden={k !== active} tabIndex={0} className="pt-8 outline-none">
          {t.content}
        </div>
      ))}
    </div>
  );
}
