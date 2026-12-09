"use client";
// A decorative background that bends under the pointer like the Earth shots of the city walk
// (lib/bend-shader.ts): the home hero's fine grid, the footer's large name. The picture is
// drawn on a 2D canvas, then shown through WebGL with the distortion while the pointer is over
// the section. Without WebGL, with a coarse pointer or reduced motion, the picture is simply
// drawn, still. aria-hidden: decoration only.
import { useEffect, useRef } from "react";
import { BEND_FRAGMENT } from "@/lib/bend-shader";

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const VERTEX = `attribute vec2 p; varying vec2 vUv; void main() { vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

type Picture = { kind: "grid" } | { kind: "mark"; text: string };

/** Paints the picture at device pixels. */
function paint(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, pic: Picture) {
  if (pic.kind === "grid") {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e6ebf2";
    g.lineWidth = dpr;
    const step = 48 * dpr;
    g.beginPath();
    for (let x = (w % step) / 2; x < w; x += step) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (let y = (h % step) / 2; y < h; y += step) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();
    return;
  }
  g.fillStyle = "#0f1b2d";
  g.fillRect(0, 0, w, h);
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-serif").trim() || "Georgia";
  let size = Math.min(h * 0.62, 224 * dpr);
  g.font = `500 ${size}px ${family}, Georgia, serif`;
  const fit = (w * 0.94) / g.measureText(pic.text).width;
  if (fit < 1) { size *= fit; g.font = `500 ${size}px ${family}, Georgia, serif`; }
  g.fillStyle = "#223759";
  g.textBaseline = "alphabetic";
  g.fillText(pic.text, w * 0.03, h + size * 0.12);
}

export default function BendCanvas(pic: Picture) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = pic.kind === "mark" ? pic.text : "grid";

  useEffect(() => {
    const canvas = ref.current, host = canvas?.parentElement;
    if (!canvas || !host) return;
    const picture: Picture = key === "grid" ? { kind: "grid" } : { kind: "mark", text: key };
    const source = document.createElement("canvas");
    const live = window.matchMedia(QUERY).matches;
    const gl = live ? canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false }) : null;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      return { w, h, dpr };
    };

    // No WebGL (or no need for it): draw the picture straight onto the canvas.
    if (!gl) {
      const draw = () => {
        const { w, h, dpr } = size();
        canvas.width = w; canvas.height = h;
        const g = canvas.getContext("2d");
        if (g) paint(g, w, h, dpr, picture);
      };
      draw();
      document.fonts?.ready.then(draw);
      const ro = new ResizeObserver(draw);
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, "precision mediump float;" + BEND_FRAGMENT));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uMouse = u("uMouse"), uAmt = u("uAmt"), uAspect = u("uAspect"), uTime = u("uTime");

    const m = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, amt: 0, moved: 0, inside: false };
    let raf = 0, last = 0, clock = 0;
    const render = () => {
      gl.uniform2f(uMouse, m.x, m.y);
      gl.uniform1f(uAmt, m.amt);
      gl.uniform1f(uTime, clock);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const upload = () => {
      const { w, h, dpr } = size();
      canvas.width = w; canvas.height = h;
      source.width = w; source.height = h;
      const g = source.getContext("2d");
      if (!g) return;
      paint(g, w, h, dpr, picture);
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1f(uAspect, w / h);
      render();
    };
    // Runs while the pointer is over the section or the bend is fading out, then stops.
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now; clock += dt;
      const k = 1 - Math.exp(-dt * 6);
      m.x += (m.tx - m.x) * k;
      m.y += (m.ty - m.y) * k;
      const goal = m.inside ? (m.moved > 0 ? 1 : 0.25) : 0;
      m.amt += (goal - m.amt) * (1 - Math.exp(-dt * 2.5));
      m.moved = Math.max(0, m.moved - dt * 1.5);
      render();
      raf = m.inside || m.amt > 0.002 ? requestAnimationFrame(frame) : 0;
      if (!raf) { m.amt = 0; render(); last = 0; }
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      m.tx = (e.clientX - r.left) / r.width;
      m.ty = 1 - (e.clientY - r.top) / r.height;
      if (!m.inside) { m.x = m.tx; m.y = m.ty; }
      m.inside = true;
      m.moved = 1;
      wake();
    };
    const leave = () => { m.inside = false; wake(); };

    upload();
    document.fonts?.ready.then(upload);
    const ro = new ResizeObserver(upload);
    ro.observe(canvas);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [key]);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
