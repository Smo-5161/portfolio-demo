"use client";

// The city walk (/experience): scrolling moves the camera deeper and deeper into the night
// city, down one long avenue, past one tower per portfolio section. Each project is a lit
// floor: resting the pointer on it flies the camera into that floor and opens the project;
// moving away closes it. On touch screens a tap opens it.
// - Scene: the home hero's city (city/scene.ts) plus the section towers (city/landmark.ts).
// - All text is HTML over the canvas: section titles, a list of each tower's projects (also the
//   keyboard and screen-reader way in), and the project panel. Without WebGL the walk still
//   works as text over the night gradient.
import { useCallback, useEffect, useRef, useState } from "react";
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
export type WalkStation = { path: string; label: string; title: string; line: string; color: string; z: number; projects: WalkProject[] };

type V3 = [number, number, number];
type Key = { u: number; pos: V3; look: V3; hold?: "in" | "out" };
type Floor = { s: number; k: number };

/** The avenue the camera follows (x), and the side of it where the towers stand. */
const AVENUE_X = -20;
const TOWER_X = AVENUE_X - 30;
const OPEN_DELAY = 280; // ms the pointer rests on a floor before it opens
const CLOSE_DELAY = 380; // ms away from the floor and the panel before it closes

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const same = (a: Floor | null, b: Floor | null) => !!a && !!b && a.s === b.s && a.k === b.k;

/** Scroll share of each tower: it starts after the opening shot. */
const slotOf = (n: number, i: number) => ({ size: 0.84 / n, start: 0.05 + (i * 0.84) / n });
/** Scroll ranges where the camera holds beside each tower. */
const holdRanges = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const { size, start } = slotOf(n, i);
    return [start + size * 0.38, start + size * 0.9];
  });

/**
 * Scroll timeline: the camera only moves forward (+z) and slowly lower, so the walk reads as
 * going deeper into the city. It slows into each tower, holds while its text is up, and
 * speeds away; after the last tower it sinks into the fog.
 */
function timeline(towers: { z: number; mid: number }[]) {
  const A = AVENUE_X;
  const keys: Key[] = [
    { u: 0, pos: [A, 70, -95], look: [A, 45, 80] },
    { u: 0.05, pos: [A, 66, -70], look: [A, 44, 90] },
  ];
  towers.forEach((t, i) => {
    const { size, start } = slotOf(towers.length, i);
    const y = t.mid + 6;
    keys.push({ u: start + size * 0.12, pos: [A + 2, y + 6, t.z - 95], look: [A - 4, y, t.z + 60] });
    keys.push({ u: start + size * 0.42, pos: [A + 4, y, t.z - 34], look: [A - 12, y - 2, t.z], hold: "in" });
    keys.push({ u: start + size * 0.86, pos: [A + 4, y - 1, t.z - 30], look: [A - 12, y - 3, t.z + 2], hold: "out" });
  });
  const last = towers[towers.length - 1];
  keys.push({ u: 1, pos: [A, 22, last.z + 150], look: [A, 16, last.z + 340] });
  return (u: number) => {
    let k = 0;
    while (k < keys.length - 2 && u > keys[k + 1].u) k++;
    const a = keys[k], b = keys[k + 1];
    let t = clamp01((u - a.u) / Math.max(1e-6, b.u - a.u));
    // Ease into a hold and out of it; elsewhere a steady glide.
    if (a.hold === "in") t = t * t * (3 - 2 * t);
    else if (b.hold === "in") t = Math.sin((t * Math.PI) / 2);
    else if (a.hold === "out") t = 1 - Math.cos((t * Math.PI) / 2);
    return { pos: mix(a.pos, b.pos, t), look: mix(a.look, b.look, t) };
  };
}

