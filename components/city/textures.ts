// Canvas-drawn textures for the city: neon facade signs, vertical blade signs and poster screens.
// All lettering is the skill and tool names already listed on the site.
import { SIGN_WORDS, type Sign } from "./layout";

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const NEON = ["#ff3fb4", "#ffc23f", "#b07bff", "#3fffc8", "#3fe0ff", "#ff7a45"];

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")] as const;
};

// Facade sign of a named tower: glowing letters and frame on a dark panel.
export function signTexture(n: Sign, k: number) {
  const [c, g] = canvas(512, n[2] === "tool" ? 128 : 160);
  if (!g) return c;
  const col = n[2] === "claude" ? "#ff9a4a" : n[2] === "skill" ? "#3fe0ff" : NEON[k % 4];
  g.fillStyle = "#07040d";
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 18;
  g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.fillStyle = col;
  g.font = `700 ${Math.min(c.height * 0.58, 860 / n[0].length)}px ${FONT}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowBlur = 28; g.fillText(n[0], c.width / 2, c.height / 2 + 4);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.globalAlpha = 0.55; g.fillText(n[0], c.width / 2, c.height / 2 + 4);
  return c;
}

// Vertical blade signs: one column per word, letters stacked top to bottom.
export const BLADE_CELLS: [number, number] = [16, 1];
export function bladeAtlas() {
  const cw = 128, ch = 1024;
  const [c, g] = canvas(cw * BLADE_CELLS[0], ch);
  if (!g) return c;
  g.fillStyle = "#05030a";
  g.fillRect(0, 0, c.width, c.height);
  SIGN_WORDS.slice(0, BLADE_CELLS[0]).forEach((word, k) => {
    const x0 = k * cw, col = NEON[k % NEON.length];
    const letters = word.toUpperCase().replace(/\s+/g, "").split("");
    g.save();
    g.shadowColor = col; g.shadowBlur = 16;
    g.strokeStyle = col; g.lineWidth = 5;
    g.strokeRect(x0 + 10, 10, cw - 20, ch - 20);
    const step = Math.min(110, (ch - 60) / letters.length);
    g.fillStyle = col;
    g.font = `800 ${Math.min(96, step * 0.9)}px ${FONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    const y0 = ch / 2 - (step * (letters.length - 1)) / 2;
    letters.forEach((l, i) => g.fillText(l, x0 + cw / 2, y0 + i * step));
    g.restore();
  });
  return c;
}

// Poster screens: big shapes, a gradient and one word, like the ads of a dense city.
export const POSTER_CELLS: [number, number] = [4, 2];
export function posterAtlas() {
  const s = 512;
  const [c, g] = canvas(s * POSTER_CELLS[0], s * POSTER_CELLS[1]);
  if (!g) return c;
  const pairs = [["#ff2d95", "#2b0a5e"], ["#00d5ff", "#081b4a"], ["#ffb02e", "#4a0d2e"], ["#7c5cff", "#0a1430"], ["#14f0b4", "#0b2230"], ["#ff5a36", "#1a0a3a"], ["#e8995b", "#10202a"], ["#ff4fd8", "#08283a"]];
  const words = ["SEO", "GEO", "CRO", "GA4", "GTM", "Clarity", "Claude", "Next.js"];
  pairs.forEach(([a, b], k) => {
    const x0 = (k % POSTER_CELLS[0]) * s, y0 = Math.floor(k / POSTER_CELLS[0]) * s;
    g.save();
    g.beginPath(); g.rect(x0, y0, s, s); g.clip();
    const gr = g.createLinearGradient(x0, y0, x0 + s, y0 + s);
    gr.addColorStop(0, b); gr.addColorStop(1, a);
    g.fillStyle = gr; g.fillRect(x0, y0, s, s);
    // one bold shape per poster
    g.globalAlpha = 0.85; g.fillStyle = a; g.strokeStyle = "#ffffff"; g.lineWidth = 10;
    const cx = x0 + s / 2, cy = y0 + s * 0.42;
    if (k % 4 === 0) { g.beginPath(); g.arc(cx, cy, s * 0.26, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (k % 4 === 1) { g.beginPath(); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; g.lineTo(cx + Math.cos(t) * s * 0.27, cy + Math.sin(t) * s * 0.27); } g.closePath(); g.stroke(); }
    else if (k % 4 === 2) { for (let i = 0; i < 7; i++) g.fillRect(x0, y0 + i * 40 + 40, s, 16); }
    else { g.beginPath(); g.moveTo(cx, cy - s * 0.25); g.lineTo(cx + s * 0.25, cy + s * 0.2); g.lineTo(cx - s * 0.25, cy + s * 0.2); g.closePath(); g.stroke(); }
    g.globalAlpha = 1;
    g.fillStyle = "#ffffff";
    g.font = `900 ${Math.min(150, 760 / words[k].length)}px ${FONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = a; g.shadowBlur = 30;
    g.fillText(words[k], cx, y0 + s * 0.82);
    g.restore();
  });
  return c;
}
