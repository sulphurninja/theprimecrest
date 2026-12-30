"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { NEW_YEAR, YearRoll, newYearMidnight, seasonEndLocal } from "@/components/site/NewYear";

/** Fired once, by the countdown, when the visitor's clock passes midnight on the page. */
const CELEBRATE = "primecrest:new-year";
const GOLDS = ["#f3dfae", "#e0c48a", "#c9a86a", "#ede7c7", "#fff4d6", "#e8c98f"];

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Season gate (the visitor's local date) ---------- */

function everyMinute(cb: () => void) {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
}
const inSeason = () => Date.now() < seasonEndLocal();

/** Renders its children until the end of 7 January in the visitor's time zone. */
export function NewYearOnly({ children }: { children: ReactNode }) {
  const on = useSyncExternalStore(everyMinute, inSeason, () => true);
  return on ? <>{children}</> : null;
}

/* ---------- Countdown ---------- */

function everySecond(cb: () => void) {
  const id = window.setInterval(cb, 1000);
  return () => window.clearInterval(id);
}
const nowSeconds = () => Math.floor(Date.now() / 1000);
const noSeconds = () => null;
const pad = (n: number) => String(n).padStart(2, "0");
const UNITS = ["Hrs", "Min", "Sec"];

/** Hours, minutes and seconds as two-digit strings (hours run to three digits more than four days out). */
const split = (left: number) => [pad(Math.floor(left / 3600)), pad(Math.floor(left / 60) % 60), pad(left % 60)];

/**
 * One flip-clock tile. A new digit remounts the inner span, which rolls up into place with the old digit
 * (data-prev) leaving over the top, like the 6 rolling over to the 7 in the corner.
 */
function Tile({ d, prev }: { d?: string; prev?: string }) {
  return (
    <span className="ny-tile">
      {d !== undefined && (
        <span key={d} data-prev={prev && prev !== d ? prev : ""}>
          {d}
        </span>
      )}
    </span>
  );
}

/**
 * A flip clock counting down to the visitor's midnight; at midnight the tiles turn to 2027 under "Happy New Year".
 * The server has no visitor clock, so it renders empty tiles and the digits roll in after hydration.
 * Only the instance marked `announce` fires the celebration (the header renders two: mobile, desktop).
 */
export function Countdown({ compact = false, announce = false }: { compact?: boolean; announce?: boolean }) {
  const now = useSyncExternalStore(everySecond, nowSeconds, noSeconds);
  const left = now === null ? null : Math.max(0, Math.floor(newYearMidnight() / 1000) - now);
  const sawCountdown = useRef(false);
  // The first digits roll up from blank tiles; after that each tile rolls over from the second before.
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (left === null || settled) return;
    const id = window.setTimeout(() => setSettled(true), 700);
    return () => window.clearTimeout(id);
  }, [left, settled]);

  useEffect(() => {
    if (!announce || left === null) return;
    if (left > 0) sawCountdown.current = true;
    else if (sawCountdown.current) {
      sawCountdown.current = false;
      window.dispatchEvent(new Event(CELEBRATE));
      confettiShower();
    }
  }, [announce, left]);

  const done = left === 0;
  const parts = left === null ? null : split(left);
  const before = left === null || !settled ? null : split(left + 1);
  const spoken = done
    ? `Happy New Year ${NEW_YEAR}`
    : parts
      ? `${Number(parts[0])} hours, ${Number(parts[1])} minutes and ${Number(parts[2])} seconds to ${NEW_YEAR}`
      : `Countdown to ${NEW_YEAR}`;

  const clock = (
    <span className={compact ? "ny-clock ny-clock-sm" : "ny-clock"} aria-hidden>
      {done ? (
        <span className="ny-pair">
          {String(NEW_YEAR)
            .split("")
            .map((d, i) => (
              <Tile key={i} d={d} />
            ))}
        </span>
      ) : (
        [0, 1, 2].map((u) => (
          <Fragment key={u}>
            {u > 0 && <span className="ny-colon" />}
            <span className="ny-unit">
              <span className="ny-pair">
                {(parts?.[u] ?? "00").split("").map((d, j) => (
                  <Tile key={j} d={parts ? d : undefined} prev={before?.[u][j]} />
                ))}
              </span>
              {!compact && <span className="ny-unit-label">{UNITS[u]}</span>}
            </span>
          </Fragment>
        ))
      )}
    </span>
  );

  if (compact) {
    return (
      <p role="timer" className="mt-1 flex items-center gap-1.5 leading-none">
        <span className="sr-only">{spoken}</span>
        {done && (
          <span className="ny-clock-to" aria-hidden>
            Happy New Year
          </span>
        )}
        {clock}
        {!done && (
          <span className="ny-clock-to" aria-hidden>
            to {NEW_YEAR}
          </span>
        )}
      </p>
    );
  }

  return (
    <div role="timer" className="ny-countdown">
      <span className="sr-only">{spoken}</span>
      <p className="ny-countdown-label" aria-hidden>
        {done ? "Happy New Year" : `Countdown to ${NEW_YEAR}`}
      </p>
      {clock}
    </div>
  );
}

