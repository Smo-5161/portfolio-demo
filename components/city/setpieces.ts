// Things the city walk passes on its way from tower to tower, so the city feels lived in: an
// elevated road with traffic and street lamps, a glass footbridge between two buildings, an
// glass office block the camera flies straight through, a tower crane on a building site, and a
// monorail crossing with a moving train.
// Each piece is built in its own frame: z along the route, x across it, y up from the camera's
// height there; `place` turns that frame into the city's.
import type { Group, Material, Object3D, Scene } from "three";
import { bodyTexture } from "./landmark";

type Three = typeof import("three");

export type Spot = { x: number; y: number; z: number; angle: number; ground: number };
export type SetPiece = "viaduct" | "footbridge" | "office" | "crane" | "monorail";
/** Ground each piece takes, in its own frame (x across, z along): city towers stay off it. */
const SPAN: Record<SetPiece, [number, number]> = {
  viaduct: [361, 7], footbridge: [24, 6], office: [16, 15], crane: [32, 6], monorail: [301, 4],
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
    const L = 720, y = -15, concrete = new THREE.MeshBasicMaterial({ color: 0x2b2a2e });
    box(L, 1.4, 11, concrete, 0, y, 0, g);
    for (const z of [-5.4, 5.4]) box(L, 0.9, 0.3, new THREE.MeshBasicMaterial({ color: 0x45464c }), 0, y + 1.1, z, g);
    // Long enough to run out of sight into the haze at both ends; a pier every 40 m.
    for (let x = -L / 2 + 20; x < L / 2; x += 40) box(3, y + s.y - s.ground, 3, concrete, x, (y - (s.y - s.ground)) / 2 - 0.7, 0, g);
    const lampLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 0.85, 0.6), toneMapped: false }); // just above 1: a soft glow, not a flare
    for (let x = -L / 2 + 6, k = 0; x < L / 2; x += 14, k++) {
      const z = k % 2 ? -5.2 : 5.2;
      box(0.2, 6, 0.2, steel, x, y + 3.6, z, g);
      box(1.6, 0.25, 0.5, lampLight, x, y + 6.6, z * 0.85, g);
    }
    // Cars: a body, and a light at each end (white ahead, red behind).
    const bodies = ["#7a1f1f", "#d8d8d8", "#1f2f4a", "#2a2a2a", "#b38b2c"].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.35) }));
    const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.2), toneMapped: false });
    const tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.1, 0.08), toneMapped: false });
    const cars: { o: Group; lane: number; speed: number; off: number }[] = [];
    for (let k = 0; k < 40; k++) {
      const lane = k % 2 ? 1 : -1, car = new THREE.Group();
      box(4.2, 1.3, 1.9, bodies[k % bodies.length], 0, 0, 0, car);
      box(2.4, 0.8, 1.7, bodies[(k + 2) % bodies.length], -0.3 * lane, 0.9, 0, car);
      box(0.1, 0.3, 1.5, lane > 0 ? head : tail, 2.12, 0, 0, car);
      box(0.1, 0.3, 1.5, lane > 0 ? tail : head, -2.12, 0, 0, car);
      car.position.set(0, y + 1.4, lane * 2.6);
      g.add(car);
      cars.push({ o: car, lane, speed: 9 + (k % 5) * 1.6, off: k * 37 });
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

  // A glass office block that straddles the route: the camera crosses one of its open-plan
  // floors, past desks, screens and ceiling lights; the storeys above and below are the same.
  const office = (s: Spot) => {
    const g = new THREE.Group();
    const W = 26, D = 24, H = 7.2;
    // Every storey is an open-plan floor behind glass, from the ground to four storeys above the
    // one the camera crosses (local y = 0). Repeated parts are instanced: one draw per material.
    const low = Math.floor((s.ground - s.y + H / 2) / H), high = 4; // storeys k = low..high
    const kinds = new Map<Material, [number, number, number, number, number, number][]>();
    const add = (mat: Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
      if (!kinds.has(mat)) kinds.set(mat, []);
      kinds.get(mat)!.push([w, h, d, x, y, z]);
    };
    const slab = new THREE.MeshBasicMaterial({ color: 0x1a1d22 });
    const ceiling = new THREE.MeshBasicMaterial({ color: 0x0c0e12 });
    const light = neon("#fff4e0", 1.6);
    const column = new THREE.MeshBasicMaterial({ color: 0x2a2f36 });
    const desk = new THREE.MeshBasicMaterial({ color: 0x3a3f47 });
    const screens = ["#3fe0ff", "#3fffc8", "#b07bff"].map((c) => neon(c, 0.75));
    for (let k = low; k <= high; k++) {
      const y = k * H;
      add(slab, W, 0.4, D, 0, y - H / 2, 0);
      add(ceiling, W, 0.4, D, 0, y + H / 2, 0);
      for (const x of [-8, 0, 8]) for (const z of [-8, -2.7, 2.7, 8]) add(light, 4, 0.08, 1.2, x, y + H / 2 - 0.3, z);
      for (const x of [-11, 11]) for (const z of [-7, 0, 7]) add(column, 0.6, H, 0.6, x, y, z);
      let n = (k * 7) % 3;
      for (const x of [-8, -5, 5, 8]) for (let z = -9; z <= 9; z += 3) {
        add(desk, 2, 0.1, 1.1, x, y - H / 2 + 1, z);
        add(screens[n++ % screens.length], 0.9, 0.55, 0.05, x, y - H / 2 + 1.45, z - 0.3);
      }
    }
    const bottom = low * H - H / 2, top = high * H + H / 2, tall = top - bottom, mid = (top + bottom) / 2;
    add(ceiling, W + 0.6, 1.2, D + 0.6, 0, top + 0.6, 0); // roof
    // Glass on all four sides, the full height, with mullions.
    for (const z of [-D / 2, D / 2]) for (let x = -W / 2; x <= W / 2; x += 2.6) add(steel, 0.12, tall, 0.12, x, mid, z);
    for (const x of [-W / 2, W / 2]) for (let z = -D / 2; z <= D / 2; z += 2.6) add(steel, 0.12, tall, 0.12, x, mid, z);
    const unit = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4();
    for (const [mat, list] of kinds) {
      const mesh = new THREE.InstancedMesh(unit, mat, list.length);
      list.forEach(([w, h, d, x, y, z], q) => mesh.setMatrixAt(q, m.makeScale(w, h, d).setPosition(x, y, z)));
      g.add(mesh);
    }
    const glass = new THREE.MeshBasicMaterial({ color: 0x6fb8c8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
    for (const z of [-D / 2, D / 2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(W, tall), glass);
      p.position.set(0, mid, z);
      g.add(p);
    }
    for (const x of [-W / 2, W / 2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(D, tall), glass);
      p.rotation.y = Math.PI / 2;
      p.position.set(x, mid, 0);
      g.add(p);
    }
    place(g, s);
  };

  // An elevated monorail across the route, with a train going back and forth above the camera.
  const monorail = (s: Spot) => {
    const g = new THREE.Group();
    // Long enough to run out of sight at both ends; a pillar every 40 m, none inside the tower.
    const L = 600, y = 9;
    box(L, 1.2, 2.2, steel, 0, y, 0, g);
    box(L, 0.12, 0.12, neon("#3fe0ff", 0.8), 0, y - 0.7, 1.15, g);
    for (let x = -L / 2 + 20; x < L / 2; x += 40) if (Math.abs(x) > 16) box(1.6, y + s.y - s.ground, 1.6, steel, x, (y - (s.y - s.ground)) / 2, 0, g);
    const train = new THREE.Group();
    const shell = new THREE.MeshBasicMaterial({ color: 0x1c2128 });
    const windows = neon("#ffd9a0", 1.1);
    for (let k = 0; k < 4; k++) {
      box(11, 3, 3, shell, k * 11.6, 0, 0, train);
      box(10, 0.9, 3.05, windows, k * 11.6, 0.4, 0, train);
    }
    train.position.y = y + 2.2;
    g.add(train);
    updates.push((t) => { train.position.x = Math.sin(t * 0.05) * (L / 2 - 60) - 17; });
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

  const build = { viaduct, footbridge, office, crane, monorail };
  for (const p of pieces) build[p.kind](p.spot);
  return (t: number) => updates.forEach((u) => u(t));
}
