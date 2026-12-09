"use client";
// A decorative layer that bends in a soft circle around the pointer (home hero, footer).
// The layer is shown as is; once the pointer moves over the parent section, a warped copy is
// added and shown through a round mask that follows it, while the sharp layer gets the
// opposite mask. Only with a fine pointer and motion allowed; the warped copy never exists in
// the server HTML, so the decoration is in the page once.
import { useEffect, useRef, useState, type ReactNode } from "react";

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export default function Lens({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const lens = ref.current, host = lens?.parentElement;
    if (!lens || !host || !window.matchMedia(QUERY).matches) return;
    let raf = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      lens.style.setProperty("--mx", `${x}px`);
      lens.style.setProperty("--my", `${y}px`);
    };
    const move = (e: PointerEvent) => {
      const r = lens.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
      setOn(true);
    };
    const leave = () => setOn(false);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className={`lens ${on ? "is-on" : ""}`} aria-hidden="true">
      <div className="lens-layer lens-sharp">{children}</div>
      {on && <div className="lens-layer lens-warp">{children}</div>}
    </div>
  );
}

/** The displacement filter the lens uses; rendered once in the root layout. */
export function LensFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <filter id="lens-warp">
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="56" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
