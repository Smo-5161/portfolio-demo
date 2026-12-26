// PBR materials for the night city (city walk): the buildings as MeshStandardMaterial with
// procedural windows and neon injected into the standard shader, an environment map for the
// reflections on glass, metal and puddles, and the wet street (albedo, roughness and bump
// drawn on canvases).
import type { MeshStandardMaterial, Texture, WebGLRenderer } from "three";
import { hash } from "./layout";

type Three = typeof import("three");

/** A reflection environment built from a small scene: a dark blue night dome, a band of haze
 *  at the horizon and strips of neon (magenta, cyan, violet, warm white), prefiltered with
 *  PMREM so rough surfaces get a blurred version. */
export function nightEnvironment(THREE: Three, renderer: WebGLRenderer): Texture {
  const env = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = normalize(vP).y;
          vec3 c = mix(vec3(0.05, 0.035, 0.09), vec3(0.006, 0.008, 0.02), smoothstep(-0.05, 0.6, h));
          c += vec3(0.12, 0.05, 0.16) * exp(-abs(h) * 14.0); // haze over the horizon
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  env.add(dome);
  const strip = (color: [number, number, number], x: number, y: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, y, 0);
    env.add(m);
  };
  const cols: [number, number, number][] = [[6, 0.4, 2.6], [0.3, 3.2, 5], [2.2, 1, 6], [4, 3.4, 2.6], [0.4, 4, 3]];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2 + hash(k, 1, 1);
    const r = 30 + hash(k, 2, 2) * 12;
    const vertical = hash(k, 3, 3) < 0.5;
    strip(cols[k % cols.length], Math.cos(a) * r, 1 + hash(k, 4, 4) * 14, Math.sin(a) * r, vertical ? 0.8 : 5 + hash(k, 5, 5) * 6, vertical ? 6 + hash(k, 6, 6) * 8 : 0.5);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  return tex;
}

/** The buildings: one MeshStandardMaterial shared by every instanced shape. Per-instance data
 *  (size, body colour, neon colour, seed/style/sides) drive windows, mullions and neon, at real
 *  scale whatever the building's size. Glass is dark, smooth and metallic so it reflects the
 *  environment; lit windows are emissive, a few of them bright enough (> 1) for the bloom;
 *  neon bands and outlines go well above 1. Styles: 0 windows, 1 neon bands, 2 neon outline,
 *  3 colour wash, 4 rock podium, 5 roof machinery. */
