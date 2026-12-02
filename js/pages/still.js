// A paused still frame of the 3D world behind the static pages (no animation loop).
export function stillBackground(canvas) {
  if (!window.HexWorld) return;
  try {
    const w = window.HexWorld.create(canvas, { style: 'glass', clip: 'tour', maxDpr: 1, paused: true, onStatus: () => {} });
    const draw = () => w.renderAt(1.5);
    draw();
    let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
  } catch (e) { canvas.remove(); }
}