/* ---------- Header fireworks ---------- */

type Spark = { dx: number; dy: number; k: number; color: string };
type Burst = {
  x: number;
  y: number;
  t0: number;
  R: number;
  grow: number; // seconds to full size
  life: number; // seconds until gone
  droop: number; // px/s², the fall of the embers
  trail: number; // seconds of tail behind each ember
  width: number;
  crackle: boolean;
  flash: string; // "r, g, b" of the flash when the shell breaks
  sparks: Spark[];
};
type Rocket = { x: number; y0: number; y1: number; t0: number; dur: number };

const easeOut = (p: number) => 1 - Math.pow(1 - Math.min(Math.max(p, 0), 1), 3);
const between = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/* Shell colours: a bright core, a mid tone and a pale tip for each hue, so every burst reads as one colour. */
const HUES = [
  ["#ff4f4f", "#ff8577", "#ffc4b8"], // red
  ["#3dfa86", "#8effb4", "#d0ffe0"], // green
  ["#4fa8ff", "#8fc8ff", "#d2e8ff"], // blue
  ["#b47dff", "#d2a9ff", "#eedfff"], // violet
  ["#ff63c3", "#ff9cd9", "#ffd2ee"], // pink
  ["#36e4dc", "#88f3ee", "#cbfcf8"], // cyan
  ["#ff9a2e", "#ffc070", "#ffe2b8"], // orange
];
const RAINBOW = ["#ff4f4f", "#ffd23f", "#3dfa86", "#4fa8ff", "#b47dff", "#ff63c3", "#36e4dc"];
const WILLOW_GOLD = ["#e0c48a", "#c9a86a", "#f3dfae"];

/** Mostly single colours, some rainbow shells, some of the gold. */
function pickPalette(): string[] {
  const r = Math.random();
  return r < 0.18 ? RAINBOW : r < 0.3 ? GOLDS : pick(HUES);
}

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

