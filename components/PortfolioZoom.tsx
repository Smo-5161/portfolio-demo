"use client";
// Home portfolio: clicking a section card zooms into it, like a channel tile opening on a games
// console menu. A copy of the card grows from its place to fill the screen, the page colour
// covers it, then the section page opens (which slides in, see app/template.tsx). Plain clicks
// only: new-tab clicks, keyboard modifiers and reduced motion keep the normal link.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PortfolioZoom() {
  const router = useRouter();
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-zoom]");
      if (!link || still.matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const r = link.getBoundingClientRect();
      const ghost = link.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("href");
      ghost.setAttribute("aria-hidden", "true");
      ghost.classList.add("zoom-ghost");
      // The copy leaves its section: it keeps the section's colours (the home portfolio is navy).
      if (link.closest(".theme-dark")) ghost.classList.add("theme-dark");
      Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      const veil = document.createElement("div");
      veil.className = "zoom-veil";
      document.body.append(ghost, veil);
      const scale = Math.max(window.innerWidth / r.width, window.innerHeight / r.height);
      const dx = window.innerWidth / 2 - (r.left + r.width / 2), dy = window.innerHeight / 2 - (r.top + r.height / 2);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ghost.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        veil.style.opacity = "1";
      }));
      window.setTimeout(() => {
        router.push(link.getAttribute("href") ?? "/");
        window.scrollTo({ top: 0, behavior: "instant" });
        window.setTimeout(() => { ghost.remove(); veil.remove(); }, 120);
      }, 960);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);
  return null;
}
