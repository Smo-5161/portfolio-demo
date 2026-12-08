// Things the city walk passes on its way from tower to tower, so the route feels lived in:
// a tunnel of steel gantries, a steel truss bridge overhead, an office floor the camera flies
// straight through, neon signs hanging from cables, and a monorail crossing with a moving train.
// Each piece is built in its own frame: z along the route, x across it, y up from the camera's
// height there; `place` turns that frame into the city's.
import type { Group, Material, Object3D, Scene } from "three";
import { bodyTexture } from "./landmark";
import { SIGN_WORDS } from "./layout";

type Three = typeof import("three");
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const NEON = ["#ff3fb4", "#3fe0ff", "#ffc23f", "#b07bff", "#3fffc8"];

export type Spot = { x: number; y: number; z: number; angle: number; ground: number };
export type SetPiece = "gantries" | "truss" | "office" | "signs" | "monorail";
/** Ground each piece takes, in its own frame (x across, z along): city towers stay off it. */
const SPAN: Record<SetPiece, [number, number]> = { gantries: [12, 24], truss: [31, 4], office: [16, 15], signs: [19, 5], monorail: [61, 4] };
export function occupies(kind: SetPiece, s: Spot, x: number, z: number) {
  const dx = x - s.x, dz = z - s.z, c = Math.cos(s.angle), n = Math.sin(s.angle);
  const across = dx * c - dz * n, along = dx * n + dz * c;
  return Math.abs(across) < SPAN[kind][0] && Math.abs(along) < SPAN[kind][1];
}

