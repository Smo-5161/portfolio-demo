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

export type LandmarkSpec = { x: number; z: number; label: string; color: string; floors: string[] };

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Dark glass with a grid of dim windows, tiled over the plain storeys. */
function bodyTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#0a0f14";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const lit = (x * 7 + y * 13 + ((x * y) % 3)) % 6 === 0;
    g.fillStyle = lit ? "rgba(255,205,140,0.5)" : "rgba(120,150,170,0.07)";
    g.fillRect(x * 16 + 3, y * 16 + 4, 10, 8);
  }
  return c;
}

/** A project floor: glass, window mullions, neon edges and the project's name. */
function floorTexture(name: string | null, color: string, level: number) {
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
  if (!name) return c;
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
  /** Where the camera stands to look at the tower, and where it looks. */
  view: { pos: [number, number, number]; look: [number, number, number] };
  /** Camera position and target in front of one floor. */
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
  const storeys = (h: number, y: number) => {
    const t = tex(bodyTexture());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(W / 8, h / 8);
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, W), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.9, 0.9, 0.95) }));
    m.position.set(x, y + h / 2, z);
    scene.add(m);
  };
  storeys(LOWER, groundY);
  storeys(UPPER, y0 + n * FLOOR_H);

  const floors = spec.floors.map((name, k) => {
    // The name on the front and back, plain lit glass on the sides, dark slabs top and bottom.
    const named = new THREE.MeshBasicMaterial({ map: tex(floorTexture(name, color, k + 1)), toneMapped: false });
    const plain = new THREE.MeshBasicMaterial({ map: tex(floorTexture(null, color, k + 1)), toneMapped: false });
    const slab = new THREE.MeshBasicMaterial({ color: 0x05080c });
    const mats = [plain, plain, slab, slab, named, named];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, FLOOR_H - 0.6, W + 0.8), mats);
    const y = y0 + k * FLOOR_H + FLOOR_H / 2;
    mesh.position.set(x, y, z);
    mesh.userData.floor = k;
    scene.add(mesh);
    return { mesh, mats: [named, plain], y };
  });

  // Neon edges up the four corners, in the section's colour.
  const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false });
  for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, height, 0.25), edge);
    bar.position.set(x + (ex * W) / 2, groundY + height / 2, z + (ez * W) / 2);
    scene.add(bar);
  }

  // Roof: the section name on all four sides, and a thin mast.
  const sign = tex(signTexture(spec.label, color));
  const top = groundY + height;
  for (let s = 0; s < 4; s++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W - 1, (W - 1) / 4), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15) }));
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

  const mid = y0 + (n * FLOOR_H) / 2;
  return {
    floors,
    // The tower stands right of centre, leaving the left of the screen to the text. The camera
    // faces +z, so the right of the screen is towards -x: it looks a little to +x of the tower.
    view: { pos: [x + 6, mid + 8, z - 62 - n * 4], look: [x + 16, mid + 4, z] },
    floorView: (k) => {
      const y = floors[k].y;
      // Shifted towards -x (screen right), so the floor sits left of the project panel.
      return { pos: [x - 9, y + 1, z - W / 2 - 20], look: [x - 9, y, z] };
    },
  };
}
