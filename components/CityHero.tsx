"use client";

// Home hero background: a night city inspired by Chongqing (hills, two rivers, cable-stayed
// bridges, towers lit in colour), rendered in real time with three.js (WebGL): instanced
// buildings with procedural windows and facade lighting, a reflecting river, traffic, bloom.
// - The hero text is plain HTML on top of the canvas; the canvas is only a picture.
// - three.js is loaded after hydration in its own chunk, so it does not delay the text.
// - It only renders while the hero is on screen.
// - With reduced motion it renders one still view of the whole city.
// - Without WebGL the CSS gradient behind the canvas stays.
import { useEffect, useRef } from "react";

type Sign = [label: string, height: number, kind: "skill" | "claude" | "tool"];

// Grid position → sign. Only skills and tools shown elsewhere on the site.
export const CITY_SIGNS: Record<string, Sign> = {
  "0,3": ["SEO", 62, "skill"], "-2,4": ["GEO", 54, "skill"], "2,4": ["CRO", 52, "skill"], "0,5": ["Claude", 80, "claude"],
  "-1,2": ["GA4", 22, "tool"], "1,2": ["GTM", 20, "tool"], "-3,2": ["Clarity", 24, "tool"], "3,2": ["Search Console", 28, "tool"],
  "-4,3": ["Next.js", 34, "tool"], "4,3": ["Supabase", 30, "tool"], "-1,4": ["Vercel", 26, "tool"], "1,4": ["WordPress", 30, "tool"],
  "-3,5": ["Factorial", 40, "tool"], "3,5": ["Lovable", 38, "tool"], "-5,2": ["TypeScript", 20, "tool"], "5,2": ["Tailwind", 20, "tool"],
};

// ---------- City layout (plain numbers, no three.js) ----------

const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Rivers: one along x (Yangtze-like), one joining from +z (Jialing-like).
const R1 = 24, R2 = 14;
const zc = (x: number) => -6 + 16 * Math.sin(x / 95) + 6 * Math.sin(x / 33);
const xc = (z: number) => 78 + 14 * Math.sin(z / 47);
const riverDist = (x: number, z: number) => {
  const a = Math.abs(z - zc(x)) - R1;
  const b = z > zc(x) ? Math.abs(x - xc(z)) - R2 : 1e9;
  return Math.min(a, b);
};
const hills = (x: number, z: number) => {
  const h = 18 + 14 * Math.sin(x / 41) * Math.cos(z / 37) + 9 * Math.sin((x - z) / 63) + 6 * Math.cos(z / 19 + x / 53);
  return Math.max(0, h) * sm(0, 34, riverDist(x, z));
};
// Ground height: river bed below the water, banks rising into the hills.
const land = (x: number, z: number) => {
  const rd = riverDist(x, z);
  return rd < 0 ? -2 : 1.2 * sm(0, 4, rd) + hills(x, z);
};

// Linear-space colours.
const BODY: number[][] = [[0.05, 0.11, 0.2], [0.04, 0.12, 0.14], [0.07, 0.06, 0.09], [0.06, 0.07, 0.15], [0.1, 0.085, 0.08]];
const LED: number[][] = [[1, 0.12, 0.5], [0.12, 0.85, 1], [1, 0.6, 0.15], [0.5, 0.35, 1], [0.12, 0.8, 0.7], [1, 0.35, 0.12]];
// style: 0 none, 1 bands, 2 outline, 3 wash, 4 rock podium
type Box = { x: number; z: number; y: number; w: number; d: number; h: number; seed: number; body: number[]; led: number[]; style: number };
type Tower = { x: number; z: number; top: number; yb: number; w: number; d: number; n?: Sign; ant: boolean; seed: number };

