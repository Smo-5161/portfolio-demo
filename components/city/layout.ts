// City layout for the home hero: plain numbers, no three.js. Everything is derived from a
// seeded hash of the grid cell, so the city is the same on every visit.

export type Sign = [label: string, height: number, kind: "skill" | "claude" | "tool"];

// Grid position → sign. Only skills and tools shown elsewhere on the site.
export const CITY_SIGNS: Record<string, Sign> = {
  "0,3": ["SEO", 62, "skill"], "-2,4": ["GEO", 54, "skill"], "2,4": ["CRO", 52, "skill"], "0,5": ["Claude", 80, "claude"],
  "-1,2": ["GA4", 22, "tool"], "1,2": ["GTM", 20, "tool"], "-3,2": ["Clarity", 24, "tool"], "3,2": ["Search Console", 28, "tool"],
  "-4,3": ["Next.js", 34, "tool"], "4,3": ["Supabase", 30, "tool"], "-1,4": ["Vercel", 26, "tool"], "1,4": ["WordPress", 30, "tool"],
  "-3,5": ["Factorial", 40, "tool"], "3,5": ["Lovable", 38, "tool"], "-5,2": ["TypeScript", 20, "tool"], "5,2": ["Tailwind", 20, "tool"],
};
export const SIGN_WORDS = Object.values(CITY_SIGNS).map((s) => s[0]);

export const hash = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
export const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Rivers: one along x (Yangtze-like), one joining from +z (Jialing-like).
export const R1 = 24, R2 = 14;
export const zc = (x: number) => -6 + 16 * Math.sin(x / 95) + 6 * Math.sin(x / 33);
export const xc = (z: number) => 78 + 14 * Math.sin(z / 47);
export const riverDist = (x: number, z: number) => {
  const a = Math.abs(z - zc(x)) - R1;
  const b = z > zc(x) ? Math.abs(x - xc(z)) - R2 : 1e9;
  return Math.min(a, b);
};
const hills = (x: number, z: number) => {
  const h = 18 + 14 * Math.sin(x / 41) * Math.cos(z / 37) + 9 * Math.sin((x - z) / 63) + 6 * Math.cos(z / 19 + x / 53);
  return Math.max(0, h) * sm(0, 34, riverDist(x, z));
};
// Ground height: river bed below the water, banks rising into the hills.
export const land = (x: number, z: number) => {
  const rd = riverDist(x, z);
  return rd < 0 ? -2 : 1.2 * sm(0, 4, rd) + hills(x, z);
};
// The same without the hills: a flat city on the river banks (the city walk's streets).
export const flatLand = (x: number, z: number) => {
  const rd = riverDist(x, z);
  return rd < 0 ? -2 : 1.2 * sm(0, 4, rd);
};

// Linear-space colours.
const BODY = [[0.02, 0.05, 0.1], [0.018, 0.06, 0.07], [0.03, 0.026, 0.04], [0.025, 0.03, 0.07], [0.05, 0.04, 0.04]];
export const LED = [[1, 0.12, 0.5], [0.12, 0.85, 1], [1, 0.6, 0.15], [0.5, 0.35, 1], [0.12, 0.8, 0.7], [1, 0.35, 0.12]];
const NONE = [0, 0, 0];

// Shader styles. 0 plain windows, 1 neon bands, 2 neon outline, 3 colour wash, 4 rock podium,
// 5 dark roof equipment.
export type Part = {
  x: number; z: number; y: number; w: number; d: number; h: number;
  seed: number; body: number[]; led: number[]; style: number;
  sides: number; // 4 = box, 5 = box with chamfered corners, otherwise the sides of a prism (6, 8, 24 = round)
};
export type Tower = {
  x: number; z: number; yb: number; top: number; w: number; d: number; sides: number;
  n?: Sign; seed: number; led: number[]; tall: boolean;
  crown: "none" | "spire" | "rings" | "roofbox"; brace: boolean;
};

/** Options for a variant of the city (the city walk): no skill signs, flat ground, a larger
 *  extent, and plots that must stay empty or only take a low building. */
export type CityOptions = {
  signs?: boolean; // the named waterfront towers (default true)
  flat?: boolean; // no hills: every building stands on the same flat ground
  extent?: { i: [number, number]; j: [number, number] }; // grid cells, 10 m each
  /** "empty": nothing may stand there; "low": only a low building (below the camera). */
  clear?: (x: number, z: number) => "empty" | "low" | false;
  infill?: boolean; // gaps in the grid take low buildings instead of staying empty
};

