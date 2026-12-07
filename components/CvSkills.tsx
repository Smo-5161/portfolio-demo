"use client";
// Home CV and skills. On desktop (with JS, motion allowed) the section is pinned: scrolling first
// moves the CV up inside the frame, then, at the end of the CV, the frame slides sideways to the
// skills, which stay a moment before the page moves on. Otherwise the two panels are stacked.
import { useEffect } from "react";

const DWELL = 0.5; // screen heights during which the skills stay in place at the end

export default function CvSkills() {
  useEffect(() => {
    const box = document.querySelector<HTMLElement>(".hz");
    const track = box?.querySelector<HTMLElement>(".hz-track");
    const cv = box?.querySelector<HTMLElement>(".hz-cv-inner");
    if (!box || !track || !cv) return;
    const root = box, row = track, sheet = cv;
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let raf = 0, cvRun = 0;

    const place = () => {
      raf = 0;
      const vh = window.innerHeight;
      const y = Math.max(0, -root.getBoundingClientRect().top);
      sheet.style.transform = `translate3d(0, ${-Math.min(y, cvRun)}px, 0)`;
      const slide = Math.max(0, Math.min(1, (y - cvRun) / vh));
      row.style.transform = `translate3d(${-slide * 100}vw, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const measure = () => {
      const vh = window.innerHeight;
      cvRun = Math.max(0, sheet.offsetHeight - vh);
      root.style.height = `${vh + cvRun + vh * (1 + DWELL)}px`;
      place();
    };

    const apply = () => {
      const on = wide.matches;
      root.classList.toggle("hz-ready", on);
      if (on) {
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", measure);
        root.style.height = "";
        row.style.transform = "";
        sheet.style.transform = "";
      }
    };
    apply();
    wide.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
