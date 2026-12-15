// Cover background: a dark globe turning slowly, glowing money and insurance routes from funders to island regions,
// faint storm swirls, slow rain, and a lightning flash every few seconds that lights up the title.
// Canvas 2D, 30 fps, paused when hidden; reduced motion draws one still frame.
import { makeTyphoon, drawTyphoon } from './typhoon.js';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const D = Math.PI / 180;

// [lon, lat]
const FUNDERS = [[-77, 39], [4, 51], [116, 40], [77, 28], [46, 24], [149, -35], [-74, 41]];
const ISLANDS = [[-61, 15], [-77, 18], [178, -18], [179, -8], [173, 1], [73, 3], [57, -20], [55, -4.6]];
const ROUTES = [[0, 0], [1, 2], [2, 2], [3, 5], [4, 6], [5, 3], [6, 1], [1, 7], [2, 4], [6, 5], [0, 1], [3, 7], [5, 2]];
const STORMS = [[-62, 16, 1.4], [172, -15, 1.5], [140, 14, 1.2], [178, -22, 0.9], [56, -18, 0.8]]; // lon, lat, size: Caribbean, Pacific ×2, Fiji, Madagascar

/** title(): returns the title element to light up (it is re-rendered, so it is looked up each flash). */
export function createCoverBg(canvas, title) {
  const ctx = canvas.getContext('2d');
  const isLand = window.HexWorld && window.HexWorld.isLand;
  // Land dots on a grid of `deg` degrees. Big screens (a 65" TV) get a finer grid and larger dots, so the continents stay solid.
  const grids = {};
  function landDots(deg) {
    if (grids[deg]) return grids[deg];
    const out = grids[deg] = [];
    if (isLand) for (let lat = -56; lat <= 76; lat += deg) {
      const step = deg / Math.max(0.25, Math.cos(lat * D));
      for (let lon = -180; lon < 180; lon += step) if (isLand(lon, lat)) out.push([lon, lat]);
    }
    return out;
  }
  const storms = STORMS.map((_, k) => makeTyphoon(k + 3, 70)); // satellite-style typhoons
  const drops = Array.from({ length: 140 }, () => [Math.random(), Math.random(), 0.4 + Math.random() * 0.6]);
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, t = 0, running = false, flash = 0, nextFlash = 2.5, bolt = null;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // Orthographic projection with a slight tilt; returns [x, y, depth] (depth > 0 is the visible side).
  function proj(lon, lat, rot, cx, cy, r, alt = 1) {
    const l = (lon - rot) * D, p = lat * D, tilt = 18 * D;
    const x = Math.cos(p) * Math.sin(l), y0 = Math.sin(p), z0 = Math.cos(p) * Math.cos(l);
    const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
    return [cx + x * r * alt, cy - y * r * alt, z];
  }
  // Point along the great circle a→b at u, lifted into an arc.
  function along(a, b, u) {
    const v = ([lo, la]) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)];
    const A = v(a), B = v(b), dot = Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]), w = Math.acos(dot) || 1e-6;
    const s1 = Math.sin((1 - u) * w) / Math.sin(w), s2 = Math.sin(u * w) / Math.sin(w);
    const P = [A[0] * s1 + B[0] * s2, A[1] * s1 + B[1] * s2, A[2] * s1 + B[2] * s2];
    return [Math.atan2(P[1], P[0]) / D, Math.asin(Math.max(-1, Math.min(1, P[2]))) / D, 1 + 0.22 * Math.sin(Math.PI * u) * Math.min(1, w)];
  }
  function makeBolt() {
    const x0 = W * (0.25 + Math.random() * 0.5), pts = [[x0, -10]];
    let x = x0, y = -10;
    while (y < H * (0.35 + Math.random() * 0.15)) { y += 18 + Math.random() * 26; x += (Math.random() - 0.5) * 46; pts.push([x, y]); }
    return pts;
  }

  function draw(dt) {
    t += dt;
    const cx = W / 2, cy = H * 0.56, r = Math.min(W, H) * 0.44, rot = 150 + t * 3.2; // ~3° a second
    const k = Math.max(1, r / 400), dots = landDots(k > 1.6 ? 1.4 : 2.1), ds = 2.3 * Math.min(k, 1.6), kl = Math.sqrt(k); // scale marks with the globe (base: a 900 px tall window)
    ctx.clearRect(0, 0, W, H);
    // atmosphere and the dark sphere
    let g = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
    g.addColorStop(0, 'rgba(94,234,212,0.16)'); g.addColorStop(1, 'rgba(94,234,212,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, 7); ctx.fill();
    g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#0d2a44'); g.addColorStop(1, '#030a15');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.35)'; ctx.lineWidth = 1.2 * k; ctx.stroke();
    // land as glowing dots
    for (const [lo, la] of dots) {
      const [x, y, z] = proj(lo, la, rot, cx, cy, r);
      if (z <= 0) continue;
      ctx.fillStyle = `rgba(110,231,220,${0.18 + 0.7 * z})`;
      ctx.fillRect(x - ds / 2, y - ds / 2, ds, ds);
    }
    // storm swirls over the oceans
    STORMS.forEach(([lo0, la0, sz], i) => { // each typhoon drifts slowly west and back, spinning
      const lo = lo0 - 8 * Math.sin(t * 0.05 + i), la = la0 + 2 * Math.cos(t * 0.04 + i);
      const [x, y, z] = proj(lo, la, rot, cx, cy, r);
      if (z <= 0.1) return;
      drawTyphoon(ctx, storms[i], x, y, 26 * sz * z * kl, -t * 0.9, 0.8 * z);
    });
    // routes: faint arc + a bright pulse travelling from funder to island
    ROUTES.forEach(([fi, ii], k) => {
      const a = FUNDERS[fi], b = ISLANDS[ii], col = k % 3 === 0 ? '251,191,36' : '94,234,212';
      ctx.beginPath(); let pen = false;
      for (let s = 0; s <= 40; s++) {
        const [lo, la, alt] = along(a, b, s / 40), [x, y, z] = proj(lo, la, rot, cx, cy, r, alt);
        if (z > -0.05) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false;
      }
      ctx.strokeStyle = `rgba(${col},0.42)`; ctx.lineWidth = 1.3 * kl; ctx.stroke();
      const u = ((t * 0.12 + k * 0.137) % 1);
      for (let s = 0; s < 8; s++) {
        const uu = u - s * 0.012; if (uu < 0) break;
        const [lo, la, alt] = along(a, b, uu), [x, y, z] = proj(lo, la, rot, cx, cy, r, alt);
        if (z <= 0) continue;
        ctx.fillStyle = `rgba(${col},${(1 - s / 8) * 0.95})`; ctx.beginPath(); ctx.arc(x, y, (2.4 - s * 0.2) * kl, 0, 7); ctx.fill();
      }
    });
    // island regions pulse
    ISLANDS.forEach(([lo, la], k) => {
      const [x, y, z] = proj(lo, la, rot, cx, cy, r);
      if (z <= 0) return;
      const ph = (t * 0.6 + k * 0.3) % 1;
      ctx.strokeStyle = `rgba(251,113,133,${(1 - ph) * 0.8 * z})`; ctx.lineWidth = 1.2 * kl;
      ctx.beginPath(); ctx.arc(x, y, (3 + ph * 14) * kl, 0, 7); ctx.stroke();
      ctx.fillStyle = `rgba(251,113,133,${0.9 * z})`; ctx.beginPath(); ctx.arc(x, y, 2.4 * kl, 0, 7); ctx.fill();
    });
    if (reduce.matches) return;
    // slow rain
    ctx.strokeStyle = 'rgba(180,220,235,0.16)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of drops) {
      d[1] += dt * 0.22 * d[2]; d[0] -= dt * 0.03 * d[2];
      if (d[1] > 1.05) { d[1] = -0.05; d[0] = Math.random() * 1.1; }
      const x = d[0] * W, y = d[1] * H, len = 16 + 18 * d[2];
      ctx.moveTo(x, y); ctx.lineTo(x - len * 0.18, y + len);
    }
    ctx.stroke();
    // lightning every ~4.5 s: a bolt, a sky flash, and the title lights up
    nextFlash -= dt;
    if (nextFlash <= 0) { flash = 1; bolt = makeBolt(); nextFlash = 4 + Math.random() * 1.2; const el = title && title(); if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }
    if (flash > 0) {
      const f = flash > 0.75 ? 1 : flash > 0.55 ? 0.3 : flash > 0.4 ? 0.8 : flash; // double flicker, then fade
      ctx.fillStyle = `rgba(200,225,255,${0.16 * f})`; ctx.fillRect(0, 0, W, H);
      if (bolt) {
        ctx.strokeStyle = `rgba(235,245,255,${0.9 * f})`; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(160,200,255,0.9)'; ctx.shadowBlur = 18;
        ctx.beginPath(); bolt.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.shadowBlur = 0;
      }
      flash -= dt * 1.4;
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.033); last = now;
    draw(dt);
  }
  function start() {
    if (running) return; running = true; size();
    if (reduce.matches) { draw(0); return; }
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); raf = 0; }
  addEventListener('resize', () => { if (running) { size(); if (reduce.matches) draw(0); } });
  document.addEventListener('visibilitychange', () => { if (!running) return; if (document.hidden) cancelAnimationFrame(raf); else if (!reduce.matches) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  return { start, stop };
}
