import type { CSSProperties } from "react";
import {
  CREST_LOWER,
  CREST_UPPER,
  FULL_STOP,
  LETTERS_CREST,
  LETTERS_PRIME,
  LOGO_VIEWBOX,
} from "@/components/site/logo-paths";

// Seasonal decorations. To switch them off, remove <Snowfall /> and <SnowDrift /> from
// (site)/layout.tsx, and <HeaderChristmas />, <SnowLedge /> and both <SantaHat /> from SiteHeader.tsx.
// All motion here is CSS (see "Christmas" in globals.css); the snow on the masthead is SnowLedge.tsx. Light falls from the upper left.

// Stable pseudo-random numbers, so the server always renders the same flakes.
const rand = (i: number, seed: number) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function Snowfall({ count = 60 }: { count?: number }) {
  return (
    <div className="snowfall" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const depth = rand(i, 1); // 0 = far away, 1 = close to the viewer
        const size = 3 + depth * 5;
        return (
          <span
            key={i}
            style={
              {
                left: `${rand(i, 2) * 100}%`,
                width: size,
                height: size,
                opacity: 0.55 + rand(i, 3) * 0.45,
                // Near flakes fall faster and sit slightly out of focus.
                filter: depth > 0.75 ? "blur(0.8px)" : undefined,
                animationDuration: `${20 - depth * 10 + rand(i, 4) * 4}s`,
                animationDelay: `-${rand(i, 5) * 20}s`,
                "--drift": `${(rand(i, 6) - 0.5) * 120}px`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/* ---------- Shared paint: gradients every header piece references ---------- */

const lin = (id: string, top: string, bottom: string, x2 = "0", y2 = "1") => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    <stop offset="0" stopColor={top} />
    <stop offset="1" stopColor={bottom} />
  </linearGradient>
);
const ball = (id: string, light: string, mid: string, dark: string) => (
  <radialGradient id={id} cx="0.35" cy="0.3" r="0.75">
    <stop offset="0" stopColor={light} />
    <stop offset="0.45" stopColor={mid} />
    <stop offset="1" stopColor={dark} />
  </radialGradient>
);

// Rendered once inside the header (never display:none), so ids resolve on every screen size.
function Paint() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        {/* Holiday palette: cream #ede7c7, red #8b0000, maroon #5b0202, cocoa #200e01,
            with lit and shaded steps of each so the objects keep their volume. */}
        {lin("xm-red", "#b3130f", "#5b0202")}
        {lin("xm-red-side", "#5b0202", "#360101")}
        {lin("xm-gold", "#f6da8a", "#b88a2f")}
        {lin("xm-gold-side", "#b08332", "#7c5a1c")}
        {lin("xm-cream", "#f6f1db", "#d9cfa6")}
        {lin("xm-cream-side", "#cdc296", "#aea278")}
        {lin("xm-maroon", "#7a0606", "#3d0101")}
        {lin("xm-maroon-side", "#3d0101", "#240000")}
        {lin("xm-pine", "#4a8c5f", "#1c4a30")}
        {lin("xm-trunk", "#86542e", "#4a2a14", "1", "0")}
        {lin("xm-sleigh", "#a50f0c", "#4e0202")}
        {lin("xm-sack", "#6e0505", "#300000")}
        {lin("xm-deer", "#d49d63", "#82502a")}
        {lin("xm-leg", "#9a6a3c", "#24140a")}
        {lin("xm-banner", "#f6f1db", "#d6cba0")}
        {ball("xm-fur", "#ffffff", "#f6f8fb", "#d5dde7")}
        {ball("xm-bauble-red", "#ff9a8a", "#b3130f", "#4a0101")}
        {ball("xm-bauble-gold", "#fff4c4", "#dcaa45", "#7c5a1c")}
        {ball("xm-bauble-blue", "#d6e6ff", "#4f7fc9", "#1d3a6e")}
        <radialGradient id="xm-shadow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.45" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="xm-ao" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ---------- Header scene ---------- */

const RUN = 16; // seconds for one pass of the sleigh; the sparkles are timed off it
const SPARKLES = Array.from({ length: 14 }, (_, i) => ({
  x: 0.04 + i * 0.07,
  y: 15 + rand(i, 7) * 65,
  size: 8 + rand(i, 8) * 9,
}));

export function HeaderChristmas() {
  return (
    <div className="xmas-header" aria-hidden>
      <Paint />
      {/* Drawn first so the sleigh and its sparkles pass behind the corner trees;
          the sky fades to a ghost behind the wordmark so the logo always reads. */}
      <div className="xmas-sky">
        {SPARKLES.map((s, i) => (
          <svg
            key={i}
            viewBox="0 0 20 20"
            className="xmas-sparkle"
            style={{
              left: `${s.x * 100}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              animationDuration: `${RUN}s`,
              // Lights up just after the reindeer pass this spot, on every pass.
              animationDelay: `${(s.x * 0.78 + 0.071) * RUN}s`,
            }}
          >
            <path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" />
          </svg>
        ))}

        <div className="xmas-run" style={{ animationDuration: `${RUN}s` }}>
          <Sleigh />
        </div>
      </div>

      <div className="absolute bottom-0 left-3 hidden h-[92%] items-end lg:flex">
        <Tree />
        <Gifts className="-ml-3" />
      </div>
      <div className="absolute bottom-0 right-3 hidden h-[92%] flex-row-reverse items-end lg:flex">
        <Tree />
        <Gifts className="-mr-3" flip />
      </div>
    </div>
  );
}

/* Tree: three tiers of drooping boughs, shaded on the right, with beads, baubles and warm lights. */

// One tier: a cone whose lower edge breaks into downward-pointing needle tips.
function bough(top: number, bottom: number, hw: number, tips: number) {
  const cx = 40;
  const h = bottom - top;
  const step = (2 * hw) / tips;
  let d = `M${cx} ${top} C${cx + hw * 0.3} ${top + h * 0.45} ${cx + hw * 0.75} ${bottom - 5} ${cx + hw} ${bottom}`;
  for (let i = 1; i <= tips; i++) {
    const x = cx + hw - step * i;
    const tipY = bottom + (i % 2 ? 1.5 : 0);
    d += ` Q${x + step / 2} ${bottom - 5} ${x} ${tipY}`;
  }
  return d + ` C${cx - hw * 0.75} ${bottom - 5} ${cx - hw * 0.3} ${top + h * 0.45} ${cx} ${top} Z`;
}
// The shaded right half of the same tier.
function boughShade(top: number, bottom: number, hw: number) {
  const cx = 40;
  const h = bottom - top;
  return `M${cx} ${top} C${cx + hw * 0.3} ${top + h * 0.45} ${cx + hw * 0.75} ${bottom - 5} ${cx + hw} ${bottom} L${cx + 3} ${bottom - 2} Z`;
}

const TIERS: [number, number, number, number][] = [
  [42, 92, 34, 9],
  [24, 68, 27, 7],
  [9, 45, 19, 5],
];
const LIGHTS = [
  [27, 37], [36, 40], [46, 39], [53, 35],
  [19, 58], [29, 62], [40, 64], [51, 61], [60, 56],
  [12, 82], [23, 86], [35, 88], [47, 88], [58, 85], [67, 80],
];
const BAUBLES: [number, number, string][] = [
  [31, 30, "xm-bauble-red"], [48, 50, "xm-bauble-gold"], [25, 52, "xm-bauble-blue"],
  [55, 74, "xm-bauble-red"], [21, 76, "xm-bauble-gold"], [40, 79, "xm-bauble-blue"],
];

function Tree() {
  return (
    <div className="relative h-full">
      <span className="xmas-glow" />
      <svg viewBox="0 0 80 112" className="relative h-full w-auto">
        <ellipse cx="40" cy="105" rx="32" ry="4.5" fill="url(#xm-shadow)" />
        <rect x="35" y="90" width="10" height="15" rx="1.5" fill="url(#xm-trunk)" />
        {TIERS.map(([top, bottom, hw, tips], i) => (
          <g key={i}>
            <path d={bough(top, bottom, hw, tips)} fill="url(#xm-pine)" />
            <path d={boughShade(top, bottom, hw)} fill="#071f13" opacity="0.38" />
            {/* light catching the needle tips on the lit side */}
            <path d={`M${40 - hw * 0.85} ${bottom - 3} Q${40 - hw * 0.4} ${bottom - 7} ${38} ${bottom - 6}`} stroke="#7fc095" strokeWidth="0.8" fill="none" opacity="0.55" />
          </g>
        ))}
        {/* bead garlands, one swag per tier */}
        <path
          d="M24 35 Q40 44 56 34 M15 57 Q40 69 64 55 M8 80 Q40 94 72 79"
          fill="none"
          stroke="url(#xm-gold)"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeDasharray="0.1 2.6"
        />
        {BAUBLES.map(([cx, cy, paint], i) => (
          <g key={i}>
            <rect x={cx - 0.9} y={cy - 4.4} width="1.8" height="1.6" fill="#c9a24b" />
            <circle cx={cx} cy={cy} r="3.1" fill={`url(#${paint})`} />
          </g>
        ))}
        {LIGHTS.map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="1.5" className="xmas-bulb" style={{ animationDelay: `${(i % 5) * 0.35}s` }} />
        ))}
        <path className="xmas-star" fill="url(#xm-gold)" stroke="#fff3c4" strokeWidth="0.5" d="M40 0 l2.6 6 6.4.5-4.9 4.2 1.5 6.3L40 13.6 34.4 17l1.5-6.3L31 6.5l6.4-.5z" />
      </svg>
    </div>
  );
}

/* Gifts: boxes in light perspective, top lit, right side in shade, ribbon wrapping all faces. */

type Paints = { body: string; side: string; ribbon: string; ribbonSide: string };

function Box({ x, w, h, d = 8, p }: { x: number; w: number; h: number; d?: number; p: Paints }) {
  const ground = 46;
  const y = ground - h;
  const dy = d * 0.55;
  const mid = x + w / 2;
  const top = `M${x} ${y} L${x + d} ${y - dy} L${x + w + d} ${y - dy} L${x + w} ${y} Z`;
  const side = `M${x + w} ${y} L${x + w + d} ${y - dy} L${x + w + d} ${y + h - dy} L${x + w} ${y + h} Z`;
  const bx = mid + d / 2;
  const by = y - dy / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${p.body})`} />
      <rect x={x} y={y} width={w} height={h} fill="url(#xm-ao)" />
      <path d={side} fill={`url(#${p.side})`} />
      <path d={top} fill={`url(#${p.body})`} />
      <path d={top} fill="#fff" opacity="0.25" />
      {/* ribbon: down the front, over the top both ways, down the side */}
      <rect x={mid - 1.7} y={y} width="3.4" height={h} fill={`url(#${p.ribbon})`} />
      <path d={`M${mid - 1.7} ${y} L${mid - 1.7 + d} ${y - dy} L${mid + 1.7 + d} ${y - dy} L${mid + 1.7} ${y} Z`} fill={`url(#${p.ribbon})`} />
      <path d={`M${x + d / 2} ${by - 1.2} L${x + w + d / 2} ${by - 1.2} L${x + w + d / 2} ${by + 1.2} L${x + d / 2} ${by + 1.2} Z`} fill={`url(#${p.ribbon})`} />
      <path d={`M${x + w + d / 2} ${by} V${by + h}`} stroke={p.ribbonSide} strokeWidth="3" />
      {/* bow: two loops with their shaded insides, a knot and two tails */}
      <path d={`M${bx} ${by} l-3 5 l2 0.6 z M${bx} ${by} l3.4 4.6 l-2 0.8 z`} fill={p.ribbonSide} />
      <ellipse cx={bx - 4} cy={by - 2.6} rx="4.4" ry="2.8" transform={`rotate(-24 ${bx - 4} ${by - 2.6})`} fill={`url(#${p.ribbon})`} />
      <ellipse cx={bx - 3.6} cy={by - 2.4} rx="2.2" ry="1.2" transform={`rotate(-24 ${bx - 3.6} ${by - 2.4})`} fill="#000" opacity="0.28" />
      <ellipse cx={bx + 4} cy={by - 2.6} rx="4.4" ry="2.8" transform={`rotate(24 ${bx + 4} ${by - 2.6})`} fill={`url(#${p.ribbon})`} />
      <ellipse cx={bx + 3.6} cy={by - 2.4} rx="2.2" ry="1.2" transform={`rotate(24 ${bx + 3.6} ${by - 2.4})`} fill="#000" opacity="0.28" />
      <circle cx={bx} cy={by - 0.8} r="1.9" fill={`url(#${p.ribbon})`} />
    </g>
  );
}

const RED: Paints = { body: "xm-red", side: "xm-red-side", ribbon: "xm-gold", ribbonSide: "#9c7428" };
const GOLD: Paints = { body: "xm-gold", side: "xm-gold-side", ribbon: "xm-red", ribbonSide: "#7a0d16" };
const CREAM: Paints = { body: "xm-cream", side: "xm-cream-side", ribbon: "xm-red", ribbonSide: "#7a0d16" };
const MAROON: Paints = { body: "xm-maroon", side: "xm-maroon-side", ribbon: "xm-cream", ribbonSide: "#aea278" };

function Gifts({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 -10 92 60"
      className={`h-[52px] w-auto ${className}`}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <ellipse cx="46" cy="46.5" rx="46" ry="3.5" fill="url(#xm-shadow)" />
      <Box x={2} w={26} h={25} p={RED} />
      <Box x={27} w={20} h={33} d={7} p={GOLD} />
      <Box x={47} w={17} h={14} d={6} p={CREAM} />
      <Box x={64} w={20} h={20} d={7} p={MAROON} />
    </svg>
  );
}

/* Sleigh: a PRIMECREST banner towed behind Santa's sleigh, drawn by four galloping reindeer. */

function Reindeer({ x, y, phase }: { x: number; y: number; phase: number }) {
  const delay = { animationDelay: `${phase}s` };
  const legs = { strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* far legs, in shade */}
      <g className="xmas-leg-h" style={delay} stroke="#2e1a0c" strokeWidth="2.4" {...legs}>
        <path d="M18 33 L15 44 L19 52" />
      </g>
      <g className="xmas-leg-f" style={delay} stroke="#2e1a0c" strokeWidth="2.4" {...legs}>
        <path d="M47 34 L50 45 L48 53" />
      </g>
      {/* body with a pale belly and white tail */}
      <path d="M7 26 C9 18 21 14.5 35 15.5 C46 16 53 18 57.5 23 C59.5 29 56.5 34.5 50 37.5 C40 40.5 22 40.5 13.5 37.5 C7.5 35.5 5.5 31 7 26 Z" fill="url(#xm-deer)" />
      <path d="M15 35.5 C26 39.5 40 39.5 50 35.5 C44 37.8 24 38.2 15 35.5 Z" fill="#e7cba3" />
      <path d="M7.5 24 l-4.8 -2.4 l2.2 5 z" fill="#f6efe3" />
      {/* neck with the cream ruff that reindeer carry in winter */}
      <path d="M47.5 21 C51.5 13 55.5 8.5 60 5.5 L66.5 9.5 C62.5 14 60.5 22 56.5 28.5 Z" fill="url(#xm-deer)" />
      <path d="M50.5 24 C52.5 18 56 13.5 59.5 10.5 C60.5 14 59 20 56.5 27.5 C54 29 51.5 27.5 50.5 24 Z" fill="#f1e7d2" />
      {/* head, ear, eye and dark muzzle */}
      <path d="M57.5 4 C61.5 0.8 68 1.5 71.2 5.6 L76 9.6 C77 11.8 75 13.4 72.4 12.6 L66 12.6 C61.8 12.6 58.6 9 57.5 4 Z" fill="url(#xm-deer)" />
      <path d="M71.5 7.5 L76 9.6 C77 11.8 75 13.4 72.4 12.6 L70.5 12.4 Z" fill="#5a3a22" />
      <path d="M59.5 4 l-5.4 -2.2 l3.8 4.6 z" fill="#8a5a32" />
      <circle cx="65.4" cy="6" r="0.95" fill="#140a04" />
      <circle cx="75.2" cy="11" r="1.4" fill="#140a04" />
      {/* branched antlers */}
      <path
        d="M60 3 C58 -4 55 -9 50 -13 M57 -5 L51 -6 M55 -9 L54 -15 M52 -11 L47 -12 M64 3 C65 -4 68 -9 73 -13 M66 -5 L72 -5 M68 -9 L69 -15 M71 -11 L76 -11"
        stroke="#ddc89f"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* red collar with three gold bells */}
      <path d="M47 18 C51 24 53 29 53 35" stroke="#8b0000" strokeWidth="2.6" fill="none" />
      <circle cx="49.6" cy="21.6" r="1.4" fill="url(#xm-bauble-gold)" />
      <circle cx="51.6" cy="26.2" r="1.4" fill="url(#xm-bauble-gold)" />
      <circle cx="52.8" cy="30.8" r="1.4" fill="url(#xm-bauble-gold)" />
      {/* near legs, in light */}
      <g className="xmas-leg-h" style={delay} stroke="url(#xm-leg)" strokeWidth="2.8" {...legs}>
        <path d="M14 33 L8 42 L2 46" />
      </g>
      <g className="xmas-leg-f" style={delay} stroke="url(#xm-leg)" strokeWidth="2.8" {...legs}>
        <path d="M50 33 L56 43 L62 49" />
      </g>
    </g>
  );
}

// The towed banner is drawn flat once and shown through vertical strips. Every strip rides the
// same sine, a little later the further it is from the ropes, so a wave runs out to the free end
// and the lettering bends with the cloth. Each strip also tilts to the wave's slope, which keeps
// neighbours joined. Phases are set in CSS (.xmas-flag-strip); amplitudes here. The fold shading
// is part of the cloth and travels with the wave, so it stays continuous across the strips.
const FLAG_N = 24;
const FLAG_W = 238 / FLAG_N;
const FLAG_WAVE = 238 / 1.25; // 1.25 waves across the cloth
const FLAG_K = (2 * Math.PI) / FLAG_WAVE;
const FLAG_STRIPS = Array.from({ length: FLAG_N }, (_, k) => {
  const x = 2 + k * FLAG_W;
  const d = (240 - (x + FLAG_W / 2)) / 238; // 0 at the ropes, 1 at the free end
  const a = 7.5 * d;
  const s = (Math.atan(a * FLAG_K) * 180) / Math.PI;
  return { x, d: d.toFixed(3), a: a.toFixed(2), s: s.toFixed(2) };
});
const TEAM: [number, number, number][] = [
  [382, 24, -0.32],
  [438, 21, -0.21],
];

function Banner() {
  return (
    <>
      <defs>
        {/* light and shadow of the folds, running toward the free end at the speed of the wave */}
        <linearGradient id="xm-flag-fold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={FLAG_WAVE} y2="0" spreadMethod="repeat">
          <stop offset="0" stopColor="#4a2a10" stopOpacity="0" />
          <stop offset="0.25" stopColor="#4a2a10" stopOpacity="0.28" />
          <stop offset="0.5" stopColor="#4a2a10" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.75" stopColor="#ffffff" stopOpacity="0.36" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to={`${-FLAG_WAVE} 0`} dur="0.9s" repeatCount="indefinite" />
        </linearGradient>
        {/* the cloth hangs nearly flat at the ropes, so the folds fade out toward them */}
        <linearGradient id="xm-flag-fade-g">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.12" />
        </linearGradient>
        <mask id="xm-flag-fade">
          <rect x="2" y="2" width="238" height="52" fill="url(#xm-flag-fade-g)" />
        </mask>
        <g id="xm-flag">
          <rect x="2" y="2" width="238" height="52" fill="url(#xm-banner)" stroke="#bfb38a" strokeWidth="0.8" />
          {/* sewn hems and the reinforced tape the ropes are tied through */}
          <path d="M2 5 H235 M2 51 H235" stroke="#cbbf95" strokeWidth="0.6" />
          <rect x="235" y="2" width="5" height="52" fill="#cfc398" />
          {/* the real masthead, in cocoa and red on the cream cloth */}
          <svg x="14" y="18.8" width="212" height="18.3" viewBox={LOGO_VIEWBOX}>
            <path d={CREST_UPPER} fill="#200e01" />
            <path d={CREST_LOWER} fill="#8b0000" />
            <path d={LETTERS_PRIME} fill="#200e01" />
            <path d={LETTERS_CREST} fill="#8b0000" />
            <path d={FULL_STOP} fill="#b08c55" />
          </svg>
          <rect x="2" y="2" width="238" height="52" fill="url(#xm-flag-fold)" mask="url(#xm-flag-fade)" />
        </g>
        {FLAG_STRIPS.map((f, k) => (
          <clipPath key={k} id={`xm-flag-${k}`}>
            {/* a hair wider than the strip, so no seam shows between neighbours */}
            <rect x={f.x - 0.35} y="-12" width={FLAG_W + 0.7} height="80" />
          </clipPath>
        ))}
      </defs>
      {/* the whole banner also swings gently about the knot where the ropes meet */}
      <g className="xmas-flag">
        <path d="M240 2 L264 29 L240 54" stroke="#7a6a4c" strokeWidth="1" fill="none" />
        {FLAG_STRIPS.map((f, k) => (
          <g
            key={k}
            className="xmas-flag-strip"
            style={{ "--d": f.d, "--a": f.a, "--s": f.s, transformOrigin: `${f.x + FLAG_W / 2}px 28px` } as CSSProperties}
          >
            <use href="#xm-flag" clipPath={`url(#xm-flag-${k})`} />
          </g>
        ))}
      </g>
      <path d="M264 29 L279 35" stroke="#7a6a4c" strokeWidth="1" fill="none" />
    </>
  );
}

function Santa() {
  return (
    <g>
      {/* the sack, with presents showing at the top */}
      <rect x="14" y="15" width="8.5" height="8.5" fill="url(#xm-cream)" transform="rotate(-12 18 19)" />
      <rect x="23" y="13" width="7" height="9.5" fill="url(#xm-gold)" transform="rotate(8 26 18)" />
      <path d="M12 46 C8 32 13 20 22 20 C31 20 36 30 34 46 Z" fill="url(#xm-sack)" />
      <path d="M14 22 C18 26 26 26 31 22" stroke="#240000" strokeWidth="1.2" fill="none" />

      {/* waving arm, raised behind his head */}
      <g className="xmas-wave">
        <path d="M38.5 30 C36.5 22 35.5 15 37.5 9 L42.5 9.5 C42.2 15.5 43.2 22 45 29 Z" fill="url(#xm-red)" />
        <ellipse cx="40" cy="9.4" rx="3.4" ry="2.1" fill="url(#xm-fur)" />
        <circle cx="39.8" cy="5.4" r="3" fill="url(#xm-fur)" />
        <ellipse cx="36.9" cy="6.4" rx="1.2" ry="1.8" fill="url(#xm-fur)" transform="rotate(-25 36.9 6.4)" />
      </g>

      {/* coat with fur placket, belt and buckle */}
      <path d="M30 58 C28 34 34 22 46 22 C57 22 61 34 61 58 Z" fill="url(#xm-red)" />
      <path d="M52 24 C57 28 59 38 59 56 L61 56 C61 38 58 28 52 24 Z" fill="#000" opacity="0.18" />
      <rect x="44.6" y="24" width="3.6" height="17" rx="1.6" fill="url(#xm-fur)" />
      <rect x="30.5" y="41" width="30" height="4.6" fill="#140a04" />
      <rect x="43.4" y="40.3" width="6" height="6" rx="0.8" fill="none" stroke="#e2bd62" strokeWidth="1.2" />

      {/* rein arm, reaching forward, white glove */}
      <path d="M52 25 C60 26 66 30 70 33 L68.5 38 C62 35 56 32.5 50 31.5 Z" fill="url(#xm-red)" />
      <ellipse cx="69.4" cy="35.4" rx="2.7" ry="3.2" fill="url(#xm-fur)" />
      <circle cx="73" cy="35.8" r="2.7" fill="url(#xm-fur)" />

      {/* full white beard in curls, face, cheeks, moustache and brows */}
      <path d="M42.5 15 C40 23 42 31 50 34.5 C58 31 60.5 23 58 15 C55 19.5 45.5 19.5 42.5 15 Z" fill="url(#xm-fur)" />
      <circle cx="44.5" cy="27" r="3" fill="url(#xm-fur)" />
      <circle cx="50" cy="31.5" r="3.2" fill="url(#xm-fur)" />
      <circle cx="55.5" cy="27" r="3" fill="url(#xm-fur)" />
      <circle cx="50.5" cy="14.2" r="5.3" fill="#f0c49e" />
      <circle cx="53.2" cy="15.6" r="1.6" fill="#e07a68" opacity="0.6" />
      <circle cx="55.4" cy="14.3" r="1.25" fill="#dc8f78" />
      <circle cx="52.6" cy="12.3" r="0.7" fill="#140a04" />
      <ellipse cx="52.6" cy="10.4" rx="1.8" ry="0.8" fill="#fff" />
      <ellipse cx="52.2" cy="18" rx="3" ry="1.6" fill="url(#xm-fur)" transform="rotate(-8 52.2 18)" />
      <ellipse cx="56" cy="17.6" rx="2.6" ry="1.4" fill="url(#xm-fur)" transform="rotate(12 56 17.6)" />

      {/* hat with its tail streaming back in the wind */}
      <path d="M44 11 C45 4 50 1 55 3 C57.5 5 57.5 8.5 56.5 11 Z" fill="url(#xm-red)" />
      <path d="M50 2.5 C44 0.5 38.5 2.5 34.5 7 L37 8.6 C40.5 5.2 45.5 4 52 5.2 Z" fill="url(#xm-red-side)" />
      <circle cx="35" cy="8.4" r="2.8" fill="url(#xm-fur)" />
      <ellipse cx="50.4" cy="10.8" rx="7.2" ry="2.5" fill="url(#xm-fur)" />
    </g>
  );
}

function SleighBody() {
  return (
    <g>
      <path d="M8 40 Q6 64 28 66 L80 66 Q94 66 98 50 L102 40 Q96 38 92 46 Q86 56 74 54 L34 54 Q24 54 22 42 Q20 30 12 30 Q6 32 8 40 Z" fill="url(#xm-sleigh)" />
      <path d="M8 40 Q6 64 28 66 L80 66 Q94 66 98 50" stroke="#000" strokeOpacity="0.3" strokeWidth="2" fill="none" />
      <path d="M12 31 Q20 32 22 42 Q24 54 34 54 L74 54 Q86 56 92 46 Q96 38 102 40" stroke="url(#xm-gold)" strokeWidth="1.8" fill="none" />
      {/* gold scrollwork on the side panel and a curl on the high back */}
      <path d="M30 61 c3 -5 9 -5 10 -1 c1 3 -3 4 -4 2 M44 60 q6 -5 12 0 q6 5 12 0 M72 61 c3 -4 8 -4 9 0 c0 3 -3 3 -4 1" stroke="url(#xm-gold)" strokeWidth="1.1" fill="none" />
      <path d="M12 31 c-5 -2 -7.5 4.5 -3.2 6 c2.6 0.8 3.6 -2.4 1.8 -3.2" stroke="url(#xm-gold)" strokeWidth="1.4" fill="none" />
      <path d="M30 66 V72 M72 66 V72" stroke="#b88a2f" strokeWidth="2" />
      <path d="M12 72 L88 72 Q104 72 104 60 Q104 52 96 54 q-5 1.6 -3.4 -3.6" stroke="url(#xm-gold)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </g>
  );
}

function Sleigh() {
  return (
    <svg viewBox="0 -14 518 90" className="xmas-sleigh">
      <Banner />
      {/* reins from Santa's glove along the team's collars */}
      <path d="M343 36 C380 44 410 50 433 51 L489 48" stroke="#5b0202" strokeWidth="1.1" fill="none" />
      {TEAM.map(([x, y, phase]) => (
        <Reindeer key={x} x={x} y={y} phase={phase} />
      ))}
      <g transform="translate(270 0)">
        <Santa />
        <SleighBody />
      </g>
    </svg>
  );
}

/* ---------- Santa hat for the masthead crest ---------- */

// Fur edge: a row of overlapping puffs so the brim has a soft, uneven outline.
const BRIM_PUFFS = Array.from({ length: 9 }, (_, i) => [26 + i * 8.6, i % 2 ? 63 : 64.5] as const);

export function SantaHat({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 90" className={className} aria-hidden focusable="false">
      <g transform="rotate(-14 58 70)">
        {/* crown and the floppy tail falling to the left */}
        <path d="M28 70 C30 44 46 24 66 20 C80 18 90 32 92 70 Z" fill="url(#xm-red)" />
        <path d="M66 21 C52 15 32 19 19 36 C17 39 20.5 42 23.5 40 C35 31 48 28 63 31 Z" fill="url(#xm-red)" />
        <path d="M63 31 C52 32 44 40 40 52 C47 42 55 36 67 33 Z" fill="#5f0912" opacity="0.5" />
        <path d="M72 23 C82 26 88 40 89 68 L82 68 C81 46 79 32 72 23 Z" fill="#000" opacity="0.2" />
        <path d="M40 58 C42 44 50 32 60 27" stroke="#ff8a8a" strokeWidth="2" fill="none" opacity="0.35" strokeLinecap="round" />
        {/* fur brim and pompom */}
        <rect x="22" y="62" width="76" height="17" rx="8.5" fill="url(#xm-fur)" />
        {BRIM_PUFFS.map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="4.6" fill="url(#xm-fur)" />
        ))}
        <path d="M27 76 Q60 81 93 76" stroke="#b9c5d3" strokeWidth="2.2" fill="none" opacity="0.6" />
        <circle cx="18" cy="44" r="9.5" fill="url(#xm-fur)" />
        <circle cx="13" cy="40" r="4" fill="#fff" opacity="0.8" />
      </g>
    </svg>
  );
}