function buildCity() {
  const C = 10, boxes: Box[] = [], towers: Tower[] = [];
  for (let i = -34; i <= 34; i++) for (let j = -26; j <= 36; j++) {
    const n = CITY_SIGNS[`${i},${j}`];
    const r = (k: number) => hash(i, j, k);
    const x = i * C + (n ? 0 : (r(1) - 0.5) * 2.5), z = j * C + 6 + (n ? 0 : (r(2) - 0.5) * 2.5);
    if (!n && (riverDist(x, z) < 3 || r(3) < 0.1)) continue;
    if (!n && Math.abs(x) < 46 && z > 8 && z < 34) continue; // waterfront: the signed towers stand in front
    const base = n ? Math.max(4, land(x, z)) : land(x, z);
    const core = Math.abs(i) < 9 && j > -2 && j < 14;
    const bank = sm(0, 40, riverDist(x, z));
    const tall = r(4);
    // Low houses on the near bank, in front of the camera's starting point.
    const fore = z < -28 && Math.abs(x) < 80;
    if (!n && Math.hypot(x + 6, z + 42) < 14) continue;
    const h = n ? n[1] : fore ? 4 + tall * 9 : (core ? 14 + Math.pow(tall, 1.4) * 120 : 5 + Math.pow(tall, 2.4) * 60) * (0.35 + 0.65 * bank);
    const w = n ? 7 : 3.5 + r(5) * 4.5, d = n ? 7 : 3.5 + r(6) * 4.5;
    const seed = i * 97 + j;
    const body = BODY[Math.floor(r(14) * BODY.length)];
    const led = h > 25 && r(11) < 0.85 ? LED[Math.floor(r(12) * LED.length)] : [0, 0, 0];
    const style = led[0] + led[1] + led[2] > 0 ? 1 + Math.floor(r(15) * 3) : 0;
    // Hillside podium in rock, from below the ground up to the building's foot.
    if (base > 1.5) boxes.push({ x, z, y: -2, w: w + 2, d: d + 2, h: base + 2, seed, body, led: [0, 0, 0], style: 4 });
    let y = base, ww = w, dd = d, left = h, yb = base;
    const nt = n ? 1 : h > 40 ? 1 + Math.floor(r(7) * 3) : 1;
    for (let t = 0; t < nt; t++) {
      const th = t === nt - 1 ? left : left * (0.45 + r(8 + t) * 0.25);
      boxes.push({ x, z, y, w: ww, d: dd, h: th, seed: seed + t * 0.37, body, led, style: t === nt - 1 ? style : 0 });
      yb = y;
      y += th; left -= th;
      if (t < nt - 1) { ww *= 0.72; dd *= 0.72; }
    }
    towers.push({ x, z, top: y, yb, w: ww, d: dd, n, ant: h > 55 && r(13) < 0.6, seed });
  }
  return { boxes, towers };
}

// ---------- Shaders ----------

