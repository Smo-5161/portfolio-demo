// Rain and the screen effects of the city walk (aberration and vignette, colour grading). The rain is one instanced streak per drop in a
// box that follows the camera (each drop wraps around it), facing the camera on the vertical
// axis, slanted by the wind, additive and faint. CA_VIGNETTE is a post pass: a little chromatic
// aberration towards the corners and a vignette.
import type { Scene, Vector3 } from "three";

type Three = typeof import("three");

const RAIN_VS = /* glsl */ `
attribute vec3 aOff;
uniform vec3 uCam;
uniform float uTime;
uniform vec3 uBox;
varying float vA;
void main() {
  vec3 p = aOff;
  p.y -= uTime * (24.0 + fract(aOff.x * 13.17) * 10.0);
  p.x += uTime * 3.0;
  p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  vec3 toCam = normalize(vec3(cameraPosition.x - p.x, 0.0, cameraPosition.z - p.z));
  vec3 right = vec3(toCam.z, 0.0, -toCam.x);
  vec3 wp = p + right * position.x + vec3(0.12 * position.y, position.y, 0.0);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  float d = -mv.z;
  vA = smoothstep(1.5, 5.0, d) * (1.0 - smoothstep(22.0, 34.0, d));
  gl_Position = projectionMatrix * mv;
}`;
const RAIN_FS = /* glsl */ `
varying float vA;
void main() { gl_FragColor = vec4(vec3(0.5, 0.58, 0.8) * 0.22 * vA, 1.0); }`;

export function buildRain(THREE: Three, scene: Scene, small: boolean) {
  const count = small ? 1800 : 6500;
  const box = new THREE.Vector3(70, 40, 70);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(0.018, 0.85);
  geo.index = quad.index;
  geo.setAttribute("position", quad.getAttribute("position"));
  const off = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    off[i * 3] = Math.random() * box.x;
    off[i * 3 + 1] = Math.random() * box.y;
    off[i * 3 + 2] = Math.random() * box.z;
  }
  geo.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 3));
  geo.instanceCount = count;
  const uniforms = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: box } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    vertexShader: RAIN_VS, fragmentShader: RAIN_FS, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    /** `sheltered`: the camera is under a roof (inside the office), no rain there. */
    tick: (time: number, cam: Vector3, sheltered = false) => {
      uniforms.uTime.value = time;
      uniforms.uCam.value.copy(cam);
      mesh.visible = !sheltered;
    },
  };
}

/** Colour grading, after tone mapping (display values): a gentle S-curve, teal-blue shadows and
 *  magenta highlights, a little more saturation, blacks lifted towards deep blue, fine grain. */
export const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  c = c * c * (3.0 - 2.0 * c) * 0.35 + c * 0.65; // S-curve
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += vec3(-0.015, 0.012, 0.035) * (1.0 - smoothstep(0.0, 0.45, l)); // shadows: teal-blue
  c += vec3(0.035, -0.01, 0.025) * smoothstep(0.45, 1.0, l); // highlights: magenta
  c = mix(vec3(l), c, 1.12);
  c = max(c, 0.0) * 0.985 + vec3(0.004, 0.006, 0.014);
  float g = fract(sin(dot(vUv * 1000.0 + uTime * 37.0, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - 0.5) * 0.022;
  gl_FragColor = vec4(c, 1.0);
}`,
};

export const CA_VIGNETTE = {
  uniforms: { tDiffuse: { value: null }, uCA: { value: 0.0035 }, uVig: { value: 0.5 } },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uCA;
uniform float uVig;
varying vec2 vUv;
void main() {
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  vec2 off = d * uCA * r2 * 4.0; // none in the centre, a few pixels in the corners
  vec3 c = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
  c *= 1.0 - uVig * smoothstep(0.08, 0.5, r2);
  gl_FragColor = vec4(c, 1.0);
}`,
};
