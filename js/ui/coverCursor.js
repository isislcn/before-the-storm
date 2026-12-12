// Cover only: a soft glowing ring that trails the mouse, and a raindrop ripple where you click.
// The normal cursor stays visible. Off for touch screens and reduced motion.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(pointer: fine)');

export function createCoverCursor(host) {
  const ring = document.createElement('div');
  ring.className = 'cring'; ring.setAttribute('aria-hidden', 'true'); ring.hidden = true;
  document.body.appendChild(ring);
  let on = false, raf = 0, x = -100, y = -100, tx = -100, ty = -100, seen = false;

  const tick = () => {
    x += (tx - x) * 0.2; y += (ty - y) * 0.2;
    ring.style.transform = `translate(${x - 18}px, ${y - 18}px)`;
    raf = requestAnimationFrame(tick);
  };
  const move = e => {
    tx = e.clientX; ty = e.clientY;
    if (!seen) { seen = true; x = tx; y = ty; ring.hidden = false; }
    ring.classList.toggle('over', !!(e.target.closest && e.target.closest('button, a')));
  };
  const drop = e => {
    if (e.button !== 0) return;
    for (let i = 0; i < 2; i++) { // two rings, like a raindrop on water
      const r = document.createElement('div');
      r.className = 'cripple'; r.setAttribute('aria-hidden', 'true');
      r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; r.style.animationDelay = i * 160 + 'ms';
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 1100 + i * 160);
    }
  };
  const leave = () => { ring.hidden = true; seen = false; };

  return {
    start() {
      if (on || reduce.matches || !fine.matches) return;
      on = true;
      host.addEventListener('pointermove', move); host.addEventListener('pointerdown', drop); host.addEventListener('pointerleave', leave);
      raf = requestAnimationFrame(tick);
    },
    stop() {
      if (!on) return;
      on = false; cancelAnimationFrame(raf); raf = 0; leave();
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', drop); host.removeEventListener('pointerleave', leave);
    }
  };
}
