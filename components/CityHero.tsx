"use client";

// Home hero background: a night city inspired by Chongqing (hills, two rivers, cable-stayed
// bridges, towers lit in colour, reflections, traffic) drawn on a 2D canvas, no library and no
// video file. The towers by the river carry
// skill and tool names; scrolling flies the camera up and back over the city.
// - The hero text is plain HTML on top of the canvas; the canvas is only a picture.
// - It starts once the main thread is idle, so it does not delay the first paint.
// - It only redraws while something moves (scroll, mouse), and stops when off screen.
// - With reduced motion it draws one still view of the whole city.
import { useEffect, useRef } from "react";

type V2 = [number, number];
type V3 = [number, number, number];
type Sign = [label: string, height: number, kind: "skill" | "claude" | "tool"];
type Tier = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; rock?: boolean };
type LedStyle = "bands" | "edges" | "wash";
type Building = {
  x: number; z: number; tiers: Tier[]; top: number; base: number; n?: Sign; tint: number;
  body: string; wc: string; led: string | null; style: LedStyle; ant: boolean; seed: number;
};
type Bridge = { x: number; z: number; axis: "x" | "z"; len: number };

// Grid position → sign. Only skills and tools shown elsewhere on the site.
export const CITY_SIGNS: Record<string, Sign> = {
  "0,3": ["SEO", 62, "skill"], "-2,4": ["GEO", 54, "skill"], "2,4": ["CRO", 52, "skill"], "0,5": ["Claude", 80, "claude"],
  "-1,2": ["GA4", 22, "tool"], "1,2": ["GTM", 20, "tool"], "-3,2": ["Clarity", 24, "tool"], "3,2": ["Search Console", 28, "tool"],
  "-4,3": ["Next.js", 34, "tool"], "4,3": ["Supabase", 30, "tool"], "-1,4": ["Vercel", 26, "tool"], "1,4": ["WordPress", 30, "tool"],
  "-3,5": ["Factorial", 40, "tool"], "3,5": ["Lovable", 38, "tool"], "-5,2": ["TypeScript", 20, "tool"], "5,2": ["Tailwind", 20, "tool"],
};

// Night palette: warm windows, facade lighting in vivid colours (Chongqing's riverfront towers
// are lit in bands, outlines and full washes), bodies in glass, teal and warm concrete.
const WIN = ["#ffd9a8", "#ffe7c4", "#f9dfc9", "#fff3dd", "#bfe6ff"];
const LED = ["#ff4fa3", "#3fe0ff", "#ffb547", "#8d7bff", "#3fd0c6", "#ff7a45", "#ffffff"];
const BODY = ["#173e5a", "#143a40", "#2d2a35", "#1c2840", "#33302e"];
const HAZE: V3 = [52, 46, 78];
const FOGD = 380;
// Light haze up to 70% of the range, then full haze at FOGD, where buildings stop being drawn.
const fogAt = (d: number) => 0.75 * sm(60, FOGD * 0.7, d) + 0.25 * sm(FOGD * 0.7, FOGD, d);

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
const rgb = (h: string): V3 => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const fogc = (h: string, t: number, k = 1) =>
  `rgb(${rgb(h).map((v, i) => { const c = Math.min(255, v * k); return Math.round(c + (HAZE[i] - c) * t); }).join(",")})`;

// Rivers: one along x (Yangtze-like), one joining from +z (Jialing-like).
const R1 = 24, R2 = 14;
const zc = (x: number) => -6 + 16 * Math.sin(x / 95) + 6 * Math.sin(x / 33);
const xc = (z: number) => 78 + 14 * Math.sin(z / 47);
const riverDist = (x: number, z: number) => {
  const a = Math.abs(z - zc(x)) - R1;
  const b = z > zc(x) ? Math.abs(x - xc(z)) - R2 : 1e9;
  return Math.min(a, b);
};
const terrain = (x: number, z: number) => {
  const h = 18 + 14 * Math.sin(x / 41) * Math.cos(z / 37) + 9 * Math.sin((x - z) / 63) + 6 * Math.cos(z / 19 + x / 53);
  return Math.max(0, h) * sm(0, 34, riverDist(x, z));
};

