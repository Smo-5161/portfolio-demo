"use client";
// Home CV and skills. On a large screen (with JS, motion allowed) one frame holds still while
// the visitor scrolls: the CV moves up inside it, then the frame slides sideways to the skills,
// then the three skill bands slide in one by one, and they stay a moment before the page moves
// on. Elsewhere the two sections are stacked and the bands simply shown.
import { useEffect } from "react";

const WIDE = "(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)";
const BAND = 0.6; // screen heights of scroll per band
const DWELL = 0.4; // screen heights during which the skills stay in place at the end
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export default function CvSkills() {
  useEffect(() => {
    const box = document.querySelector<HTMLElement>(".hz");
    const track = box?.querySelector<HTMLElement>(".hz-track");
    const cv = box?.querySelector<HTMLElement>(".hz-cv-inner");
    if (!box || !track || !cv) return;
    const root = box, row = track, sheet = cv;
    const bands = [...root.querySelectorAll<HTMLElement>(".band")];
    const wide = window.matchMedia(WIDE);
    let raf = 0, cvRun = 0;

    const place = () => {
      raf = 0;
      const vh = window.innerHeight;
      const y = Math.max(0, -root.getBoundingClientRect().top);
      sheet.style.transform = `translate3d(0, ${-Math.min(y, cvRun)}px, 0)`;
      const slide = clamp01((y - cvRun) / vh);
      row.style.transform = `translate3d(${-slide * 100}vw, 0, 0)`;
      const after = (y - cvRun - vh) / (vh * BAND);
      bands.forEach((b, i) => b.style.setProperty("--p", ease(clamp01(after - i)).toFixed(4)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const measure = () => {
      const vh = window.innerHeight;
      cvRun = Math.max(0, sheet.offsetHeight - vh);
      root.style.height = `${vh + cvRun + vh * (1 + bands.length * BAND + DWELL)}px`;
      place();
    };
    const ro = new ResizeObserver(() => measure());

    const apply = () => {
      const on = wide.matches;
      root.classList.toggle("hz-ready", on);
      if (on) {
        measure();
        ro.observe(sheet); // the CV can change height (fonts, window width)
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
      } else {
        ro.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", measure);
        root.style.height = "";
        row.style.transform = "";
        sheet.style.transform = "";
        bands.forEach((b) => b.style.removeProperty("--p"));
      }
    };
    apply();
    wide.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
