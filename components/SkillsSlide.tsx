"use client";
// Home skills: on desktop, pins the skills block; one card fills the screen and the row slides
// from right to left following the scroll exactly (no animation of its own, so it stays smooth).
// One wheel gesture inside the block moves to the next or previous card: the page scrolls
// smoothly to that card's step. Keyboard, scrollbar and trackpad scrolling stay native.
// Only with JS, a wide screen and motion allowed; otherwise the cards sit in a row that scrolls
// sideways by touch or trackpad.
import { useEffect } from "react";

const LOCK_MS = 700; // one gesture = one card: wheel events during the move are ignored

export default function SkillsSlide() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hs");
    const track = root?.querySelector<HTMLElement>(".hs-track");
    if (!root || !track) return;
    const box = root, row = track;
    const cards = Array.from(row.querySelectorAll<HTMLElement>(".hs-card"));
    const n = cards.length;
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let raf = 0, lockedUntil = 0;

    const step = () => window.innerHeight; // scroll length of one card
    const top = () => box.getBoundingClientRect().top + window.scrollY;
    const raw = () => (window.scrollY - top()) / step();
    const goTo = (i: number) => window.scrollTo({ top: top() + i * step(), behavior: "smooth" });

    const place = () => {
      raf = 0;
      const p = Math.max(0, Math.min(n - 1, raw()));
      row.style.transform = `translate3d(${-p * cards[0].offsetWidth}px, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const onWheel = (e: WheelEvent) => {
      const r = raw();
      if (r < -0.05 || r > n - 1 + 0.05 || Math.abs(e.deltaY) < 4) return; // outside the block
      const dir = e.deltaY > 0 ? 1 : -1;
      const from = Math.round(r);
      const to = from + dir;
      if (to < 0 || to > n - 1) return; // first or last card: the page scrolls on
      e.preventDefault();
      if (performance.now() < lockedUntil) return;
      lockedUntil = performance.now() + LOCK_MS;
      goTo(to);
    };
    const measure = () => {
      box.style.height = `${window.innerHeight + (n - 1) * step()}px`;
      place();
    };
    // Keyboard: a link that gets focus in another card brings that card into view.
    const onFocus = (e: FocusEvent) => {
      const i = cards.indexOf((e.target as HTMLElement).closest<HTMLElement>(".hs-card") as HTMLElement);
      if (i >= 0) window.scrollTo({ top: top() + i * step(), behavior: "instant" });
    };

    const apply = () => {
      const on = wide.matches;
      box.classList.toggle("hs-ready", on);
      if (on) {
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("resize", measure);
        box.addEventListener("focusin", onFocus);
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("wheel", onWheel);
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
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", measure);
      box.removeEventListener("focusin", onFocus);
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
