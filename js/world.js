// Wrapper over the global HexWorld engine. The engine's own loop stays paused:
// a clip plays its disaster for CLIP_SECONDS, flies back to the flat map, then the camera holds still.
// On the flat map only a small typhoon spins over the ocean (30 fps). Reduced motion: no animation at all.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => reduce.matches;
const CLIP_SECONDS = 6, IDLE_MS = 1000 / 30;

export function createWorld(canvas, { onStatus, overview, onSpots, onHomes }) {
  const w = window.HexWorld.create(canvas, { style: 'glass', clip: 'tour', maxDpr: 1.5, paused: true, miniStorm: true });
  let current = 'overview', seg = null, t0 = 0, t1 = 0, t = 1, elapsed = 0, last = 0, raf = 0, onDone = null, lastKey = '';
  let idle = 0, idleLast = 0, onMap = true, loopSec = 0; // loop: replay the clip's last loopSec seconds until something else is shown

  function status() {
    if (!seg) { if (lastKey !== 'overview') { lastKey = 'overview'; onStatus(overview); } return; }
    const c = seg.clip, u = Math.max(0, (t - seg.t0) / (seg.t1 - seg.t0));
    let st = c.status[0];
    c.status.forEach(p => { if (u >= p[0]) st = p; });
    const key = c.id + '|' + st[1];
    if (key !== lastKey) { lastKey = key; onStatus({ id: c.id, label: c.label, where: c.where, status: st[1], term: st[2] }); }
  }
  const anim = () => performance.now() / 1000;
  function draw() { w.renderAt(t, anim()); status(); if (onSpots) onSpots(w.spots()); if (onHomes && w.homes) onHomes(w.homes()); }

  // Idle loop: camera fixed, only the mini typhoon (and beam glow) moves.
  function idleFrame(now) {
    idle = requestAnimationFrame(idleFrame);
    if (now - idleLast < IDLE_MS) return;
    idleLast = now; w.renderAt(t, anim());
  }
  function stopIdle() { cancelAnimationFrame(idle); idle = 0; }
  function startIdle() { stopIdle(); if (onMap && !reduce.matches && !document.hidden) idle = requestAnimationFrame(idleFrame); }

  function finish() {
    if (loopSec && seg && !reduce.matches && !document.hidden) { t0 = Math.max(seg.t0, seg.t1 - loopSec); t = t0; elapsed = 0; last = performance.now(); raf = requestAnimationFrame(frame); return; }
    cancelAnimationFrame(raf); raf = 0; t = t1; draw(); startIdle();
    const f = onDone; onDone = null; if (f) f();
  }
  function frame(now) {
    elapsed += Math.min(now - last, 100) / 1000; last = now;
    t = t0 + elapsed;
    if (t >= t1) { finish(); return; }
    draw(); raf = requestAnimationFrame(frame);
  }
  function start() {
    cancelAnimationFrame(raf); raf = 0; stopIdle();
    if (!seg || reduce.matches) { finish(); return; }
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  /** seconds: how much of the clip to play; hold: stay on the clip's last frame instead of flying back. */
  function load(id, { seconds = CLIP_SECONDS, hold = false, loop = 0 } = {}) {
    loopSec = loop;
    current = id && id !== 'tour' ? id : 'overview';
    lastKey = '';
    if (current === 'overview') { w.setClip('tour'); seg = null; t0 = t1 = t = 1; elapsed = 0; onMap = true; return; }
    w.setClip(current);
    const tl = w.timeline();
    seg = tl.segs.filter(s => s.type === 'clip').pop();
    t0 = Math.max(0, seg.t1 - seconds);
    t1 = reduce.matches || hold ? seg.t1 - 0.05 : tl.len - 0.05;
    onMap = !(reduce.matches || hold);
    t = t0; elapsed = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; stopIdle(); }
    else if (onDone || (seg && t < t1)) { last = performance.now(); raf = requestAnimationFrame(frame); }
    else startIdle();
  });
  window.addEventListener('resize', () => { if (!raf) draw(); });
  reduce.addEventListener('change', () => { if (reduce.matches) stopIdle(); else if (!raf) startIdle(); });
  load('overview'); draw(); startIdle();

  return {
    /** Play a clip once, then hold. done() fires when it ends. */
    play(id, done, opts) { load(id, opts); onDone = done || null; start(); },
    /** Show the end of a clip (or the world view) without animating the camera. */
    show(id) { load(id); onDone = null; finish(); },
    current: () => current,
    /** Stop the camera and the clip on the frame now on screen (a clip that is not playing jumps to its last frame). */
    freeze(id) {
      if (!raf && id && current !== id) { load(id, { hold: true }); t = t1; }
      cancelAnimationFrame(raf); raf = 0; loopSec = 0; onDone = null; stopIdle(); onMap = false; t1 = t; draw();
    },
    /** Lift the whole map picture by px CSS pixels (overlays that use spots() follow). */
    setShift(px) {
      if (!w.setShift) return;
      w.setShift(px); // the engine glides to the new lift over ~0.6 s; keep drawing while it does if nothing else is
      if (raf) return;
      const end = performance.now() + 900, step = now => { if (raf) return; w.renderAt(t, anim()); if (now < end && !reduce.matches) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    },
    /** The player's role: its land glows on the map. */
    hideBeams(ids) { if (w.hideBeams) { w.hideBeams(ids); if (!raf) w.renderAt(t, anim()); } },
    setRole(id) { if (w.setRole) { w.setRole(id); if (!raf) w.renderAt(t, anim()); } }
  };
}