function makeBurst(x: number, y: number, t0: number, H: number, small: boolean): Burst {
  const roll = Math.random();
  // willow: gold weeping tails; double: an inner sphere in one colour inside an outer one in another
  const kind = roll < 0.4 ? "peony" : roll < 0.6 ? "double" : roll < 0.8 ? "ring" : "willow";
  const palette = kind === "willow" ? WILLOW_GOLD : pickPalette();
  let inner = pick(HUES);
  while (inner === palette) inner = pick(HUES);
  const count = Math.round((kind === "ring" ? 36 : kind === "willow" ? 40 : kind === "double" ? 64 : 56) * (small ? 0.6 : 1));
  const R = H * (kind === "willow" ? 0.52 : 0.46) * between(0.85, 1.1);
  const tilt = Math.random() * Math.PI;
  const sparks: Spark[] = [];
  for (let i = 0; i < count; i++) {
    let dx: number;
    let dy: number;
    if (kind === "ring") {
      // A flat ring seen at an angle: an ellipse, turned.
      const a = (i / count) * Math.PI * 2;
      const ex = Math.cos(a);
      const ey = Math.sin(a) * 0.55;
      dx = ex * Math.cos(tilt) - ey * Math.sin(tilt);
      dy = ex * Math.sin(tilt) + ey * Math.cos(tilt);
    } else {
      // A sphere of embers seen from the front: denser at the rim, like a real shell.
      const z = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      dx = r * Math.cos(a);
      dy = r * Math.sin(a);
    }
    const core = kind === "double" && i % 2 === 0;
    sparks.push({ dx, dy, k: core ? between(0.48, 0.56) : between(0.9, 1), color: pick(core ? inner : palette) });
  }
  return {
    x,
    y,
    t0,
    R,
    grow: kind === "willow" ? 1.1 : 0.85,
    life: kind === "willow" ? 2.4 : 1.55,
    droop: R * (kind === "willow" ? 0.9 : 0.5),
    trail: kind === "willow" ? 0.3 : 0.1,
    width: small ? 1.3 : 1.9,
    crackle: kind === "peony" && Math.random() < 0.45,
    flash: palette === RAINBOW ? "255, 240, 220" : rgb(palette[palette.length - 1]),
    sparks,
  };
}

/**
 * Multicoloured fireworks on a canvas that fills its parent: single-colour shells in red, green, blue, violet, pink,
 * cyan and orange, rainbow shells, two-colour doubles and gold willows.
 *
 * - "header": behind the masthead, a salvo on load and then a shell every third to two-thirds of a second, often in
 *   pairs or threes (up to nine at once on desktop, five on phones), clear of the logo, the year and the countdown;
 *   calm once the reader has scrolled down a screen.
 * - "card": behind the New Year greeting in the welcome popup, clear of the year in the middle. `salvoAt` (ms after
 *   mount) fires four at once, timed to the year landing on 2027.
 *
 * A click on the parent (not on a link or button) sends one up to that spot. Idle between shells,
 * paused when off screen or the tab is hidden, and absent with reduced motion.
 */
