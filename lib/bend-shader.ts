// The pointer distortion of the city walk's Earth shots, shared with the home hero and the
// footer (components/BendCanvas.tsx): a soft lens with a ripple and a hint of colour fringing,
// strongest while the pointer moves. uMouse in 0..1 (y up), uAmt 0..1, uAspect = width / height.
export const BEND_FRAGMENT = `
  uniform sampler2D tDiffuse; uniform vec2 uMouse; uniform float uAmt, uAspect, uTime;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - uMouse; d.x *= uAspect;
    float r = length(d), k = uAmt * exp(-r * r * 12.0);
    vec2 off = -d * k * 0.22 + normalize(d + 1e-5) * k * 0.012 * sin(r * 45.0 - uTime * 5.0);
    off.x /= uAspect;
    float ca = k * 0.006;
    vec4 c = texture2D(tDiffuse, vUv + off);
    c.r = texture2D(tDiffuse, vUv + off + vec2(ca, 0.0)).r;
    c.b = texture2D(tDiffuse, vUv + off - vec2(ca, 0.0)).b;
    gl_FragColor = c;
  }`;
