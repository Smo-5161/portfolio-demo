"use client";
// Home CV and skills. On desktop (with JS, motion allowed) the section is pinned: scrolling first
// moves the CV up inside the frame, then, at the end of the CV, the frame slides sideways to the
// skills, which stay a moment before the page moves on; the skills road draws itself as the panel
// arrives. Otherwise the two panels are stacked and the road draws when it scrolls into view.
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
    // Skills road: drawn when the skills panel comes into view (slid in on desktop, scrolled
    // to elsewhere). Armed here so that without JS it is simply shown drawn.
    const road = root.querySelector<HTMLElement>(".skills-road");
    road?.classList.add("road-armed");
    const showRoad = (on: boolean) => road?.classList.toggle("road-on", on);
    const io = new IntersectionObserver(([e]) => { if (!wide.matches) showRoad(e.isIntersecting); }, { threshold: 0.4 });
    if (road) io.observe(road);

    const place = () => {
      raf = 0;
      const vh = window.innerHeight;
      const y = Math.max(0, -root.getBoundingClientRect().top);
      sheet.style.transform = `translate3d(0, ${-Math.min(y, cvRun)}px, 0)`;
      const slide = Math.max(0, Math.min(1, (y - cvRun) / vh));
      row.style.transform = `translate3d(${-slide * 100}vw, 0, 0)`;
      showRoad(slide > 0.85);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    const measure = () => {
      const vh = window.innerHeight;
      cvRun = Math.max(0, sheet.offsetHeight - vh);
      root.style.height = `${vh + cvRun + vh * (1 + DWELL)}px`;
      place();
    };

    const ro = new ResizeObserver(() => measure());

    const apply = () => {
      const on = wide.matches;
      root.classList.toggle("hz-ready", on);
      if (on) {
        measure();
        ro.observe(sheet); // folding sections open or close: the CV changes height
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
      } else {
        ro.disconnect();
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
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
