"use client";
// Wraps each page (app/template.tsx). The slide-up entrance plays when the visitor moves to
// another page, not on the first load: on arrival the content is painted at once, so the
// first and largest paints are never held back by an animation.
import { useState } from "react";

let loaded = false;

export default function PageEnter({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => {
    if (typeof window === "undefined") return false; // server render = first load
    const after = loaded;
    loaded = true;
    return after;
  });
  return <div className={animate ? "page-enter" : undefined}>{children}</div>;
}