export function buildCity({ signs = true, flat = false, extent, clear, infill = false }: CityOptions = {}) {
  const C = 10, parts: Part[] = [], towers: Tower[] = [];
  const grid = new Map<string, Tower>();
  const ground = flat ? flatLand : land;
  const [i0, i1] = extent?.i ?? [-34, 34], [j0, j1] = extent?.j ?? [-26, 36];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const n = signs ? CITY_SIGNS[`${i},${j}`] : undefined;
    const r = (k: number) => hash(i, j, k);
    // A little jitter, and at most 7.5 m wide: at least a metre of street between neighbours.
    const x = i * C + (n ? 0 : (r(1) - 0.5) * 1.5), z = j * C + 6 + (n ? 0 : (r(2) - 0.5) * 1.5);
    if (!n && riverDist(x, z) < 3) continue;
    const plot = n ? false : clear?.(x, z) ?? false;
    if (plot === "empty") continue;
    const gap = !n && r(3) < 0.1;
    if (gap && !infill) continue;
    if (signs && !n && Math.abs(x) < 46 && z > 8 && z < 34) continue; // waterfront: the signed towers stand in front
    if (signs && !n && Math.hypot(x + 6, z + 62) < 22) continue; // room around the camera's starting point
    const low = plot === "low" || gap; // a small building, under the camera's path
    const base = n ? Math.max(4, ground(x, z)) : ground(x, z);
    const core = Math.abs(i) < 9 && j > -2 && j < 14;
    const bank = sm(0, 40, riverDist(x, z));
    const fore = z < -28 && Math.abs(x) < 80; // low houses on the near bank
    const tl = r(4);
    const h = n ? n[1] : low ? 4 + tl * 8 : fore ? 4 + tl * 9 : (core ? 14 + Math.pow(tl, 1.4) * 120 : 5 + Math.pow(tl, 2.4) * 60) * (0.35 + 0.65 * bank);
    const w = n ? 9 : 3.5 + r(5) * 4;
    const seed = i * 97 + j;
    const body = BODY[Math.floor(r(14) * BODY.length)];
    const led = h > 25 && r(11) < 0.85 ? LED[Math.floor(r(12) * LED.length)] : NONE;
    const style = led !== NONE ? 1 + Math.floor(r(15) * 3) : 0;
    // Shape: most towers are boxes; some tall ones are round, hexagonal or octagonal.
    const sr = r(16);
    // 5 = box with chamfered corners (city walk geometry); setbacks on most tall boxes.
    const sides = n || h < 25 ? 4 : h < 35 ? (sr < 0.3 ? 5 : 4) : sr < 0.12 ? 24 : sr < 0.2 ? 6 : sr < 0.28 ? 8 : sr < 0.5 ? 5 : 4;
    const d = sides === 4 || sides === 5 ? (n ? 9 : 3.5 + r(6) * 4) : w;
    if (base > 1.5) parts.push({ x, z, y: -2, w: w + 2, d: d + 2, h: base + 2, seed, body, led: NONE, style: 4, sides: 4 });
    let y = base, ww = w, dd = d, left = h, yb = base;
    const nt = n || (sides !== 4 && sides !== 5) ? 1 : h > 28 ? 2 + Math.floor(r(7) * 2.6) : h > 16 && r(7) < 0.4 ? 2 : 1;
    for (let t = 0; t < nt; t++) {
      const th = t === nt - 1 ? left : left * (0.45 + r(8 + t) * 0.25);
      yb = y;
      parts.push({ x, z, y, w: ww, d: dd, h: th, seed: seed + t * 0.37, body, led, style: t === nt - 1 ? style : 0, sides });
      y += th; left -= th;
      if (t < nt - 1) { ww *= 0.72; dd *= 0.72; }
    }
    const tall = h > 55;
    const cr = r(17);
    const crown = n ? "none" : low ? "roofbox" : tall && cr < 0.3 ? "spire" : sides !== 4 && sides !== 5 && cr < 0.8 ? "rings" : h < 30 && cr < 0.6 ? "roofbox" : "none";
    const tower: Tower = { x, z, yb, top: y, w: ww, d: dd, sides, n, seed, led, tall, crown, brace: sides === 4 && !n && h > 45 && r(18) < 0.18 };
    towers.push(tower);
    grid.set(`${i},${j}`, tower);
    // Low roofs carry water tanks and machinery.
    if (crown === "roofbox") {
      const k = 1 + Math.floor(r(19) * 3);
      for (let q = 0; q < k; q++) {
        const bw = 0.8 + r(20 + q) * 1.6;
        parts.push({ x: x + (r(23 + q) - 0.5) * (ww - bw), z: z + (r(26 + q) - 0.5) * (dd - bw), y, w: bw, d: bw, h: 0.8 + r(29 + q) * 1.8, seed: seed + q, body, led: NONE, style: 5, sides: q % 2 ? 24 : 4 });
      }
    }
  }
  // Sky bridges between neighbouring tall towers, lit by a neon band.
  for (const [key, a] of grid) {
    const [i, j] = key.split(",").map(Number);
    const b = grid.get(`${i + 1},${j}`);
    if (!b || !a.tall || !b.tall || a.n || b.n || hash(i, j, 40) > 0.35) continue;
    const y = Math.min(a.top, b.top) * (0.45 + hash(i, j, 41) * 0.3);
    const x0 = a.x + a.w / 2, x1 = b.x - b.w / 2;
    if (x1 - x0 < 1 || y < a.yb + 3 || y < b.yb + 3) continue;
    const led = LED[Math.floor(hash(i, j, 42) * LED.length)];
    parts.push({ x: (x0 + x1) / 2, z: (a.z + b.z) / 2, y, w: x1 - x0, d: 3, h: 3.2, seed: a.seed + 0.5, body: BODY[0], led, style: 1, sides: 4 });
  }
  return { parts, towers };
}
