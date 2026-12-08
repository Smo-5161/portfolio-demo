"use client";

// Home hero background: a dense night city inspired by Chongqing, rendered in real time with
// three.js (WebGL). The scene is built by city/scene.ts (shared with the city walk). Boxes, round and faceted towers, setbacks, sky bridges, steel bracing,
// spires and crown rings; facade neon, animated screens, poster screens, vertical blade signs,
// hologram outlines; a reflecting river, bridges, traffic and bloom.
// - The hero text is plain HTML on top of the canvas; the canvas is only a picture.
// - three.js is loaded in its own chunk, only once the visitor scrolls, moves the pointer,
//   touches or types, or 3 s after mount: the page loads and settles first, and the text
//   never waits for the 3D.
// - No 3D on devices without hardware graphics (failIfMajorPerformanceCaveat): software
//   WebGL would make the whole page sluggish, so the CSS gradient stays instead.
// - It only renders while the hero is on screen.
// - With reduced motion it renders one still view of the whole city.
// - Without WebGL the CSS gradient behind the canvas stays.
import { useEffect, useRef } from "react";
import type { WebGLRenderer } from "three";
import { buildCityScene } from "./city/scene";

export { CITY_SIGNS } from "./city/layout";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function CityHero({ label }: { label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const wrap = cv?.closest<HTMLElement>("[data-city]");
    if (!cv || !wrap) return;
    const canvas = cv, section = wrap;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    let stopped = false;
    let cleanup = () => {};

    // Scroll progress drives the camera, the text exit (--city-p) and the header, with or
    // without the 3D scene.
    const scroll = { target: still ? 1 : 0 };
    const progress = () => {
      const r = section.getBoundingClientRect(), run = r.height - window.innerHeight;
      return run > 0 ? Math.max(0, Math.min(1, -r.top / run)) : 1;
    };
    const onScroll = () => {
      scroll.target = progress();
      section.style.setProperty("--city-p", scroll.target.toFixed(3));
      // No header while the city is on screen; it slides in once the hero is passed.
      document.documentElement.classList.toggle("header-clear", section.getBoundingClientRect().bottom > 64);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const start = async () => {
      // Check for hardware graphics before downloading three.js: a quiet probe, so devices
      // without it neither load the 3D nor log a WebGL error.
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      if (!gl) return; // the CSS gradient stays
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      const THREE = await import("three");
      const { Reflector } = await import("three/examples/jsm/objects/Reflector.js");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      const { OutputPass } = await import("three/examples/jsm/postprocessing/OutputPass.js");
      if (stopped) return;

      let renderer: WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
      } catch {
        return; // no WebGL, or only software WebGL: the CSS gradient stays
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(small ? 62 : 52, 1, 0.5, 1200);
      const city = buildCityScene(THREE, Reflector, scene, { small });
      const water = city.water;

      // Post-processing: bloom on windows, neon, screens and signs
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.8 : 1.0, 0.55, 0.95));
      composer.addPass(new OutputPass());

      const resize = () => {
        const r = canvas.getBoundingClientRect();
        const W = Math.max(1, r.width), H = Math.max(1, r.height);
        renderer.setSize(W, H, false);
        composer.setSize(W, H);
        const k = renderer.getPixelRatio() * (small ? 0.35 : 0.5);
        water.getRenderTarget().setSize(Math.round(W * k), Math.round(H * k));
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      };
      resize();

      let p = still ? 1 : scroll.target, mx = 0, my = 0, smx = 0, smy = 0;
      const look = new THREE.Vector3();
      const render = (t: number) => {
        const e = ease(Math.min(1, p / 0.5)); // the flight ends halfway; then the text leaves
        // Starts high above the city and comes down towards the waterfront towers, so their
        // signs (skills and tools) are readable at the end.
        camera.position.set(lerp(-60, -2, e) + smx * 4, lerp(150, 40, e) + smy * 3, lerp(-200, -6, e));
        look.set(lerp(10, 0, e), lerp(0, 52, e), lerp(45, 40, e));
        camera.lookAt(look);
        city.tick(t, camera.position);
        composer.render();
        canvas.classList.add("is-drawn");
      };

      let raf = 0, visible = true, last = performance.now(), clock = 0;
      const loop = (now: number) => {
        raf = 0;
        if (stopped || !visible) return;
        clock += Math.min(0.05, (now - last) / 1000); last = now;
        p = lerp(p, scroll.target, 0.08); smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
        render(clock);
        raf = requestAnimationFrame(loop);
      };
      const play = () => { if (!raf && !stopped && visible && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mx = (e.clientX / window.innerWidth - 0.5) * 2; my = -(e.clientY / window.innerHeight - 0.5) * 2;
      };
      const onResize = () => { resize(); if (still) render(0); };
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); });

      window.addEventListener("resize", onResize);
      if (still) render(0);
      else {
        window.addEventListener("pointermove", onMove, { passive: true });
        io.observe(section);
        play();
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("resize", onResize);
        composer.dispose();
        renderer.dispose();
      };
    };

    // Start the 3D on the first sign of a visitor, or after 3 s.
    const cues = ["scroll", "wheel", "pointermove", "pointerdown", "touchstart", "keydown"] as const;
    let begun = false;
    const begin = () => {
      if (begun) return;
      begun = true;
      cues.forEach((c) => window.removeEventListener(c, begin));
      window.clearTimeout(timer);
      start();
    };
    cues.forEach((c) => window.addEventListener(c, begin, { passive: true }));
    const timer = window.setTimeout(begin, 3000);

    return () => {
      stopped = true;
      cues.forEach((c) => window.removeEventListener(c, begin));
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.classList.remove("header-clear");
      cleanup();
    };
  }, []);

  return <canvas ref={ref} role="img" aria-label={label} className="city-canvas" />;
}