export function buildSetPieces(THREE: Three, scene: Scene, pieces: { kind: SetPiece; spot: Spot }[]) {
  const steel = new THREE.MeshBasicMaterial({ color: 0x232a33 });
  const steelLight = new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.75) });
  const neon = (hex: string, k = 2.2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
  const box = (w: number, h: number, d: number, mat: Material, x: number, y: number, z: number, parent: Object3D) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const updates: ((t: number) => void)[] = [];

  const place = (g: Group, s: Spot) => {
    g.position.set(s.x, s.y, s.z);
    g.rotation.y = s.angle;
    scene.add(g);
  };

  // A run of square steel frames lined with neon: the camera threads through them.
  const gantries = (s: Spot) => {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const z = (k - 2) * 9, col = neon(NEON[k % NEON.length]);
      box(0.9, 20, 0.9, steel, -10, 0, z, g);
      box(0.9, 20, 0.9, steel, 10, 0, z, g);
      box(21, 0.9, 0.9, steel, 0, 10, z, g);
      box(21, 0.9, 0.9, steel, 0, -10, z, g);
      box(19, 0.15, 0.15, col, 0, 9.4, z, g);
      box(0.15, 18.8, 0.15, col, -9.4, 0, z, g);
      box(0.15, 18.8, 0.15, col, 9.4, 0, z, g);
    }
    place(g, s);
  };

  // A steel truss bridge across the route, just above the camera.
  const truss = (s: Spot) => {
    const g = new THREE.Group();
    const L = 60, y = 6, bay = 3;
    for (const z of [-1.6, 1.6]) { box(L, 0.6, 0.6, steel, 0, y, z, g); box(L, 0.6, 0.6, steel, 0, y + 3, z, g); }
    const pts: number[] = [];
    for (let x = -L / 2; x < L / 2; x += bay) {
      for (const z of [-1.6, 1.6]) pts.push(x, y, z, x + bay, y + 3, z, x + bay, y, z, x + bay, y + 3, z);
      pts.push(x, y, -1.6, x, y, 1.6, x, y + 3, -1.6, x, y + 3, 1.6);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(lg, steelLight));
    for (let x = -L / 2 + 4; x < L / 2; x += 8) box(0.8, 0.12, 0.8, neon("#ffe6c0", 2.5), x, y - 0.4, 0, g); // lamps underneath
    place(g, s);
  };

  // An office floor inside a block that straddles the route: the camera crosses it through
  // the glass, past desks, screens and ceiling lights.
  const office = (s: Spot) => {
    const g = new THREE.Group();
    const W = 26, D = 24, H = 7.2;
    const body = (h: number, y: number) => {
      const t = new THREE.CanvasTexture(bodyTexture());
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(W / 8, h / 8);
      box(W, h, D, new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.85, 0.85, 0.9) }), 0, y, 0, g);
    };
    const below = s.y - H / 2 - s.ground;
    if (below > 1) body(below, -H / 2 - below / 2);
    body(26, H / 2 + 13);
    box(W, 0.4, D, new THREE.MeshBasicMaterial({ color: 0x1a1d22 }), 0, -H / 2, 0, g); // floor
    box(W, 0.4, D, new THREE.MeshBasicMaterial({ color: 0x0c0e12 }), 0, H / 2, 0, g); // ceiling
    const light = neon("#fff4e0", 1.6);
    for (const x of [-8, 0, 8]) for (const z of [-8, -2.7, 2.7, 8]) box(4, 0.08, 1.2, light, x, H / 2 - 0.3, z, g);
    for (const x of [-11, 11]) for (const z of [-7, 0, 7]) box(0.6, H, 0.6, new THREE.MeshBasicMaterial({ color: 0x2a2f36 }), x, 0, z, g);
    const desk = new THREE.MeshBasicMaterial({ color: 0x3a3f47 });
    const screens = ["#3fe0ff", "#3fffc8", "#b07bff"].map((c) => neon(c, 0.75));
    let n = 0;
    for (const x of [-8, -5, 5, 8]) for (let z = -9; z <= 9; z += 3) {
      box(2, 0.1, 1.1, desk, x, -H / 2 + 1, z, g);
      box(0.9, 0.55, 0.05, screens[n++ % screens.length], x, -H / 2 + 1.45, z - 0.3, g);
    }
    // Glass on all four sides, with mullions.
    const glass = new THREE.MeshBasicMaterial({ color: 0x6fb8c8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
    for (const z of [-D / 2, D / 2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glass);
      p.position.set(0, 0, z);
      g.add(p);
      for (let x = -W / 2; x <= W / 2; x += 2.6) box(0.12, H, 0.12, steel, x, 0, z, g);
    }
    for (const x of [-W / 2, W / 2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(D, H), glass);
      p.rotation.y = Math.PI / 2;
      p.position.set(x, 0, 0);
      g.add(p);
    }
    place(g, s);
  };

  // Neon signs hanging from cables strung across the route, swaying a little.
  const signs = (s: Spot) => {
    const g = new THREE.Group();
    const pts = [-18, 9, -2, 18, 9, -2, -18, 9.5, 3, 18, 9.5, 3];
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(lg, steelLight));
    const hung: Object3D[] = [];
    [-11, -4, 5, 12].forEach((x, k) => {
      const word = SIGN_WORDS[(k * 3 + 1) % SIGN_WORDS.length], col = NEON[k % NEON.length];
      const c = document.createElement("canvas");
      c.width = 128; c.height = 512;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#07040d"; ctx.fillRect(0, 0, 128, 512);
      ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.strokeRect(8, 8, 112, 496);
      ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const letters = word.slice(0, 8).split("");
      ctx.font = `700 ${Math.min(80, 440 / letters.length)}px ${FONT}`;
      letters.forEach((ch, i) => ctx.fillText(ch, 64, 40 + ((i + 0.5) * 440) / letters.length));
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const pivot = new THREE.Group();
      pivot.position.set(x, 9, k % 2 ? 3 : -2);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6.4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
      sign.position.y = -3.6;
      pivot.add(sign);
      g.add(pivot);
      hung.push(pivot);
    });
    updates.push((t) => hung.forEach((p, k) => { p.rotation.z = Math.sin(t * 0.9 + k) * 0.04; p.rotation.x = Math.sin(t * 0.7 + k * 2) * 0.03; }));
    place(g, s);
  };

  // An elevated monorail across the route, with a train going back and forth above the camera.
  const monorail = (s: Spot) => {
    const g = new THREE.Group();
    const L = 120, y = 9;
    box(L, 1.2, 2.2, steel, 0, y, 0, g);
    box(L, 0.12, 0.12, neon("#3fe0ff", 2), 0, y - 0.7, 1.15, g);
    for (const x of [-30, 30, -56, 56]) box(1.6, y + s.y - s.ground, 1.6, steel, x, (y - (s.y - s.ground)) / 2, 0, g);
    const train = new THREE.Group();
    const shell = new THREE.MeshBasicMaterial({ color: 0x1c2128 });
    const windows = neon("#ffd9a0", 1.8);
    for (let k = 0; k < 4; k++) {
      box(11, 3, 3, shell, k * 11.6, 0, 0, train);
      box(10, 0.9, 3.05, windows, k * 11.6, 0.4, 0, train);
    }
    train.position.y = y + 2.2;
    g.add(train);
    updates.push((t) => { train.position.x = Math.sin(t * 0.15) * 45 - 17; });
    place(g, s);
  };

  const build = { gantries, truss, office, signs, monorail };
  for (const p of pieces) build[p.kind](p.spot);
  return (t: number) => updates.forEach((u) => u(t));
}