export function Fireworks({ variant = "header", salvoAt }: { variant?: "header" | "card"; salvoAt?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx || reducedMotion()) return;

    const card = variant === "card";
    let W = 0;
    let H = 0;
    let small = false;
    let raf = 0;
    let timer = 0;
    let salvo = 0;
    let onScreen = true;
    let nextAt = performance.now() + (card ? 300 : 700); // the first shell goes up soon after load
    const bursts: Burst[] = [];
    const rockets: Rocket[] = [];

    const size = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      small = W < (card ? 480 : 1024);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Header: clear of the centred logo (and, on desktop, the year at the left and the countdown at the right).
    // Card: clear of the year in the middle.
    const spot = () => {
      if (card) {
        const half = Math.min(W * 0.33, 190);
        const lanes = [
          [14, W / 2 - half],
          [W / 2 + half, W - 14],
        ].filter(([a, b]) => b - a > 24);
        const [a, b] = lanes.length ? pick(lanes) : [14, W - 14];
        return { x: between(a, b), y: H * between(0.2, 0.55) };
      }
      const half = small ? 104 : 240;
      const right = small ? W - 8 : W - 330; // desktop: clear of the flip-clock countdown
      const left = small ? 24 : 190; // desktop: clear of the rolling year in the left corner
      const lanes = [
        [left, W / 2 - half],
        [W / 2 + half, right],
      ].filter(([a, b]) => b - a > 30);
      const [a, b] = lanes.length ? pick(lanes) : [left, W - left];
      return { x: between(a, b), y: H * between(small ? 0.32 : 0.26, small ? 0.5 : 0.52) };
    };

    const launch = (x: number, y: number, now: number) => {
      rockets.push({ x, y0: H + 4, y1: y, t0: now, dur: between(0.55, 0.8) * 1000 });
      wake();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        const p = (now - r.t0) / r.dur;
        if (p >= 1) {
          rockets.splice(i, 1);
          bursts.push(makeBurst(r.x, r.y1, now, card ? H * 0.5 : H, small));
          continue;
        }
        const y = r.y0 + (r.y1 - r.y0) * easeOut(p);
        const tail = r.y0 + (r.y1 - r.y0) * easeOut(p - 0.14);
        const g = ctx.createLinearGradient(r.x, tail, r.x, y);
        g.addColorStop(0, "rgba(243, 223, 174, 0)");
        g.addColorStop(1, "rgba(255, 244, 214, 0.9)");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = small ? 1.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(r.x, tail);
        ctx.lineTo(r.x, y);
        ctx.stroke();
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        const age = (now - b.t0) / 1000;
        if (age > b.life) {
          bursts.splice(i, 1);
          continue;
        }
        if (age < 0.2) {
          // the flash of the shell breaking
          const f = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.R * 0.8);
          f.addColorStop(0, `rgba(${b.flash}, ${0.34 * (1 - age / 0.2)})`);
          f.addColorStop(1, `rgba(${b.flash}, 0)`);
          ctx.globalAlpha = 1;
          ctx.fillStyle = f;
          ctx.fillRect(b.x - b.R, b.y - b.R, b.R * 2, b.R * 2);
        }
        const fade = Math.pow(1 - age / b.life, 1.6);
        ctx.lineWidth = b.width;
        for (const s of b.sparks) {
          let alpha = fade;
          if (b.crackle && age > b.life * 0.55 && Math.random() < 0.5) alpha *= 0.15;
          // Tail in three steps, fading towards its end.
          for (let j = 0; j < 3; j++) {
            const a1 = Math.max(0, age - (b.trail * j) / 3);
            const a0 = Math.max(0, age - (b.trail * (j + 1)) / 3);
            const e0 = easeOut(a0 / b.grow) * b.R * s.k;
            const e1 = easeOut(a1 / b.grow) * b.R * s.k;
            ctx.globalAlpha = alpha * (1 - j / 3);
            ctx.strokeStyle = s.color;
            ctx.beginPath();
            ctx.moveTo(b.x + s.dx * e0, b.y + s.dy * e0 + b.droop * a0 * a0);
            ctx.lineTo(b.x + s.dx * e1, b.y + s.dy * e1 + b.droop * a1 * a1);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const busy = () => bursts.length + rockets.length;
    // How many shells may be in the air at once.
    const cap = () => (card || small ? 5 : 9);
    // The sticky mobile masthead stays calm while reading.
    const readingOn = () => !card && window.scrollY > window.innerHeight;

    const frame = (now: number) => {
      raf = 0;
      if (now >= nextAt) {
        if (busy() < cap() && !readingOn()) {
          const s = spot();
          launch(s.x, s.y, now);
          // Often a second shell follows close behind, and now and then a third.
          const followers = Math.random() < 0.7 ? (Math.random() < 0.4 ? 2 : 1) : 0;
          for (let f = 1; f <= followers; f++) {
            window.setTimeout(() => {
              if (busy() < cap() && onScreen) {
                const t = spot();
                launch(t.x, t.y, performance.now());
              }
            }, f * between(250, 450));
          }
        }
        nextAt = now + (card ? between(500, 1000) : small ? between(700, 1400) : between(280, 650));
      }
      draw(now);
      if (busy()) raf = requestAnimationFrame(frame);
      else schedule();
    };

    function schedule() {
      window.clearTimeout(timer);
      if (!onScreen || document.hidden) return;
      timer = window.setTimeout(() => wake(), Math.max(0, nextAt - performance.now()));
    }

    function wake() {
      if (raf || !onScreen || document.hidden) return;
      window.clearTimeout(timer);
      raf = requestAnimationFrame(frame);
    }

    const sleep = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(timer);
    };

    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest("a, button, input, [role='button']") || busy() >= 9) return;
      const rect = host.getBoundingClientRect();
      const y = Math.min(Math.max(e.clientY - rect.top, H * 0.15), H * 0.8);
      launch(e.clientX - rect.left, y, performance.now());
    };

    const fireSalvo = (count: number, gap: number) => {
      for (let i = 0; i < count; i++) {
        window.setTimeout(() => {
          const s = spot();
          launch(s.x, s.y, performance.now());
        }, i * gap);
      }
    };
    // A big salvo across the masthead at midnight.
    const onCelebrate = () => fireSalvo(12, 260);
    // The card fires when the year lands; the masthead opens with a salvo of its own.
    salvo = window.setTimeout(() => fireSalvo(card ? 4 : 6, card ? 140 : 180), salvoAt ?? (card ? 1450 : 400));

    const onVisibility = () => (document.hidden ? sleep() : schedule());

    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) {
        if (busy()) wake();
        else schedule();
      } else sleep();
    });
    io.observe(host);
    host.addEventListener("pointerdown", onPointer);
    if (!card) window.addEventListener(CELEBRATE, onCelebrate);
    document.addEventListener("visibilitychange", onVisibility);
    schedule();

    return () => {
      sleep();
      window.clearTimeout(salvo);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointerdown", onPointer);
      window.removeEventListener(CELEBRATE, onCelebrate);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant, salvoAt]);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 z-0 h-full w-full" aria-hidden />;
}

