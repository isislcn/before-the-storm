// Thin wrapper over the global HexWorld engine: reduced motion, tab visibility, status.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => reduce.matches;

export function createWorld(canvas, { onStatus, overview }) {
  let current = 'tour';
  const w = window.HexWorld.create(canvas, {
    style: 'glass', clip: 'tour', maxDpr: 1.5, paused: reduce.matches,
    onStatus: s => { if (!reduce.matches) onStatus(s); }
  });

  // Reduced motion: no camera flights. Cut to the clip's last frame and hold it.
  function still() {
    const segs = w.timeline().segs, clip = current === 'tour' ? null : segs.filter(s => s.type === 'clip').pop();
    if (!clip) { w.renderAt(1); onStatus(overview); return; }
    w.renderAt(clip.t1 - 0.05);
    const c = clip.clip, st = c.status[c.status.length - 1];
    onStatus({ id: c.id, label: c.label, where: c.where, status: st[1], term: st[2] });
  }
  function run() {
    if (reduce.matches) { w.pause(); still(); }
    else if (!document.hidden) w.resume();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) w.pause(); else run(); });
  window.addEventListener('resize', () => { if (reduce.matches) still(); });
  reduce.addEventListener('change', () => { w.setClip(current); run(); });
  run();

  return {
    play(id) { current = id || 'tour'; w.setClip(current); if (reduce.matches) still(); },
    current: () => current
  };
}
