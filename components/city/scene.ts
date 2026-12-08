// Builds the night city into a three.js scene: sky, ground, towers (one instanced mesh per
// shape), facade signs, screens and blade signs, bracing and neon lines, bridges, crowns,
// traffic and the reflecting river. Shared by the home hero (CityHero) and the city
// walk (CityExperience). Layout in layout.ts, GLSL in shaders.ts, lettering in textures.ts.
import type { BufferGeometry, Material, Matrix4, Scene, ShaderMaterial } from "three";
import type { Reflector as ReflectorType } from "three/examples/jsm/objects/Reflector.js";
import { buildCity, hash, land, riverDist, zc, xc, R1, R2, LED, type Part, type CityOptions } from "./layout";
import { BUILDING_VS, BUILDING_FS, PANEL_VS, PANEL_FS, LINE_VS, LINE_FS, WATER_VS, WATER_FS, SKY_VS, SKY_FS } from "./shaders";
import { signTexture, bladeAtlas, posterAtlas, BLADE_CELLS, POSTER_CELLS } from "./textures";

export const FOG_COLOR: [number, number, number] = [0.07, 0.035, 0.11];
export const FOG_DENSITY = 0.0032;

type Three = typeof import("three");

/** One 10 m city block as a ground tile: a sidewalk square, asphalt around it, a dashed centre
 *  line and a crossing; repeated over the ground so the streets run between the towers. */
function streetTexture(THREE: Three) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2a2a31"; g.fillRect(0, 0, 128, 128); // asphalt
  g.fillStyle = "#4a4850"; g.fillRect(22, 22, 84, 84); // sidewalk
  g.fillStyle = "#3a3940"; g.fillRect(26, 26, 76, 76); // the block itself
  g.fillStyle = "#9a9486";
  for (let k = 0; k < 128; k += 16) { g.fillRect(k + 4, 0, 7, 2); g.fillRect(0, k + 4, 2, 7); } // centre lines
  for (let k = 0; k < 6; k++) g.fillRect(4 + k * 3, 30, 2, 12); // a zebra crossing
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(90, 90);
  t.offset.set(0.5, 0.1); // streets between the towers, which stand on the 10 m grid
  t.anisotropy = 8;
  return t;
}

