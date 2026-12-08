// Things the city walk passes on its way from tower to tower, so the city feels lived in: an
// elevated road with traffic and street lamps, a glass footbridge between two buildings, an
// office floor the camera flies straight through, signs hanging from cables, a tower crane on
// a building site, and a monorail crossing with a moving train.
// Each piece is built in its own frame: z along the route, x across it, y up from the camera's
// height there; `place` turns that frame into the city's.
import type { Group, Material, Object3D, Scene } from "three";
import { bodyTexture } from "./landmark";
import { SIGN_WORDS } from "./layout";

type Three = typeof import("three");
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const NEON = ["#ff3fb4", "#3fe0ff", "#ffc23f", "#b07bff", "#3fffc8"];

export type Spot = { x: number; y: number; z: number; angle: number; ground: number };
export type SetPiece = "viaduct" | "footbridge" | "office" | "signs" | "crane" | "monorail";
/** Ground each piece takes, in its own frame (x across, z along): city towers stay off it. */
const SPAN: Record<SetPiece, [number, number]> = {
  viaduct: [71, 7], footbridge: [24, 6], office: [16, 15], signs: [19, 5], crane: [32, 6], monorail: [61, 4],
};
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

  // An elevated road across the route, below the camera: cars in both directions, guard rails
  // and street lamps.
  const viaduct = (s: Spot) => {
    const g = new THREE.Group();
    const L = 140, y = -15, concrete = new THREE.MeshBasicMaterial({ color: 0x2b2a2e });
    box(L, 1.4, 11, concrete, 0, y, 0, g);
    for (const z of [-5.4, 5.4]) box(L, 0.9, 0.3, new THREE.MeshBasicMaterial({ color: 0x45464c }), 0, y + 1.1, z, g);
    for (const x of [-50, -20, 20, 50]) box(3, y + s.y - s.ground, 3, concrete, x, (y - (s.y - s.ground)) / 2 - 0.7, 0, g);
    const lampLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.8), toneMapped: false });
    for (let x = -L / 2 + 6; x < L / 2; x += 14) {
      const z = x % 28 === 0 ? -5.2 : 5.2;
      box(0.2, 6, 0.2, steel, x, y + 3.6, z, g);
      box(1.6, 0.25, 0.5, lampLight, x, y + 6.6, z * 0.85, g);
    }
    // Cars: a body, and a light at each end (white ahead, red behind).
    const bodies = ["#7a1f1f", "#d8d8d8", "#1f2f4a", "#2a2a2a", "#b38b2c"].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.35) }));
    const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.2), toneMapped: false });
    const tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.1, 0.08), toneMapped: false });
    const cars: { o: Group; lane: number; speed: number; off: number }[] = [];
    for (let k = 0; k < 14; k++) {
      const lane = k % 2 ? 1 : -1, car = new THREE.Group();
      box(4.2, 1.3, 1.9, bodies[k % bodies.length], 0, 0, 0, car);
      box(2.4, 0.8, 1.7, bodies[(k + 2) % bodies.length], -0.3 * lane, 0.9, 0, car);
      box(0.1, 0.3, 1.5, lane > 0 ? head : tail, 2.12, 0, 0, car);
      box(0.1, 0.3, 1.5, lane > 0 ? tail : head, -2.12, 0, 0, car);
      car.position.set(0, y + 1.4, lane * 2.6);
      g.add(car);
      cars.push({ o: car, lane, speed: 9 + (k % 5) * 1.6, off: k * 23 });
    }
    updates.push((t) => cars.forEach((c) => { c.o.position.x = ((((t * c.speed + c.off) * c.lane) % L) + L * 1.5) % L - L / 2; }));
    place(g, s);
  };

  // A glass footbridge between two buildings, just above the camera, people's lights inside.
  const footbridge = (s: Spot) => {
    const g = new THREE.Group();
    const L = 28, y = 6;
    const frame = new THREE.MeshBasicMaterial({ color: 0x3a3f47 });
    box(L, 0.4, 3.2, frame, 0, y, 0, g);
    box(L, 0.3, 3.2, frame, 0, y + 3, 0, g);
    for (let x = -L / 2; x <= L / 2; x += 2.8) for (const z of [-1.6, 1.6]) box(0.15, 3, 0.15, frame, x, y + 1.5, z, g);
    const glass = new THREE.MeshBasicMaterial({ color: 0x8fc4d0, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    for (const z of [-1.6, 1.6]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(L, 3), glass);
      p.position.set(0, y + 1.5, z);
      g.add(p);
    }
    box(L - 1, 0.06, 0.5, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.15, 0.9), toneMapped: false }), 0, y + 2.8, 0, g);
    for (const x of [-L / 2 - 4, L / 2 + 4]) {
      const t = new THREE.CanvasTexture(bodyTexture());
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, 60 / 13.6);
      const h = 60;
      box(8, h, 10, new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.8, 0.8, 0.85) }), x, (s.ground - s.y) + h / 2, 0, g);
    }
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
      t.repeat.set(W / 9, h / 13.6);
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
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6.4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, color: new THREE.Color(0.75, 0.75, 0.75) }));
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
    box(L, 0.12, 0.12, neon("#3fe0ff", 0.8), 0, y - 0.7, 1.15, g);
    for (const x of [-30, 30, -56, 56]) box(1.6, y + s.y - s.ground, 1.6, steel, x, (y - (s.y - s.ground)) / 2, 0, g);
    const train = new THREE.Group();
    const shell = new THREE.MeshBasicMaterial({ color: 0x1c2128 });
    const windows = neon("#ffd9a0", 1.1);
    for (let k = 0; k < 4; k++) {
      box(11, 3, 3, shell, k * 11.6, 0, 0, train);
      box(10, 0.9, 3.05, windows, k * 11.6, 0.4, 0, train);
    }
    train.position.y = y + 2.2;
    g.add(train);
    updates.push((t) => { train.position.x = Math.sin(t * 0.15) * 45 - 17; });
    place(g, s);
  };

  // A tower crane on a building site beside the route, its jib slowly turning, a red light on top.
  const crane = (s: Spot) => {
    const g = new THREE.Group();
    const base = s.ground - s.y, H = 70, yellow = new THREE.MeshBasicMaterial({ color: 0x8a6a12 });
    const X = 26; // beside the route, not on it
    const mast = new THREE.Group();
    mast.position.set(X, base, 0);
    const pts: number[] = [];
    for (let y = 0; y < H; y += 2.4) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((p, i, all) => [p, all[(i + 1) % 4]]))
      pts.push(a[0], y, a[1], b[0], y + 2.4, b[1]);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(x, 0, z, x, H, z);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    mast.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.45, 0.12) })));
    g.add(mast);
    const head = new THREE.Group();
    head.position.set(X, base + H, 0);
    box(56, 1.4, 1.4, yellow, 14, 0, 0, head); // jib
    box(3, 2.2, 2.2, yellow, -10, -0.2, 0, head); // counterweight
    box(2.4, 2, 2.4, new THREE.MeshBasicMaterial({ color: 0x2b2f36 }), 0, -1.6, 0, head); // cab
    box(0.06, 12, 0.06, steel, 30, -6, 0, head); // hook cable
    box(1.2, 1.2, 1.2, yellow, 30, -12.5, 0, head);
    const blink = new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 0.1, 0.05), toneMapped: false });
    box(0.5, 0.5, 0.5, blink, 41.5, 1, 0, head);
    g.add(head);
    updates.push((t) => { head.rotation.y = t * 0.05; blink.color.setRGB(Math.sin(t * 3) > 0.6 ? 2 : 0.15, 0.05, 0.03); });
    place(g, s);
  };

  const build = { viaduct, footbridge, office, signs, crane, monorail };
  for (const p of pieces) build[p.kind](p.spot);
  return (t: number) => updates.forEach((u) => u(t));
}
