"use client";

// The city walk (/experience): scrolling moves the camera deeper and deeper into the night
// city, winding between the buildings below the roofs, past one tower per portfolio section. Each project is a lit
// floor: resting the pointer on it flies the camera into that floor and opens the project;
// moving away closes it. On touch screens a tap opens it.
// - Scene: the night city (city/scene.ts, PBR materials in city/materials.ts), surface detail
//   (city/greebles.ts), rain (city/atmosphere.ts) and the section towers (city/landmark.ts).
// - Look: ACES tone mapping, soft shadows from the moon, an environment map for reflections, then
//   GTAO, bloom on what is brighter than 1 (neon, signs, a few windows), slight chromatic
//   aberration and a vignette, colour grading. Puddles on the route reflect the city (planar
//   reflection, desktop only). Phones skip shadows and GTAO and get less rain.
// - All text is HTML over the canvas: section titles, a list of each tower's projects (also the
//   keyboard and screen-reader way in), and the project panel. Without WebGL the walk still
//   works as text over the night gradient.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Mesh, WebGLRenderer } from "three";
import { buildCityScene } from "./city/scene";
import { buildGreebles } from "./city/greebles";
import { buildRain, CA_VIGNETTE, GRADE } from "./city/atmosphere";
import { nightEnvironment } from "./city/materials";
import { buildLandmark, tunnelHeight, TOWER_W, type Landmark } from "./city/landmark";
import { buildSetPieces, occupies, type SetPiece, type Spot } from "./city/setpieces";
import { buildSpace } from "./city/space";
import ExperienceEnd from "./ExperienceEnd";
import { BEND_FRAGMENT } from "@/lib/bend-shader";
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
type Floor = { s: number; k: number };

/** The winding route through the city, below the roofs (x, height, z). */
const ROUTE: V3[] = [
  [-20, 36, 20], [-4, 34, 60], [-30, 38, 100], [-6, 36, 140], [-34, 40, 185],
  [-8, 36, 230], [-32, 38, 275], [-12, 34, 320], [-30, 36, 365], [-6, 34, 410],
  [-32, 38, 455], [-10, 36, 500], [-30, 34, 545], [-12, 36, 590], [-28, 32, 640], [-18, 24, 710],
];
const LANE = 13; // half-width kept clear around the route
/** What the route passes between the towers, and where (share of its length). Each piece
 *  sits just after a tower, so it is behind the camera while the next tower is in view, and
 *  each kind appears once (the viaduct twice, at both ends, below the camera). */
const PIECES: [SetPiece, number][] = [
  ["viaduct", 0.06], ["footbridge", 0.235], ["office", 0.475], ["crane", 0.73], ["viaduct", 0.93],
];
/** The opening shot, high above the city; the first scroll dives from it into the streets. */
const OVERVIEW = { pos: [-10, 175, -150] as V3, look: [-15, 40, 160] as V3 };
/** The closing shot: high above the far end of the city, looking back over it. */
const FAREWELL = { pos: [-10, 240, 860] as V3, look: [-15, 30, 360] as V3 };
// Scroll phases: the Earth from space, a fast zoom down to the city (a cut through black at
// SPACE_IN), the dive into the streets, the walk, a climb out of the streets up to the sky
// above the far side of the city, then a cut at SPACE_OUT back into space, pulling away from
// the Earth, now dark, while the contact details appear.
const SPACE_IN = 0.07;
const DIVE: [number, number] = [0.075, 0.13];
const ROUTE_END = 0.85;
const RISE_END = 0.915;
const SPACE_OUT = 0.93;
const CUT = 0.012; // half-width of each cut through black
// Pieces that need their ground empty; the others leave room for low buildings beneath them.
const SOLID: SetPiece[] = ["office", "footbridge", "crane"];