function buildCity(): Building[] {
  const C = 10, B: Building[] = [];
  for (let i = -34; i <= 34; i++) for (let j = -26; j <= 36; j++) {
    const n = CITY_SIGNS[`${i},${j}`];
    const r = (k: number) => hash(i, j, k);
    const x = i * C + (n ? 0 : (r(1) - 0.5) * 2.5), z = j * C + 6 + (n ? 0 : (r(2) - 0.5) * 2.5);
    if (!n && (riverDist(x, z) < 3 || r(3) < 0.1)) continue;
    if (!n && Math.abs(x) < 46 && z > 8 && z < 34) continue; // waterfront: the signed towers stand in front
    const base = n ? Math.max(4, terrain(x, z)) : terrain(x, z);
    const core = Math.abs(i) < 9 && j > -2 && j < 14;
    const bank = sm(0, 40, riverDist(x, z));
    const tall = r(4);
    const h = n ? n[1] : (core ? 10 + Math.pow(tall, 1.6) * 75 : 5 + Math.pow(tall, 2.4) * 55) * (0.35 + 0.65 * bank);
    const w = n ? 7 : 3.5 + r(5) * 4.5, d = n ? 7 : 3.5 + r(6) * 4.5;
    const tiers: Tier[] = [];
    if (base > 0.5) tiers.push({ x0: x - w / 2 - 1, x1: x + w / 2 + 1, z0: z - d / 2 - 1, z1: z + d / 2 + 1, y0: 0, y1: base, rock: true });
    let y = base, ww = w, dd = d, left = h;
    const nt = n ? 1 : h > 40 ? 1 + Math.floor(r(7) * 3) : 1;
    for (let t = 0; t < nt; t++) {
      const th = t === nt - 1 ? left : left * (0.45 + r(8 + t) * 0.25);
      tiers.push({ x0: x - ww / 2, x1: x + ww / 2, z0: z - dd / 2, z1: z + dd / 2, y0: y, y1: y + th });
      y += th; left -= th; ww *= 0.72; dd *= 0.72;
    }
    B.push({
      x, z, tiers, top: y, base, n, tint: 0.85 + r(9) * 0.3, body: BODY[Math.floor(r(14) * BODY.length)],
      wc: WIN[Math.floor(r(10) * WIN.length)],
      led: h > 30 && r(11) < 0.7 ? LED[Math.floor(r(12) * LED.length)] : null,
      style: (["bands", "edges", "wash"] as const)[Math.floor(r(15) * 3)],
      ant: h > 55 && r(13) < 0.6, seed: i * 97 + j,
    });
  }
  return B;
}

