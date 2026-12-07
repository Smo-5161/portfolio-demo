"use client";
// Home skills: on desktop, pins the skills block and slides the row of skill cards from right to
// left as the page scrolls down. The section gets the extra height the slide needs, so the page
// keeps its native scrolling. Only with JS, a wide screen and motion allowed; otherwise the row
// stays as it is in the HTML and scrolls sideways by touch or trackpad.
import { useEffect } from "react";

export default function SkillsSlide() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hs");
    const track = root?.querySelector<HTMLElement>(".hs-track");
    if (!root || !track) return;
    const box = root, row = track;
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let distance = 0, raf = 0;

    const progress = () => {
      const r = box.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      return run > 0 ? Math.max(0, Math.min(1, -r.top / run)) : 0;
    };
    const place = () => {
      raf = 0;
      row.style.transform = `translate3d(${-progress() * distance}px, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const measure = () => {
      box.style.height = "";
      row.style.transform = "";
      // Slide until the last card ends where the first one started (same margin on both sides).
      const last = row.lastElementChild?.getBoundingClientRect();
      const margin = parseFloat(getComputedStyle(row).paddingLeft);
      distance = last ? Math.max(0, last.right - row.getBoundingClientRect().left - (row.clientWidth - margin)) : 0;
      box.style.height = `${window.innerHeight + distance}px`;
      place();
    };
    // Keyboard: a link that gets focus in a card off screen brings its card into view.
    const onFocus = (e: FocusEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".hs-card");
      if (!card || !distance) return;
      const x = Math.min(distance, Math.max(0, card.offsetLeft - row.offsetLeft - 24));
      const top = box.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + x, behavior: "instant" });
    };

    const apply = () => {
      const on = wide.matches;
      box.classList.toggle("hs-ready", on);
      if (on) {
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
        box.addEventListener("focusin", onFocus);
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", measure);
        box.removeEventListener("focusin", onFocus);
        box.style.height = "";
        row.style.transform = "";
      }
    };
    apply();
    wide.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      box.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