const BUILDING_VS = /* glsl */ `
attribute vec3 aSize;
attribute vec3 aBody;
attribute vec3 aLed;
attribute vec2 aMeta;
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vSize;
varying vec3 vBody;
varying vec3 vLed;
varying vec2 vMeta;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vLocal = position * aSize;
  vN = normal;
  vSize = aSize; vBody = aBody; vLed = aLed; vMeta = aMeta;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const BUILDING_FS = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uCam;
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vSize;
varying vec3 vBody;
varying vec3 vLed;
varying vec2 vMeta;
varying vec3 vWorld;
varying float vDepth;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 n = normalize(vN);
  float side = 1.0 - abs(n.y);
  float seed = vMeta.x, style = vMeta.y;
  float diff = 0.45 + 0.55 * max(dot(n, normalize(vec3(-0.5, 0.6, -0.45))), 0.0);
  vec3 V = normalize(uCam - vWorld);
  float fres = pow(1.0 - max(dot(V, n), 0.0), 4.0);
  vec3 sky = mix(vec3(0.4, 0.12, 0.3), vec3(0.08, 0.06, 0.2), clamp(vWorld.y / 160.0, 0.0, 1.0));
  vec3 col = vBody * diff;
  vec3 emis = vec3(0.0);
  float h = vLocal.y;
  if (style > 3.5) {
    // rock podium: terraces and a few lit windows of the houses built into the hill
    col = vec3(0.05, 0.045, 0.055) * diff;
    col += 0.02 * step(0.9, fract(vWorld.y / 3.5));
    vec2 q = vec2((abs(n.x) > 0.5 ? vWorld.z : vWorld.x) / 2.4, vWorld.y / 3.5);
    vec2 c = floor(q), f = fract(q);
    float lit = step(0.8, hash(vec3(c, seed)));
    float win = step(0.35, f.x) * step(f.x, 0.65) * step(0.3, f.y) * step(f.y, 0.6);
    emis += vec3(1.0, 0.62, 0.3) * lit * win * side * 0.7;
  } else if (side > 0.5) {
    float u = abs(n.x) > 0.5 ? vLocal.z : vLocal.x;
    float halfW = 0.5 * (abs(n.x) > 0.5 ? vSize.z : vSize.x);
    vec2 q = vec2((u + halfW) / 1.05, h / 1.35);
    vec2 c = floor(q), f = fract(q);
    float faceId = n.x * 3.0 + n.z * 7.0;
    float win = step(0.16, f.x) * step(f.x, 0.74) * step(0.2, f.y) * step(f.y, 0.8);
    float r = hash(vec3(c, seed + faceId));
    // whole floors tend to be lit or dark together, like offices and flats
    float floorLit = step(0.35, hash(vec3(c.y, seed, faceId)));
    float lit = step(0.45, r) * floorLit;
    // offices (tall towers) mostly cool white, homes mostly warm
    float cool = vSize.y > 40.0 ? 0.75 : 0.12;
    vec3 wc = mix(vec3(1.0, 0.66, 0.34), vec3(0.72, 0.88, 1.0), step(1.0 - cool, hash(vec3(c.yx, seed))));
    emis += wc * win * lit * (0.25 + 0.6 * hash(vec3(c, seed + 1.0)));
    col = mix(col, col * 0.55 + sky * 0.25, win);
    col += sky * fres * 0.9;
    col += 0.035 * step(f.x, 0.07); // mullions
    // coloured light spilling up from the street and from the building's own neon
    col += vec3(0.10, 0.04, 0.18) * exp(-(vWorld.y - 0.0) / 30.0) + vLed * 0.06;
    // facade lighting
    if (style > 0.5 && style < 1.5) {
      float band = smoothstep(2.75, 2.95, abs(fract(h / 6.0) - 0.5) * 6.0); // thin line every 6 m
      emis += vLed * band * 3.0;
    } else if (style > 1.5 && style < 2.5) {
      float edge = 1.0 - smoothstep(0.08, 0.3, halfW - abs(u));
      float top = step(vSize.y - 0.35, h);
      emis += vLed * max(edge, top) * 3.0;
    } else if (style > 2.5) {
      emis += vLed * (1.0 - smoothstep(0.0, vSize.y * 0.6, h)) * 0.45;
    }
  } else {
    col = vBody * 0.6 + sky * 0.1;
    if (style > 0.5 && style < 3.5) {
      vec2 e = vec2(0.5) * vSize.xz - abs(vLocal.xz);
      emis += vLed * (1.0 - smoothstep(0.08, 0.3, min(e.x, e.y))) * 2.5;
    }
  }
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
  gl_FragColor = vec4(mix(col + emis, uFogColor, fog), 1.0);
}`;

const WATER_VS = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const WATER_FS = /* glsl */ `
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec4 vUv;
varying vec3 vWorld;
varying float vDepth;
void main() {
  // ripples: shift the reflection sideways and stretch it along the flow
  vec2 w = vWorld.xz;
  float r = sin(w.x * 0.35 + uTime * 1.3) * 0.6 + sin(w.y * 0.9 - uTime * 1.7) * 0.4 + sin((w.x + w.y) * 1.7 + uTime * 2.3) * 0.25;
  vec4 uv = vUv;
  uv.x += r * 0.012 * uv.w;
  uv.y += r * 0.03 * uv.w;
  vec3 refl = texture2DProj(tDiffuse, uv).rgb;
  vec3 base = vec3(0.012, 0.014, 0.03);
  vec3 c = base + refl * color;
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
  gl_FragColor = vec4(mix(c, uFogColor, fog), 1.0);
}`;