export default function CityHero({ label }: { label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    const wrap = cv?.closest<HTMLElement>("[data-city]");
    if (!cv || !ctx || !wrap) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    let stopped = false, raf = 0, started = false;
    let W = 0, H = 0, f = 0;
    let B: Building[] = [];
    let bridges: Bridge[] = [];

    let cam = { x: 0, y: 3, z: 0 }, cy = 1, sy = 0, cp = 1, sp = 0;
    const cs = (x: number, y: number, z: number): V3 => {
      const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
      const x1 = dx * cy - dz * sy, z1 = dx * sy + dz * cy;
      return [x1, dy * cp - z1 * sp, dy * sp + z1 * cp];
    };
    const pr = (c: V3): V2 => [W / 2 + (c[0] * f) / c[2], H / 2 - (c[1] * f) / c[2]];
    const P = (x: number, y: number, z: number): V2 | null => { const c = cs(x, y, z); return c[2] < 0.5 ? null : pr(c); };
    const seg3 = (a: V3, b: V3): [V2, V2] | null => {
      let A = cs(...a), Bc = cs(...b);
      if (A[2] < 0.5 && Bc[2] < 0.5) return null;
      if (A[2] < 0.5 || Bc[2] < 0.5) {
        const t = (0.5 - A[2]) / (Bc[2] - A[2]);
        const m = A.map((v, i) => v + (Bc[i] - v) * t) as V3;
        if (A[2] < 0.5) A = m; else Bc = m;
      }
      return [pr(A), pr(Bc)];
    };
    const poly = (pts: V2[]) => {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.closePath();
    };
    const line = (s: [V2, V2] | null) => { if (s) { ctx.moveTo(s[0][0], s[0][1]); ctx.lineTo(s[1][0], s[1][1]); } };
    const all = (q: (V2 | null)[]): q is V2[] => q.every(Boolean);
    // Neon stroke of the current path: a wide faint halo, then a thin bright line.
    const glow = (col: string, fog: number, near: boolean) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.25 * (1 - fog); ctx.lineWidth = near ? 6 : 3; ctx.stroke();
      ctx.globalAlpha = 0.9 * (1 - fog); ctx.lineWidth = near ? 1.4 : 0.9; ctx.stroke();
      ctx.restore();
    };

    const sign = (n: Sign, TL: V2, TR: V2, BL: V2, BR: V2) => {
      const col = n[2] === "claude" ? "#e8995b" : n[2] === "skill" ? "#d3e8e6" : "#f9dfc9";
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 26; poly([TL, TR, BR, BL]); ctx.fillStyle = col; ctx.fill(); ctx.restore();
      const sw = 240, sh = 60;
      ctx.save();
      ctx.transform((TR[0] - TL[0]) / sw, (TR[1] - TL[1]) / sw, (BL[0] - TL[0]) / sh, (BL[1] - TL[1]) / sh, TL[0], TL[1]);
      ctx.fillStyle = n[2] === "claude" ? "#1b2427" : "#0d3a40";
      ctx.font = `800 ${Math.min(44, 220 / (n[0].length * 0.6))}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(n[0], sw / 2, sh / 2 + 2);
      ctx.restore();
    };

    const sides = (t: Tier): [V3, [V2, V2]][] => [
      [[0, 0, -1], [[t.x0, t.z0], [t.x1, t.z0]]], [[1, 0, 0], [[t.x1, t.z0], [t.x1, t.z1]]],
      [[0, 0, 1], [[t.x1, t.z1], [t.x0, t.z1]]], [[-1, 0, 0], [[t.x0, t.z1], [t.x0, t.z0]]],
    ];

    const drawBuilding = (b: Building, dist: number) => {
      const fog = fogAt(dist), near = dist < 170;
      b.tiers.forEach((t, ti) => {
        const last = ti === b.tiers.length - 1;
        sides(t).forEach(([nrm, e], si) => {
          const mx = (e[0][0] + e[1][0]) / 2, mz = (e[0][1] + e[1][1]) / 2;
          if ((cam.x - mx) * nrm[0] + (cam.z - mz) * nrm[2] <= 0) return;
          const q = [P(e[0][0], t.y0, e[0][1]), P(e[1][0], t.y0, e[1][1]), P(e[1][0], t.y1, e[1][1]), P(e[0][0], t.y1, e[0][1])];
          if (!all(q)) return;
          poly(q);
          if (t.rock) ctx.fillStyle = fogc("#2a2a30", fog, si % 2 ? 0.75 : 1);
          else {
            // Faces turned to the left catch the city glow, the others stay darker; the top of
            // each face is lighter than its foot.
            const k = (si % 2 ? 0.7 : 1.05) * b.tint;
            if (near) {
              const g = ctx.createLinearGradient(0, Math.max(q[0][1], q[1][1]), 0, Math.min(q[2][1], q[3][1]));
              g.addColorStop(0, fogc(b.body, fog, k * 0.55)); g.addColorStop(1, fogc(b.body, fog, k * 1.25));
              ctx.fillStyle = g;
            } else ctx.fillStyle = fogc(b.body, fog, k);
          }
          ctx.fill();
          if (!t.rock && b.led && b.style === "wash" && last) { // facade washed in colour from below
            const g = ctx.createLinearGradient(0, Math.max(q[0][1], q[1][1]), 0, Math.min(q[2][1], q[3][1]));
            g.addColorStop(0, b.led); g.addColorStop(0.7, "rgba(0,0,0,0)");
            ctx.globalAlpha = 0.55 * (1 - fog); poly(q); ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
          }
          if (t.rock) { // terraces on the hillside
            if (near) {
              ctx.strokeStyle = fogc("#ffd9a8", fog, 0.35); ctx.lineWidth = 1; ctx.beginPath();
              for (let yy = 3; yy < t.y1; yy += 3.5) line(seg3([e[0][0], yy, e[0][1]], [e[1][0], yy, e[1][1]]));
              ctx.stroke();
            }
            return;
          }
          const L = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
          if (near) { // rows of windows drawn as dashed lines
            ctx.strokeStyle = b.wc;
            for (let yy = t.y0 + 1.2, r = 0; yy < t.y1 - 0.8; yy += 1.8, r++) {
              const s = seg3([e[0][0], yy, e[0][1]], [e[1][0], yy, e[1][1]]);
              if (!s) continue;
              const pxu = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) / L;
              if (pxu < 0.9) continue;
              const hr = hash(b.seed, ti * 7 + si, r);
              ctx.globalAlpha = (0.2 + 0.75 * hr) * (1 - fog);
              ctx.lineWidth = Math.max(0.6, pxu * 0.75);
              ctx.setLineDash([pxu * 0.45, pxu * (0.35 + hr * 1.4)]);
              ctx.lineDashOffset = -pxu * 0.5 - hr * 10;
              ctx.beginPath(); line(s); ctx.stroke();
            }
            ctx.setLineDash([]); ctx.globalAlpha = 1;
          } else { // distant lit windows
            ctx.fillStyle = b.wc; ctx.globalAlpha = 1 - fog;
            for (let k = 0; k < 9; k++) {
              const u = hash(b.seed, si, k), v = hash(b.seed, si, k + 9);
              const p = P(e[0][0] + (e[1][0] - e[0][0]) * u, t.y0 + (t.y1 - t.y0) * v, e[0][1] + (e[1][1] - e[0][1]) * u);
              if (p) ctx.fillRect(p[0], p[1], 1.4, 1.4);
            }
            ctx.globalAlpha = 1;
          }
          if (b.led && last && b.style !== "wash") {
            ctx.beginPath();
            if (b.style === "bands") {
              for (let yy = t.y1 - 1; yy > t.y0 + 2; yy -= near ? 6 : 12) line(seg3([e[0][0], yy, e[0][1]], [e[1][0], yy, e[1][1]]));
            } else { // outline: both vertical edges and the top edge
              line(seg3([e[0][0], t.y0, e[0][1]], [e[0][0], t.y1, e[0][1]]));
              line(seg3([e[1][0], t.y0, e[1][1]], [e[1][0], t.y1, e[1][1]]));
              line(seg3([e[0][0], t.y1, e[0][1]], [e[1][0], t.y1, e[1][1]]));
            }
            glow(b.led, fog, near);
          }
          if (b.n && si === 0 && last) {
            const m = 0.6, top = t.y1 - 1.4, bot = t.y1 - (b.n[2] === "tool" ? 4.6 : 6.4), zz = t.z0 - 0.05;
            const sg = [P(t.x0 + m, top, zz), P(t.x1 - m, top, zz), P(t.x0 + m, bot, zz), P(t.x1 - m, bot, zz)];
            if (all(sg)) sign(b.n, sg[0], sg[1], sg[2], sg[3]);
          }
        });
        if (cam.y > t.y1) {
          const q = [P(t.x0, t.y1, t.z0), P(t.x1, t.y1, t.z0), P(t.x1, t.y1, t.z1), P(t.x0, t.y1, t.z1)];
          if (all(q)) { poly(q); ctx.fillStyle = t.rock ? fogc("#33323a", fog) : fogc(b.body, fog, b.tint * 1.3); ctx.fill(); }
        }
      });
      if (b.ant) {
        const s = seg3([b.x, b.top, b.z], [b.x, b.top + 12, b.z]);
        if (s) {
          ctx.strokeStyle = fogc("#6f8f92", fog); ctx.lineWidth = 1; ctx.beginPath(); line(s); ctx.stroke();
          ctx.fillStyle = "#ff5a4a"; ctx.globalAlpha = 1 - fog; ctx.fillRect(s[1][0] - 1.5, s[1][1] - 1.5, 3, 3); ctx.globalAlpha = 1;
        }
      }
    };

    const drawBridge = (br: Bridge, dist: number) => {
      const fog = fogAt(dist), half = br.len / 2, y = 9;
      const A = (k: number): V2 => (br.axis === "z" ? [br.x, br.z + k] : [br.x + k, br.z]);
      const o: V2 = br.axis === "z" ? [1.8, 0] : [0, 1.8];
      const a = A(-half), c = A(half);
      const deck = [P(a[0] - o[0], y, a[1] - o[1]), P(c[0] - o[0], y, c[1] - o[1]), P(c[0] + o[0], y, c[1] + o[1]), P(a[0] + o[0], y, a[1] + o[1])];
      if (all(deck)) { poly(deck); ctx.fillStyle = fogc("#2a3f42", fog); ctx.fill(); }
      ctx.beginPath();
      for (const s of [-0.32, 0.32]) {
        const p = A(br.len * s), tp: V3 = [p[0], y + 30, p[1]];
        line(seg3([p[0], 0, p[1]], tp));
        for (let k = -6; k <= 6; k++) { if (!k) continue; const q = A(br.len * s + k * 1.9); line(seg3(tp, [q[0], y, q[1]])); }
      }
      glow(br.x < 0 ? "#3fe0ff" : "#ffb547", fog, dist < 160);
      const l = seg3([a[0], y + 0.4, a[1]], [c[0], y + 0.4, c[1]]);
      if (l) {
        ctx.strokeStyle = "#ffd9a8"; ctx.globalAlpha = 1 - fog; ctx.lineWidth = 2; ctx.setLineDash([2, 5]);
        ctx.beginPath(); line(l); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
    };

    const drawRivers = () => {
      const strip = (pts: [V3, V3][]) => {
        for (let k = 0; k < pts.length - 1; k++) {
          const q = [P(...pts[k][0]), P(...pts[k][1]), P(...pts[k + 1][1]), P(...pts[k + 1][0])];
          if (!all(q)) continue;
          const d = Math.hypot(pts[k][0][0] - cam.x, cam.y, pts[k][0][2] - cam.z);
          poly(q); ctx.fillStyle = fogc("#0b0d22", fogAt(d)); ctx.fill();
        }
      };
      const a: [V3, V3][] = [];
      for (let x = -360; x <= 360; x += 8) a.push([[x, 0, zc(x) - R1], [x, 0, zc(x) + R1]]);
      const b: [V3, V3][] = [];
      for (let z = zc(78); z <= 380; z += 8) b.push([[xc(z) - R2, 0, z], [xc(z) + R2, 0, z]]);
      strip(a); strip(b);
    };

    // Reflections: each lit building near a bank throws a broken streak of its colours on the water.
    const drawReflections = (list: [number, Building][]) => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const [d, b] of list) {
        if (d > 240) continue;
        const rd = riverDist(b.x, b.z);
        if (rd > 26) continue;
        // point on the water just off the bank, on the side facing the river centre
        const toZ = zc(b.x) > b.z ? 1 : -1;
        const wz = b.z + toZ * (rd + 4), wx = b.x;
        const s = seg3([wx, 0, wz], [wx, 0, wz + toZ * Math.min(40, b.top * 0.9)]);
        if (!s) continue;
        const fog = fogAt(d), col = b.led ?? b.wc;
        const g = ctx.createLinearGradient(s[0][0], s[0][1], s[1][0], s[1][1]);
        g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1, (4 * f) / Math.max(d, 1) / 3);
        ctx.globalAlpha = 0.45 * (1 - fog);
        ctx.beginPath(); line(s); ctx.stroke();
      }
      ctx.restore();
    };

    // Streets between the blocks, with the white and red lights of the traffic.
    const drawStreets = () => {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.2;
      for (const [col, off] of [["#ffe7c4", -0.6], ["#ff5a4a", 0.6]] as const) {
        ctx.strokeStyle = col; ctx.globalAlpha = 0.55; ctx.setLineDash([3, 4]);
        ctx.beginPath();
        for (let i = -12; i <= 12; i++) {
          const x = (i + 0.5) * 10 + off;
          let a: V3 | null = null;
          for (let z = -60; z <= 200; z += 10) {
            const ok = riverDist(x, z) > 2 && terrain(x, z) < 2;
            const pnt: V3 = [x, 0.2, z];
            if (ok && a) line(seg3(a, pnt));
            a = ok ? pnt : null;
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const size = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(small ? 1 : 1.5, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      f = H * (small ? 0.75 : 0.9);
    };

    let p = still ? 1 : 0, target = p, mx = 0, my = 0, smx = 0, smy = 0;
    const progress = () => {
      const r = wrap.getBoundingClientRect(), run = r.height - window.innerHeight;
      return run > 0 ? Math.max(0, Math.min(1, -r.top / run)) : 1;
    };

    const draw = () => {
      const t = ease(p);
      cam = { x: lerp(-6, -60, t) + smx * 3, y: lerp(4, 140, t) + smy * 2, z: lerp(-14, -175, t) };
      const tg = { x: lerp(0, 10, t), y: lerp(44, 0, t), z: lerp(40, 45, t) };
      const dx = tg.x - cam.x, dy = tg.y - cam.y, dz = tg.z - cam.z;
      const yaw = Math.atan2(dx, dz), pit = Math.atan2(dy, Math.hypot(dx, dz));
      cy = Math.cos(yaw); sy = Math.sin(yaw); cp = Math.cos(pit); sp = Math.sin(pit);
      const hz = H / 2 + f * Math.tan(pit);
      const gs = ctx.createLinearGradient(0, hz - H, 0, hz);
      gs.addColorStop(0, "#050816"); gs.addColorStop(0.55, "#16183a"); gs.addColorStop(0.85, "#4a2f5c"); gs.addColorStop(1, "#c46b55");
      ctx.fillStyle = gs; ctx.fillRect(0, 0, W, H);
      const gg = ctx.createLinearGradient(0, hz, 0, H);
      gg.addColorStop(0, "#5a3d5e"); gg.addColorStop(0.2, "#1a1a2c"); gg.addColorStop(1, "#0d0f1c");
      ctx.fillStyle = gg; ctx.fillRect(0, Math.max(0, hz), W, H);
      drawRivers();
      const items: [number, Building | Bridge, boolean][] = [];
      for (const b of B) {
        const mid = (b.base + b.top) / 2, c = cs(b.x, mid, b.z), rad = 8 + b.top * 0.6;
        if (c[2] < -rad) continue;
        const dist = Math.hypot(b.x - cam.x, mid - cam.y, b.z - cam.z);
        if (dist > FOGD) continue;
        const zz = Math.max(c[2], 1), sx = W / 2 + (c[0] * f) / zz, sy2 = H / 2 - (c[1] * f) / zz, sr = (rad * f) / zz;
        if (sx + sr < 0 || sx - sr > W || sy2 + sr < 0 || sy2 - sr > H) continue;
        items.push([dist, b, false]);
      }
      for (const br of bridges) items.push([Math.hypot(br.x - cam.x, 9 - cam.y, br.z - cam.z), br, true]);
      items.sort((a, b) => b[0] - a[0]);
      drawReflections(items.filter((it): it is [number, Building, false] => !it[2]).map(([d, b]) => [d, b]));
      drawStreets();
      for (const [d, it, isBridge] of items) {
        if (isBridge) drawBridge(it as Bridge, d);
        else drawBuilding(it as Building, d);
      }
      const hg = ctx.createLinearGradient(0, hz - 80, 0, hz + 60); // haze on the horizon
      hg.addColorStop(0, "rgba(196,107,85,0)"); hg.addColorStop(0.6, "rgba(120,70,100,0.45)"); hg.addColorStop(1, "rgba(52,46,78,0)");
      ctx.fillStyle = hg; ctx.fillRect(0, hz - 80, W, 140);
    };

    // Redraw only while the camera is still moving towards its target.
    const tick = () => {
      raf = 0;
      if (stopped) return;
      p = lerp(p, target, 0.09); smx = lerp(smx, mx, 0.07); smy = lerp(smy, my, 0.07);
      draw();
      if (Math.abs(p - target) > 0.0005 || Math.abs(smx - mx) > 0.002 || Math.abs(smy - my) > 0.002) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf && started && !stopped) raf = requestAnimationFrame(tick); };

    let visible = true;
    const onScroll = () => { if (!visible) return; target = progress(); wake(); };
    const onMove = (e: PointerEvent) => {
      if (!visible || e.pointerType !== "mouse") return;
      mx = (e.clientX / window.innerWidth - 0.5) * 2; my = -(e.clientY / window.innerHeight - 0.5) * 2; wake();
    };
    const onResize = () => { size(); if (started) { draw(); wake(); } };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) onScroll(); });

    const start = () => {
      if (stopped) return;
      B = buildCity();
      bridges = [
        ...[-170, -85, 140].map((bx): Bridge => ({ x: bx, z: zc(bx), axis: "z", len: 2 * R1 + 14 })),
        { x: xc(60), z: 60, axis: "x", len: 2 * R2 + 14 },
      ];
      size();
      started = true;
      if (!still) { target = progress(); p = target; }
      draw();
      if (still) return;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", onMove, { passive: true });
      io.observe(wrap);
    };
    window.addEventListener("resize", onResize);

    // Start as soon as the main thread is free, after the text has been painted.
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 600 });
    else window.setTimeout(start, 100);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} role="img" aria-label={label} className="city-canvas" />;
}
