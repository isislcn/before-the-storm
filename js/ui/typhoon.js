// A satellite-photo style typhoon for Canvas 2D: a bright core around a small dark eye, and cloud bands (streaks and
// soft puffs) gathered into spiral arms with dark sea between them. makeTyphoon() fixes the shapes once (seeded),
// so drawing it every frame does not flicker.

const K = 0.27; // how fast the arms open outward (log spiral: r grows by e^K per radian)

/** n: number of streaks (a few dozen for a small storm on the globe, ~600 for a large picture). */
export function makeTyphoon(seed = 1, n = 80) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const arms = 4, phase = rnd() * 6.28;
  // A point on arm `arm` at radius r (0..1): its angle, so all bands of one arm line up along one spiral.
  const armAngle = (arm, r, jit) => phase + arm * (Math.PI * 2 / arms) + Math.log(r) / K + jit;
  const strands = [], puffs = [];
  for (let i = 0; i < n; i++) {
    const r0 = 0.07 + 0.85 * Math.pow(rnd(), 1.3);
    const core = r0 < 0.3; // near the eye the cloud is a solid ring, not arms
    const a0 = core ? rnd() * 6.28 : armAngle(Math.floor(rnd() * arms), r0, (rnd() - 0.5) * 1.15 * (1 - r0 * 0.3));
    const len = core ? 0.8 + rnd() * 1.6 : 0.3 + rnd() * 1.1;
    strands.push({ r0, a0, len: Math.min(len, Math.log(1.05 / r0) / K), w: 0.005 + rnd() * 0.02, a: (0.75 - 0.55 * r0) * (0.3 + rnd() * 0.7), wob: rnd() * 6 });
  }
  for (let i = 0; i < n / 1.5; i++) {
    const r = 0.12 + 0.8 * Math.pow(rnd(), 1.2), a = armAngle(Math.floor(rnd() * arms), r, (rnd() - 0.5) * 0.9);
    puffs.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: (0.07 + rnd() * 0.09) * (1.1 - r * 0.5), a: (0.34 - 0.26 * r) * (0.4 + rnd() * 0.6) });
  }
  return { strands, puffs };
}

/** Draw at (x, y), radius R, turned by rot; alpha scales the whole storm (use < 1 to keep it translucent). */
export function drawTyphoon(ctx, ty, x, y, R, rot = 0, alpha = 1) {
  if (R < 1 || alpha <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
  // faint veil of high cloud
  let g = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R);
  g.addColorStop(0, 'rgba(214,230,240,.28)'); g.addColorStop(1, 'rgba(214,230,240,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
  // soft cloud puffs along the arms
  for (const p of ty.puffs) {
    const px = p.x * R, py = p.y * R, pr = p.s * R;
    const pg = ctx.createRadialGradient(px, py, 0, px, py, pr);
    pg.addColorStop(0, `rgba(240,246,250,${p.a})`); pg.addColorStop(1, 'rgba(240,246,250,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
  }
  // fine streaks that trace the spiral
  ctx.lineCap = 'round';
  for (const st of ty.strands) {
    ctx.beginPath();
    for (let j = 0; j <= 10; j++) {
      const u = (j / 10) * st.len, r = st.r0 * Math.exp(K * u) * (1 + 0.035 * Math.sin(j * 1.3 + st.wob)) * R, a = st.a0 + u;
      j ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.strokeStyle = `rgba(247,250,252,${st.a})`; ctx.lineWidth = Math.max(0.5, st.w * R); ctx.stroke();
  }
  // bright central dense overcast
  g = ctx.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.42);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(244,249,252,.62)'); g.addColorStop(1, 'rgba(236,244,250,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, 7); ctx.fill();
  // the eye: small, dark sea showing through, with a soft grey wall
  g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.07);
  g.addColorStop(0, 'rgba(16,56,70,.95)'); g.addColorStop(0.6, 'rgba(64,98,112,.65)'); g.addColorStop(1, 'rgba(200,220,230,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.07, 0, 7); ctx.fill();
  ctx.restore();
}