export function buildCityScene(
  THREE: Three,
  Reflector: typeof ReflectorType,
  scene: Scene,
  opts: CityOptions & {
    small: boolean;
    neon?: number; // brightness of every neon and screen (default 1)
    lift?: boolean; // brighter facades and more lit windows, no all-dark towers (the city walk)
    streets?: boolean; // asphalt, sidewalks and road markings on the ground instead of dark earth
  },
) {
  const { small } = opts;
  const neonK = opts.neon ?? 1;
  const look = { uNeon: { value: neonK }, uLift: { value: opts.lift ? 1 : 0 } };
  // Without the signs, no lettering anywhere: no blade signs, posters without words.
  const words = opts.signs !== false;
  const fogColor = new THREE.Color(...FOG_COLOR);
  scene.fog = new THREE.FogExp2(fogColor, FOG_DENSITY);
  const time = { value: 0 };
  const fog = { uFogColor: { value: fogColor }, uFogDensity: { value: FOG_DENSITY } };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3();
  const upY = new THREE.Vector3(0, 1, 0), axisX = new THREE.Vector3(1, 0, 0);
  const flat = new THREE.Quaternion().setFromAxisAngle(axisX, Math.PI / 2);

  // Sky dome and ground
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, uniforms: { uFogColor: fog.uFogColor } }),
  ));
  const ground = new THREE.PlaneGeometry(900, 900, 180, 180);
  ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position;
  for (let k = 0; k < gp.count; k++) gp.setY(k, land(gp.getX(k), gp.getZ(k)));
  ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, opts.streets ? new THREE.MeshBasicMaterial({ map: streetTexture(THREE) }) : new THREE.MeshStandardMaterial({ color: 0x141119, roughness: 0.95 })));
  scene.add(new THREE.HemisphereLight(0x6d5aa0, 0x120c16, 0.9));

  // Buildings: one instanced mesh per shape, all with the same shader
  const { parts, towers } = buildCity(opts);
  const camUniform = { value: new THREE.Vector3() };
  const buildingMat = new THREE.ShaderMaterial({
    vertexShader: BUILDING_VS, fragmentShader: BUILDING_FS,
    uniforms: { ...fog, ...look, uCam: camUniform, uTime: time },
  });
  const prism = (sides: number) => {
    const g = new THREE.CylinderGeometry(0.5, 0.5, 1, sides).translate(0, 0.5, 0);
    if (sides > 12) return g;
    const f = g.toNonIndexed(); // faceted: one normal per face
    f.computeVertexNormals();
    return f;
  };
  const shapes: [number, BufferGeometry][] = [
    [4, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)], [6, prism(6)], [8, prism(8)], [24, prism(24)],
  ];
  for (const [sides, geo] of shapes) {
    const list: Part[] = parts.filter((p) => p.sides === sides);
    if (!list.length) continue;
    const size = new Float32Array(list.length * 3), body = new Float32Array(list.length * 3);
    const led = new Float32Array(list.length * 3), meta = new Float32Array(list.length * 3);
    list.forEach((b, i) => {
      size.set([b.w, b.h, b.d], i * 3); body.set(b.body, i * 3); led.set(b.led, i * 3); meta.set([b.seed, b.style, b.sides], i * 3);
    });
    geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 3));
    geo.setAttribute("aBody", new THREE.InstancedBufferAttribute(body, 3));
    geo.setAttribute("aLed", new THREE.InstancedBufferAttribute(led, 3));
    geo.setAttribute("aMeta", new THREE.InstancedBufferAttribute(meta, 3));
    const mesh = new THREE.InstancedMesh(geo, buildingMat, list.length);
    list.forEach((b, i) => { m4.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z); mesh.setMatrixAt(i, m4); });
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  // Facade signs of the named towers
  let signIndex = 0;
  for (const t of towers) {
    if (!t.n) continue;
    const tex = new THREE.CanvasTexture(signTexture(t.n, signIndex++));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const hgt = t.n[2] === "tool" ? 4.2 : 6.4;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(t.w - 1.2, hgt),
      new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.1, 1.1, 1.1), toneMapped: false }),
    );
    sign.position.set(t.x, t.top - hgt / 2 - 1, t.z - t.d / 2 - 0.06);
    sign.rotation.y = Math.PI;
    scene.add(sign);
  }

  // Panels on facades: animated screens, poster screens and vertical blade signs.
  // `face` 0 = front (-z), 1 = left, 2 = right.
  type T = (typeof towers)[number];
  const place = (t: T, face: number, along: number, w: number, h: number, yc: number) => {
    if (face === 0) { ps.set(t.x + along, yc, t.z - t.d / 2 - 0.12); q.setFromAxisAngle(upY, Math.PI); }
    else if (face === 1) { ps.set(t.x - t.w / 2 - 0.12, yc, t.z + along); q.setFromAxisAngle(upY, -Math.PI / 2); }
    else { ps.set(t.x + t.w / 2 + 0.12, yc, t.z + along); q.setFromAxisAngle(upY, Math.PI / 2); }
    sc.set(w, h, 1);
    return new THREE.Matrix4().compose(ps, q, sc);
  };
  type Panel = { m: Matrix4; info: number[] };
  const panelSet = (atlas: HTMLCanvasElement, cells: [number, number], frame: boolean, items: Panel[]) => {
    if (!items.length) return;
    const tex = new THREE.CanvasTexture(atlas);
    tex.anisotropy = 4;
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute("aInfo", new THREE.InstancedBufferAttribute(new Float32Array(items.flatMap((it) => it.info)), 3));
    const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      vertexShader: PANEL_VS, fragmentShader: PANEL_FS,
      uniforms: { ...fog, ...look, uTime: time, uAtlas: { value: tex }, uCells: { value: new THREE.Vector2(cells[0], cells[1]) }, uFrame: { value: frame ? 1 : 0 } },
    }), items.length);
    items.forEach((it, i) => mesh.setMatrixAt(i, it.m));
    mesh.frustumCulled = false;
    scene.add(mesh);
  };
  const boxTowers = towers.filter((t) => t.sides === 4 && !t.n);
  const screens: Panel[] = boxTowers.filter((t) => t.top - t.yb > 35 && Math.abs(t.x) < 160 && t.z < 200 && hash(t.seed, 5, 5) < 0.6).map((t) => {
    const face = Math.floor(hash(t.seed, 8, 8) * 3);
    const span = face === 0 ? t.w : t.d;
    const bw = span * 0.9, bh = Math.min((t.top - t.yb) * 0.5, bw * (1.2 + hash(t.seed, 9, 9) * 1.2));
    const yc = t.yb + (t.top - t.yb) * (0.3 + hash(t.seed, 10, 10) * 0.4);
    const kind = words && hash(t.seed, 7, 7) < 0.5 ? 4 : Math.floor(hash(t.seed, 11, 11) * 4);
    return { m: place(t, face, 0, bw, bh, yc), info: [hash(t.seed, 6, 6) * 100, kind, Math.floor(hash(t.seed, 12, 12) * 8)] };
  });
  panelSet(posterAtlas(), POSTER_CELLS, true, screens);
  const blades: Panel[] = boxTowers.filter((t) => t.top - t.yb > 25 && t.z < 220 && hash(t.seed, 13, 13) < 0.35).map((t) => {
    const bw = 1.4 + hash(t.seed, 14, 14) * 0.8, bh = Math.min((t.top - t.yb) * 0.6, bw * 8);
    const corner = (hash(t.seed, 15, 15) < 0.5 ? -1 : 1) * (t.w / 2 - bw / 2 - 0.2);
    const yc = t.yb + 2 + bh / 2 + hash(t.seed, 16, 16) * Math.max(0, t.top - t.yb - bh - 4);
    return { m: place(t, 0, corner, bw, bh, yc), info: [hash(t.seed, 17, 17) * 100, 4, Math.floor(hash(t.seed, 18, 18) * BLADE_CELLS[0])] };
  });
  if (words) panelSet(bladeAtlas(), BLADE_CELLS, false, blades);

  // Neon and steel lines: tower bracing, hologram outlines, bridge cables
  const linePos: number[] = [], lineCol: number[] = [];
  const seg = (a: number[], b: number[], c: number[]) => { linePos.push(...a, ...b); lineCol.push(...c, ...c); };
  for (const t of towers) {
    if (t.brace) { // steel X-bracing on every face, one cross per bay
      const steel = [0.55, 0.6, 0.75], bay = t.w;
      const x0 = t.x - t.w / 2 - 0.05, x1 = t.x + t.w / 2 + 0.05, z0 = t.z - t.d / 2 - 0.05, z1 = t.z + t.d / 2 + 0.05;
      for (let y = t.yb; y + bay <= t.top; y += bay) {
        seg([x0, y, z0], [x1, y + bay, z0], steel); seg([x1, y, z0], [x0, y + bay, z0], steel);
        seg([x0, y, z1], [x1, y + bay, z1], steel); seg([x1, y, z1], [x0, y + bay, z1], steel);
        seg([x0, y, z0], [x0, y + bay, z1], steel); seg([x0, y, z1], [x0, y + bay, z0], steel);
        seg([x1, y, z0], [x1, y + bay, z1], steel); seg([x1, y, z1], [x1, y + bay, z0], steel);
      }
    }
    if (t.sides === 4 && !t.n && t.top - t.yb > 30 && hash(t.seed, 19, 19) < 0.22) { // hologram outline on the front
      const col = LED[Math.floor(hash(t.seed, 20, 20) * LED.length)].map((v) => v * 3);
      const r = t.w * 0.3, cx = t.x, cy = t.yb + (t.top - t.yb) * (0.55 + hash(t.seed, 21, 21) * 0.3), z = t.z - t.d / 2 - 0.3;
      const n = [3, 4, 6, 24][Math.floor(hash(t.seed, 22, 22) * 4)];
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2 + Math.PI / 2, a1 = ((k + 1) / n) * Math.PI * 2 + Math.PI / 2;
        seg([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z], [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], col);
      }
    }
  }
  const bridgeList = [
    ...[-170, -85, 140].map((x) => ({ x, z: zc(x), alongZ: true, len: 2 * R1 + 14, col: x < 0 ? [0.2, 1.4, 2] : [2, 1.2, 0.3] })),
    { x: xc(60), z: 60, alongZ: false, len: 2 * R2 + 14, col: [2, 0.4, 1.2] },
  ];
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x24222c, roughness: 0.7 });
  for (const br of bridgeList) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(br.alongZ ? 4 : br.len, 1, br.alongZ ? br.len : 4), deckMat);
    deck.position.set(br.x, 9, br.z);
    scene.add(deck);
    for (const s of [-0.32, 0.32]) {
      const px = br.x + (br.alongZ ? 0 : br.len * s), pz = br.z + (br.alongZ ? br.len * s : 0);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.2, 40, 1.2).translate(0, 20, 0), deckMat);
      pylon.position.set(px, 0, pz);
      scene.add(pylon);
      for (let k = -7; k <= 7; k++) if (k) seg([px, 39, pz], [px + (br.alongZ ? 0 : k * 1.9), 9.5, pz + (br.alongZ ? k * 1.9 : 0)], br.col);
    }
    const a = br.alongZ ? [br.x - 2, 9.6, br.z - br.len / 2] : [br.x - br.len / 2, 9.6, br.z - 2];
    const b = br.alongZ ? [br.x - 2, 9.6, br.z + br.len / 2] : [br.x + br.len / 2, 9.6, br.z - 2];
    seg(a, b, [2.2, 1.8, 1.2]);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
  lg.setAttribute("color", new THREE.Float32BufferAttribute(lineCol, 3));
  const lines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ vertexShader: LINE_VS, fragmentShader: LINE_FS, uniforms: { ...fog, ...look } }));
  lines.frustumCulled = false;
  scene.add(lines);

  // Crowns: spires with rings and a beacon, light rings around round towers, roof beacons
  const ringItems: { m: Matrix4; c: number[] }[] = [];
  const spireItems: Matrix4[] = [];
  const beaconItems: Matrix4[] = [];
  const ring = (x: number, y: number, z: number, r: number, c: number[]) =>
    ringItems.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), flat, new THREE.Vector3(r, r, 1)), c });
  for (const t of towers) {
    const col = (t.led[0] + t.led[1] + t.led[2] > 0 ? t.led : LED[1]).map((v) => v * 3);
    if (t.crown === "spire") {
      const sh = (t.top - t.yb) * 0.3 + 10;
      spireItems.push(new THREE.Matrix4().makeScale(1, sh, 1).setPosition(t.x, t.top, t.z));
      for (let k = 1; k <= 3; k++) ring(t.x, t.top + (sh * k) / 4, t.z, 1.6 - k * 0.3, col);
      beaconItems.push(new THREE.Matrix4().makeTranslation(t.x, t.top + sh, t.z));
    } else if (t.crown === "rings") {
      for (let k = 0; k < 3; k++) ring(t.x, t.top - 1 - k * 2.2, t.z, t.w / 2 + 0.25, col);
    } else if (t.tall && hash(t.seed, 23, 23) < 0.4) {
      beaconItems.push(new THREE.Matrix4().makeTranslation(t.x - t.w / 2 + 0.4, t.top + 0.4, t.z - t.d / 2 + 0.4));
    }
  }
  const instanced = (geo: BufferGeometry, mat: Material, ms: Matrix4[]) => {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, ms.length));
    ms.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.count = ms.length;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  instanced(new THREE.CylinderGeometry(0.08, 0.5, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x3a3646, roughness: 0.5, metalness: 0.6 }), spireItems);
  const rings = instanced(new THREE.TorusGeometry(1, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), ringItems.map((it) => it.m));
  ringItems.forEach((it, i) => rings.setColorAt(i, new THREE.Color(it.c[0], it.c[1], it.c[2]).multiplyScalar(neonK)));
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2), toneMapped: false });
  instanced(new THREE.SphereGeometry(0.45, 8, 6), beaconMat, beaconItems);

  // Traffic: headlights one way, rear lights the other
  const streets: number[] = [];
  for (let i = -12; i <= 12; i++) streets.push((i + 0.5) * 10);
  const CARS = 40, Z0 = -60, Z1 = 200;
  const lanes = [{ off: -0.7, col: new THREE.Color(2.2, 2, 1.6), dir: 1 }, { off: 0.7, col: new THREE.Color(2.5, 0.25, 0.15), dir: -1 }];
  const traffic = lanes.map((ln) => {
    const pos = new Float32Array(streets.length * CARS * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: ln.col, size: 0.9, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts.frustumCulled = false;
    scene.add(pts);
    return { ln, pos, g };
  });
  const moveTraffic = (t: number) => {
    for (const { ln, pos, g } of traffic) {
      let k = 0;
      for (const sx of streets) for (let c = 0; c < CARS; c++) {
        const s = (hash(sx, c, ln.dir) + t * (0.006 + hash(c, sx, 2) * 0.006) * ln.dir + 10) % 1;
        const x = sx + ln.off, z = Z0 + s * (Z1 - Z0);
        const ok = riverDist(x, z) > 2;
        pos[k++] = x; pos[k++] = ok ? land(x, z) + 0.5 : -50; pos[k++] = z;
      }
      g.attributes.position.needsUpdate = true;
    }
  };

  // River: planar reflection with ripples
  const water = new Reflector(new THREE.PlaneGeometry(900, 900), {
    clipBias: 0.003,
    textureWidth: 512, textureHeight: 512,
    color: 0xa8a8c8,
    shader: {
      name: "CityWater",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, ...fog },
      vertexShader: WATER_VS, fragmentShader: WATER_FS,
    },
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.3;
  scene.add(water);
  const waterUniforms = (water.material as ShaderMaterial).uniforms;


  /** Advances everything that moves (windows, water, beacons, traffic) to time t. */
  const tick = (t: number, cam: { x: number; y: number; z: number }) => {
    camUniform.value.set(cam.x, cam.y, cam.z);
    time.value = t;
    waterUniforms.uTime.value = t;
    beaconMat.color.setRGB((0.3 + 3.7 * Math.max(0, Math.sin(t * 2.2))) * neonK, 0.2 * neonK, 0.15 * neonK);
    moveTraffic(t);
  };
  return { tick, water, towers, fog, time, buildingMat };
}
