// Inside a section tower: a long, dark floor of the tower where the section's projects hang one
// after the other, each a lit screen with its cover. The walk enters it through the tower's
// opening, moves from screen to screen as the visitor scrolls, then leaves by the far end.
// Its own scene: the camera goes from z = 0 (the way in) to z = length (the way out).
import type { Scene } from "three";

type Three = typeof import("three");
type V3 = [number, number, number];
export type View = { pos: V3; look: V3 };

const HALF_W = 9, HALL_H = 9, EYE = 3.2;
const FIRST = 16, GAP = 26, AFTER = 22; // where the first screen hangs, spacing, room after the last
const SCREEN_W = 8.4, SCREEN_H = SCREEN_W * 9 / 16;

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Floor-to-ceiling windows on the night city: mullions over far lights in the haze. */
function windowWall() {
  const [c, g] = canvas(512, 256);
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#07060d");
  sky.addColorStop(0.55, "#1d1230");
  sky.addColorStop(1, "#2c1a44");
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 420; i++) {
    const r = Math.sin(i * 91.7) * 43758.5453, k = r - Math.floor(r), q = (Math.sin(i * 12.3) * 9631.7) % 1;
    g.fillStyle = k > 0.8 ? "rgba(188,214,240,0.7)" : "rgba(240,180,110,0.6)";
    g.fillRect(k * 512, 120 + Math.abs(q) * 136, 2, 2);
  }
  g.fillStyle = "#0b0d12";
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 6, 256);
  g.fillRect(0, 0, 512, 10);
  g.fillRect(0, 246, 512, 10);
  return c;
}

/** Polished dark floor with a faint grid in the section's colour. */
function floorTile(color: string) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#0a0b10";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = color; g.globalAlpha = 0.14; g.lineWidth = 2;
  g.strokeRect(0, 0, 256, 256);
  return c;
}

/** A screen for a project without a cover: its name. */
function nameScreen(name: string, color: string) {
  const [c, g] = canvas(1024, 576);
  g.fillStyle = "#0b1016";
  g.fillRect(0, 0, 1024, 576);
  g.fillStyle = color;
  g.font = `700 ${Math.min(120, 1600 / Math.max(6, name.length))}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(name, 512, 288);
  return c;
}

export type Gallery = { scene: Scene; entry: View; exit: View; views: View[] };

export function buildGallery(THREE: Three, color: string, projects: { name: string; cover: { src: string } | null }[]): Gallery {
  const scene = new THREE.Scene();
  const n = projects.length;
  const length = FIRST + (n - 1) * GAP + AFTER;
  const sky = new THREE.Color("#120b1d");
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 30, 95);
  const tone = new THREE.Color(color);
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const plane = (w: number, h: number, mat: InstanceType<Three["MeshBasicMaterial"]>, pos: V3, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.rotation.set(rx, ry, 0);
    scene.add(m);
    return m;
  };
  const span = length + 20, mid = length / 2;

  // Floor, ceiling and the two window walls.
  const floor = tex(floorTile(color));
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set((HALF_W * 2) / 3, span / 3);
  plane(HALF_W * 2, span, new THREE.MeshBasicMaterial({ map: floor }), [0, 0, mid], -Math.PI / 2);
  plane(HALF_W * 2, span, new THREE.MeshBasicMaterial({ color: 0x07080c }), [0, HALL_H, mid], Math.PI / 2);
  const glass = tex(windowWall());
  glass.wrapS = THREE.RepeatWrapping;
  glass.repeat.set(span / 16, 1);
  for (const side of [-1, 1]) {
    plane(span, HALL_H, new THREE.MeshBasicMaterial({ map: glass, color: 0xb8b0c8 }), [side * HALF_W, HALL_H / 2, mid], 0, -side * Math.PI / 2);
  }

  // Light strips across the ceiling, and a thin line of the section's colour along each wall.
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.05), toneMapped: false });
  for (let z = -6; z < length + 10; z += 6) plane(HALF_W * 1.4, 0.35, strip, [0, HALL_H - 0.02, z], Math.PI / 2);
  const line = new THREE.MeshBasicMaterial({ color: tone.clone().multiplyScalar(1.4), toneMapped: false });
  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, span), line);
    bar.position.set(side * (HALF_W - 0.1), 0.08, mid);
    scene.add(bar);
  }

  // The way out at the far end: an opening on the city, framed in the section's colour.
  plane(HALF_W * 2, HALL_H, new THREE.MeshBasicMaterial({ color: 0x0b0d12 }), [0, HALL_H / 2, length + 10], 0, Math.PI);
  plane(5, 6.4, new THREE.MeshBasicMaterial({ map: tex(windowWall()), color: 0xd8c8f0 }), [0, 3.2, length + 9.95], 0, Math.PI);
  for (const [w, h, x, y] of [[5.6, 0.3, 0, 6.4], [0.3, 6.4, -2.65, 3.2], [0.3, 6.4, 2.65, 3.2]] as const) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), line);
    bar.position.set(x, y, length + 9.9);
    scene.add(bar);
  }

  // The project screens, hanging on the right, turned towards the visitor walking in.
  const loader = new THREE.TextureLoader();
  const views = projects.map((p, k) => {
    const z = FIRST + k * GAP, x = 3.4, y = 3.7;
    const turn = Math.atan2(-0.45, -0.89); // facing back down the hall, slightly to the left
    const frame = plane(SCREEN_W + 0.3, SCREEN_H + 0.3, new THREE.MeshBasicMaterial({ color: tone.clone().multiplyScalar(1.3), toneMapped: false }), [x, y, z], 0, turn);
    const art = new THREE.MeshBasicMaterial({ color: 0x1a1f26 });
    const screen = plane(SCREEN_W, SCREEN_H, art, [x, y, z], 0, turn);
    // a hair in front of the frame
    screen.position.add(new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(0.02));
    if (p.cover) {
      loader.load(p.cover.src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        // cover the 16:9 screen, keeping the top of the picture
        const img = t.image as { width: number; height: number };
        const ratio = img.width / img.height / (16 / 9);
        if (ratio > 1) { t.repeat.set(1 / ratio, 1); t.offset.set((1 - 1 / ratio) / 2, 0); }
        else { t.repeat.set(1, ratio); t.offset.set(0, 1 - ratio); }
        art.map = t;
        art.color.set(0xffffff);
        art.needsUpdate = true;
      });
    } else {
      art.map = tex(nameScreen(p.name, color));
      art.color.set(0xffffff);
    }
    // a soft pool of light on the floor below the screen
    plane(SCREEN_W, 3, new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.12, depthWrite: false }), [x, 0.03, z], -Math.PI / 2);
    return { pos: [-1.6, EYE, z - 9] as V3, look: [x + 0.4, y - 0.1, z] as V3 };
  });

  return {
    scene,
    entry: { pos: [0, EYE, -4], look: [0, EYE, 12] },
    exit: { pos: [0, EYE, length + 6], look: [0, EYE, length + 20] },
    views,
  };
}
