"use client";
// A project that is not public yet: a black brushed-metal panel. Under the pointer the metal
// catches the light and a word written in glass comes out of it. On touch screens and with
// reduced motion the word stays faintly visible, so nobody misses it.
import { useRef, type PointerEvent } from "react";

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export default function MetalTeaser({ mark }: { mark: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    const el = ref.current;
    if (!el || !window.matchMedia(QUERY).matches) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.classList.add("is-on");
  };
  return (
    <div
      ref={ref}
      role="img"
      aria-label={`${mark}, coming soon`}
      className="metal"
      onPointerMove={move}
      onPointerLeave={() => ref.current?.classList.remove("is-on")}
    >
      <span className="metal-word" aria-hidden="true">
        {mark}
      </span>
      <span className="metal-shine" aria-hidden="true" />
      <span className="metal-label" aria-hidden="true">
        Coming soon
      </span>
    </div>
  );
}
