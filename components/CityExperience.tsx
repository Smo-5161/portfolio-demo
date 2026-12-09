"use client";

// The city walk (/experience): scrolling moves the camera from the Earth seen from space down
// into the night city, then deeper and deeper through its streets. One tower per portfolio
// section stands across the route: the walk goes into it, past each of the section's projects
// (a lit screen with its cover, the details beside it), and out through the far side towards
// the next tower. Nothing to click to see a project: scrolling shows them all.
// - Scene: the home hero's city (city/scene.ts), the section towers (city/landmark.ts) and,
//   inside each, its gallery (city/gallery.ts), a scene of its own entered through a short cut.
// - All text is HTML over the canvas. Without WebGL the walk still works as text over the
//   night gradient.
import { useEffect, useRef, useState } from "react";
import type { WebGLRenderer } from "three";
import { buildCityScene } from "./city/scene";
import { buildLandmark, railHeight, TOWER_W, type Opening } from "./city/landmark";
import { buildGallery, type Gallery, type View } from "./city/gallery";
import { buildSetPieces, occupies, type SetPiece, type Spot } from "./city/setpieces";
import { buildSpace } from "./city/space";
import ExperienceEnd from "./ExperienceEnd";
import { flatLand } from "./city/layout";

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
export type WalkStation = { path: string; label: string; title: string; line: string; color: string; projects: WalkProject[] };

type V3 = [number, number, number];
type Room = { s: number; k: number };

/** The winding route through the city, below the roofs (x, height, z). */
const ROUTE: V3[] = [
  [-20, 36, 20], [-4, 34, 60], [-30, 38, 100], [-6, 36, 140], [-34, 40, 185],
  [-8, 36, 230], [-32, 38, 275], [-12, 34, 320], [-26, 30, 370], [-18, 24, 440],
];
const LANE = 13; // half-width kept clear around the route
/** What the route passes between the towers, and where (share of its length). */
const PIECES: [SetPiece, number][] = [
  ["viaduct", 0.06], ["footbridge", 0.13], ["office", 0.36], ["crane", 0.59],
  ["footbridge", 0.66], ["office", 0.86], ["viaduct", 0.93],
];
/** The opening shot, high above the city; the first scroll dives from it into the streets. */
const OVERVIEW = { pos: [-10, 175, -150] as V3, look: [-15, 40, 160] as V3 };
// Scroll phases: the Earth from space, a fast zoom down to the city (a cut through black at
// SPACE_IN), the dive into the streets, the walk, then a cut at SPACE_OUT back into space,
// pulling away from the Earth, now dark, while the contact details appear.
const SPACE_IN = 0.07;
const DIVE: [number, number] = [0.075, 0.13];
const ROUTE_END = 0.9;
const SPACE_OUT = 0.92;
const CUT = 0.012; // half-width of each cut through black
const DOOR = 0.007; // half-width of the cut at each tower's way in and way out
// Pieces that need their ground empty; the others leave room for low buildings beneath them.
const SOLID: SetPiece[] = ["office", "footbridge", "crane"];
const OPENING = { w: 4.6, h: 3.8 }; // the route's way through a tower