/* ---------- New Year greeting (top of the welcome popup) ---------- */

/**
 * The New Year popup: the year rolling over from 2026 to 2027, "Happy New Year" beneath it, and fireworks around it. The
 * salvo is timed to the moment the 7 lands (see YearRoll).
 */
export function NewYearGreeting() {
  return (
    <div className="relative overflow-hidden bg-brand px-6 pb-12 pt-10 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_45%,rgba(201,168,106,0.16),transparent_70%)]" aria-hidden />
      <Fireworks variant="card" salvoAt={1450} />
      <div className="relative z-[1]">
        <YearRoll className="text-[clamp(3.4rem,17vw,5.5rem)]" />
        <p className="mt-5 text-[0.84rem] font-semibold uppercase tracking-[0.34em] text-[#f3e6c4]">Happy New Year</p>
        <p className="mt-2.5 font-display text-[1.05rem] italic text-gold-soft">From PrimeCrest to everyone</p>
      </div>
    </div>
  );
}

/* ---------- Midnight confetti, over the whole page, once ---------- */

function confettiShower() {
  if (reducedMotion()) return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;z-index:70;pointer-events:none;width:100%;height:100%";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pieces = Array.from({ length: W < 640 ? 90 : 160 }, () => ({
    x: Math.random() * W,
    y: -Math.random() * H * 0.6 - 12,
    vx: between(-24, 24),
    vy: between(70, 150),
    rot: Math.random() * Math.PI,
    spin: between(-3, 3),
    flip: Math.random() * Math.PI * 2,
    w: between(5, 9),
    h: between(2.5, 4.5),
    color: pick(GOLDS),
  }));
  const start = performance.now();
  const TOTAL = 6500;
  let last = start;

  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = t > TOTAL - 1200 ? Math.max(0, (TOTAL - t) / 1200) : 1;
    for (const p of pieces) {
      p.flip += dt * 6;
      p.rot += p.spin * dt;
      p.x += (p.vx + Math.sin(p.flip) * 18) * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip)); // the paper turning over as it falls
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t < TOTAL) requestAnimationFrame(step);
    else canvas.remove();
  };
  requestAnimationFrame(step);
}
