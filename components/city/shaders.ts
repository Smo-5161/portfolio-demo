// GLSL for the home hero city. Colours are linear; tone mapping and bloom come after.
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

const HASH = /* glsl */ `
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`;

// Buildings: boxes and prisms. Windows, mullions and facade neon are drawn from the local
// position, so every building gets them at real scale whatever its size.
export const BUILDING_VS = /* glsl */ `
attribute vec3 aSize;
attribute vec3 aBody;
attribute vec3 aLed;
attribute vec3 aMeta; // seed, style, sides
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vSize;
varying vec3 vBody;
varying vec3 vLed;
varying vec3 vMeta;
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

export const BUILDING_FS = /* glsl */ `
uniform vec3 uCam;
uniform float uTime;
varying vec3 vLocal;
varying vec3 vN;
varying vec3 vSize;
varying vec3 vBody;
varying vec3 vLed;
varying vec3 vMeta;
varying vec3 vWorld;
varying float vDepth;
${FOG}
${HASH}
${LOOK}

void main() {
  vec3 n = normalize(vN);
  float side = 1.0 - abs(n.y);
  float seed = vMeta.x, style = vMeta.y, sides = vMeta.z;
  bool round = sides > 4.5;
  float diff = 0.45 + 0.55 * max(dot(n, normalize(vec3(-0.5, 0.6, -0.45))), 0.0);
  vec3 V = normalize(uCam - vWorld);
  float fres = pow(1.0 - max(dot(V, n), 0.0), 4.0);
  vec3 sky = mix(vec3(0.4, 0.12, 0.3), vec3(0.08, 0.06, 0.2), clamp(vWorld.y / 160.0, 0.0, 1.0));
  vec3 col = vBody * diff * (1.0 + 1.6 * uLift);
  vec3 emis = vec3(0.0);
  float h = vLocal.y;

  // position across the face, and distance to the nearest vertical edge
  float u, halfW, edgeDist, faceId;
  if (round) {
    float rad = 0.5 * vSize.x;
    float ang = atan(vLocal.z, vLocal.x);
    u = ang * rad; halfW = 3.14159 * rad;
    float segW = 6.28318 * rad / sides;
    float fs = fract(u / segW);
    edgeDist = sides > 12.0 ? 99.0 : min(fs, 1.0 - fs) * segW;
    faceId = sides > 12.0 ? 0.0 : floor(u / segW);
  } else {
    u = abs(n.x) > 0.5 ? vLocal.z : vLocal.x;
    halfW = 0.5 * (abs(n.x) > 0.5 ? vSize.z : vSize.x);
    edgeDist = halfW - abs(u);
    faceId = n.x * 3.0 + n.z * 7.0;
  }

  if (style > 4.5) {
    // roof machinery: dark, one small light
    col = vBody * 0.5 * diff;
    emis += vec3(1.0, 0.3, 0.2) * step(0.85, hash(vec3(seed, 3.0, 1.0))) * step(vSize.y - 0.25, h) * 2.0;
  } else if (style > 3.5) {
    // rock podium: terraces and a few lit windows of the houses built into the hill
    col = vec3(0.05, 0.045, 0.055) * diff;
    col += 0.02 * step(0.9, fract(vWorld.y / 3.5));
    vec2 q = vec2((abs(n.x) > 0.5 ? vWorld.z : vWorld.x) / 2.4, vWorld.y / 3.5);
    vec2 c = floor(q), f = fract(q);
    float lit = step(0.8, hash(vec3(c, seed)));
    float win = step(0.35, f.x) * step(f.x, 0.65) * step(0.3, f.y) * step(f.y, 0.6);
    emis += vec3(1.0, 0.62, 0.3) * lit * win * side * 0.7;
  } else if (side > 0.5) {
    vec2 q = vec2((u + halfW) / 1.05, h / 1.35);
    vec2 c = floor(q), f = fract(q);
    float win = step(0.16, f.x) * step(f.x, 0.74) * step(0.2, f.y) * step(f.y, 0.8);
    float r = hash(vec3(c, seed + faceId));
    // whole floors tend to be lit or dark together, like offices and flats
    float floorLit = step(mix(0.35, 0.12, uLift), hash(vec3(c.y, seed, faceId)));
    float lit = step(mix(0.45, 0.3, uLift), r) * floorLit;
    // offices (tall towers) mostly cool white, homes mostly warm
    float cool = vSize.y > 40.0 ? 0.75 : 0.12;
    vec3 wc = mix(vec3(1.0, 0.66, 0.34), vec3(0.72, 0.88, 1.0), step(1.0 - cool, hash(vec3(c.yx, seed))));
    emis += wc * win * lit * (0.25 + 0.6 * hash(vec3(c, seed + 1.0)));
    col = mix(col, col * 0.55 + sky * 0.25, win);
    col += sky * fres * 0.5;
    col += 0.012 * step(f.x, 0.07); // mullions
    // coloured light spilling up from the street and from the building's own neon
    col += vec3(0.05, 0.015, 0.08) * exp(-vWorld.y / 14.0) + vLed * 0.025;
    // facade neon
    if (style > 0.5 && style < 1.5) {
      float band = smoothstep(2.75, 2.95, abs(fract(h / 6.0) - 0.5) * 6.0); // thin line every 6 m
      emis += vLed * band * 3.0 * uNeon;
    } else if (style > 1.5 && style < 2.5) {
      float edge = 1.0 - smoothstep(0.08, 0.3, edgeDist);
      float top = step(vSize.y - 0.35, h);
      // round towers: a few vertical strips instead of edges
      if (sides > 12.0) edge = 1.0 - smoothstep(0.1, 0.35, abs(fract(u / 4.0) - 0.5) * 4.0 - 1.6);
      emis += vLed * max(edge, top) * 3.0 * uNeon;
    } else if (style > 2.5) {
      emis += vLed * (1.0 - smoothstep(0.0, vSize.y * 0.6, h)) * 0.45 * uNeon;
    }
  } else {
    col = vBody * 0.6 + sky * 0.1;
    if (style > 0.5 && style < 3.5) {
      float rim = round ? 0.5 * vSize.x - length(vLocal.xz) : min(0.5 * vSize.x - abs(vLocal.x), 0.5 * vSize.z - abs(vLocal.z));
      emis += vLed * (1.0 - smoothstep(0.08, 0.3, rim)) * 2.5 * uNeon;
    }
  }
  gl_FragColor = vec4(applyFog(col + emis, vDepth), 1.0);
}`;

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
  vec3 top = vec3(0.004, 0.005, 0.02);
  vec3 mid = vec3(0.07, 0.035, 0.13);
  vec3 glow = vec3(0.55, 0.14, 0.28);
  vec3 c = mix(mid, top, smoothstep(0.05, 0.6, y));
  c = mix(c, glow, exp(-max(y, 0.0) * 16.0) * 0.75);
  c = mix(c, uFogColor, smoothstep(0.03, -0.05, y));
  gl_FragColor = vec4(c, 1.0);
}`;
