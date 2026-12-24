"use client";

import { useEffect, useRef } from "react";

// Snow that settles on the bottom edge of the masthead, the way it gathers on a window ledge.
// Flakes land and pile up. The cursor plows it, pushing a heap ahead of itself; a click knocks a
// lump off; a heap tall enough becomes a snowman, and a click knocks him down. One drift right
// of the slogan fills by itself, so the first snowman builds himself. Kept for the session.

const COL = 3; // px per column of the height map
const LIP = 6; // px the snow hangs over the edge, onto the bar below
const SLOPE = 1.1; // steepest step between neighbouring columns before snow slides, px
const KEY = "xmas-snow";

type Flake = { x: number; y: number; vy: number; r: number; a: number; ph: number };
type Bit = { x: number; y: number; vx: number; vy: number; r: number; v: number; off: boolean };
type Man = { x: number; born: number; over: boolean };

// Overshoots a little before settling: the snowman's pop.
const popIn = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

export function SnowLedge() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const header = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!header || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let base = 0; // y of the edge the snow sits on
    let n = 0;
    let maxH = 0; // how deep falling snow gets
    let heapMax = 0;
    let buildAt = 0; // heap height that becomes a snowman
    let r1 = 0; // snowman's lower ball
    let R = 0; // reach of the cursor
    let maxMen = 0;
    let driftX = 0;
    let h = new Float32Array(0); // snow depth above the edge, per column
    let cap = new Float32Array(0); // how deep it may pile there: shallow under the slogan
    let lip = new Float32Array(0); // how far it hangs over the edge
    let free = new Uint8Array(0); // where a snowman may stand: clear of the logo and the trees
    let men: Man[] = [];
    const flakes: Flake[] = [];
    const bits: Bit[] = [];
    const seed = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
    const noise = (x: number) =>
      0.5 + 0.25 * Math.sin(x / 37 + seed[0]) + 0.15 * Math.sin(x / 13 + seed[1]) + 0.1 * Math.sin(x / 5.3 + seed[2]);

    let saved: { h?: number[]; m?: number[] } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    } catch {
      saved = null;
    }

    const resample = (src: ArrayLike<number>, len: number) => {
      const out = new Float32Array(len);
      for (let i = 0; i < len && src.length; i++) {
        const p = (i / Math.max(1, len - 1)) * (src.length - 1);
        const j = Math.floor(p);
        const k = Math.min(src.length - 1, j + 1);
        out[i] = src[j] + (src[k] - src[j]) * (p - j);
      }
      return out;
    };
    const col = (x: number) => Math.max(0, Math.min(n - 1, Math.round(x / COL)));
    const topAt = (x: number) => {
      const p = Math.max(0, Math.min(n - 1, x / COL));
      const j = Math.floor(p);
      const k = Math.min(n - 1, j + 1);
      return base - (h[j] + (h[k] - h[j]) * (p - j));
    };
    // Spreads a volume of snow (column-px) over neighbouring columns, in a triangle.
    const deposit = (x: number, vol: number, w = 3) => {
      const c = col(x);
      const sum = (w + 1) * (w + 1);
      for (let k = -w; k <= w; k++) {
        const i = c + k;
        if (i >= 0 && i < n) h[i] = Math.min(cap[i], h[i] + (vol * (w + 1 - Math.abs(k))) / sum);
      }
    };
    // Powder thrown into the air. It lands back on the bank, except the share that falls off the front.
    const spray = (x: number, y: number, count: number, vol: number, vx: number, up: number, offShare: number) => {
      for (let k = 0; k < count && bits.length < 300; k++) {
        bits.push({
          x: x + (Math.random() - 0.5) * R,
          y: y - Math.random() * 3,
          vx: vx + (Math.random() - 0.5) * 140,
          vy: -up * (0.4 + Math.random() * 0.8),
          r: 0.7 + Math.random() * 1.3,
          v: vol / count,
          off: Math.random() < offShare,
        });
      }
    };

    const feetOf = (m: Man) => topAt(m.x) + 1.5;
    const isOver = (m: Man, x: number, y: number) => {
      const feet = feetOf(m);
      return Math.abs(x - m.x) <= r1 + 3 && y <= feet + 2 && y >= feet - r1 * 3.1 - 3;
    };

    // The cursor is a blade at its own height: snow above it is shoved ahead of the stroke.
    const plow = (x: number, y: number, vx: number) => {
      const blade = Math.max(0, base - y);
      let moved = 0;
      for (let i = col(x - R); i <= col(x + R); i++) {
        if (h[i] > blade) {
          moved += h[i] - blade;
          h[i] = blade;
        }
      }
      if (moved < 0.05) return;
      const speed = Math.min(1, Math.abs(vx) / 1.5); // vx in px per ms
      const lost = moved * 0.25 * speed; // sprays off as powder
      if (Math.abs(vx) < 0.05) {
        deposit(x - R * 1.5, (moved - lost) / 2);
        deposit(x + R * 1.5, (moved - lost) / 2);
      } else {
        deposit(x + Math.sign(vx) * R * 1.6, moved - lost);
      }
      spray(x, base - blade, Math.min(12, 2 + Math.round(moved)), lost, vx * 400, 90 + 140 * speed, 0.3);
    };

    const manVolume = () => (Math.PI * (r1 * r1 + (r1 * 0.68) ** 2)) / COL;
    const crumble = (m: Man) => {
      men = men.filter((o) => o !== m);
      const feet = feetOf(m);
      spray(m.x, feet - r1, 24, manVolume() * 0.6, 0, 230, 0.2);
      spray(m.x, feet - r1 * 2.4, 16, manVolume() * 0.4, 0, 260, 0.2);
    };

    const knock = (x: number, y: number) => {
      const m = men.find((o) => isOver(o, x, y));
      if (m) {
        crumble(m);
        return;
      }
      if (y < topAt(x) - 4 || y > base + LIP) return;
      let moved = 0;
      for (let i = col(x - R * 1.4); i <= col(x + R * 1.4); i++) {
        moved += h[i] * 0.85;
        h[i] *= 0.15;
      }
      if (moved > 0.05) spray(x, topAt(x), Math.min(36, 6 + Math.round(moved)), moved, 0, 260, 0.45);
    };

    // A heap tall enough, where there is room, becomes a snowman; what he doesn't use puffs out.
    const build = (now: number) => {
      if (men.length >= maxMen) return;
      let best = -1;
      for (let i = 0; i < n; i++) if (free[i] && h[i] >= buildAt && (best < 0 || h[i] > h[best])) best = i;
      if (best < 0) return;
      const x = best * COL;
      if (men.some((m) => Math.abs(m.x - x) < 44)) return;
      let excess = 0;
      const w = Math.round(40 / COL);
      for (let i = Math.max(0, best - w); i <= Math.min(n - 1, best + w); i++) {
        const level = maxH * (0.8 + 0.2 * noise(i * COL));
        if (h[i] > level) {
          excess += h[i] - level;
          h[i] = level;
        }
      }
      men.push({ x, born: now, over: false });
      if (excess > manVolume()) spray(x, base - maxH, 14, excess - manVolume(), 0, 160, 0);
    };

    let spawn = 0;
    let frame = 0;
    let clock = 0;
    const step = (now: number, dt: number) => {
      frame++;
      // flakes drift down and settle where they land
      spawn += dt * (W / 1400) * 5;
      for (; spawn > 1; spawn--) {
        flakes.push({ x: Math.random() * W, y: -3, vy: 26 + Math.random() * 26, r: 1 + Math.random() * 1.6, a: 0.7 + Math.random() * 0.3, ph: Math.random() * 6 });
      }
      for (let k = flakes.length - 1; k >= 0; k--) {
        const f = flakes[k];
        f.y += f.vy * dt;
        f.x += Math.sin(now / 900 + f.ph) * 10 * dt;
        if (f.y >= topAt(f.x)) {
          if (h[col(f.x)] < maxH) deposit(f.x, 0.5, 1);
          flakes.splice(k, 1);
        }
      }
      // the rest of the snowfall, plus one drift that fills until a snowman stands on it (~30 s, as the rest settles)
      const drifting = men.length < maxMen && !men.some((m) => Math.abs(m.x - driftX) < 60);
      const driftRate = (buildAt - maxH) ** 2 / SLOPE / 20 / (4 * 2.5066);
      const dc = driftX / COL;
      for (let i = 0; i < n; i++) {
        let g = h[i] < maxH ? (maxH / 50) * (0.5 + noise(i * COL)) : 0;
        if (drifting) g += driftRate * Math.exp(-(((i - dc) / 4) ** 2) / 2);
        h[i] = Math.min(cap[i], h[i] + g * dt);
      }
      // snow steeper than it can hold slides down to its neighbours
      for (let k = 0; k < n - 1; k++) {
        const i = frame & 1 ? k : n - 2 - k;
        const d = h[i] - h[i + 1];
        if (Math.abs(d) > SLOPE) {
          const m = (Math.abs(d) - SLOPE) * 0.25 * Math.sign(d);
          h[i] = Math.min(cap[i], h[i] - m);
          h[i + 1] = Math.min(cap[i + 1], h[i + 1] + m);
        }
      }
      for (let k = bits.length - 1; k >= 0; k--) {
        const b = bits[k];
        b.vy += 560 * dt;
        b.vx *= 1 - 1.5 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const landed = !b.off && b.vy > 0 && b.y >= topAt(b.x);
        if (landed) deposit(b.x, b.v, 1);
        if (landed || b.x < 0 || b.x > W || b.y > base + LIP) bits.splice(k, 1);
      }
      clock += dt;
      if (clock > 0.25) {
        clock = 0;
        build(now);
      }
    };

    const ball = (x: number, y: number, r: number) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.65, "#eef2f7");
      g.addColorStop(1, "#c9d4e1");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    };
    const arm = (x: number, y: number, ang: number, len: number) => {
      const mx = x + Math.cos(ang) * len * 0.62;
      const my = y - Math.sin(ang) * len * 0.62;
      const twig = ang + (Math.cos(ang) > 0 ? 0.7 : -0.7);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y - Math.sin(ang) * len);
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(twig) * len * 0.35, my - Math.sin(twig) * len * 0.35);
      ctx.stroke();
    };
    const drawMan = (m: Man, now: number) => {
      const age = (now - m.born) / 450;
      const s = age >= 1 ? 1 : Math.max(0.01, popIn(Math.max(0, age)));
      const r2 = r1 * 0.68;
      const bodyY = -r1 * 0.95;
      const headY = -r1 * 1.85 - r2 * 0.8;
      const hx = r1 * 0.04;
      const neck = -r1 * 1.82;
      ctx.save();
      ctx.translate(m.x, feetOf(m));
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(70, 90, 120, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, r1 * 0.95, r1 * 0.22, 0, 0, 7);
      ctx.fill();
      // stick arms; he waves the right one while the cursor is on him
      ctx.strokeStyle = "#4a2c17";
      ctx.lineWidth = Math.max(1, r1 * 0.13);
      ctx.lineCap = "round";
      arm(-r1 * 0.7, bodyY - r1 * 0.35, Math.PI * 0.84, r1 * 1.15);
      arm(r1 * 0.7, bodyY - r1 * 0.35, Math.PI * 0.18 + (m.over ? Math.sin(now / 90) * 0.5 : 0), r1 * 1.15);
      ball(0, bodyY, r1);
      ball(hx, headY, r2);
      // a scarf in the masthead's red
      ctx.fillStyle = "#8b0000";
      ctx.beginPath();
      ctx.ellipse(hx, neck, r2 * 1.02, Math.max(1.2, r2 * 0.26), 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#6e0505";
      ctx.beginPath();
      ctx.moveTo(hx + r2 * 0.25, neck);
      ctx.lineTo(hx + r2 * 0.75, neck);
      ctx.lineTo(hx + r2 * 0.68, neck + r1 * 0.62);
      ctx.lineTo(hx + r2 * 0.3, neck + r1 * 0.55);
      ctx.fill();
      // coal eyes and a carrot
      ctx.fillStyle = "#1c110a";
      for (const dx of [-0.3, 0.38]) {
        ctx.beginPath();
        ctx.arc(hx + r2 * dx, headY - r2 * 0.2, Math.max(0.7, r2 * 0.11), 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#e8743b";
      ctx.beginPath();
      ctx.moveTo(hx + r2 * 0.1, headY - r2 * 0.02);
      ctx.lineTo(hx + r2 * 1.05, headY + r2 * 0.12);
      ctx.lineTo(hx + r2 * 0.1, headY + r2 * 0.26);
      ctx.fill();
      ctx.restore();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      // the bank: its drape along the bottom, its surface along the top
      ctx.beginPath();
      ctx.moveTo(0, base + lip[0]);
      for (let i = 1; i < n; i++) ctx.lineTo(i * COL, base + lip[i]);
      // drawn through a short blur, so heaps come out rounded rather than peaked
      const top = (i: number) => {
        let s = 0;
        for (let k = -3; k <= 3; k++) s += h[Math.max(0, Math.min(n - 1, i + k))] * (4 - Math.abs(k));
        return base - s / 16;
      };
      let px = (n - 1) * COL;
      let py = top(n - 1);
      ctx.lineTo(px, py);
      for (let i = n - 2; i >= 0; i--) {
        const x = i * COL;
        const y = top(i);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        px = x;
        py = y;
      }
      ctx.lineTo(0, py);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, base - 6, 0, base + LIP);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.45, "#eef3f8");
      g.addColorStop(1, "#bfcddd");
      ctx.save();
      ctx.shadowColor = "rgba(12, 4, 0, 0.55)";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 1.5;
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
      for (const m of men) drawMan(m, now);
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 7);
        ctx.fill();
      }
      for (const b of bits) {
        ctx.globalAlpha = b.off ? Math.max(0, Math.min(0.95, (base + LIP - b.y) / 8)) : 0.95;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const fit = () => {
      const prevW = W;
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      base = H - LIP;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const big = W >= 1024;
      maxH = big ? 11 : 7;
      heapMax = big ? 34 : 20;
      buildAt = big ? 24 : 15;
      r1 = big ? 8 : 5.5;
      R = big ? 11 : 9;
      maxMen = big ? 4 : 2;
      driftX = W * (big ? 0.74 : 0.8);
      const old = h;
      n = Math.ceil(W / COL) + 1;
      h = old.length
        ? resample(old, n)
        : Array.isArray(saved?.h) && saved.h.length
          ? resample(saved.h, n)
          : Float32Array.from({ length: n }, (_, i) => maxH * (0.2 + 0.15 * noise(i * COL)));
      const half = big ? 220 : W < 640 ? 104 : 120;
      const edge = big ? 170 : 64;
      cap = new Float32Array(n);
      free = new Uint8Array(n);
      lip = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = i * COL;
        const centre = Math.abs(x - W / 2) < half;
        const room = !centre && x > edge && x < W - edge;
        free[i] = room ? 1 : 0;
        cap[i] = centre ? maxH + 5 : room ? heapMax : maxH + 10;
        h[i] = Math.min(cap[i], h[i]);
        lip[i] = 2 + 1.8 * (0.5 + 0.5 * Math.sin(x / 9 + seed[1])) * (0.5 + 0.5 * Math.sin(x / 23 + seed[2]));
      }
      if (prevW) for (const m of men) m.x *= W / prevW;
      else if (Array.isArray(saved?.m)) men = saved.m.slice(0, maxMen).map((f) => ({ x: f * W, born: -1e9, over: false }));
      if (still) {
        for (let i = 0; i < n; i++) h[i] = Math.min(cap[i], maxH * (0.75 + 0.25 * noise(i * COL)));
        draw(performance.now());
      }
    };

    let raf = 0;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      step(now, Math.min(0.05, (now - last) / 1000));
      last = now;
      draw(now);
      if (visible) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !visible || still || !W) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    let prev: { x: number; y: number; t: number } | null = null;
    let cursor = "";
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
    };
    const setCursor = (c: string) => {
      if (c === cursor) return;
      cursor = c;
      header.style.cursor = c;
    };
    const onMove = (e: PointerEvent) => {
      const p = at(e);
      const vx = prev ? (p.x - prev.x) / Math.max(1, p.t - prev.t) : 0;
      prev = p;
      let over = false;
      for (const m of men) {
        m.over = isOver(m, p.x, p.y);
        over ||= m.over;
      }
      const touching = p.y >= topAt(p.x) - 3 && p.y <= base + LIP;
      if (touching && !over) plow(p.x, p.y, vx);
      setCursor(over ? "pointer" : touching ? "grab" : "");
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const p = at(e);
      knock(p.x, p.y);
      wake();
    };
    const onLeave = () => {
      prev = null;
      for (const m of men) m.over = false;
      setCursor("");
    };
    const save = () => {
      try {
        const depth = Array.from(resample(h, 160), (v) => Math.round(v * 10) / 10);
        sessionStorage.setItem(KEY, JSON.stringify({ h: depth, m: men.map((m) => Math.round((m.x / W) * 1e4) / 1e4) }));
      } catch {
        // storage blocked: the snow simply starts fresh on the next visit
      }
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };

    const ro = new ResizeObserver(() => {
      fit();
      wake();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(header);
    if (!still) {
      header.addEventListener("pointermove", onMove);
      header.addEventListener("pointerdown", onDown);
      header.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      header.removeEventListener("pointermove", onMove);
      header.removeEventListener("pointerdown", onDown);
      header.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHide);
      header.style.cursor = "";
      save();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-[2] w-full"
      style={{ height: `calc(100% + ${LIP}px)` }}
    />
  );
}
