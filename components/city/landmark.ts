// The section towers of the city walk: one tall tower per portfolio section, its name in neon
// on the roof and one lit floor per project, with the project's name across the facade.
// Floors are separate meshes so the walk can light one on hover and fly to it on click.
import type { Mesh, MeshBasicMaterial, Scene } from "three";

type Three = typeof import("three");

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export const TOWER_W = 16; // footprint, metres
const FLOOR_H = 9; // one project floor
const LOWER = 34; // plain storeys under the project floors
const UPPER = 12; // plain storeys above them

/** `face`: unit vector (x, z) from the tower towards where it is seen from. `tunnel`: height of
 *  an opening straight through the tower along x, for a monorail (in its upper storeys). */
export type LandmarkSpec = { x: number; z: number; face: [number, number]; label: string; color: string; floors: string[]; tunnel?: number };

const TUNNEL_H = 3.6, TUNNEL_W = 2.6; // half-height and half-width of the opening
/** Height of the middle of a tower's upper storeys, where a tunnel can pass. */
export const tunnelHeight = (groundY: number, floors: number) => groundY + LOWER + floors * FLOOR_H + UPPER / 2;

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

/** A project floor: glass, window mullions, neon edges and the project's name. */
function floorTexture(name: string, color: string, level: number) {
  const [c, g] = canvas(1024, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#0d1a22");
  grad.addColorStop(1, "#081016");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  for (let x = 0; x < 1024; x += 64) {
    g.fillStyle = "rgba(255,214,160,0.16)";
    g.fillRect(x + 6, 70, 52, 372);
  }
  g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = color;
  g.fillRect(0, 0, 1024, 14);
  g.fillRect(0, 498, 1024, 14);
  g.font = `700 ${Math.min(150, 1700 / Math.max(6, name.length))}px ${FONT}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowBlur = 36; g.fillText(name, 512, 270);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.fillText(name, 512, 270);
  g.font = `700 40px ${FONT}`; g.textAlign = "left"; g.fillStyle = color;
  g.fillText(String(level).padStart(2, "0"), 30, 70);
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

export type Landmark = {
  floors: { mesh: Mesh; mats: MeshBasicMaterial[]; y: number }[];
  /** Height of the middle of the project floors. */
  mid: number;
  /** Camera position and target in front of one floor, on the side the tower is seen from. */
  floorView: (k: number) => { pos: [number, number, number]; look: [number, number, number] };
};

export function buildLandmark(THREE: Three, scene: Scene, spec: LandmarkSpec, groundY: number): Landmark {
  const { x, z, color } = spec;
  const W = TOWER_W, n = spec.floors.length;
  const y0 = groundY + LOWER, height = LOWER + n * FLOOR_H + UPPER;

  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  // A block of plain storeys, from height y0 to y1 and from z0 to z1 (relative to the centre).
  const block = (y0: number, y1: number, z0 = -W / 2, z1 = W / 2) => {
    const h = y1 - y0, d = z1 - z0;
    if (h <= 0 || d <= 0) return;
    const t = tex(bodyTexture());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(W / 9, h / 13.6);
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, d), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.9, 0.9, 0.95) }));
    m.position.set(x, y0 + h / 2, z + (z0 + z1) / 2);
    scene.add(m);
  };
  // Plain storeys; where the tunnel crosses them, built around the opening instead.
  const storeys = (h: number, y: number) => {
    const t = spec.tunnel;
    if (t === undefined || t + TUNNEL_H <= y || t - TUNNEL_H >= y + h) return block(y, y + h);
    block(y, t - TUNNEL_H);
    block(t + TUNNEL_H, y + h);
    block(t - TUNNEL_H, t + TUNNEL_H, -W / 2, -TUNNEL_W);
    block(t - TUNNEL_H, t + TUNNEL_H, TUNNEL_W, W / 2);
    // the inside of the opening: dark ceiling and floor
    const inner = new THREE.MeshBasicMaterial({ color: 0x07090c, side: THREE.DoubleSide });
    for (const yy of [t - TUNNEL_H, t + TUNNEL_H]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(W, TUNNEL_W * 2), inner);
      p.rotation.x = Math.PI / 2;
      p.position.set(x, yy + (yy < t ? 0.01 : -0.01), z);
      scene.add(p);
    }
  };
  storeys(LOWER, groundY);
  storeys(UPPER, y0 + n * FLOOR_H);

  const floors = spec.floors.map((name, k) => {
    // The name on all four sides, dark slabs top and bottom.
    const named = new THREE.MeshBasicMaterial({ map: tex(floorTexture(name, color, k + 1)), toneMapped: false });
    const slab = new THREE.MeshBasicMaterial({ color: 0x05080c });
    const mats = [named, named, slab, slab, named, named];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, FLOOR_H - 0.6, W + 0.8), mats);
    const y = y0 + k * FLOOR_H + FLOOR_H / 2;
    mesh.position.set(x, y, z);
    mesh.userData.floor = k;
    scene.add(mesh);
    return { mesh, mats: [named], y };
  });

  // Neon edges up the four corners, in the section's colour.
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.9), toneMapped: false });
  for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, height, 0.25), edge);
    bar.position.set(x + (ex * W) / 2, groundY + height / 2, z + (ez * W) / 2);
    scene.add(bar);
  }

  // Roof: the section name on all four sides, and a thin mast.
  const sign = tex(signTexture(spec.label, color));
  const top = groundY + height;
  for (let s = 0; s < 4; s++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, (W - 1) / 4), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, color: new THREE.Color(0.85, 0.85, 0.85) }));
    const a = (s * Math.PI) / 2;
    plane.position.set(x + Math.sin(a) * (W / 2 + 0.05), top + W / 8 + 0.5, z - Math.cos(a) * (W / 2 + 0.05));
    plane.rotation.y = Math.PI - a;
    scene.add(plane);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 1, W / 4 + 1, W - 1), new THREE.MeshBasicMaterial({ color: 0x05080c }));
  roof.position.set(x, top + W / 8 + 0.5, z);
  scene.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 18, 6), new THREE.MeshBasicMaterial({ color: 0x2a3138 }));
  mast.position.set(x, top + W / 4 + 10, z);
  scene.add(mast);

  return {
    floors,
    mid: y0 + (n * FLOOR_H) / 2,
    floorView: (k) => {
      // Looking back at the tower along -face, the right of the screen is (fz, -fx): shifting
      // the view that way keeps the floor on the left, clear of the project panel.
      const [fx, fz] = spec.face, rx = fz, rz = -fx, y = floors[k].y, d = W / 2 + 22;
      return { pos: [x + fx * d + rx * 7, y + 1, z + fz * d + rz * 7], look: [x + rx * 7, y, z + rz * 7] };
    },
  };
}
