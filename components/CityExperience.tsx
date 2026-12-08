"use client";

// The city walk (/experience): scrolling flies the camera through the night city to one tower
// per portfolio section. Each project is a lit floor: hovering it lights it up, clicking or
// tapping it flies the camera to that floor and opens the project.
// - Scene: the home hero's city (city/scene.ts) plus the section towers (city/landmark.ts).
// - All text is HTML over the canvas: section titles, a list of each tower's projects (also the
//   keyboard and screen-reader way in), and the project panel. Without WebGL the walk still
//   works as text over the night gradient.
import { useEffect, useRef, useState } from "react";
import type { Mesh, WebGLRenderer } from "three";
import { buildCityScene } from "./city/scene";
import { buildLandmark, TOWER_W, type Landmark } from "./city/landmark";
import { land } from "./city/layout";

export type WalkProject = {
  id: string;
  name: string;
  short: string;
  period: string;
  description: string;
  cover: { src: string; alt: string } | null;
  href: string;
  url?: string;
  urlLabel?: string;
};
export type WalkStation = { path: string; label: string; title: string; line: string; color: string; x: number; z: number; projects: WalkProject[] };

type V3 = [number, number, number];
type Key = { u: number; pos: V3; look: V3 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const FLY = 165; // travel altitude, above the roofs

/** Scroll share of each tower: it starts after the opening overview. */
const slotOf = (n: number, i: number) => ({ size: 0.86 / n, start: 0.06 + (i * 0.86) / n });
/** Scroll ranges where the camera holds in front of each tower. */
const holdRanges = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const { size, start } = slotOf(n, i);
    return [start + size * 0.38, start + size * 0.9];
  });

/** Scroll timeline: overview, then for each tower fly over, descend, hold, rise; overview at the end. */
function timeline(views: Landmark["view"][]) {
  const over: Key = { u: 0, pos: [10, 150, -150], look: [-20, 50, 140] };
  const keys: Key[] = [over, { ...over, u: 0.06 }];
  views.forEach((v, i) => {
    const { size: slot, start: s } = slotOf(views.length, i);
    keys.push({ u: s + slot * 0.2, pos: [v.pos[0], FLY, v.pos[2] - 50], look: [v.look[0], v.look[1], v.look[2]] });
    keys.push({ u: s + slot * 0.42, pos: v.pos, look: v.look });
    keys.push({ u: s + slot * 0.86, pos: v.pos, look: v.look });
    keys.push({ u: s + slot, pos: [v.pos[0], FLY, v.pos[2]], look: [v.look[0], v.look[1] + 20, v.look[2] + 60] });
  });
  keys.push({ u: 1, pos: [40, 160, 290], look: [-20, 40, 80] });
  const at = (u: number): Key => {
    let k = 0;
    while (k < keys.length - 2 && u > keys[k + 1].u) k++;
    const a = keys[k], b = keys[k + 1];
    const t = ease(Math.max(0, Math.min(1, (u - a.u) / Math.max(1e-6, b.u - a.u))));
    return { u, pos: mix(a.pos, b.pos, t), look: mix(a.look, b.look, t) };
  };
  return at;
}

