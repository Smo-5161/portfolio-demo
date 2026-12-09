// The section towers of the city walk: one tall tower per portfolio section, standing across
// the route, its name in neon on the roof. The walk goes straight through each one by an
// opening at the camera's height (lit in the section's colour), where it enters the tower's
// gallery of projects (city/gallery.ts).
import type { Object3D, Scene } from "three";

type Three = typeof import("three");

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export const TOWER_W = 16; // footprint, metres
const HEIGHT = 72;

/** An opening straight through the tower: along its local z (the route) or x, at height y,
 *  with half-width w and half-height h. */
export type Opening = { axis: "x" | "z"; y: number; w: number; h: number; lit?: boolean };
/** `angle`: turn of the tower about the vertical, so its local z runs along the route. */
export type LandmarkSpec = { x: number; z: number; angle: number; label: string; color: string; openings: Opening[] };

/** Height of a tower's upper storeys, where a monorail can pass. */
export const railHeight = (groundY: number) => groundY + HEIGHT - 12;

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Facade tile for the added buildings, matching the city's facades: storeys, framed
 *  windows, some lit rooms (warm or cool), the rest dark glass. 4 bays by 4 storeys. */
export function bodyTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#24262b";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const r = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, k = r - Math.floor(r);
    const X = x * 64, Y = y * 64;
    g.fillStyle = "#33363c"; g.fillRect(X, Y + 58, 64, 6); // floor slab
    g.fillStyle = "#3d4047"; g.fillRect(X + 9, Y + 12, 46, 40); // window frame
    g.fillStyle = k > 0.6 ? (k > 0.85 ? "#bcd6f0" : "#f0b46e") : "#0e1419";
    g.fillRect(X + 12, Y + 15, 40, 34);
    if (k > 0.6) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(X + 12, Y + 15, 40, 5); } // ceiling light
  }
  return c;
}

/** The section name in neon, for the roof. */
function signTexture(label: string, color: string) {
  const [c, g] = canvas(1024, 256);
  g.fillStyle = "#05080c";
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = color; g.lineWidth = 10; g.shadowColor = color; g.shadowBlur = 30;
  g.strokeRect(16, 16, 992, 224);
  g.fillStyle = color;
  g.font = `700 ${Math.min(150, 1500 / label.length)}px ${FONT}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowBlur = 40; g.fillText(label, 512, 134);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.globalAlpha = 0.6; g.fillText(label, 512, 134);
  return c;
}

export function buildLandmark(THREE: Three, scene: Scene, spec: LandmarkSpec, groundY: number) {
  const { color } = spec;
  const W = TOWER_W, top = groundY + HEIGHT;
  const g = new THREE.Group();
  g.position.set(spec.x, 0, spec.z);
  g.rotation.y = spec.angle;
  scene.add(g);
  const add = (o: Object3D) => g.add(o);

  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  // A block of storeys between heights y0 and y1, spanning [a0, a1] across the axis `cut`
  // (the other horizontal axis is full width).
  const block = (y0: number, y1: number, cut: "x" | "z" = "x", a0 = -W / 2, a1 = W / 2) => {
    const h = y1 - y0, d = a1 - a0;
    if (h <= 0.01 || d <= 0.01) return;
    const t = tex(bodyTexture());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(W / 9, h / 13.6);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(cut === "x" ? d : W, h, cut === "z" ? d : W),
      new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.9, 0.9, 0.95) }),
    );
    m.position.set(cut === "x" ? (a0 + a1) / 2 : 0, y0 + h / 2, cut === "z" ? (a0 + a1) / 2 : 0);
    add(m);
  };
  // The storeys, solid except around the openings (which never overlap in height).
  const holes = [...spec.openings].sort((p, q) => p.y - q.y);
  let y = groundY;
  for (const o of holes) {
    block(y, o.y - o.h);
    // An opening along z keeps the storeys on both sides in x, and the reverse.
    const cut = o.axis === "z" ? "x" : "z";
    block(o.y - o.h, o.y + o.h, cut, -W / 2, -o.w);
    block(o.y - o.h, o.y + o.h, cut, o.w, W / 2);
    // Inside: dark ceiling and floor; a lit frame at both mouths for the route's opening.
    const inner = new THREE.MeshBasicMaterial({ color: 0x07090c, side: THREE.DoubleSide });
    for (const yy of [o.y - o.h + 0.02, o.y + o.h - 0.02]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(o.axis === "z" ? o.w * 2 : W, o.axis === "z" ? W : o.w * 2), inner);
      p.rotation.x = Math.PI / 2;
      p.position.y = yy;
      add(p);
    }
    if (o.lit) {
      const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), toneMapped: false });
      for (const end of [-1, 1]) {
        const at = end * (W / 2 + 0.06);
        for (const [w, h, px, py] of [[o.w * 2 + 0.6, 0.3, 0, o.y + o.h], [o.w * 2 + 0.6, 0.3, 0, o.y - o.h], [0.3, o.h * 2, -o.w, o.y], [0.3, o.h * 2, o.w, o.y]]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(o.axis === "z" ? w : 0.2, h, o.axis === "z" ? 0.2 : w), glow);
          bar.position.set(o.axis === "z" ? px : at, py, o.axis === "z" ? at : px);
          add(bar);
        }
      }
    }
    y = o.y + o.h;
  }
  block(y, top);

  // Neon edges up the four corners, in the section's colour.
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.9), toneMapped: false });
  for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, HEIGHT, 0.25), edge);
    bar.position.set((ex * W) / 2, groundY + HEIGHT / 2, (ez * W) / 2);
    add(bar);
  }

  // Roof: the section name on all four sides, and a thin mast.
  const sign = tex(signTexture(spec.label, color));
  for (let s = 0; s < 4; s++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, (W - 1) / 4), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) }));
    const a = (s * Math.PI) / 2;
    plane.position.set(Math.sin(a) * (W / 2 + 0.05), top + W / 8 + 0.5, -Math.cos(a) * (W / 2 + 0.05));
    plane.rotation.y = Math.PI - a;
    add(plane);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 1, W / 4 + 1, W - 1), new THREE.MeshBasicMaterial({ color: 0x05080c }));
  roof.position.y = top + W / 8 + 0.5;
  add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 18, 6), new THREE.MeshBasicMaterial({ color: 0x2a3138 }));
  mast.position.y = top + W / 4 + 10;
  add(mast);
}
