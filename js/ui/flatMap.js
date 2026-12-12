// Role picker map: a flat dotted world that fits the panel. Hovering or focusing a role card lights up where that player sits.
// Small typhoons spin near the island regions (one close to Madagascar). Canvas 2D, ~30 fps only while visible.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const CL = 55; // centre longitude, as in the 3D map: Caribbean on the left, Pacific on the right
const N = 64, S = -44, STEP = 6; // latitudes shown (cropped so the flat map isn't squashed); dot spacing in px
// Where each player group sits: [lon, lat] points.
export const PLACES = {
  pac: [[178, -18], [179, -8], [173, 1.5]],
  car: [[-77, 18], [-61.4, 15.4], [-59.5, 13.1]],
  ind: [[73, 3], [55.5, -4.6], [43.3, -11.7], [-23.6, 15.1]],
  sth: [[105, 35], [78, 22], [50, 25]],
  nth: [[10, 50], [-8, 39.5], [134, -25]],
  mdb: [[-77, 39], [121, 14.6], [-4, 5.3]],
  risk: [[8.5, 47.4], [-0.1, 51.5], [-64.8, 32.3]],
  un: [[-74, 40.7]]
};
const STORMS = [[56, -17, 1], [168, -12, 1.2], [-58, 17, 1.1]];

export function createFlatMap(canvas, roles) {
  const ctx = canvas.getContext('2d'), isLand = window.HexWorld && window.HexWorld.isLand;
  let land = [];
  let W = 0, H = 0, raf = 0, last = 0, t = 0, on = null, running = false;
  const xy = (lo, la) => { const s = ((lo - CL + 540) % 360) - 180; return [(s + 180) / 360 * W, (N - la) / (N - S) * H]; };

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    land = []; // dots on an even pixel grid, so the map looks the same at any panel size
    if (isLand) for (let y = STEP / 2; y < H; y += STEP) for (let x = STEP / 2; x < W; x += STEP) {
      const la = N - y / H * (N - S), lo = ((x / W * 360 - 180 + CL + 540) % 360) - 180;
      if (isLand(lo, la)) land.push([x, y]);
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(110,231,220,0.3)';
    for (const [x, y] of land) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
    for (const [lo, la, s] of STORMS) {
      const [x, y] = xy(lo, la);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-t * 1.4); ctx.strokeStyle = 'rgba(230,246,244,0.5)'; ctx.lineWidth = 1.3;
      for (let a = 0; a < 3; a++) { ctx.beginPath(); for (let k = 0; k <= 14; k++) { const u = k / 14, r = (1.5 + u * 9) * s, g = a * 2.09 + u * 3.4; k ? ctx.lineTo(Math.cos(g) * r, Math.sin(g) * r) : ctx.moveTo(Math.cos(g) * r, Math.sin(g) * r); } ctx.stroke(); }
      ctx.restore();
    }
    roles.forEach(r => {
      const hot = on === r.id, pts = PLACES[r.id] || [];
      pts.forEach(([lo, la]) => {
        const [x, y] = xy(lo, la);
        if (hot) {
          const ph = (t * 0.9) % 1;
          ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y, 5 + ph * 18, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 22); g.addColorStop(0, r.color + 'aa'); g.addColorStop(1, r.color + '00');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = on && !hot ? 0.35 : 1;
        ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(x, y, hot ? 5 : 3.2, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
      });
      if (hot && pts.length) { // name next to the first point
        const [x, y] = xy(pts[0][0], pts[0][1]), right = x < W - 170;
        ctx.font = '600 13px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(r.name).width, bx = right ? x + 12 : x - 12 - tw - 12;
        ctx.fillStyle = 'rgba(6,16,32,0.85)'; ctx.fillRect(bx, y - 11, tw + 12, 22);
        ctx.fillStyle = r.color; ctx.fillText(r.name, bx + 6, y);
      }
    });
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;
    t += Math.min(0.1, (now - last) / 1000 || 0.033); last = now; draw();
  }
  return {
    start() { if (running) return; running = true; size(); draw(); if (!reduce.matches) { last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); raf = 0; },
    resize() { if (running) { size(); draw(); } },
    /** Light up one role's places (null = none). */
    highlight(id) { on = id; if (running) draw(); }
  };
}