export default function CityExperience({ stations }: { stations: WalkStation[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(-1); // tower on screen, -1 between towers
  const [hover, setHover] = useState<(Floor & { x: number; y: number }) | null>(null);
  const [open, setOpen] = useState<Floor | null>(null);
  const [progress, setProgress] = useState(0);
  // Shared with the render loop without re-running the effect.
  const ui = useRef({ hover: null as Floor | null, open: null as Floor | null });
  ui.current.hover = hover;
  ui.current.open = open;

  // Opening and closing a floor with a short delay, so passing over one does not open it.
  // `closed` is the floor that just closed: it does not reopen until the pointer has left it.
  // `at` is where the pointer was when a floor opened: the camera then moves and the floor
  // slides away under it, so it only closes once the pointer itself has moved.
  const timers = useRef({ open: 0, close: 0, pending: null as Floor | null, closed: null as Floor | null, at: { x: 0, y: 0 } });
  const keep = useCallback(() => window.clearTimeout(timers.current.close), []);
  const requestOpen = useCallback((f: Floor, now = false) => {
    window.clearTimeout(timers.current.close);
    if (same(ui.current.open, f) || (!now && same(timers.current.pending, f))) return;
    window.clearTimeout(timers.current.open);
    timers.current.pending = f;
    timers.current.open = window.setTimeout(() => { timers.current.pending = null; setOpen(f); }, now ? 0 : OPEN_DELAY);
  }, []);
  const requestClose = useCallback(() => {
    window.clearTimeout(timers.current.open);
    timers.current.pending = null;
    window.clearTimeout(timers.current.close);
    timers.current.close = window.setTimeout(() => {
      timers.current.closed = ui.current.open;
      setOpen(null);
    }, CLOSE_DELAY);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const root = document.documentElement;
    const t = timers.current;
    root.classList.add("header-clear");
    const small = window.matchMedia("(max-width: 767px)").matches;
    let stopped = false;
    let cleanup = () => {};

    const prog = () => {
      const r = wrap.getBoundingClientRect(), run = r.height - window.innerHeight;
      return run > 0 ? clamp01(-r.top / run) : 0;
    };
    const target = { u: prog() };
    const holds = holdRanges(stations.length);
    const onScroll = () => {
      target.u = prog();
      setProgress(target.u);
      setActive(holds.findIndex(([a, b]) => target.u >= a && target.u <= b));
      setHover(null);
      if (ui.current.open) setOpen(null); // scrolling on leaves the floor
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
      const camera = new THREE.PerspectiveCamera(small ? 66 : 52, 1, 0.5, 1400);
      // Keep clear: the avenue, the tower plots, and the space between each tower and the avenue.
      const clear = (x: number, z: number) =>
        Math.abs(x - AVENUE_X) < 12 ||
        stations.some((s) => {
          const dz = z - s.z;
          return Math.hypot(x - TOWER_X, dz) < TOWER_W / 2 + 6 || (x > TOWER_X && x < AVENUE_X && dz > -45 && dz < 12);
        });
      const city = buildCityScene(THREE, Reflector, scene, { small, signs: false, clear });
      const towers: Landmark[] = stations.map((s) =>
        buildLandmark(THREE, scene, { x: TOWER_X, z: s.z, label: s.label, color: s.color, floors: s.projects.map((p) => p.short) }, Math.max(1, land(TOWER_X, s.z))),
      );
      const camAt = timeline(towers.map((tw, i) => ({ z: stations[i].z, mid: tw.mid })));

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

      // Picking floors under the pointer: the open tower's floors, else the tower on screen.
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      const pick = (cx: number, cy: number): Floor | null => {
        const s = ui.current.open?.s ?? holds.findIndex(([a, b]) => target.u >= a && target.u <= b);
        if (s < 0) return null;
        ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(towers[s].floors.map((f) => f.mesh as Mesh), false)[0];
        return hit ? { s, k: hit.object.userData.floor as number } : null;
      };
      const overUi = (e: Event) => (e.target as Element | null)?.closest?.("[data-ui]");
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || overUi(e)) return;
        const f = pick(e.clientX, e.clientY);
        setHover(f && !same(f, ui.current.open) ? { ...f, x: e.clientX, y: e.clientY } : null);
        canvas.style.cursor = f ? "pointer" : "";
        if (!f) t.closed = null;
        if (ui.current.open && Math.hypot(e.clientX - t.at.x, e.clientY - t.at.y) < 80) return;
        if (f && !same(f, t.closed)) {
          if (!same(f, ui.current.open)) t.at = { x: e.clientX, y: e.clientY };
          requestOpen(f);
        } else if (ui.current.open || t.pending) requestClose();
      };
      // Touch: a tap opens a floor, a tap elsewhere closes it.
      let down: { x: number; y: number } | null = null;
      const onDown = (e: PointerEvent) => { down = e.pointerType !== "mouse" && !overUi(e) ? { x: e.clientX, y: e.clientY } : null; };
      const onUp = (e: PointerEvent) => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
        const f = pick(e.clientX, e.clientY);
        if (f) requestOpen(f, true);
        else setOpen(null);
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
        clock += Math.min(0.05, (now - last) / 1000); last = now;
        u = lerp(u, target.u, 0.07);
        const o = ui.current.open, h = ui.current.hover;
        if (o) ({ pos: zoomPos, look: zoomLook } = towers[o.s].floorView(o.k));
        zoom = lerp(zoom, o ? 1 : 0, 0.07);
        const k = camAt(u), z = zoom * zoom * (3 - 2 * zoom);
        const pos = mix(k.pos, zoomPos, z), lk = mix(k.look, zoomLook, z);
        camera.position.set(pos[0], pos[1], pos[2]);
        look.set(lk[0], lk[1], lk[2]);
        camera.lookAt(look);
        towers.forEach((tw, s) => tw.floors.forEach((f, i) => {
          const goal = same(o, { s, k: i }) ? 1.05 : same(h, { s, k: i }) ? 1.3 : 0.8;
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
      window.clearTimeout(t.open);
      window.clearTimeout(t.close);
      cleanup();
    };
  }, [stations, requestOpen, requestClose]);

  const proj = open ? stations[open.s].projects[open.k] : null;
  const hp = hover ? stations[hover.s].projects[hover.k] : null;

  return (
    <div ref={wrapRef} className="exp" style={{ height: `${(stations.length * 2 + 2) * 100}svh` }}>
      <div className="exp-stage">
        <canvas ref={canvasRef} className="exp-canvas" aria-hidden="true" />
        {/* The city sinks into darkness before the closing screen. */}
        <div className="exp-fade" style={{ opacity: clamp01((progress - 0.9) / 0.1) }} aria-hidden="true" />
        <div className={`exp-ui ${(active >= 0 || progress < 0.04) && !open ? "has-text" : ""}`}>
          <a href="/" className="exp-back" data-ui>
            ← Classic portfolio
          </a>

          <div className={`exp-intro ${progress < 0.04 ? "is-on" : ""}`}>
            <p className="exp-eyebrow">Antoine Smolar · Portfolio</p>
            <h1 className="exp-title">A city of projects</h1>
            <p className="exp-lede">Each tower is a part of my work, each lit floor a project. Scroll to go deeper into the city.</p>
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
                      onMouseEnter={() => requestOpen({ s: i, k })}
                      onMouseLeave={requestClose}
                      onFocus={() => requestOpen({ s: i, k }, true)}
                      onClick={() => requestOpen({ s: i, k }, true)}
                    >
                      <span style={{ color: s.color }}>{String(k + 1).padStart(2, "0")}</span> {p.short}
                    </button>
                  </li>
                ))}
              </ol>
              <p className="exp-hint">Rest on a lit floor to open it</p>
            </section>
          ))}

          {hp && hover && (
            <p className="exp-tip" style={{ left: hover.x + 16, top: hover.y + 16 }}>
              Floor {String(hover.k + 1).padStart(2, "0")} · <strong>{hp.short}</strong>
            </p>
          )}

          {proj && open && (
            <aside className="exp-panel" data-ui aria-label={proj.name} onPointerEnter={keep} onPointerLeave={requestClose}>
              <button type="button" className="exp-close" onClick={() => setOpen(null)}>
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