export default function CityExperience({ stations }: { stations: WalkStation[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(-1); // station on screen, -1 between towers
  const [hover, setHover] = useState<{ s: number; k: number; x: number; y: number } | null>(null);
  const [open, setOpen] = useState<{ s: number; k: number } | null>(null);
  const [progress, setProgress] = useState(0);
  // Shared with the render loop without re-running the effect.
  const ui = useRef({ hover: null as { s: number; k: number } | null, open: null as { s: number; k: number } | null });
  ui.current.hover = hover;
  ui.current.open = open;

  // Scroll lock and Escape while a floor is open.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => { root.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const root = document.documentElement;
    root.classList.add("header-clear");
    const small = window.matchMedia("(max-width: 767px)").matches;
    let stopped = false;
    let cleanup = () => {};

    const prog = () => {
      const r = wrap.getBoundingClientRect(), run = r.height - window.innerHeight;
      return run > 0 ? Math.max(0, Math.min(1, -r.top / run)) : 0;
    };
    const target = { u: prog() };
    // Which tower is on screen: the same ranges where the camera holds.
    const holds = holdRanges(stations.length);
    const onScroll = () => {
      target.u = prog();
      setProgress(target.u);
      setActive(holds.findIndex(([a, b]) => target.u >= a && target.u <= b));
      setHover(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    (async () => {
      const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      if (!gl) return; // text over the gradient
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
        renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(small ? 64 : 50, 1, 0.5, 1400);
      // Empty plots for the section towers and the corridor the camera flies down.
      const clear = (x: number, z: number) =>
        stations.some((s) => {
          const dx = x - s.x, dz = z - s.z;
          if (Math.hypot(dx, dz) < TOWER_W + 4) return true;
          return Math.abs(dx - 6) < 12 && dz < 0 && dz > -90; // where the camera comes down in front
        });
      const city = buildCityScene(THREE, Reflector, scene, { small, signs: false, clear });
      const towers = stations.map((s) => buildLandmark(THREE, scene, { x: s.x, z: s.z, label: s.label, color: s.color, floors: s.projects.map((p) => p.short) }, Math.max(1, land(s.x, s.z))));
      const camAt = timeline(towers.map((t) => t.view));

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.8 : 0.95, 0.55, 0.95));
      composer.addPass(new OutputPass());

      const resize = () => {
        const W = window.innerWidth, H = window.innerHeight;
        renderer.setSize(W, H, false);
        composer.setSize(W, H);
        const k = renderer.getPixelRatio() * (small ? 0.35 : 0.5);
        city.water.getRenderTarget().setSize(Math.round(W * k), Math.round(H * k));
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      };
      resize();

      // Picking floors under the pointer.
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      const pick = (cx: number, cy: number) => {
        const s = holds.findIndex(([a, b]) => target.u >= a && target.u <= b);
        if (s < 0) return null;
        ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(towers[s].floors.map((f) => f.mesh as Mesh), false)[0];
        return hit ? { s, k: hit.object.userData.floor as number } : null;
      };
      const overUi = (e: Event) => (e.target as Element | null)?.closest?.("[data-ui]");
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || ui.current.open || overUi(e)) return;
        const h = pick(e.clientX, e.clientY);
        setHover(h ? { ...h, x: e.clientX, y: e.clientY } : null);
        canvas.style.cursor = h ? "pointer" : "";
      };
      let down: { x: number; y: number } | null = null;
      const onDown = (e: PointerEvent) => { down = overUi(e) ? null : { x: e.clientX, y: e.clientY }; };
      const onUp = (e: PointerEvent) => {
        if (!down || ui.current.open || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
        const h = pick(e.clientX, e.clientY);
        if (h) { setHover(null); setOpen(h); }
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp);

      let u = target.u, zoom = 0, last = performance.now(), clock = 0, raf = 0;
      let zoomPos: V3 = [0, 0, 0], zoomLook: V3 = [0, 0, 0];
      const look = new THREE.Vector3();
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        clock += dt; last = now;
        u = lerp(u, target.u, 0.07);
        const o = ui.current.open, h = ui.current.hover;
        if (o) ({ pos: zoomPos, look: zoomLook } = towers[o.s].floorView(o.k));
        zoom = lerp(zoom, o ? 1 : 0, 0.06);
        const k = camAt(u), z = ease(zoom);
        const pos = mix(k.pos, zoomPos, z), lk = mix(k.look, zoomLook, z);
        camera.position.set(pos[0], pos[1], pos[2]);
        look.set(lk[0], lk[1], lk[2]);
        camera.lookAt(look);
        towers.forEach((t, s) => t.floors.forEach((f, i) => {
          const goal = o && o.s === s && o.k === i ? 1.05 : h && h.s === s && h.k === i ? 1.3 : 0.8;
          const v = lerp(f.mats[0].color.r, goal, 0.15);
          f.mats.forEach((m) => m.color.setRGB(v, v, v));
        }));
        city.tick(clock, camera.position);
        composer.render();
        canvas.classList.add("is-drawn");
      };
      raf = requestAnimationFrame(loop);
      window.addEventListener("resize", resize);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("resize", resize);
        composer.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      stopped = true;
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("header-clear");
      cleanup();
    };
  }, [stations]);

  const st = active >= 0 ? stations[active] : null;
  const proj = open ? stations[open.s].projects[open.k] : null;
  const hp = hover ? stations[hover.s].projects[hover.k] : null;

  return (
    <div ref={wrapRef} className="exp" style={{ height: `${(stations.length * 2 + 2) * 100}svh` }}>
      <div className="exp-stage">
        <canvas ref={canvasRef} className="exp-canvas" aria-hidden="true" />
        <div className={`exp-ui ${active >= 0 && !open ? "has-text" : ""}`}>
          <a href="/" className="exp-back" data-ui>
            ← Classic portfolio
          </a>

          <div className={`exp-intro ${progress < 0.05 ? "is-on" : ""}`}>
            <p className="exp-eyebrow">Antoine Smolar · Portfolio</p>
            <h1 className="exp-title">A city of projects</h1>
            <p className="exp-lede">Each tower is a part of my work, each lit floor a project. Scroll to fly between them.</p>
            <p className="exp-hint">Scroll</p>
          </div>

          {stations.map((s, i) => (
            <section key={s.path} className={`exp-station ${active === i && !open ? "is-on" : ""}`} aria-labelledby={`st-${i}`} data-ui={active === i ? "" : undefined}>
              <p className="exp-eyebrow" style={{ color: s.color }}>
                {String(i + 1).padStart(2, "0")} / {String(stations.length).padStart(2, "0")}
              </p>
              <h2 id={`st-${i}`} className="exp-h2">{s.title}</h2>
              <p className="exp-lede">{s.line}</p>
              <ol className="exp-floors">
                {s.projects.map((p, k) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      tabIndex={active === i ? 0 : -1}
                      onMouseEnter={() => setHover({ s: i, k, x: -1, y: -1 })}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover({ s: i, k, x: -1, y: -1 })}
                      onBlur={() => setHover(null)}
                      onClick={() => setOpen({ s: i, k })}
                    >
                      <span style={{ color: s.color }}>{String(k + 1).padStart(2, "0")}</span> {p.short}
                    </button>
                  </li>
                ))}
              </ol>
              <p className="exp-hint">Hover a lit floor, click to enter</p>
            </section>
          ))}

          <div className={`exp-outro ${progress > 0.95 ? "is-on" : ""}`} data-ui={progress > 0.95 ? "" : undefined}>
            <h2 className="exp-h2">That&apos;s the city so far</h2>
            <p className="exp-lede">More towers are coming. Every project is also on the classic portfolio.</p>
            <a href="/#portfolio" className="btn btn-primary" tabIndex={progress > 0.95 ? 0 : -1}>
              See the classic portfolio
            </a>
          </div>

          {hp && hover && hover.x >= 0 && (
            <p className="exp-tip" style={{ left: hover.x + 16, top: hover.y + 16 }}>
              Floor {String(hover.k + 1).padStart(2, "0")} · <strong>{hp.short}</strong>
            </p>
          )}

          {proj && open && (
            <aside className="exp-panel" data-ui aria-label={proj.name}>
              <button type="button" className="exp-close" onClick={() => setOpen(null)} autoFocus>
                Close ✕
              </button>
              <p className="exp-eyebrow" style={{ color: stations[open.s].color }}>
                {stations[open.s].title} · Floor {String(open.k + 1).padStart(2, "0")}
              </p>
              <h2 className="exp-h2">{proj.name}</h2>
              <p className="text-sm text-ink-500 mt-1">{proj.period}</p>
              {proj.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={proj.cover.src} alt={proj.cover.alt} className="mt-4 w-full aspect-video object-cover object-top" />
              )}
              <p className="mt-4 text-ink-700">{proj.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={proj.href} className="btn btn-primary">Read the full case</a>
                {proj.url && (
                  <a href={proj.url} className="btn btn-secondary" target="_blank" rel="noopener">
                    {proj.urlLabel ?? "Visit the site"} ↗
                  </a>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
