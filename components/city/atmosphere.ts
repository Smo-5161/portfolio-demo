// Screen effects of the city walk: colour grading (GRADE, after tone mapping) and a little
// chromatic aberration towards the corners with a vignette (CA_VIGNETTE).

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