export function buildingMaterial(THREE: Three, env: Texture | null, look: { neon: number; lift: boolean }) {
  const mat: MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.1, envMap: env, envMapIntensity: 1 });
  const uniforms = { uNeon: { value: look.neon }, uLift: { value: look.lift ? 1 : 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    const varyings = `
varying vec3 vLocal; varying vec3 vObjN; varying vec3 vSize; varying vec3 vBody; varying vec3 vLed; varying vec3 vMeta; varying vec3 vWorldP;`;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
attribute vec3 aSize; attribute vec3 aBody; attribute vec3 aLed; attribute vec3 aMeta;${varyings}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vLocal = position * aSize; vObjN = normal; vSize = aSize; vBody = aBody; vLed = aLed; vMeta = aMeta;
#ifdef USE_INSTANCING
vWorldP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
#else
vWorldP = (modelMatrix * vec4(position, 1.0)).xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
uniform float uNeon; uniform float uLift;${varyings}
float hsh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
vec3 winEmis = vec3(0.0);
{
  vec3 n = normalize(vObjN);
  float side = 1.0 - abs(n.y);
  float seed = vMeta.x, style = vMeta.y, sides = vMeta.z;
  bool round = sides > 4.5 && sides != 5.0;
  vec3 body = vBody * (1.6 + 2.0 * uLift);
  float h = vLocal.y;
  float u, halfW, edgeDist, faceId;
  if (round) {
    float rad = 0.5 * vSize.x;
    u = atan(vLocal.z, vLocal.x) * rad; halfW = 3.14159 * rad;
    float segW = 6.28318 * rad / sides;
    float fs = fract(u / segW);
    edgeDist = sides > 12.0 ? 99.0 : min(fs, 1.0 - fs) * segW;
    faceId = sides > 12.0 ? 0.0 : floor(u / segW);
  } else {
    u = abs(n.x) > abs(n.z) ? vLocal.z : vLocal.x;
    halfW = 0.5 * (abs(n.x) > abs(n.z) ? vSize.z : vSize.x);
    edgeDist = halfW - abs(u);
    faceId = floor(n.x * 3.0 + 0.5) + floor(n.z * 7.0 + 0.5);
  }
  diffuseColor.rgb = body;
  roughnessFactor = 0.72; metalnessFactor = 0.15;
  if (style > 4.5) { // roof machinery
    diffuseColor.rgb = vec3(0.05, 0.05, 0.06);
    roughnessFactor = 0.45; metalnessFactor = 0.7;
    winEmis += vec3(2.5, 0.25, 0.2) * step(0.85, hsh(vec3(seed, 3.0, 1.0))) * step(vSize.y - 0.25, h);
  } else if (style > 3.5) { // rock podium
    diffuseColor.rgb = vec3(0.06, 0.055, 0.065);
    roughnessFactor = 0.95; metalnessFactor = 0.0;
    vec2 q = vec2((abs(n.x) > 0.5 ? vWorldP.z : vWorldP.x) / 2.4, vWorldP.y / 3.5);
    vec2 c = floor(q), f = fract(q);
    float win = step(0.35, f.x) * step(f.x, 0.65) * step(0.3, f.y) * step(f.y, 0.6);
    winEmis += vec3(1.0, 0.62, 0.3) * step(0.8, hsh(vec3(c, seed))) * win * side * 0.8;
  } else if (side > 0.5) {
    vec2 q = vec2((u + halfW) / 1.05, h / 1.35);
    vec2 c = floor(q), f = fract(q);
    float win = step(0.14, f.x) * step(f.x, 0.76) * step(0.18, f.y) * step(f.y, 0.82);
    float frame = step(f.x, 0.05) + step(0.95, f.x);
    float slab = step(f.y, 0.07); // floor slab line between storeys
    float r = hsh(vec3(c, seed + faceId));
    float floorLit = step(mix(0.38, 0.15, uLift), hsh(vec3(c.y, seed, faceId)));
    float lit = step(mix(0.48, 0.32, uLift), r) * floorLit;
    float cool = vSize.y > 40.0 ? 0.75 : 0.15;
    vec3 wc = mix(vec3(1.0, 0.62, 0.32), vec3(0.62, 0.82, 1.0), step(1.0 - cool, hsh(vec3(c.yx, seed))));
    // a few rooms much brighter than the rest: those are the ones the bloom picks up
    float k = 0.22 + 0.55 * hsh(vec3(c, seed + 1.0)) + 1.4 * step(0.965, hsh(vec3(c, seed + 2.0)));
    winEmis += wc * win * lit * k;
    // glass: dark, smooth, metallic, so it mirrors the neon and the sky; frames and slabs: metal
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015, 0.018, 0.025), win);
    roughnessFactor = mix(roughnessFactor, 0.06 + 0.1 * hsh(vec3(c, seed + 3.0)), win);
    metalnessFactor = mix(metalnessFactor, 0.9, win);
    metalnessFactor = max(metalnessFactor, 0.8 * clamp(frame + slab, 0.0, 1.0));
    roughnessFactor = mix(roughnessFactor, 0.35, clamp(frame + slab, 0.0, 1.0) * (1.0 - win));
    // street light washing up the bottom of the facade
    winEmis += vec3(0.05, 0.015, 0.09) * exp(-vWorldP.y / 10.0) + vLed * 0.02;
    if (style > 0.5 && style < 1.5) {
      float band = smoothstep(2.75, 2.95, abs(fract(h / 6.0) - 0.5) * 6.0);
      winEmis += vLed * band * 4.0 * uNeon;
    } else if (style > 1.5 && style < 2.5) {
      float edge = 1.0 - smoothstep(0.08, 0.3, edgeDist);
      float top = step(vSize.y - 0.35, h);
      if (sides > 12.0) edge = 1.0 - smoothstep(0.1, 0.35, abs(fract(u / 4.0) - 0.5) * 4.0 - 1.6);
      winEmis += vLed * max(edge, top) * 4.0 * uNeon;
    } else if (style > 2.5) {
      winEmis += vLed * (1.0 - smoothstep(0.0, vSize.y * 0.6, h)) * 0.4 * uNeon;
    }
  } else { // roofs
    diffuseColor.rgb = body * 0.7;
    roughnessFactor = 0.9; metalnessFactor = 0.05;
    if (style > 0.5 && style < 3.5) {
      float rim = round ? 0.5 * vSize.x - length(vLocal.xz) : min(0.5 * vSize.x - abs(vLocal.x), 0.5 * vSize.z - abs(vLocal.z));
      winEmis += vLed * (1.0 - smoothstep(0.08, 0.3, rim)) * 3.0 * uNeon;
    }
  }
}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += winEmis;`);
  };
  mat.customProgramCacheKey = () => "city-building";
  return mat;
}

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** The wet street, 20 x 20 m per tile (2 x 2 blocks), lined up with the city grid: asphalt,
 *  sidewalk rims, worn markings, zebra crossings on some legs, manholes. Returns albedo and bump
 *  on the same tile, and a roughness map on a larger, offset tile so the puddles don't repeat
 *  with the blocks: dry asphalt 0.85, puddles 0.05. */
export function streetMaps(THREE: Three, size: number) {
  const P = 1024, B = P / 2, px = B / 10; // px per metre
  const road = 1.7 * px, walk = 1.2 * px;
  const [ac, a] = canvas(P, P), [bc, b] = canvas(P, P);
  const rnd = (i: number, j: number, k: number) => hash(i, j, k + 300);
  a.fillStyle = "#16171b"; a.fillRect(0, 0, P, P);
  b.fillStyle = "#808080"; b.fillRect(0, 0, P, P);
  // grain
  for (let k = 0; k < 26000; k++) {
    const x = rnd(k, 1, 1) * P, y = rnd(k, 2, 2) * P, v = rnd(k, 3, 3);
    a.fillStyle = v < 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.12)";
    a.fillRect(x, y, 1.5, 1.5);
    b.fillStyle = v < 0.5 ? "#9a9a9a" : "#646464";
    b.fillRect(x, y, 1.5, 1.5);
  }
  // patches of newer and older asphalt
  for (let k = 0; k < 60; k++) {
    a.fillStyle = rnd(k, 4, 4) < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.18)";
    a.fillRect(rnd(k, 5, 5) * P, rnd(k, 6, 6) * P, 20 + rnd(k, 7, 7) * 90, 12 + rnd(k, 8, 8) * 50);
  }
  for (let bi = 0; bi < 2; bi++) for (let bj = 0; bj < 2; bj++) {
    const x0 = bi * B, y0 = bj * B;
    // the block: sidewalk rim around a dark plot (under the building)
    a.fillStyle = "#34343a"; a.fillRect(x0 + road, y0 + road, B - 2 * road, B - 2 * road);
    a.fillStyle = "#121215"; a.fillRect(x0 + road + walk, y0 + road + walk, B - 2 * (road + walk), B - 2 * (road + walk));
    // paving joints on the sidewalk (bump)
    b.fillStyle = "#5a5a5a";
    for (let q = road; q < B - road; q += 0.6 * px) {
      b.fillRect(x0 + q, y0 + road, 1, walk); b.fillRect(x0 + q, y0 + B - road - walk, 1, walk);
      b.fillRect(x0 + road, y0 + q, walk, 1); b.fillRect(x0 + B - road - walk, y0 + q, walk, 1);
    }
    // curb edge: bright line in the bump, a thin light edge in the albedo
    a.strokeStyle = "#4a4a52"; a.lineWidth = 2; a.strokeRect(x0 + road, y0 + road, B - 2 * road, B - 2 * road);
    b.strokeStyle = "#ffffff"; b.lineWidth = 3; b.strokeRect(x0 + road, y0 + road, B - 2 * road, B - 2 * road);
    // worn dashed centre lines on the roads along the left and top edges of the block
    a.fillStyle = "rgba(190,185,170,0.45)";
    for (let q = road * 1.6; q < B - road * 1.6; q += 3 * px) {
      if (rnd(bi, bj, q) < 0.85) a.fillRect(x0 + q, y0 - 1, 1.5 * px, 2);
      if (rnd(bj, bi, q) < 0.85) a.fillRect(x0 - 1, y0 + q, 2, 1.5 * px);
    }
    // zebra crossings on some legs, next to the intersection
    a.fillStyle = "rgba(205,200,190,0.55)";
    const zebra = (vertical: boolean, cx: number, cy: number) => {
      for (let s = -road + 4; s < road - 4; s += 0.7 * px) {
        if (vertical) a.fillRect(cx + s, cy, 0.4 * px, 2.4 * px);
        else a.fillRect(cx, cy + s, 2.4 * px, 0.4 * px);
      }
    };
    if (rnd(bi, bj, 1) < 0.5) zebra(false, x0 + road + 2, y0);
    if (rnd(bi, bj, 2) < 0.5) zebra(true, x0, y0 + road + 2);
    // a manhole on the road
    const mx = x0 + B * (0.3 + rnd(bi, bj, 3) * 0.4), my = y0 + road * 0.4;
    a.fillStyle = "#0c0c0e"; a.beginPath(); a.arc(mx, my, 0.35 * px, 0, 7); a.fill();
    b.strokeStyle = "#404040"; b.lineWidth = 2; b.beginPath(); b.arc(mx, my, 0.35 * px, 0, 7); b.stroke();
  }
  // cracks (dark in albedo, low in bump)
  for (let k = 0; k < 70; k++) {
    let x = rnd(k, 9, 9) * P, y = rnd(k, 10, 10) * P;
    a.strokeStyle = "rgba(0,0,0,0.5)"; b.strokeStyle = "#3c3c3c"; a.lineWidth = 1; b.lineWidth = 1.5;
    a.beginPath(); b.beginPath(); a.moveTo(x, y); b.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (rnd(k, s, 11) - 0.5) * 30; y += (rnd(k, s, 12) - 0.5) * 30;
      a.lineTo(x, y); b.lineTo(x, y);
    }
    a.stroke(); b.stroke();
  }
  // roughness: dry 0.85, puddles 0.05 with soft rims, on a 37 m tile
  const R = 512;
  const [rc, r] = canvas(R, R);
  r.fillStyle = "rgb(217,217,217)"; r.fillRect(0, 0, R, R);
  for (let k = 0; k < 26; k++) {
    const cx = rnd(k, 13, 13) * R, cy = rnd(k, 14, 14) * R, rad = 8 + rnd(k, 15, 15) * 40;
    const g = r.createRadialGradient(cx, cy, rad * 0.35, cx, cy, rad);
    g.addColorStop(0, "rgb(13,13,13)"); g.addColorStop(0.7, "rgb(40,40,40)"); g.addColorStop(1, "rgba(217,217,217,0)");
    r.fillStyle = g;
    r.save(); r.translate(cx, cy); r.scale(1, 0.45 + rnd(k, 16, 16) * 0.8); r.translate(-cx, -cy);
    r.beginPath(); r.arc(cx, cy, rad, 0, 7); r.fill(); r.restore();
  }
  for (let k = 0; k < 4000; k++) { // a damp sheen everywhere, uneven
    r.fillStyle = `rgba(90,90,90,${0.05 + rnd(k, 17, 17) * 0.1})`;
    r.fillRect(rnd(k, 18, 18) * R, rnd(k, 19, 19) * R, 6, 6);
  }
  const tile = (c: HTMLCanvasElement, metres: number, ox: number, oz: number, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(size / metres, size / metres);
    t.offset.set(ox, oz);
    t.anisotropy = 8;
    return t;
  };
  // The ground plane spans x, z in [-size/2, size/2]; u = (x + size/2) / size and v = (size/2 - z) / size.
  // Streets run at x = 10i + 5 and z = 10j + 1 (blocks at x = 10i, z = 10j + 6).
  const frac = (v: number) => ((v % 1) + 1) % 1;
  const ox = frac(-(size / 2 - 5) / 20); // a tile edge at x = -5 (the street west of the block at x = 0)
  const oz = frac(-(size / 2 - 1) / 20); // and at z = 1 (the street south of the block at z = 6)
  return {
    map: tile(ac, 20, ox, oz, true),
    bump: tile(bc, 20, ox, oz, false),
    roughness: tile(rc, 37, 0.13, 0.41, false),
  };
}

/** Paving texture for the top of a raised sidewalk slab: square flags with joints. */
export function pavingMaps(THREE: Three) {
  const P = 256;
  const [cc, c] = canvas(P, P), [bc, b] = canvas(P, P);
  c.fillStyle = "#3a3a40"; c.fillRect(0, 0, P, P);
  b.fillStyle = "#909090"; b.fillRect(0, 0, P, P);
  const n = 11;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = hash(i, j, 400);
    c.fillStyle = `rgba(${v < 0.5 ? "255,255,255" : "0,0,0"},${0.02 + v * 0.05})`;
    c.fillRect((i * P) / n, (j * P) / n, P / n, P / n);
  }
  c.fillStyle = "#26262b"; b.fillStyle = "#404040";
  for (let i = 0; i <= n; i++) {
    const q = (i * P) / n;
    c.fillRect(q - 1, 0, 2, P); c.fillRect(0, q - 1, P, 2);
    b.fillRect(q - 1, 0, 2, P); b.fillRect(0, q - 1, P, 2);
  }
  const t = (x: HTMLCanvasElement, srgb: boolean) => {
    const tx = new THREE.CanvasTexture(x);
    if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return tx;
  };
  return { map: t(cc, true), bump: t(bc, false) };
}
