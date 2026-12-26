// Surface detail on the city walk's buildings, all instanced: roof AC units, facade AC units,
// drain pipes, antenna masts with blinking tips, neon signs projecting from the facades with
// fake light beams under some of them, and cables sagging between buildings across the
// streets. Only around the camera's route, where it can be seen. A few coloured point lights
// sit at the brightest signs so the wet street picks up their colour.
import type { BufferGeometry, Material, Matrix4, Scene, Texture } from "three";
import { hash, type Tower } from "./layout";

type Three = typeof import("three");
type P = { x: number; z: number };

const NEON: [number, number, number][] = [[1, 0.1, 0.55], [0.1, 0.85, 1], [0.55, 0.3, 1], [0.15, 1, 0.75], [1, 0.25, 0.8], [0.4, 0.6, 1]];

/** Signs without lettering: stacked blocks and bars in a glowing frame, 8 variants side by side. */
function signAtlas(THREE: Three): Texture {
  const W = 64, H = 256, N = 8;
  const c = document.createElement("canvas");
  c.width = W * N; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#050507"; g.fillRect(0, 0, c.width, c.height);
  for (let k = 0; k < N; k++) {
    const x0 = k * W;
    g.strokeStyle = "#ffffff"; g.lineWidth = 3;
    g.strokeRect(x0 + 5, 5, W - 10, H - 10);
    g.fillStyle = "#ffffff";
    let y = 18;
    while (y < H - 26) {
      const bh = 10 + hash(k, y, 1) * 22, bw = 14 + hash(k, y, 2) * 30;
      if (hash(k, y, 3) < 0.8) g.fillRect(x0 + (W - bw) / 2, y, bw, bh);
      else { g.fillRect(x0 + 14, y + bh / 2 - 1.5, W - 28, 3); }
      y += bh + 7;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const BEAM_VS = /* glsl */ `
varying float vH;
varying vec3 vN;
varying vec3 vV;
void main() {
  vH = uv.y;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const BEAM_FS = /* glsl */ `
varying float vH;
varying vec3 vN;
varying vec3 vV;
uniform float uK;
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); // soft at the silhouette
  float a = edge * pow(vH, 1.6) * uK; // strongest under the sign, fading to the street
  gl_FragColor = vec4(vec3(a), 1.0);
}`;

export function buildGreebles(THREE: Three, scene: Scene, towers: Tower[], focus: P[], ground: (x: number, z: number) => number, small: boolean) {
  const far = small ? 90 : 150;
  const dist = (x: number, z: number) => {
    let d = Infinity;
    for (const q of focus) {
      const dx = q.x - x, dz = q.z - z;
      if (Math.abs(dx) > far || Math.abs(dz) > far) continue;
      d = Math.min(d, Math.hypot(dx, dz));
    }
    return d;
  };
  const near = towers.map((t) => ({ t, d: dist(t.x, t.z) })).filter((o) => o.d < far && !o.t.n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0);
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0) => {
    q.setFromAxisAngle(upY, rotY);
    return m4.compose(pos.set(x, y, z), q, scl.set(sx, sy, sz)).clone();
  };
  const metal = new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.45, metalness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 0.6, metalness: 0.6 });
  const instanced = (geo: BufferGeometry, mat: Material, list: Matrix4[], shadow = true) => {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = shadow && !small;
    mesh.receiveShadow = !small;
    scene.add(mesh);
    return mesh;
  };
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0);

  const ac: Matrix4[] = [], pipes: Matrix4[] = [], masts: Matrix4[] = [], tips: Matrix4[] = [];
  type Sign = { x: number; y: number; z: number; h: number; c: [number, number, number]; cell: number; rot: number; nx: number; nz: number };
  const signs: Sign[] = [];
  for (const { t, d } of near) {
    const r = (k: number) => hash(t.seed, k, 77);
    const box4 = t.sides === 4 || t.sides === 5;
    const hgt = t.top - t.yb;
    // roof: AC units and water tanks
    if (t.crown !== "spire") {
      const k = 2 + Math.floor(r(1) * 4);
      for (let i = 0; i < k; i++) {
        const w = 0.9 + r(2 + i) * 1.2;
        ac.push(at(t.x + (r(10 + i) - 0.5) * (t.w - w - 0.6), t.top, t.z + (r(20 + i) - 0.5) * (t.d - w - 0.6), w, 0.6 + r(30 + i) * 0.6, w * 0.8, r(40 + i) * 3));
      }
    }
    // antenna masts on taller roofs, a red blinking light on top
    if (hgt > 22 && t.crown === "none" && r(50) < 0.7) {
      const k = 1 + Math.floor(r(51) * 3);
      for (let i = 0; i < k; i++) {
        const mh = 4 + r(52 + i) * 10, mx = t.x + (r(55 + i) - 0.5) * t.w * 0.6, mz = t.z + (r(58 + i) - 0.5) * t.d * 0.6;
        masts.push(at(mx, t.top, mz, 0.16, mh, 0.16));
        tips.push(at(mx, t.top + mh, mz, 1, 1, 1));
      }
    }
    if (!box4 || d > far * 0.6) continue;
    // facade AC units and a drain pipe, on the top tier's faces
    const faces: [number, number, number, number][] = [ // x, z, outward normal x, z
      [t.x, t.z - t.d / 2, 0, -1], [t.x - t.w / 2, t.z, -1, 0], [t.x + t.w / 2, t.z, 1, 0], [t.x, t.z + t.d / 2, 0, 1],
    ];
    faces.forEach(([fx, fz, nx, nz], f) => {
      const span = nx ? t.d : t.w;
      const k = Math.floor(r(60 + f) * Math.min(6, hgt / 4));
      for (let i = 0; i < k; i++) {
        const along = (r(70 + f * 10 + i) - 0.5) * (span - 1.2);
        const y = t.yb + 2 + Math.floor(r(80 + f * 10 + i) * Math.max(1, (Math.min(hgt, 40) - 3) / 1.35)) * 1.35 + 0.2;
        if (y > t.top - 1) continue;
        ac.push(at(fx + nx * 0.24 + (nx ? 0 : along), y, fz + nz * 0.24 + (nz ? 0 : along), nx ? 0.45 : 0.8, 0.55, nx ? 0.8 : 0.45));
      }
      if (f === 0 && r(90) < 0.55) { // a pipe down one corner of the front
        const cx = t.x + (r(91) < 0.5 ? -1 : 1) * (t.w / 2 - 0.25);
        pipes.push(at(cx, t.yb, t.z - t.d / 2 - 0.15, 0.2, hgt, 0.2));
      }
    });
    // a neon sign projecting from a front corner, perpendicular to the facade
    if (hgt > 14 && r(100) < (small ? 0.35 : 0.5)) {
      const f = r(101) < 0.6 ? 0 : r(102) < 0.5 ? 1 : 2;
      const [fx, fz, nx, nz] = faces[f];
      const span = nx ? t.d : t.w;
      const corner = (r(103) < 0.5 ? -1 : 1) * (span / 2 - 0.4);
      const h = Math.min(hgt - 4, 4 + r(104) * 6);
      const y = t.yb + 3 + r(105) * Math.max(0, Math.min(hgt, 30) - h - 4);
      signs.push({
        x: fx + nx * 0.75 + (nx ? 0 : corner), y: y + h / 2, z: fz + nz * 0.75 + (nz ? 0 : corner), h,
        c: NEON[Math.floor(r(106) * NEON.length)], cell: Math.floor(r(107) * 8), rot: nx ? 0 : Math.PI / 2, nx, nz,
      });
    }
  }
  instanced(box, metal, ac);
  instanced(rod, dark, pipes);
  instanced(rod, dark, masts);
  const tipMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.15, 0.1), toneMapped: false });
  instanced(new THREE.SphereGeometry(0.22, 6, 4), tipMat, tips, false);

  // Projecting signs: a plane facing along the street (normal along the facade), lit from the
  // atlas, the colour pushed well above 1 so only they and the neon trip the bloom.
  if (signs.length) {
    const atlas = signAtlas(THREE);
    const geo = new THREE.PlaneGeometry(1.3, 1);
    const cells = new Float32Array(signs.length);
    signs.forEach((s, i) => { cells[i] = s.cell; });
    geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 1));
    const mat = new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide, toneMapped: false });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aCell;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2((uv.x + aCell) / 8.0, uv.y);\n#endif");
    };
    mat.customProgramCacheKey = () => "city-sign";
    const mesh = new THREE.InstancedMesh(geo, mat, signs.length);
    signs.forEach((s, i) => {
      mesh.setMatrixAt(i, at(s.x, s.y, s.z, 1, s.h, 1, s.rot));
      mesh.setColorAt(i, new THREE.Color(s.c[0], s.c[1], s.c[2]).multiplyScalar(2.6 + hash(i, 1, 9) * 1.2));
    });
    scene.add(mesh);
    // Light beams: open cones from under some signs down to the street, additive.
    // only from low signs: a long cone from high up reads as a solid pillar of light
    const beamSigns = signs.filter((s, i) => hash(i, 2, 9) < (small ? 0.3 : 0.5) && s.y - s.h / 2 - ground(s.x, s.z) < 12);
    if (beamSigns.length) {
      const cone = new THREE.CylinderGeometry(0.4, 1, 1, 20, 1, true).translate(0, -0.5, 0); // top at 0, opening down
      const beamMat = new THREE.ShaderMaterial({
        vertexShader: BEAM_VS, fragmentShader: BEAM_FS, uniforms: { uK: { value: 0.07 } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      // one instanced mesh per neon colour, the tint baked into its shader
      const groups = new Map<number, Matrix4[]>();
      beamSigns.forEach((s) => {
        const k = NEON.indexOf(s.c);
        const len = Math.max(3, s.y - s.h / 2 - ground(s.x, s.z));
        const spread = 1.2 + len * 0.18;
        const m = at(s.x, s.y - s.h / 2, s.z, spread, len, spread);
        groups.set(k, [...(groups.get(k) ?? []), m]);
      });
      for (const [k, list] of groups) {
        const tinted = beamMat.clone();
        tinted.fragmentShader = BEAM_FS.replace("gl_FragColor = vec4(vec3(a), 1.0);", `gl_FragColor = vec4(vec3(${NEON[k].map((v) => v.toFixed(2)).join(", ")}) * a, 1.0);`);
        const mesh = new THREE.InstancedMesh(cone, tinted, list.length);
        list.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.frustumCulled = false;
        scene.add(mesh);
      }
    }

    // Coloured point lights at a few signs spread along the route, so the puddles take colour.
    const lights = small ? 3 : 8;
    const picks = [...signs].sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z)).filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / lights)) === 0).slice(0, lights);
    for (const s of picks) {
      const l = new THREE.PointLight(new THREE.Color(s.c[0], s.c[1], s.c[2]), 60, 26, 2);
      l.position.set(s.x + s.nx * 2, s.y - s.h / 2, s.z + s.nz * 2);
      scene.add(l);
    }
  }

  // Cables across the streets between facing buildings, sagging (catenary), dark.
  const cablePos: number[] = [];
  const byCell = new Map<string, Tower>();
  for (const { t } of near) byCell.set(`${Math.round(t.x / 10)},${Math.round((t.z - 6) / 10)}`, t);
  for (const [key, a] of byCell) {
    const [i, j] = key.split(",").map(Number);
    for (const [di, dj] of [[1, 0], [0, 1]]) {
      const b = byCell.get(`${i + di},${j + dj}`);
      if (!b || hash(i, j, di * 3 + dj + 120) > 0.45) continue;
      const n = 1 + Math.floor(hash(i, j, 125) * 3);
      for (let c = 0; c < n; c++) {
        const y = Math.min(a.top, b.top) * (0.25 + hash(i, j, 126 + c) * 0.5);
        if (y < Math.max(a.yb, b.yb) + 3) continue;
        const ax = di ? a.x + a.w / 2 : a.x + (hash(i, j, 130 + c) - 0.5) * a.w * 0.8;
        const az = dj ? a.z + a.d / 2 : a.z + (hash(i, j, 131 + c) - 0.5) * a.d * 0.8;
        const bx = di ? b.x - b.w / 2 : ax, bz = dj ? b.z - b.d / 2 : az;
        const sag = 0.6 + Math.hypot(bx - ax, bz - az) * 0.12;
        const steps = 10;
        for (let s = 0; s < steps; s++) {
          for (const k of [s, s + 1]) {
            const f = k / steps;
            cablePos.push(ax + (bx - ax) * f, y - sag * (1 - Math.pow(2 * f - 1, 2)) + hash(i, c, 132) * 0.4, az + (bz - az) * f);
          }
        }
      }
    }
  }
  if (cablePos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(cablePos, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0b0c10 })));
  }

  return {
    tick: (time: number) => {
      const on = Math.max(0, Math.sin(time * 2.6)) > 0.6 ? 3 : 0.25;
      tipMat.color.setRGB(on, on * 0.05, on * 0.03);
    },
  };
}
