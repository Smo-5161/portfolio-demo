// GLSL for the city walk's night city: panels, lines, water and sky (the buildings are PBR,
// materials.ts). Colours are linear; tone mapping and bloom come after.
// Fog is applied by hand with the same formula as three.js FogExp2.

const FOG = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;
vec3 applyFog(vec3 c, float depth) {
  float f = 1.0 - exp(-uFogDensity * uFogDensity * depth * depth);
  return mix(c, uFogColor, f);
}`;

// Look of the scene: uNeon scales every neon and screen (1 on the home hero, lower in the city
// walk); uLift brightens the facades and lights more windows, so no tower is a black block.
const LOOK = /* glsl */ `
uniform float uNeon;
uniform float uLift;`;

// Screens and blade signs: textured or procedural, with scanlines, a frame and a rare flicker.
export const PANEL_VS = /* glsl */ `
attribute vec3 aInfo; // seed, kind, atlas cell
varying vec2 vUv;
varying vec3 vInfo;
varying float vDepth;
void main() {
  vUv = uv; vInfo = aInfo;
  vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const PANEL_FS = /* glsl */ `
uniform float uTime;
uniform sampler2D uAtlas;
uniform vec2 uCells; // columns, rows of the atlas
uniform float uFrame;
varying vec2 vUv;
varying vec3 vInfo;
varying float vDepth;
${FOG}
${LOOK}
vec3 pal(float t) { return 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
void main() {
  vec2 uv = vUv;
  float seed = vInfo.x, kind = vInfo.y, cell = vInfo.z, t = uTime * 0.6 + seed;
  vec3 c;
  if (kind > 3.5) { // texture from the atlas
    vec2 cr = vec2(mod(cell, uCells.x), floor(cell / uCells.x));
    c = texture2D(uAtlas, (cr + uv) / uCells).rgb;
    c = pow(c, vec3(2.2)); // sRGB canvas to linear
  } else if (kind < 0.5) { // drifting colour fields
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
  c *= 0.84 + 0.16 * sin(uv.y * 320.0); // scanlines
  if (uFrame > 0.5) {
    float inner = step(0.025, uv.x) * step(uv.x, 0.975) * step(0.015, uv.y) * step(uv.y, 0.985);
    c = mix(vec3(0.5, 0.55, 0.65), c, inner);
  }
  // now and then a sign stutters
  float flick = step(0.985, fract(sin(floor(uTime * 8.0) * 12.9898 + seed) * 43758.5453));
  c *= (kind > 3.5 ? 1.25 : 1.8) * (1.0 - flick * 0.7) * uNeon;
  gl_FragColor = vec4(applyFog(c, vDepth), 1.0);
}`;

// Neon lines (bracing, holograms, bridge cables) with fog.
export const LINE_VS = /* glsl */ `
attribute vec3 color;
varying vec3 vColor;
varying float vDepth;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const LINE_FS = /* glsl */ `
varying vec3 vColor;
varying float vDepth;
${FOG}
${LOOK}
void main() { gl_FragColor = vec4(applyFog(vColor * uNeon, vDepth), 1.0); }`;

export const WATER_VS = /* glsl */ `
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

export const WATER_FS = /* glsl */ `
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform float uTime;
varying vec4 vUv;
varying vec3 vWorld;
varying float vDepth;
${FOG}
void main() {
  // ripples: shift the reflection sideways and stretch it along the flow
  vec2 w = vWorld.xz;
  float r = sin(w.x * 0.35 + uTime * 1.3) * 0.6 + sin(w.y * 0.9 - uTime * 1.7) * 0.4 + sin((w.x + w.y) * 1.7 + uTime * 2.3) * 0.25;
  vec4 uv = vUv;
  uv.x += r * 0.004 * uv.w;
  uv.y += r * 0.012 * uv.w;
  vec3 refl = texture2DProj(tDiffuse, uv).rgb;
  vec3 c = vec3(0.012, 0.014, 0.03) + refl * color;
  gl_FragColor = vec4(applyFog(c, vDepth), 1.0);
}`;

// Puddles: a planar reflection of the whole scene laid on the street, shown where the
// roughness map has puddles (same 37 m tile as the street's roughness) and as a faint sheen
// elsewhere, with rain rings breaking the reflection up.
export const PUDDLE_FS = /* glsl */ `
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform sampler2D uWet;
uniform vec2 uWetScale;
uniform vec2 uWetOffset;
uniform float uHalf;
uniform float uTime;
varying vec4 vUv;
varying vec3 vWorld;
varying float vDepth;
${FOG}
void main() {
  vec2 st = vec2((vWorld.x + uHalf), (uHalf - vWorld.z)) * uWetScale + uWetOffset;
  float rough = texture2D(uWet, st).g;
  float puddle = 1.0 - smoothstep(0.12, 0.6, rough);
  // rain rings: small expanding ripples on a jittered grid
  vec2 cell = floor(vWorld.xz * 1.5), f = fract(vWorld.xz * 1.5) - 0.5;
  float t = fract(uTime * 0.9 + fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453));
  float ring = sin(clamp(length(f) - t * 0.5, -0.05, 0.05) * 62.8) * (1.0 - t);
  vec4 uv = vUv;
  uv.xy += ring * 0.02 * uv.w * puddle;
  vec3 refl = texture2DProj(tDiffuse, uv).rgb * color;
  float a = puddle * 0.85 + 0.12; // mirror in the puddles, a wet sheen on the rest
  gl_FragColor = vec4(applyFog(refl, vDepth), a * (1.0 - smoothstep(60.0, 140.0, vDepth)));
}`;

export const SKY_VS = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const SKY_FS = /* glsl */ `
uniform vec3 uFogColor;
varying vec3 vDir;
void main() {
  float y = vDir.y;
  vec3 top = vec3(0.003, 0.004, 0.014);
  vec3 mid = vec3(0.022, 0.026, 0.07);
  vec3 glow = vec3(0.16, 0.07, 0.2); // city light in the low clouds
  vec3 c = mix(mid, top, smoothstep(0.05, 0.6, y));
  c = mix(c, glow, exp(-max(y, 0.0) * 12.0) * 0.6);
  c = mix(c, uFogColor, smoothstep(0.03, -0.05, y));
  gl_FragColor = vec4(c, 1.0);
}`;