// The Earth shots bend under the pointer like a light gravitational lens: a softened point
// mass, so what lies behind it is pushed into a ring around the pointer, a mirrored image
// inside, and nothing torn at the centre.
const LENS = {
  uniforms: { tDiffuse: { value: null }, uMouse: { value: [0.5, 0.5] }, uAmt: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uMouse; uniform float uAmt, uAspect;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - uMouse; d.x *= uAspect;
      float r = length(d);
      float e = 0.06 * uAmt, s = e * 0.45;          // Einstein radius, softening
      float a = e * e * r / (r * r + s * s);         // deflection
      vec2 src = d - (r > 0.0 ? d / r : vec2(0.0)) * a;
      src.x /= uAspect;
      vec4 c = texture2D(tDiffuse, uMouse + src);
      float ring = exp(-pow((r - e) / (e * 0.22 + 1e-4), 2.0));
      c.rgb *= 1.0 + 0.18 * uAmt * ring;
      gl_FragColor = c;
    }`,
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Scroll ranges spent inside each tower, and where its approach begins. */
const insideRanges = (n: number): { approach: number; a: number; b: number }[] =>
  Array.from({ length: n }, (_, i) => {
    const size = (ROUTE_END - DIVE[1]) / n, start = DIVE[1] + i * size;
    return { approach: start + size * 0.12, a: start + size * 0.28, b: start + size * 0.96 };
  });
/** Where each tower stands along the route (share of its length). */
const towerAt = (n: number, i: number) => 0.14 + (i + 0.5) * (0.74 / n);
/** Opacity of the black cuts at scroll u: space ↔ city, and each tower's way in and out. */
const fadeAt = (u: number, n: number) =>
  Math.max(
    0, 1 - Math.abs(u - SPACE_IN) / CUT, 1 - Math.abs(u - SPACE_OUT) / CUT,
    ...insideRanges(n).flatMap(({ a, b }) => [1 - Math.abs(u - a) / DOOR, 1 - Math.abs(u - b) / DOOR]),
  );

/** Inside a tower with `count` projects, at share p of the way: walking from the way in to the
 *  first screen, a pause at each screen, walking on, then out. `k` is the screen in view. */
function roomAt(p: number, count: number) {
  const move = 0.5 / (count + 1), hold = 0.5 / count;
  let at = 0;
  for (let j = 0; j <= count; j++) {
    if (p < at + move) return { from: j - 1, to: j, t: smooth((p - at) / move), k: (p - at) / move < 0.35 ? j - 1 : (p - at) / move > 0.65 && j < count ? j : -1 };
    at += move;
    if (j < count) {
      if (p < at + hold) return { from: j, to: j, t: (p - at) / hold, k: j };
      at += hold;
    }
  }
  return { from: count, to: count, t: 1, k: -1 };
}

export default function CityExperience({ stations }: { stations: WalkStation[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(-1); // tower being approached, -1 elsewhere
  const [room, setRoom] = useState<Room | null>(null); // project on screen inside a tower
  const [progress, setProgress] = useState(0);
  const n = stations.length;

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
      return run > 0 ? clamp01(-r.top / run) : 0;
    };
    const target = { u: prog() };
    const ranges = insideRanges(n);
    const onScroll = () => {
      const u = (target.u = prog());
      setProgress(u);
      setNear(ranges.findIndex((r) => u >= r.approach && u < r.a));
      const s = ranges.findIndex((r) => u >= r.a && u <= r.b);
      const k = s < 0 ? -1 : roomAt((u - ranges[s].a) / (ranges[s].b - ranges[s].a), stations[s].projects.length).k;
      setRoom((cur) => (k < 0 ? null : cur && cur.s === s && cur.k === k ? cur : { s, k }));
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
      const { ShaderPass } = await import("three/examples/jsm/postprocessing/ShaderPass.js");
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
      const camera = new THREE.PerspectiveCamera(small ? 68 : 56, 1, 0.5, 2200);
      const roomCam = new THREE.PerspectiveCamera(small ? 70 : 58, 1, 0.1, 200);
      const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
      const route = new THREE.CatmullRomCurve3(ROUTE.map(v3), false, "centripetal");
      const length = route.getLength();

      // Section towers standing across the route, turned along it, so the route runs straight
      // through each by its opening. `in` and `out` are where the walk enters and leaves it.
      const placed = stations.map((_, i) => {
        const t = towerAt(n, i);
        const at = route.getPointAt(t), dir = route.getTangentAt(t).setY(0).normalize();
        const inset = (TOWER_W / 2 - 2) / length;
        return { t, at, angle: Math.atan2(dir.x, dir.z), in: t - inset, out: t + inset, ground: Math.max(1, flatLand(at.x, at.z)) };
      });

      // Set pieces along the route, each in the frame of the route at that point.
      const spotAt = (t: number): Spot => {
        const p = route.getPointAt(t), d = route.getTangentAt(t);
        return { x: p.x, y: p.y, z: p.z, angle: Math.atan2(d.x, d.z), ground: Math.max(0, flatLand(p.x, p.z)) };
      };
      const pieces = PIECES.map(([kind, t]) => ({ kind, spot: spotAt(t) }));
      // The monorail crosses the route through the second tower, by an opening in its upper
      // storeys (the train runs 9 to 13 m above the piece's height).
      const rail = Math.min(1, n - 1), railY = railHeight(placed[rail].ground);
      pieces.push({ kind: "monorail", spot: { x: placed[rail].at.x, y: railY - 10.5, z: placed[rail].at.z, angle: placed[rail].angle, ground: placed[rail].ground } });

      // Keep clear: the tower plots and the ground the solid pieces stand on; along the route
      // and under the other pieces only low buildings, so the streets stay full but never
      // block the camera.
      const lane = route.getSpacedPoints(300);
      const clear = (x: number, z: number): "empty" | "low" | false => {
        if (placed.some((pl) => Math.hypot(x - pl.at.x, z - pl.at.z) < TOWER_W / 2 + 5)) return "empty";
        if (pieces.some((pc) => SOLID.includes(pc.kind) && occupies(pc.kind, pc.spot, x, z))) return "empty";
        if (lane.some((q) => Math.abs(q.x - x) < LANE && Math.abs(q.z - z) < LANE && Math.hypot(q.x - x, q.z - z) < LANE)) return "low";
        if (pieces.some((pc) => occupies(pc.kind, pc.spot, x, z))) return "low";
        return false;
      };
      const city = buildCityScene(THREE, Reflector, scene, {
        small, signs: false, clear, neon: 0.45, lift: true, streets: true,
        flat: true, infill: true, extent: { i: [-50, 50], j: [-30, 72] }, // out to the horizon
      });
      const space = buildSpace(THREE);
      stations.forEach((s, i) => {
        const pl = placed[i];
        const openings: Opening[] = [{ axis: "z", y: pl.at.y, ...OPENING, lit: true }];
        if (i === rail) openings.push({ axis: "x", y: railY, w: 2.6, h: 3.4 });
        buildLandmark(THREE, scene, { x: pl.at.x, z: pl.at.z, angle: pl.angle, label: s.label, color: s.color, openings }, pl.ground);
      });
      const galleries: Gallery[] = stations.map((s) => buildGallery(THREE, s.color, s.projects));
      const tickPieces = buildSetPieces(THREE, scene, pieces);

      // Scroll → distance along the route: towards each tower's way in, then (after its
      // gallery) on from its way out; once in the streets the camera never climbs out of them.
      const keys: [number, number][] = [[DIVE[1], 0]];
      ranges.forEach(({ a, b }, i) => { keys.push([a, placed[i].in], [b, placed[i].out]); });
      keys.push([ROUTE_END, 1]);
      const along = (u: number) => {
        if (u <= DIVE[1]) return 0;
        let k = 0;
        while (k < keys.length - 2 && u > keys[k + 1][0]) k++;
        const [ua, sa] = keys[k], [ub, sb] = keys[k + 1];
        return lerp(sa, sb, smooth(clamp01((u - ua) / Math.max(1e-6, ub - ua))));
      };
      const overPos = v3(OVERVIEW.pos), overLook = v3(OVERVIEW.look);
      const pathView = (u: number) => {
        const t = clamp01(along(u));
        const pos = route.getPointAt(t);
        const look = route.getPointAt(Math.min(1, t + 0.03));
        // Close to a tower, look straight down its opening.
        placed.forEach((pl) => {
          const w = smooth(clamp01(1 - Math.abs(t - pl.t) / 0.05));
          if (w > 0) look.lerp(pl.at.clone().add(new THREE.Vector3(Math.sin(pl.angle), 0, Math.cos(pl.angle)).multiplyScalar(30)), w);
        });
        look.y -= 2 * (1 - smooth(clamp01(1 - Math.min(...placed.map((pl) => Math.abs(t - pl.t))) / 0.05)));
        // Opening: from high above, dive into the first street.
        const dive = smooth(clamp01((u - DIVE[0]) / (DIVE[1] - DIVE[0])));
        if (dive < 1) return { pos: overPos.clone().lerp(pos, dive), look: overLook.clone().lerp(look, dive) };
        return { pos, look };
      };
      // Inside tower s at share p of its gallery.
      const roomView = (s: number, p: number) => {
        const g = galleries[s], count = stations[s].projects.length, r = roomAt(p, count);
        const stop = (j: number): View => (j < 0 ? g.entry : j >= count ? g.exit : g.views[j]);
        const a = stop(r.from), b = stop(r.to);
        const pos = v3(a.pos).lerp(v3(b.pos), r.t), look = v3(a.look).lerp(v3(b.look), r.t);
        if (r.from === r.to && r.from >= 0 && r.from < count) pos.z += (r.t - 0.5) * 1.2; // a slow drift while pausing
        return { pos, look };
      };

      const bloom = () => new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.45 : 0.5, 0.4, 0.9);
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(bloom());
      composer.addPass(new OutputPass());
      const roomComposer = new EffectComposer(renderer);
      const roomPass = new RenderPass(galleries[0].scene, roomCam);
      roomComposer.addPass(roomPass);
      roomComposer.addPass(bloom());
      roomComposer.addPass(new OutputPass());
      const spaceComposer = new EffectComposer(renderer);
      spaceComposer.addPass(new RenderPass(space.scene, space.camera));
      const lens = new ShaderPass(LENS);
      spaceComposer.addPass(lens);
      spaceComposer.addPass(new OutputPass());
      const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, amt: 0, on: 0 };

      const resize = () => {
        const W = window.innerWidth, H = window.innerHeight;
        renderer.setSize(W, H, false);
        for (const c of [composer, roomComposer, spaceComposer]) c.setSize(W, H);
        lens.uniforms.uAspect.value = W / H;
        const k = renderer.getPixelRatio() * (small ? 0.35 : 0.5);
        city.water.getRenderTarget().setSize(Math.round(W * k), Math.round(H * k));
        for (const c of [camera, roomCam]) { c.aspect = W / H; c.updateProjectionMatrix(); }
        space.resize(W / H);
      };
      resize();

      // The lens follows the pointer while it is over the page, and fades when it leaves.
      const onMove = (e: PointerEvent) => {
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = 1 - e.clientY / window.innerHeight;
        mouse.on = e.pointerType === "mouse" ? 1 : 0;
      };
      const onLeave = () => { mouse.on = 0; };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);

      let u = target.u, last = performance.now(), clock = 0, raf = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        clock += dt; last = now;
        u = lerp(u, target.u, 1 - Math.exp(-dt * 4));
        const inside = ranges.findIndex((r) => u >= r.a && u <= r.b);
        if (u < SPACE_IN || u > SPACE_OUT) {
          // In space: zooming in at the start, pulling out over the dark Earth at the end.
          const zoomIn = Math.pow(clamp01(u / SPACE_IN), 1.6);
          const zoomOut = 1 - smooth(clamp01((u - SPACE_OUT) / (1 - SPACE_OUT)));
          space.update(clock, u < SPACE_IN ? zoomIn : zoomOut, u < SPACE_IN ? 0 : 1);
          const km = 1 - Math.exp(-dt * 5);
          mouse.x += (mouse.tx - mouse.x) * km;
          mouse.y += (mouse.ty - mouse.y) * km;
          mouse.amt += (mouse.on - mouse.amt) * (1 - Math.exp(-dt * 2));
          lens.uniforms.uMouse.value = [mouse.x, mouse.y];
          lens.uniforms.uAmt.value = mouse.amt;
          spaceComposer.render();
        } else if (inside >= 0) {
          const r = ranges[inside], v = roomView(inside, clamp01((u - r.a) / (r.b - r.a)));
          roomCam.position.copy(v.pos);
          roomCam.lookAt(v.look);
          roomPass.scene = galleries[inside].scene;
          roomComposer.render();
        } else {
          const pv = pathView(u);
          camera.position.copy(pv.pos);
          camera.lookAt(pv.look);
          city.tick(clock, camera.position);
          tickPieces(clock);
          composer.render();
        }
        canvas.classList.add("is-drawn");
      };
      raf = requestAnimationFrame(loop);
      window.addEventListener("resize", resize);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("resize", resize);
        for (const c of [composer, roomComposer, spaceComposer]) c.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      stopped = true;
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("header-clear");
      cleanup();
    };
  }, [stations, n]);

  const showText = near >= 0 || !!room || progress < 0.02;

  return (
    <div ref={wrapRef} className="exp" style={{ height: `${(n * 3 + 4) * 100}svh` }}>
      <div className="exp-stage">
        <canvas ref={canvasRef} className="exp-canvas" aria-hidden="true" />
        {/* Black cuts: between space and the city, and at each tower's way in and out. */}
        <div className="exp-fade" style={{ opacity: fadeAt(progress, n) }} aria-hidden="true" />
        <div className={`exp-ui ${showText ? "has-text" : ""}`}>
          <a href="/" className="exp-back" data-ui>
            ← Classic portfolio
          </a>

          <div className={`exp-intro ${progress < 0.02 ? "is-on" : ""}`}>
            <h1 className="exp-title">Antoine Smolar</h1>
          </div>

          {stations.map((s, i) => (
            <section key={s.path} aria-labelledby={`st-${i}`}>
              <div className={`exp-station ${near === i ? "is-on" : ""}`}>
                <p className="exp-eyebrow" style={{ color: s.color }}>
                  {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                </p>
                <h2 id={`st-${i}`} className="exp-h2">{s.title}</h2>
                <p className="exp-lede">{s.line}</p>
              </div>
              {s.projects.map((p, k) => {
                const on = room?.s === i && room.k === k;
                return (
                  <article key={p.id} className={`exp-station exp-room ${on ? "is-on" : ""}`} data-ui={on ? "" : undefined} aria-label={p.name}>
                    <p className="exp-eyebrow" style={{ color: s.color }}>
                      {s.title} · {String(k + 1).padStart(2, "0")} / {String(s.projects.length).padStart(2, "0")}
                    </p>
                    <h3 className="exp-h2">{p.name}</h3>
                    {p.period && <p className="exp-period">{p.period}</p>}
                    <p className="exp-lede">{p.description}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <a href={p.href} className="btn btn-primary" tabIndex={on ? 0 : -1}>Read the full case</a>
                      {p.url && (
                        <a href={p.url} className="btn btn-secondary" target="_blank" rel="noopener" tabIndex={on ? 0 : -1}>
                          {p.urlLabel ?? "Visit the site"} ↗
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          ))}

          <ExperienceEnd on={progress > 0.97} />
        </div>
      </div>
    </div>
  );
}
