"use client";

// Background of the walk's closing screen: dark melted glass slowly running down, drawn by one
// small WebGL fragment shader (no library). Under the pointer the glass bulges a little, like
// a lens, and settles back when it leaves.
// - Renders only while on screen, at a reduced resolution (the look is soft anyway).
// - Reduced motion: one still frame. No WebGL: the CSS background of .exp-end stays.
import { useEffect, useRef } from "react";

const VS = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
out vec4 frag;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 m = (uMouse - 0.5 * uRes) / uRes.y;

  // A soft lens under the pointer: the glass swells and bends what is behind it.
  vec2 d = p - m;
  float lens = uHover * exp(-dot(d, d) * 9.0);
  p -= d * lens * 0.45;

  // Melted glass: stretched vertically and running down, warped by itself.
  vec2 q = vec2(p.x * 1.7, p.y * 0.6 + uTime * 0.035);
  float w = fbm(q * 1.3 + vec2(0.0, uTime * 0.02));
  float f = fbm(q + 1.6 * vec2(w, fbm(q * 0.8 - w)));
  float g = fbm(q * 2.2 + f * 2.0);

  // Mostly black glass, with bright molten edges where the folds meet.
  vec3 col = mix(vec3(0.0), vec3(0.02, 0.035, 0.045), smoothstep(0.25, 0.85, f));
  float ridge = pow(1.0 - abs(g * 2.0 - 1.0), 10.0);
  vec3 tint = mix(vec3(0.25, 0.72, 0.69), vec3(0.55, 0.42, 1.0), smoothstep(0.3, 0.7, f));
  col += ridge * tint * 0.42;
  col += pow(smoothstep(0.55, 0.95, g), 3.0) * vec3(0.18, 0.2, 0.22);
  col += lens * tint * 0.08;

  // Darker towards the edges and the bottom, where the text sits.
  float v = smoothstep(1.25, 0.2, length((uv - vec2(0.5, 0.62)) * vec2(1.0, 1.3)));
  col *= 0.35 + 0.65 * v;
  frag = vec4(col, 1.0);
}`;

export default function MeltedGlass() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const gl = canvas.getContext("webgl2", { antialias: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes"), uTime = gl.getUniformLocation(prog, "uTime");
    const uMouse = gl.getUniformLocation(prog, "uMouse"), uHover = gl.getUniformLocation(prog, "uHover");

    // Half resolution: soft by design, and cheap.
    const SCALE = 0.5;
    const resize = () => {
      const r = host.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * SCALE));
      canvas.height = Math.max(1, Math.round(r.height * SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    // Pointer, eased so the lens glides instead of snapping.
    const target = { x: canvas.width / 2, y: canvas.height * 0.6, on: 0 };
    const cur = { ...target };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target.x = (e.clientX - r.left) * SCALE;
      target.y = (r.bottom - e.clientY) * SCALE;
      target.on = 1;
    };
    const onLeave = () => { target.on = 0; };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);

    let raf = 0, visible = false, last = performance.now(), t = 0;
    const draw = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, cur.x, cur.y);
      gl.uniform1f(uHover, cur.on);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      const k = 1 - Math.exp(-dt * 5);
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      cur.on += (target.on - cur.on) * (1 - Math.exp(-dt * 3));
      draw();
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !still && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    });
    io.observe(host);
    if (still) draw();
    canvas.classList.add("is-drawn");
    const onResize = () => { resize(); if (still) draw(); };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="exp-glass" aria-hidden="true" />;
}
