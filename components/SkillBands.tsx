"use client";
// Where the browser has no scroll-driven animations (animation-timeline: view()), slides each
// skill band in when it enters the screen instead (.bands-armed / .is-in in globals.css).
// Without JS the bands are simply shown.
import { useEffect } from "react";

export default function SkillBands() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    const root = document.querySelector(".skills-bands");
    if (!root) return;
    root.classList.add("bands-armed");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-in")),
      { threshold: 0.25 },
    );
    root.querySelectorAll(".band").forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);
  return null;
}
