"use client";
// Hides the header while the page scrolls down and shows it again as soon as it scrolls up
// (or near the top). The header itself stays a plain server component.
import { useEffect } from "react";

export default function HeaderScroll() {
  useEffect(() => {
    const html = document.documentElement;
    let last = window.scrollY, raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      html.classList.toggle("header-hidden", y > last && y > 80);
      last = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      html.classList.remove("header-hidden");
    };
  }, []);
  return null;
}
