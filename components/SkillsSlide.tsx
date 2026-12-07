"use client";
// Home skills: on desktop, pins the skills block and shows one skill card at a time. One scroll
// gesture moves to the next card (or back): the cards slide from right to left, and when the
// gesture ends the page settles on that card's step. The page keeps its native scrolling; the
// section only gets the extra height of the steps. Only with JS, a wide screen and motion allowed;
// otherwise the cards sit in a row that scrolls sideways by touch or trackpad.
import { useEffect } from "react";

const STEP = 0.5; // scroll length of one card, in screen heights
const NUDGE = 0.12; // share of a step that already counts as "next card"

export default function SkillsSlide() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hs");
    const track = root?.querySelector<HTMLElement>(".hs-track");
    if (!root || !track) return;
    const box = root, row = track;
    const cards = Array.from(row.querySelectorAll<HTMLElement>(".hs-card"));
    const n = cards.length;
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let shown = 0, settled = 0, timer = 0;

    const step = () => window.innerHeight * STEP;
    const top = () => box.getBoundingClientRect().top + window.scrollY;
    const raw = () => (window.scrollY - top()) / step(); // 0 … n-1 while pinned

    const show = (i: number) => {
      shown = i;
      const w = cards[0].offsetWidth + parseFloat(getComputedStyle(row).columnGap || "0");
      row.style.transform = `translate3d(${-i * w}px, 0, 0)`;
      cards.forEach((c, k) => c.toggleAttribute("inert", k !== i));
    };
    const settle = () => {
      const r = raw();
      if (r <= 0 || r >= n - 1 || Math.abs(r - shown) < 0.01) { settled = shown; return; }
      settled = shown;
      window.scrollTo({ top: top() + shown * step(), behavior: "smooth" });
    };
    const onScroll = () => {
      const r = Math.max(0, Math.min(n - 1, raw()));
      // Any move of more than NUDGE of a step away from the settled card goes to the next one.
      const i = r > settled ? Math.ceil(r - NUDGE) : Math.floor(r + NUDGE);
      const next = Math.max(0, Math.min(n - 1, i));
      if (next !== shown) show(next);
      clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    };
    const measure = () => {
      box.style.height = `${window.innerHeight + (n - 1) * step()}px`;
      show(shown);
    };

    const apply = () => {
      const on = wide.matches;
      box.classList.toggle("hs-ready", on);
      if (on) {
        measure();
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", measure);
        box.style.height = "";
        row.style.transform = "";
        cards.forEach((c) => c.removeAttribute("inert"));
      }
    };
    apply();
    wide.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      clearTimeout(timer);
    };
  }, []);

  return null;
}
