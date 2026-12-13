// Small line drawings that animate in a loop, one per skill on the home page. Pure SVG and CSS
// (keyframes in globals.css, under "Skill motifs"): they start once their card has appeared
// (components/RevealOnce.tsx) and show their final frame with reduced motion.
export type Motif = "strategy" | "build" | "search" | "tracking";

const LIGHT = "var(--color-stroke)";

function Strategy() {
  // A field of markets; a route is drawn from the start point to the chosen one, which gets a ring.
  const dots = [
    [52, 46], [104, 34], [168, 52], [196, 104], [130, 98], [76, 112], [150, 140],
  ];
  return (
    <>
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={LIGHT} />
      ))}
      <circle cx={36} cy={150} r={5} className="fill-ink-900" />
      <path d="M36 150 C 70 150, 70 100, 110 96 S 160 60, 168 52" pathLength={1} className="m-draw stroke-brand-700" fill="none" strokeWidth={2.5} />
      <circle cx={168} cy={52} r={7} className="fill-brand-700 m-pop" />
      <circle cx={168} cy={52} r={16} fill="none" strokeWidth={2} className="stroke-brand-700 m-ring" />
    </>
  );
}

function Build() {
  // An app window assembles itself: frame, top bar, side menu, then three content blocks.
  return (
    <>
      <rect x={30} y={24} width={180} height={132} fill="none" strokeWidth={2} pathLength={1} className="m-draw stroke-ink-900" />
      <rect x={30} y={24} width={180} height={18} className="fill-ink-900 m-pop m-d1" />
      <rect x={30} y={42} width={44} height={114} className="fill-brand-100 m-pop m-d2" />
      <rect x={86} y={54} width={112} height={26} className="fill-brand-700 m-pop m-d3" />
      <rect x={86} y={88} width={52} height={56} fill={LIGHT} className="m-pop m-d4" />
      <rect x={146} y={88} width={52} height={56} fill={LIGHT} className="m-pop m-d5" />
    </>
  );
}

function Search() {
  // A search bar with a caret, then results; the first one is marked as the one that is chosen.
  return (
    <>
      <rect x={28} y={26} width={184} height={30} fill="none" strokeWidth={2} className="stroke-ink-900" />
      <rect x={40} y={36} width={56} height={10} fill={LIGHT} />
      <rect x={100} y={34} width={2} height={14} className="fill-ink-900 m-caret" />
      <circle cx={194} cy={40} r={6} fill="none" strokeWidth={2} className="stroke-ink-900" />
      <path d="M198.5 44.5 L203 49" strokeWidth={2} className="stroke-ink-900" />
      <g className="m-pop m-d1">
        <rect x={28} y={74} width={4} height={26} className="fill-brand-700 m-pop m-d4" />
        <rect x={40} y={76} width={120} height={9} className="fill-brand-700" />
        <rect x={40} y={90} width={160} height={7} fill={LIGHT} />
      </g>
      <g className="m-pop m-d2">
        <rect x={40} y={112} width={96} height={9} className="fill-ink-500" />
        <rect x={40} y={126} width={150} height={7} fill={LIGHT} />
      </g>
      <g className="m-pop m-d3">
        <rect x={40} y={146} width={84} height={9} className="fill-ink-500" />
      </g>
    </>
  );
}

function Tracking() {
  // A line chart is drawn, then a marker runs along it and stops where the line drops.
  const line = "M30 130 L72 104 L110 112 L150 66 L184 80 L210 120";
  return (
    <>
      <path d="M30 30 V150 H214" fill="none" strokeWidth={2} className="stroke-ink-900" />
      {[60, 90, 120].map((y) => (
        <path key={y} d={`M30 ${y} H214`} stroke={LIGHT} strokeWidth={1} />
      ))}
      <path d={line} pathLength={1} fill="none" strokeWidth={2.5} className="m-draw stroke-brand-700" />
      <circle r={6} className="fill-ink-900 m-run" style={{ offsetPath: `path("${line}")` }} />
    </>
  );
}

const MOTIFS = { strategy: Strategy, build: Build, search: Search, tracking: Tracking };

export default function SkillMotif({ motif }: { motif: Motif }) {
  const Drawing = MOTIFS[motif];
  return (
    <svg viewBox="0 0 240 180" aria-hidden="true" className="motif block h-full w-full">
      <Drawing />
    </svg>
  );
}
