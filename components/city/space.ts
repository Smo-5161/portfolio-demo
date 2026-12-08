// The Earth seen from space, for the city walk's opening and closing shots: a procedural globe
// (oceans, continents, ice caps, clouds, city lights on the night side), a thin atmosphere and
// a field of small stars. `update` zooms from the whole planet (0) down to its surface (1),
// and turns it from day (0) to night (1).
import type { Vector3 } from "three";

type Three = typeof import("three");

const EARTH_VS = /* glsl */ `
varying vec3 vObj;
varying vec3 vN;
varying vec3 vView;
void main() {
  vObj = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const NOISE = /* glsl */ `
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), u.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), u.x), u.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), u.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), u.x), u.y),
    u.z);
}
float fbm(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * noise3(p); p = p * 2.02 + 3.1; a *= 0.5; }
  return v;
}`;

const EARTH_FS = /* glsl */ `
uniform vec3 uSun;
uniform float uTime;
varying vec3 vObj;
varying vec3 vN;
varying vec3 vView;
${NOISE}
void main() {
  vec3 p = normalize(vObj);
  float h = fbm(p * 2.3);
  float land = smoothstep(0.55, 0.57, h);
  vec3 ocean = mix(vec3(0.005, 0.03, 0.1), vec3(0.02, 0.09, 0.22), fbm(p * 7.0));
  vec3 ground = mix(vec3(0.06, 0.14, 0.05), vec3(0.32, 0.26, 0.15), smoothstep(0.35, 0.7, fbm(p * 5.0 + 3.0)));
  vec3 col = mix(ocean, ground, land);
  float ice = smoothstep(0.8, 0.88, abs(p.y) + (fbm(p * 9.0) - 0.5) * 0.12);
  col = mix(col, vec3(0.85, 0.9, 0.95), ice);
  float clouds = smoothstep(0.52, 0.72, fbm(p * 3.2 + vec3(uTime * 0.004, 0.0, uTime * 0.002)));

  vec3 n = normalize(vN), L = normalize(uSun);
  float diff = max(dot(n, L), 0.0);
  vec3 day = col * (0.04 + 1.3 * diff) + clouds * diff * 0.9;
  // City lights where it is night on land.
  // sparse pin-points, gathered in a few regions
  float towns = smoothstep(0.66, 0.8, fbm(p * 70.0)) * smoothstep(0.45, 0.7, fbm(p * 5.0 + 7.0)) * land * (1.0 - ice) * 1.6;
  float night = 1.0 - smoothstep(0.0, 0.25, dot(n, L));
  vec3 lights = vec3(1.0, 0.62, 0.28) * towns * night * (1.0 - clouds * 0.7);
  // Thin blue atmosphere at the rim, brighter on the lit side.
  float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 3.0);
  vec3 air = vec3(0.25, 0.5, 1.0) * rim * (0.15 + 0.85 * smoothstep(-0.2, 0.6, dot(n, L)));
  gl_FragColor = vec4(day + lights + air, 1.0);
}`;

const AIR_FS = /* glsl */ `
uniform vec3 uSun;
varying vec3 vObj;
varying vec3 vN;
varying vec3 vView;
void main() {
  vec3 n = normalize(vN);
  float k = pow(max(0.0, 0.62 - dot(n, normalize(vView))), 5.0) * 3.0;
  float lit = 0.12 + 0.88 * smoothstep(-0.3, 0.5, dot(n, normalize(uSun)));
  gl_FragColor = vec4(vec3(0.3, 0.55, 1.0) * k * lit * 2.0, 1.0);
}`;

/** Where the camera ends up on the globe: the city is down there. */
const TARGET = [0.25, 0.42, 0.87];

export function buildSpace(THREE: Three) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.001, 3000);

  // Stars: small, many, a few brighter.
  const N = 3000, pos = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    pos.set([r * Math.cos(a) * 900, u * 900, r * Math.sin(a) * 900], k * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.85 })));
  const bright = new THREE.BufferGeometry();
  bright.setAttribute("position", new THREE.BufferAttribute(pos.slice(0, 150 * 3), 3));
  scene.add(new THREE.Points(bright, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false })));

  const sun = { value: new THREE.Vector3(0.6, 0.5, 1) };
  const time = { value: 0 };
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: EARTH_FS, uniforms: { uSun: sun, uTime: time } }),
  );
  scene.add(earth);
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(1.035, 64, 48),
    new THREE.ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: AIR_FS, uniforms: { uSun: sun }, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  ));

  const target = new THREE.Vector3(...TARGET).normalize();
  const day = new THREE.Vector3(0.7, 0.45, 1).normalize(), night = new THREE.Vector3(-0.8, 0.15, -0.6).normalize();
  const look = new THREE.Vector3();
  return {
    scene,
    camera,
    resize: (aspect: number) => { camera.aspect = aspect; camera.updateProjectionMatrix(); },
    update(t: number, zoom: number, dark: number) {
      time.value = t;
      earth.rotation.y = t * 0.006;
      (sun.value as Vector3).copy(day).lerp(night, dark).normalize();
      // Far: the whole globe, a little off centre. Near: straight down onto the surface.
      const d = 1 + 2.6 * Math.pow(1 - zoom, 2.2) + 0.015;
      camera.position.copy(target).multiplyScalar(d);
      // Camera and aim both slide to -x (screen left), so the globe sits right of the title.
      const off = (1 - zoom) * 1.1;
      camera.position.x -= off;
      look.set(0, 0, 0).lerp(target, Math.min(1, zoom * 1.05));
      look.x -= off;
      camera.lookAt(look);
    },
  };
}