const SCREEN_VS = /* glsl */ `
attribute vec2 aInfo;
varying vec2 vUv;
varying vec2 vInfo;
varying float vDepth;
void main() {
  vUv = uv; vInfo = aInfo;
  vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const SCREEN_FS = /* glsl */ `
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec2 vUv;
varying vec2 vInfo;
varying float vDepth;
vec3 pal(float t) { return 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
void main() {
  vec2 uv = vUv;
  float seed = vInfo.x, kind = vInfo.y, t = uTime * 0.6 + seed;
  vec3 c;
  if (kind < 0.5) { // drifting colour fields
    float v = sin(uv.x * 6.0 + t) + sin(uv.y * 8.0 - t * 1.3) + sin((uv.x + uv.y) * 5.0 + t * 0.7);
    c = mix(vec3(1.0, 0.08, 0.55), vec3(0.08, 0.75, 1.0), 0.5 + 0.5 * sin(v));
  } else if (kind < 1.5) { // hexagon grid with a pulse
    vec2 p = uv * vec2(5.0, 9.0);
    p.x += mod(floor(p.y), 2.0) * 0.5;
    float d = length(fract(p) - 0.5);
    float pulse = 0.5 + 0.5 * sin(t * 2.0 - length(uv - 0.5) * 12.0);
    c = vec3(0.1, 1.0, 0.8) * step(0.32, d) * step(d, 0.42) * (0.3 + pulse) + vec3(0.01, 0.03, 0.05);
  } else if (kind < 2.5) { // equaliser bars
    float bx = floor(uv.x * 10.0);
    float hgt = 0.15 + 0.75 * abs(sin(t * 1.7 + bx * 1.3));
    c = mix(vec3(1.0, 0.55, 0.05), vec3(1.0, 0.05, 0.4), uv.y) * step(uv.y, hgt) * step(0.18, fract(uv.x * 10.0)) + vec3(0.03, 0.0, 0.05);
  } else { // rings
    float d = length((uv - 0.5) * vec2(1.0, 1.6));
    c = pal(d * 1.5 - t * 0.3) * (0.55 + 0.45 * sin(d * 30.0 - t * 4.0));
  }
  c *= 0.82 + 0.18 * sin(uv.y * 320.0); // scanlines
  float inner = step(0.025, uv.x) * step(uv.x, 0.975) * step(0.015, uv.y) * step(uv.y, 0.985);
  c = mix(vec3(0.85, 0.9, 1.0), c, inner) * 2.0;
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
  gl_FragColor = vec4(mix(c, uFogColor, fog), 1.0);
}`;

const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FS = /* glsl */ `
uniform vec3 uFogColor;
varying vec3 vDir;
void main() {
  float y = vDir.y;
  vec3 top = vec3(0.004, 0.005, 0.02);
  vec3 mid = vec3(0.07, 0.035, 0.13);
  vec3 glow = vec3(0.55, 0.14, 0.28);
  vec3 c = mix(mid, top, smoothstep(0.05, 0.6, y));
  c = mix(c, glow, exp(-max(y, 0.0) * 16.0) * 0.75);
  c = mix(c, uFogColor, smoothstep(0.03, -0.05, y));
  gl_FragColor = vec4(c, 1.0);
}`;

const FOG_COLOR: [number, number, number] = [0.11, 0.06, 0.16];
const FOG_DENSITY = 0.0036;

// Neon sign: glowing letters and frame on a dark panel.
const NEON = ["#ff3fb4", "#ffc23f", "#b07bff", "#3fffc8"];
function signTexture(n: Sign, k: number) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = n[2] === "tool" ? 128 : 160;
  const g = c.getContext("2d");
  if (!g) return c;
  const col = n[2] === "claude" ? "#ff9a4a" : n[2] === "skill" ? "#3fe0ff" : NEON[k % NEON.length];
  g.fillStyle = "#07040d";
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 18;
  g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.fillStyle = col;
  g.font = `700 ${Math.min(c.height * 0.58, 860 / n[0].length)}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowBlur = 28; g.fillText(n[0], c.width / 2, c.height / 2 + 4);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.globalAlpha = 0.55; g.fillText(n[0], c.width / 2, c.height / 2 + 4);
  return c;
}

