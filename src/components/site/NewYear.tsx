/**
 * New Year 2027 ("Midnight Gold"): champagne gold and cream on the dark site background.
 *
 * Static pieces live here (server-safe): the dates, the rolling year and the sky lanterns. The moving
 * pieces (fireworks, the countdown, the New Year greeting and the midnight confetti) are in
 * NewYearClient.tsx.
 *
 * The season switches itself off: after 7 January 2027 the decorations stop rendering, on the server
 * (pages regenerate within minutes) and in the visitor's browser (local date). To remove it for
 * good, delete both files and their uses in SiteHeader.tsx, WelcomeModal.tsx and app/(site)/layout.tsx, plus the
 * "New Year" block at the end of globals.css.
 */

import type { CSSProperties } from "react";

export const NEW_YEAR = 2027;

/** Midnight on 1 January, in the visitor's own time zone. */
export const newYearMidnight = () => new Date(NEW_YEAR, 0, 1).getTime();

/** The decorations show until the end of 7 January, local time. */
export const seasonEndLocal = () => new Date(NEW_YEAR, 0, 8).getTime();

/** Server-side cut-off: noon UTC on 8 January, by which 7 January has ended in every time zone. */
export function newYearSeason(now = Date.now()) {
  return now < Date.UTC(NEW_YEAR, 0, 8, 12);
}

/**
 * The year as a row of number cells, the last one rolling over from the old year to the new, like an
 * odometer: "202" holds while the 6 rolls up to sit above the row (greyed) and the 7 rises in just below
 * it, as on the reference card. Pure CSS (.ny-roll in globals.css); the roll starts 0.7s after it appears and lands at about
 * 1.45s. Size it with font-size.
 */
export function YearRoll({ className = "" }: { className?: string }) {
  const year = String(NEW_YEAR);
  const last = String(NEW_YEAR - 1).slice(-1);
  // --i staggers the glint across the digits, left to right.
  const face = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <div className={`ny-roll ${className}`} role="img" aria-label={year}>
      {year.slice(0, -1).split("").map((d, i) => (
        <span key={i} className="ny-cell ny-face" style={face(i)} aria-hidden>
          {d}
        </span>
      ))}
      <span className="ny-cell" aria-hidden>
        <span className="ny-window">
          <span className="ny-strip">
            <span className="ny-old">{last}</span>
            <span className="ny-face" style={face(3)}>
              {year.slice(-1)}
            </span>
          </span>
        </span>
        <svg className="ny-spark" viewBox="0 0 20 20">
          <path d="M10 0C10.8 6.6 13.4 9.2 20 10 13.4 10.8 10.8 13.4 10 20 9.2 13.4 6.6 10.8 0 10 6.6 9.2 9.2 6.6 10 0Z" />
        </svg>
      </span>
    </div>
  );
}

/** Small deterministic random, so the server and every visit draw the same pile. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Sky lanterns rising behind the page ---------- */

type Lantern = {
  depth: "far" | "mid" | "near";
  x: number; // % of the viewport width
  w: number; // px
  dur: number; // s, bottom to top
  delay: number; // s, negative so the sky is already full on load
  sway: number; // s
  drift: number; // px of sideways travel over the climb
  flicker: number; // s
};

const LANTERNS: Lantern[] = (() => {
  const rand = seeded(NEW_YEAR * 7);
  const make = (depth: Lantern["depth"], count: number, w: [number, number], dur: [number, number]) =>
    Array.from({ length: count }, (_, i) => {
      const d = dur[0] + rand() * (dur[1] - dur[0]);
      return {
        depth,
        // spread evenly across the width, then jittered, so they never bunch up
        x: +(((i + 0.15 + rand() * 0.7) / count) * 96 + 2).toFixed(1),
        w: Math.round(w[0] + rand() * (w[1] - w[0])),
        dur: +d.toFixed(1),
        delay: -+(rand() * d).toFixed(1),
        sway: +(4 + rand() * 3).toFixed(1),
        drift: Math.round((rand() - 0.5) * 140),
        flicker: +(0.9 + rand() * 0.9).toFixed(2),
      };
    });
  // Far ones first, so the near ones pass in front of them.
  return [...make("far", 10, [5, 9], [52, 66]), ...make("mid", 8, [18, 28], [36, 46]), ...make("near", 6, [38, 54], [26, 34])];
})();

/**
 * Paper sky lanterns drifting up from the bottom of the screen, lit from inside, swaying a little and
 * shrinking as they climb away. They sit behind the page content (fixed, z-index -1, above the
 * background gradient), so they show in the open dark areas and never cover text. CSS only (.ny-lantern*
 * in globals.css); hidden with reduced motion.
 */
export function SkyLanterns() {
  return (
    <div className="ny-lanterns" aria-hidden>
      <svg width="0" height="0" className="absolute">
        <defs>
          <radialGradient id="ny-paper" cx="50%" cy="90%" r="88%" fx="50%" fy="97%">
            <stop offset="0" stopColor="#fff4c2" />
            <stop offset="0.22" stopColor="#ffcf6b" />
            <stop offset="0.5" stopColor="#f7a043" />
            <stop offset="0.8" stopColor="#d8662a" />
            <stop offset="1" stopColor="#a94119" />
          </radialGradient>
          <radialGradient id="ny-flame">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#fff1b8" />
            <stop offset="1" stopColor="#ffb347" />
          </radialGradient>
          <symbol id="ny-lantern" viewBox="0 0 40 56">
            <path d="M5 6C5 2.4 35 2.4 35 6L30.6 46C27 48.4 13 48.4 9.4 46Z" fill="url(#ny-paper)" />
            {/* paper seams and the top rim */}
            <path d="M14.2 4.1C13.2 18 12.8 32 13.8 47.1M25.8 4.1C26.8 18 27.2 32 26.2 47.1" stroke="#7a2d0f" strokeOpacity="0.16" strokeWidth="0.8" fill="none" />
            <path d="M5 6C5 2.4 35 2.4 35 6" stroke="#ffd58a" strokeOpacity="0.35" strokeWidth="0.8" fill="none" />
            {/* the open bottom with the flame burning in it */}
            <ellipse cx="20" cy="46.6" rx="10.6" ry="1.9" fill="#5e1f08" fillOpacity="0.55" />
            <ellipse cx="20" cy="45.6" rx="2.3" ry="3.3" fill="url(#ny-flame)" />
          </symbol>
        </defs>
      </svg>
      {LANTERNS.map((l, i) => (
        <span
          key={i}
          className={`ny-lantern ny-${l.depth}`}
          style={
            {
              left: `${l.x}%`,
              "--w": `${l.w}px`,
              "--dur": `${l.dur}s`,
              "--delay": `${l.delay}s`,
              "--sway": `${l.sway}s`,
              "--drift": `${l.drift}px`,
              "--flicker": `${l.flicker}s`,
            } as CSSProperties
          }
        >
          <span className="ny-lantern-sway">
            {l.depth === "far" ? (
              <span className="ny-lantern-dot" />
            ) : (
              <>
                <span className="ny-lantern-halo" />
                <svg viewBox="0 0 40 56">
                  <use href="#ny-lantern" />
                </svg>
              </>
            )}
          </span>
        </span>
      ))}
    </div>
  );
}
