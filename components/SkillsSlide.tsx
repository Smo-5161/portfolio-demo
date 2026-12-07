"use client";
// Home skills: on desktop, pins the skills block; one card fills the screen and the row slides
// from right to left as the page scrolls, following the scroll exactly (no animation of its own,
// so it stays smooth). One snap point per card lets the browser settle on a card after each
// gesture (html has scroll-snap-type: y proximity). Only with JS, a wide screen and motion
// allowed; otherwise the cards sit in a row that scrolls sideways by touch or trackpad.
import { useEffect } from "react";

export default function SkillsSlide() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hs");
    const track = root?.querySelector<HTMLElement>(".hs-track");
    if (!root || !track) return;
    const box = root, row = track;
    const cards = Array.from(row.querySelectorAll<HTMLElement>(".hs-card"));
    const n = cards.length;
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const marks: HTMLElement[] = [];
    let raf = 0;

    const step = () => window.innerHeight; // scroll length of one card
    const place = () => {
      raf = 0;
      const r = box.getBoundingClientRect();
      const p = Math.max(0, Math.min(n - 1, -r.top / step()));
      row.style.transform = `translate3d(${-p * cards[0].offsetWidth}px, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const measure = () => {
      box.style.height = `${window.innerHeight + (n - 1) * step()}px`;
      marks.forEach((m, i) => { m.style.top = `${i * step()}px`; });
      place();
    };
    // Keyboard: a link that gets focus in another card brings that card into view.
    const onFocus = (e: FocusEvent) => {
      const i = cards.indexOf((e.target as HTMLElement).closest<HTMLElement>(".hs-card") as HTMLElement);
      if (i < 0) return;
      window.scrollTo({ top: box.getBoundingClientRect().top + window.scrollY + i * step(), behavior: "instant" });
    };

    const apply = () => {
      const on = wide.matches;
      box.classList.toggle("hs-ready", on);
      if (on) {
        for (let i = 0; i < n; i++) {
          const m = document.createElement("div");
          m.className = "hs-snap";
          m.setAttribute("aria-hidden", "true");
          box.append(m);
          marks.push(m);
        }
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
        box.addEventListener("focusin", onFocus);
      } else {
        marks.splice(0).forEach((m) => m.remove());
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
      marks.forEach((m) => m.remove());
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
