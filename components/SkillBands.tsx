"use client";
// Home skills: while the section holds still (sticky, see .skills-stage in globals.css), each
// band slides in, one after the other, as the visitor scrolls: --p goes from 0 (off screen)
// to 1 (in place). Only where the CSS pins the section; elsewhere the bands are just shown.
import { useEffect } from "react";

const PIN = "(min-width: 768px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)";
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export default function SkillBands() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".skills-bands");
    const stage = root?.querySelector<HTMLElement>(".skills-stage");
    if (!root || !stage) return;
    const bands = [...root.querySelectorAll<HTMLElement>(".band")];
    const pin = window.matchMedia(PIN);
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!pin.matches) return bands.forEach((b) => b.style.removeProperty("--p"));
      const r = root.getBoundingClientRect(), run = r.height - stage.offsetHeight;
      const at = Math.max(0, Math.min(1, (stage.getBoundingClientRect().top - r.top) / Math.max(1, run)));
      // Each band takes its own stretch of the scroll; a short hold once all three are in.
      const step = 0.85 / bands.length;
      bands.forEach((b, i) => b.style.setProperty("--p", ease(Math.max(0, Math.min(1, (at - i * step) / step))).toFixed(4)));
    };
    const request = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    pin.addEventListener("change", request);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      pin.removeEventListener("change", request);
    };
  }, []);
  return null;
}
