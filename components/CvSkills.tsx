"use client";
// Home CV and skills. On a large screen (with JS, motion allowed) one frame holds still while
// the visitor scrolls: the CV moves up inside it, then the frame slides sideways to the skills,
// then the three skill bands slide in one by one, and they stay a moment before the page moves
// on. Elsewhere the two sections are stacked and the bands simply shown.
import { useEffect } from "react";

const WIDE = "(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";
const SLIDE = 1.4; // screen heights of scroll for the slide from the CV to the skills
const BAND = 1.2; // screen heights of scroll per band
const DWELL = 0.6; // screen heights during which the skills stay in place at the end
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export default function CvSkills() {
  useEffect(() => {
    const box = document.querySelector<HTMLElement>(".hz");
    const track = box?.querySelector<HTMLElement>(".hz-track");
    const cv = box?.querySelector<HTMLElement>(".hz-cv-inner");
    if (!box || !track || !cv) return;
    const root = box, row = track, sheet = cv;
    const bands = [...root.querySelectorAll<HTMLElement>(".band")];
    const stage = root.querySelector<HTMLElement>(".skills-stage");
    const wide = window.matchMedia(WIDE);
    let raf = 0, cvRun = 0, shown = -1, last = 0;

    // The frame follows the scroll with a little lag (damped), so a flick of the wheel glides
    // instead of jumping.
    const place = (now: number) => {
      const target = Math.max(0, -root.getBoundingClientRect().top);
      const k = shown < 0 ? 1 : 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 7);
      last = now;
      shown += (target - shown) * k;
      if (Math.abs(target - shown) < 0.5) shown = target;
      const vh = window.innerHeight, y = shown;
      sheet.style.transform = `translate3d(0, ${-Math.min(y, cvRun)}px, 0)`;
      const slide = ease(clamp01((y - cvRun) / (vh * SLIDE)));
      row.style.transform = `translate3d(${-slide * 100}vw, 0, 0)`;
      const after = (y - cvRun - vh * SLIDE) / (vh * BAND);
      bands.forEach((b, i) => b.style.setProperty("--p", ease(clamp01(after - i)).toFixed(4)));
      raf = shown === target ? 0 : requestAnimationFrame(place);
    };
    const onScroll = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(place); } };
    const measure = () => {
      const vh = window.innerHeight;
      cvRun = Math.max(0, sheet.offsetHeight - vh);
      root.style.height = `${vh + cvRun + vh * (SLIDE + bands.length * BAND + DWELL)}px`;
      shown = -1;
      place(performance.now());
    };
    const ro = new ResizeObserver(() => measure());

    // Only where the skills fit the screen once pinned; otherwise stacked.
    const apply = () => {
      root.classList.toggle("hz-ready", wide.matches);
      const on = wide.matches && (!stage || stage.scrollHeight <= stage.clientHeight + 2);
      root.classList.toggle("hz-ready", on);
      if (on) {
        measure();
        ro.observe(sheet); // the CV can change height (fonts, window width)
        window.addEventListener("scroll", onScroll, { passive: true });
      } else {
        ro.disconnect();
        window.removeEventListener("scroll", onScroll);
        root.style.height = "";
        row.style.transform = "";
        sheet.style.transform = "";
        bands.forEach((b) => b.style.removeProperty("--p"));
      }
    };
    apply();
    wide.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    return () => {
      wide.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
      window.removeEventListener("scroll", onScroll);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
