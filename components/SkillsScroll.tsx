"use client";
// Home skills scrollytelling (FOBBS-style). On desktop, turns the skills list into a sticky proof
// panel (left) and a column of skills (right): the skill in the middle of the screen is in focus
// and its proof is the one shown. Only when JS runs and the screen is wide enough; otherwise the
// list stays as it is in the HTML, each proof under its skill.
import { useEffect } from "react";

export default function SkillsScroll() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".gs");
    if (!root) return;
    const texts = Array.from(root.querySelectorAll<HTMLElement>(".gs-text"));
    const proofs = Array.from(root.querySelectorAll<HTMLElement>(".gs-proof"));
    const wide = window.matchMedia("(min-width: 1024px)");

    const activate = (n: number) => {
      texts.forEach((t, i) => t.classList.toggle("is-on", i === n));
      proofs.forEach((p, i) => p.classList.toggle("is-on", i === n));
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) activate(texts.indexOf(e.target as HTMLElement));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );

    const apply = () => {
      const on = wide.matches;
      root.classList.toggle("gs-ready", on);
      if (on) texts.forEach((t) => io.observe(t));
      else io.disconnect();
    };
    apply();
    wide.addEventListener("change", apply);
    return () => {
      wide.removeEventListener("change", apply);
      io.disconnect();
    };
  }, []);

  return null;
}