/* ---------- Snow that has piled up on the footer ---------- */

export function SnowDrift() {
  return (
    <div className="snowdrift" aria-hidden>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="h-full w-full">
        <defs>
          <linearGradient id="xm-drift" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#e6edf5" />
            <stop offset="1" stopColor="#c6d4e3" />
          </linearGradient>
          <linearGradient id="xm-drift-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dfe7f0" />
            <stop offset="1" stopColor="#b7c7d9" />
          </linearGradient>
        </defs>
        {/* back bank in cool shade, front bank catching the light from above */}
        <path
          d="M0 80 V40 C60 22 130 18 200 30 C270 42 330 24 420 20 C500 16 560 38 640 34 C720 30 780 10 880 14 C980 18 1020 40 1110 34 C1200 28 1260 12 1340 18 C1390 22 1420 30 1440 28 V80 Z"
          fill="url(#xm-drift-back)"
        />
        <path
          d="M0 80 V54 C80 40 150 44 230 50 C320 56 380 40 470 38 C560 36 620 56 710 54 C800 52 860 36 960 38 C1060 40 1110 56 1200 52 C1290 48 1360 38 1440 42 V80 Z"
          fill="url(#xm-drift)"
        />
        <path
          d="M0 54 C80 40 150 44 230 50 C320 56 380 40 470 38 C560 36 620 56 710 54 C800 52 860 36 960 38 C1060 40 1110 56 1200 52 C1290 48 1360 38 1440 42"
          stroke="#ffffff"
          strokeWidth="2.5"
          fill="none"
        />
      </svg>
    </div>
  );
}