// The Earth shots bend a little under the pointer (lib/bend-shader.ts).
const BEND = {
  uniforms: { tDiffuse: { value: null }, uMouse: { value: [0.5, 0.5] }, uAmt: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: BEND_FRAGMENT,
};
/** Opacity of the black cut at scroll u. */
const cutAt = (u: number) => Math.max(0, 1 - Math.abs(u - SPACE_IN) / CUT, 1 - Math.abs(u - SPACE_OUT) / CUT);
const OPEN_DELAY = 280; // ms the pointer rests on a floor before it opens
const CLOSE_DELAY = 380; // ms away from the floor and the panel before it closes

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const same = (a: Floor | null, b: Floor | null) => !!a && !!b && a.s === b.s && a.k === b.k;

/** Scroll ranges where the camera holds beside each tower (after the dive). */
const holdRanges = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const size = (ROUTE_END - DIVE[1]) / n, start = DIVE[1] + i * size;
    return [start + size * 0.38, start + size * 0.9];
  });
/** Where each tower stands along the route (share of its length). */
const towerAt = (n: number, i: number) => 0.14 + (i + 0.5) * (0.74 / n);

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
      const { ShaderPass } = await import("three/examples/jsm/postprocessing/ShaderPass.js");
      const { GTAOPass } = await import("three/examples/jsm/postprocessing/GTAOPass.js");
      if (stopped) return;

      let renderer: WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !small;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const env = nightEnvironment(THREE, renderer);
      scene.environment = env;
      const camera = new THREE.PerspectiveCamera(small ? 68 : 56, 1, 0.5, 2200);
      const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
      const route = new THREE.CatmullRomCurve3(ROUTE.map(v3), false, "centripetal");
      const up = new THREE.Vector3(0, 1, 0);

      // Section towers beside the route, on its right, facing the point the camera holds at,
      // and far enough from every part of the route that the camera never brushes them.
      const n = stations.length;
      const samples = route.getSpacedPoints(300);
      const roomFrom = (q: { x: number; z: number }) => Math.min(...samples.map((r) => Math.hypot(r.x - q.x, r.z - q.z)));
      const placed = stations.map((_, i) => {
        const t = towerAt(n, i);
        const p = route.getPointAt(t), dir = route.getTangentAt(t).setY(0).normalize();
        const right = dir.clone().cross(up).normalize(); // screen right when facing along the route
        let side = 28;
        const spotFor = (d: number) => p.clone().addScaledVector(right, d).addScaledVector(dir, 10);
        while (side < 70 && roomFrom(spotFor(side)) < TOWER_W / 2 + 16) side += 4;
        const at = spotFor(side);
        const hold = route.getPointAt(t - 0.068);
        const face = new THREE.Vector2(hold.x - at.x, hold.z - at.z).normalize();
        return { t, at, hold, face: [face.x, face.y] as [number, number] };
      });

      // Set pieces along the route, each in the frame of the route at that point.
      const spotAt = (t: number): Spot => {
        const p = route.getPointAt(t), d = route.getTangentAt(t);
        return { x: p.x, y: p.y, z: p.z, angle: Math.atan2(d.x, d.z), ground: Math.max(0, flatLand(p.x, p.z)) };
      };
      const pieces = PIECES.map(([kind, t]) => ({ kind, spot: spotAt(t) }));
      // The monorail runs along x straight through the second tower, by an opening in its
      // upper storeys (the track sits just below the middle of the opening).
      const railTower = Math.min(1, n - 1);
      const railGround = Math.max(1, flatLand(placed[railTower].at.x, placed[railTower].at.z));
      const tunnel = tunnelHeight(railGround, stations[railTower].projects.length);
      pieces.push({ kind: "monorail", spot: { x: placed[railTower].at.x, y: tunnel - 10, z: placed[railTower].at.z, angle: 0, ground: railGround } });

      // Keep clear: a narrow lane along the route, the tower plots, each tower's sightline and
      // the ground the set pieces stand on.
      const lane = samples;
      const nearSegment = (x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }, r: number) => {
        const abx = b.x - a.x, abz = b.z - a.z, k = clamp01(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz));
        return Math.hypot(x - (a.x + abx * k), z - (a.z + abz * k)) < r;
      };
      // Under the camera's path only low buildings, so the streets stay full but never block it.
      const clear = (x: number, z: number): "empty" | "low" | false => {
        if (placed.some((pl) => Math.hypot(x - pl.at.x, z - pl.at.z) < TOWER_W / 2 + 9)) return "empty";
        if (pieces.some((pc) => SOLID.includes(pc.kind) && occupies(pc.kind, pc.spot, x, z))) return "empty";
        if (lane.some((q) => Math.abs(q.x - x) < LANE && Math.abs(q.z - z) < LANE && Math.hypot(q.x - x, q.z - z) < LANE)) return "low";
        if (placed.some((pl) => Math.hypot(x - pl.hold.x, z - pl.hold.z) < 24 || nearSegment(x, z, pl.hold, pl.at, 10))) return "low";
        if (pieces.some((pc) => occupies(pc.kind, pc.spot, x, z))) return "low";
        return false;
      };
      const city = buildCityScene(THREE, Reflector, scene, {
        small, signs: false, clear, neon: 0.45, lift: true, streets: true, env, focus: samples,
        flat: true, infill: true, extent: { i: [-45, 45], j: [-30, 95] }, // out to the horizon
      });
      const greebles = buildGreebles(THREE, scene, city.towers, samples, flatLand, small);
      const rain = buildRain(THREE, scene, small);
      // Moonlight: the one shadow-casting light, its shadow box following the camera.
      const moon = new THREE.DirectionalLight(0x8ea4ff, 0.55);
      moon.castShadow = !small;
      moon.shadow.mapSize.set(2048, 2048);
      Object.assign(moon.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 420 });
      moon.shadow.camera.updateProjectionMatrix();
      moon.shadow.bias = -0.0004;
      moon.shadow.normalBias = 0.35;
      scene.add(moon, moon.target);
      const space = buildSpace(THREE);
      const towers: Landmark[] = stations.map((s, i) =>
        buildLandmark(
          THREE, scene,
          { x: placed[i].at.x, z: placed[i].at.z, face: placed[i].face, label: s.label, color: s.color, floors: s.projects.map((p) => p.short), ...(i === railTower && { tunnel }) },
          Math.max(1, flatLand(placed[i].at.x, placed[i].at.z)),
        ),
      );

      const tickPieces = buildSetPieces(THREE, scene, pieces);

      // Scroll → distance along the route: slow into each tower, hold, move on; once in the
      // streets the camera never climbs out of them.
      const keys: [number, number][] = [[DIVE[1], 0]];
      holds.forEach(([a, b], i) => { keys.push([a, placed[i].t - 0.075], [b, placed[i].t - 0.062]); });
      keys.push([ROUTE_END, 1]);
      const along = (u: number) => {
        if (u <= DIVE[1]) return 0;
        let k = 0;
        while (k < keys.length - 2 && u > keys[k + 1][0]) k++;
        const [ua, sa] = keys[k], [ub, sb] = keys[k + 1];
        return lerp(sa, sb, smooth(clamp01((u - ua) / Math.max(1e-6, ub - ua))));
      };
      // How much the camera turns towards tower i at scroll u (0 far from it, 1 while holding).
      const turn = (u: number, i: number) => {
        const [a, b] = holds[i];
        return smooth(clamp01((u - (a - 0.05)) / 0.05)) * (1 - smooth(clamp01((u - b) / 0.05)));
      };
      const overPos = v3(OVERVIEW.pos), overLook = v3(OVERVIEW.look);
      const endPos = route.getPointAt(1), endLook = endPos.clone().addScaledVector(route.getTangentAt(1), 30).add(new THREE.Vector3(0, -2, 0));
      const farPos = v3(FAREWELL.pos), farLook = v3(FAREWELL.look);
      const pathView = (u: number) => {
        // Closing: out of the streets (straight up first, clear of the roofs), then back over
        // the far side of the city, turning to look back across it.
        if (u > ROUTE_END) {
          const e = smooth(clamp01((u - ROUTE_END) / (RISE_END - ROUTE_END)));
          const pos = endPos.clone().lerp(farPos, smooth(clamp01(e * 1.4 - 0.4)));
          pos.y = lerp(endPos.y, farPos.y, smooth(clamp01(e * 1.6)));
          return { pos, look: endLook.clone().lerp(farLook, e) };
        }
        const t = clamp01(along(u));
        const pos = route.getPointAt(t);
        const look = route.getPointAt(Math.min(1, t + 0.03)).add(new THREE.Vector3(0, -2, 0));
        // Opening: from high above, dive into the first street.
        const dive = smooth(clamp01((u - DIVE[0]) / (DIVE[1] - DIVE[0])));
        if (dive < 1) return { pos: overPos.clone().lerp(pos, dive), look: overLook.clone().lerp(look, dive) };
        placed.forEach((pl, i) => {
          const w = turn(u, i);
          if (w <= 0) return;
          // Rise to the height of the project floors, and turn partly towards the tower so it
          // stands right of centre, the text on the left.
          pos.y = lerp(pos.y, towers[i].mid + 2, w);
          look.lerp(new THREE.Vector3(pl.at.x, towers[i].mid, pl.at.z), w * 0.45);
          look.y = lerp(look.y, towers[i].mid, w);
        });
        return { pos, look };
      };

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const W0 = window.innerWidth, H0 = window.innerHeight;
      if (!small) {
        const gtao = new GTAOPass(scene, camera, W0, H0);
        gtao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 12 });
        gtao.blendIntensity = 0.9;
        composer.addPass(gtao);
      }
      // Bloom only on what is brighter than 1 (neon, signs, beacons, a few windows).
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(W0, H0), small ? 0.6 : 0.75, 0.55, 1.0));
      composer.addPass(new ShaderPass(CA_VIGNETTE));
      composer.addPass(new OutputPass());
      const grade = new ShaderPass(GRADE);
      composer.addPass(grade);
      const spaceComposer = new EffectComposer(renderer);
      spaceComposer.addPass(new RenderPass(space.scene, space.camera));
      const bend = new ShaderPass(BEND);
      spaceComposer.addPass(bend);
      spaceComposer.addPass(new OutputPass());
      const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, amt: 0, moved: 0 };

      const resize = () => {
        const W = window.innerWidth, H = window.innerHeight;
        renderer.setSize(W, H, false);
        composer.setSize(W, H);
        spaceComposer.setSize(W, H);
        bend.uniforms.uAspect.value = W / H;
        const k = renderer.getPixelRatio() * (small ? 0.35 : 0.5);
        city.water.getRenderTarget().setSize(Math.round(W * k), Math.round(H * k));
        city.puddles?.getRenderTarget().setSize(Math.round(W * k * 0.7), Math.round(H * k * 0.7));
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        space.resize(W / H);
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
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = 1 - e.clientY / window.innerHeight;
        mouse.moved = 1;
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

      let u = target.u, last = performance.now(), clock = 0, raf = 0;
      const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
      const goalPos = new THREE.Vector3(), goalLook = new THREE.Vector3();
      const floorPos = new THREE.Vector3(), floorLook = new THREE.Vector3();
      let zoom = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        clock += dt; last = now;
        u = lerp(u, target.u, 1 - Math.exp(-dt * 2.5)); // glides a little behind the scroll
        const o = ui.current.open, h = ui.current.hover;
        // The camera stays on the route (only the scroll is smoothed, so it can never cut
        // through a building); opening a floor blends towards that floor's view, and moving to
        // another floor glides the target, both damped.
        if (o) {
          const fv = towers[o.s].floorView(o.k);
          goalPos.set(fv.pos[0], fv.pos[1], fv.pos[2]);
          goalLook.set(fv.look[0], fv.look[1], fv.look[2]);
          if (zoom < 0.01) { floorPos.copy(goalPos); floorLook.copy(goalLook); }
        }
        const kf = 1 - Math.exp(-dt * 3.5);
        floorPos.lerp(goalPos, kf);
        floorLook.lerp(goalLook, kf);
        zoom = lerp(zoom, o ? 1 : 0, 1 - Math.exp(-dt * 3));
        const pv = pathView(u), z = smooth(zoom);
        camPos.copy(pv.pos).lerp(floorPos, z);
        camLook.copy(pv.look).lerp(floorLook, z);
        camera.position.copy(camPos);
        camera.lookAt(camLook);
        towers.forEach((tw, s) => tw.floors.forEach((f, i) => {
          const goal = same(o, { s, k: i }) ? 0.85 : same(h, { s, k: i }) ? 1.05 : 0.65;
          const v = lerp(f.mats[0].color.r, goal, 0.15);
          f.mats.forEach((m) => m.color.setRGB(v, v, v));
        }));
        city.tick(clock);
        grade.uniforms.uTime.value = clock;
        greebles.tick(clock);
        rain.tick(clock, camera.position, pieces.some((pc) => pc.kind === "office" && occupies(pc.kind, pc.spot, camera.position.x, camera.position.z)));
        moon.position.set(camera.position.x + 60, camera.position.y + 140, camera.position.z + 35);
        moon.target.position.copy(camera.position);
        tickPieces(clock);
        if (u < SPACE_IN || u > SPACE_OUT) {
          // In space: zooming in at the start, pulling out over the dark Earth at the end.
          const zoomIn = Math.pow(clamp01(u / SPACE_IN), 1.6);
          const zoomOut = 1 - smooth(clamp01((u - SPACE_OUT) / (1 - SPACE_OUT)));
          space.update(clock, u < SPACE_IN ? zoomIn : zoomOut, u < SPACE_IN ? 0 : 1);
          const km = 1 - Math.exp(-dt * 6);
          mouse.x += (mouse.tx - mouse.x) * km;
          mouse.y += (mouse.ty - mouse.y) * km;
          mouse.amt += ((mouse.moved ? 1 : 0.25) - mouse.amt) * (1 - Math.exp(-dt * 2.5));
          mouse.moved = Math.max(0, mouse.moved - dt * 1.5);
          bend.uniforms.uMouse.value = [mouse.x, mouse.y];
          bend.uniforms.uAmt.value = mouse.amt;
          bend.uniforms.uTime.value = clock;
          spaceComposer.render();
        } else {
          composer.render();
        }
        canvas.classList.add("is-drawn");
      };
      raf = requestAnimationFrame(loop);
      window.addEventListener("resize", resize);

      cleanup = () => {
        cancelAnimationFrame(raf);
        env.dispose();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("resize", resize);
        composer.dispose();
        spaceComposer.dispose();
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
    <div ref={wrapRef} className="exp" style={{ height: `${(stations.length * 3 + 6) * 100}svh` }}>
      <div className="exp-stage">
        <canvas ref={canvasRef} className="exp-canvas" aria-hidden="true" />
        {/* Black cuts between space and the city. */}
        <div className="exp-fade" style={{ opacity: cutAt(progress) }} aria-hidden="true" />
        <div className={`exp-ui ${(active >= 0 || progress < 0.02) && !open ? "has-text" : ""}`}>
          <a href="/" className="exp-back" data-ui>
            ← Classic portfolio
          </a>

          <div className={`exp-intro ${progress < 0.02 ? "is-on" : ""}`}>
            <h1 className="exp-title">Antoine Smolar</h1>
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
              {/* Keyed by project: moving to another floor fades the content across. */}
              <div key={proj.id} className="exp-panel-body">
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
              </div>
            </aside>
          )}

          <ExperienceEnd on={progress > 0.97} />
        </div>
      </div>
    </div>
  );
}