export default function CityHero({ label }: { label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const wrap = cv?.closest<HTMLElement>("[data-city]");
    if (!cv || !wrap) return;
    const canvas = cv, section = wrap;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    let stopped = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { Reflector } = await import("three/examples/jsm/objects/Reflector.js");
      const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
      const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
      const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
      const { OutputPass } = await import("three/examples/jsm/postprocessing/OutputPass.js");
      if (stopped) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
      } catch {
        return; // no WebGL: the CSS gradient stays
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;

      const scene = new THREE.Scene();
      const fogColor = new THREE.Color(...FOG_COLOR);
      scene.fog = new THREE.FogExp2(fogColor, FOG_DENSITY);
      const camera = new THREE.PerspectiveCamera(small ? 62 : 52, 1, 0.5, 1200);

      // Sky dome
      scene.add(new THREE.Mesh(
        new THREE.SphereGeometry(900, 32, 16),
        new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, uniforms: { uFogColor: { value: fogColor } } }),
      ));

      // Ground: hills and river banks
      const ground = new THREE.PlaneGeometry(900, 900, 180, 180);
      ground.rotateX(-Math.PI / 2);
      const gp = ground.attributes.position;
      for (let k = 0; k < gp.count; k++) gp.setY(k, land(gp.getX(k), gp.getZ(k)));
      ground.computeVertexNormals();
      scene.add(new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: 0x141119, roughness: 0.95 })));
      scene.add(new THREE.HemisphereLight(0x6d5aa0, 0x120c16, 0.9));

      // Buildings: one instanced mesh, windows and facade lights drawn in the shader
      const { boxes, towers } = buildCity();
      const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      const size = new Float32Array(boxes.length * 3), body = new Float32Array(boxes.length * 3);
      const led = new Float32Array(boxes.length * 3), meta = new Float32Array(boxes.length * 2);
      boxes.forEach((b, i) => {
        size.set([b.w, b.h, b.d], i * 3); body.set(b.body, i * 3); led.set(b.led, i * 3); meta.set([b.seed, b.style], i * 2);
      });
      geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 3));
      geo.setAttribute("aBody", new THREE.InstancedBufferAttribute(body, 3));
      geo.setAttribute("aLed", new THREE.InstancedBufferAttribute(led, 3));
      geo.setAttribute("aMeta", new THREE.InstancedBufferAttribute(meta, 2));
      const camUniform = { value: new THREE.Vector3() };
      const mat = new THREE.ShaderMaterial({
        vertexShader: BUILDING_VS, fragmentShader: BUILDING_FS,
        uniforms: { uFogColor: { value: fogColor }, uFogDensity: { value: FOG_DENSITY }, uCam: camUniform },
      });
      const city = new THREE.InstancedMesh(geo, mat, boxes.length);
      const m4 = new THREE.Matrix4();
      boxes.forEach((b, i) => { m4.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z); city.setMatrixAt(i, m4); });
      city.frustumCulled = false;
      scene.add(city);

      // Signs on the front of the named towers
      let signIndex = 0;
      for (const t of towers) {
        if (!t.n) continue;
        const tex = new THREE.CanvasTexture(signTexture(t.n, signIndex++));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const hgt = t.n[2] === "tool" ? 3.2 : 4.6;
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(t.w - 1.2, hgt),
          new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(2.2, 2.2, 2.2), toneMapped: false }),
        );
        sign.position.set(t.x, t.top - hgt / 2 - 1, t.z - t.d / 2 - 0.06);
        sign.rotation.y = Math.PI;
        scene.add(sign);
      }

      // Animated screens on the tall towers (original abstract graphics, drawn in the shader)
      const screens = towers.filter((t) => !t.n && t.top - t.yb > 40 && Math.abs(t.x) < 140 && t.z < 170 && hash(t.seed, 5, 5) < 0.55);
      const bgeo = new THREE.PlaneGeometry(1, 1);
      const info = new Float32Array(screens.length * 2);
      screens.forEach((t, i) => info.set([hash(t.seed, 6, 6) * 100, Math.floor(hash(t.seed, 7, 7) * 4)], i * 2));
      bgeo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(info, 2));
      const screenTime = { value: 0 };
      const boards = new THREE.InstancedMesh(bgeo, new THREE.ShaderMaterial({
        vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS,
        uniforms: { uTime: screenTime, uFogColor: { value: fogColor }, uFogDensity: { value: FOG_DENSITY } },
      }), screens.length);
      const q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0);
      screens.forEach((t, i) => {
        const face = Math.floor(hash(t.seed, 8, 8) * 3); // 0 front, 1 left, 2 right
        const span = face === 0 ? t.w : t.d;
        const bw = span * 0.82, bh = Math.min((t.top - t.yb) * 0.4, bw * (1.2 + hash(t.seed, 9, 9)));
        const yc = t.yb + (t.top - t.yb) * (0.35 + hash(t.seed, 10, 10) * 0.35);
        if (face === 0) { ps.set(t.x, yc, t.z - t.d / 2 - 0.1); q.setFromAxisAngle(upY, Math.PI); }
        else if (face === 1) { ps.set(t.x - t.w / 2 - 0.1, yc, t.z); q.setFromAxisAngle(upY, -Math.PI / 2); }
        else { ps.set(t.x + t.w / 2 + 0.1, yc, t.z); q.setFromAxisAngle(upY, Math.PI / 2); }
        sc.set(bw, bh, 1);
        m4.compose(ps, q, sc);
        boards.setMatrixAt(i, m4);
      });
      boards.frustumCulled = false;
      scene.add(boards);

      // Antennas with blinking red lights
      const ants = towers.filter((t) => t.ant);
      const mast = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 12, 5).translate(0, 6, 0), new THREE.MeshStandardMaterial({ color: 0x55505c }), ants.length);
      const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2), toneMapped: false });
      const beacon = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 8, 6), beaconMat, ants.length);
      ants.forEach((t, i) => {
        m4.makeTranslation(t.x, t.top, t.z); mast.setMatrixAt(i, m4);
        m4.makeTranslation(t.x, t.top + 12, t.z); beacon.setMatrixAt(i, m4);
      });
      scene.add(mast, beacon);

      // Cable-stayed bridges with lit cables
      const bridgeList = [
        ...[-170, -85, 140].map((x) => ({ x, z: zc(x), alongZ: true, len: 2 * R1 + 14, col: x < 0 ? [0.2, 1.4, 2] : [2, 1.2, 0.3] })),
        { x: xc(60), z: 60, alongZ: false, len: 2 * R2 + 14, col: [2, 0.4, 1.2] },
      ];
      const deckMat = new THREE.MeshStandardMaterial({ color: 0x24222c, roughness: 0.7 });
      for (const br of bridgeList) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(br.alongZ ? 4 : br.len, 1, br.alongZ ? br.len : 4), deckMat);
        deck.position.set(br.x, 9, br.z);
        scene.add(deck);
        const pts: number[] = [];
        for (const s of [-0.32, 0.32]) {
          const px = br.x + (br.alongZ ? 0 : br.len * s), pz = br.z + (br.alongZ ? br.len * s : 0);
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.2, 40, 1.2).translate(0, 20, 0), deckMat);
          pylon.position.set(px, 0, pz);
          scene.add(pylon);
          for (let k = -7; k <= 7; k++) {
            if (!k) continue;
            pts.push(px, 39, pz, px + (br.alongZ ? 0 : k * 1.9), 9.5, pz + (br.alongZ ? k * 1.9 : 0));
          }
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: new THREE.Color(br.col[0], br.col[1], br.col[2]), toneMapped: false })));
      }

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
      const moveTraffic = (time: number) => {
        for (const { ln, pos, g } of traffic) {
          let k = 0;
          for (const sx of streets) for (let c = 0; c < CARS; c++) {
            const s = (hash(sx, c, ln.dir) + time * (0.006 + hash(c, sx, 2) * 0.006) * ln.dir + 10) % 1;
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
          uniforms: {
            color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
            uTime: { value: 0 }, uFogColor: { value: fogColor }, uFogDensity: { value: FOG_DENSITY },
          },
          vertexShader: WATER_VS, fragmentShader: WATER_FS,
        },
      });
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.3;
      scene.add(water);
      const waterUniforms = (water.material as InstanceType<typeof THREE.ShaderMaterial>).uniforms;

      // Post-processing: bloom on windows, neon and signs
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.8 : 1.0, 0.55, 0.95));
      composer.addPass(new OutputPass());

      const resize = () => {
        const r = canvas.getBoundingClientRect();
        const W = Math.max(1, r.width), H = Math.max(1, r.height);
        renderer.setSize(W, H, false);
        composer.setSize(W, H);
        const k = renderer.getPixelRatio() * (small ? 0.35 : 0.5);
        water.getRenderTarget().setSize(Math.round(W * k), Math.round(H * k));
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      };
      resize();

      let p = still ? 1 : 0, target = p, mx = 0, my = 0, smx = 0, smy = 0;
      const progress = () => {
        const r = section.getBoundingClientRect(), run = r.height - window.innerHeight;
        return run > 0 ? Math.max(0, Math.min(1, -r.top / run)) : 1;
      };
      const look = new THREE.Vector3();
      const render = (time: number) => {
        const t = ease(p);
        camera.position.set(lerp(-6, -60, t) + smx * 4, lerp(16, 140, t) + smy * 3, lerp(-42, -175, t));
        look.set(lerp(0, 10, t), lerp(38, 0, t), lerp(45, 45, t));
        camera.lookAt(look);
        camUniform.value.copy(camera.position);
        waterUniforms.uTime.value = time;
        screenTime.value = time;
        beaconMat.color.setRGB(0.3 + 3.7 * Math.max(0, Math.sin(time * 2.2)), 0.2, 0.15);
        moveTraffic(time);
        composer.render();
      };

      let raf = 0, visible = true, last = performance.now(), clock = 0;
      const loop = (now: number) => {
        raf = 0;
        if (stopped || !visible) return;
        clock += Math.min(0.05, (now - last) / 1000); last = now;
        p = lerp(p, target, 0.08); smx = lerp(smx, mx, 0.05); smy = lerp(smy, my, 0.05);
        render(clock);
        raf = requestAnimationFrame(loop);
      };
      const play = () => { if (!raf && !stopped && visible && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };

      const onScroll = () => { target = progress(); };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mx = (e.clientX / window.innerWidth - 0.5) * 2; my = -(e.clientY / window.innerHeight - 0.5) * 2;
      };
      const onResize = () => { resize(); if (still) render(0); };
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); });

      window.addEventListener("resize", onResize);
      if (still) render(0);
      else {
        target = progress(); p = target;
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("pointermove", onMove, { passive: true });
        io.observe(section);
        play();
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("resize", onResize);
        composer.dispose();
        renderer.dispose();
      };
    })();

    return () => { stopped = true; cleanup(); };
  }, []);

  return <canvas ref={ref} role="img" aria-label={label} className="city-canvas" />;
}
