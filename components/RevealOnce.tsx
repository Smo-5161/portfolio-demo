"use client";
// Elements marked data-reveal-once appear when they first enter the screen, one after the other,
// and then stay. Without JavaScript or with reduced motion they are simply shown (globals.css).
import { useEffect } from "react";

export default function RevealOnce() {
  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>("[data-reveal-once]");
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, k) => {
            const el = e.target as HTMLElement;
            el.style.transitionDelay = `${k * 140}ms`;
            el.classList.add("is-in");
            io.unobserve(el);
          });
      },
      { threshold: 0.25 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
