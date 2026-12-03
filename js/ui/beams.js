// Labels on the 3D light beams: role icon, plus a short name where there is room.
import { esc, rgba } from './dom.js';

let built = null;

function build(el, C) {
  el.innerHTML = C.roles.map(r => `<span class="beam" data-beam="${r.id}" style="--c:${r.color}">` +
    `<span class="bi" style="border-color:${rgba(r.color, 0.7)};background:${rgba(r.color, 0.22)}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${r.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${r.icon}"/></svg></span>` +
    `<span class="bn">${esc(r.short || r.name)}</span></span>`).join('');
  built = { el, items: Object.fromEntries([...el.children].map(n => [n.dataset.beam, n])) };
}

/** spots: [{id,x,y,a}] in CSS px from the engine; me = the player's role id. */
export function renderBeams(el, C, spots, me) {
  if (!built || built.el !== el) build(el, C);
  const placed = [], W = window.innerWidth;
  // Top-most first; a name is shown only if it doesn't collide with a label already placed.
  [...spots].sort((a, b) => a.y - b.y).forEach(s => {
    const n = built.items[s.id]; if (!n) return;
    const show = s.a > 0.35 && s.x > 0 && s.x < W && s.y > 0;
    n.style.opacity = show ? Math.min(1, s.a + 0.2) : 0;
    if (!show) return;
    // Names sit to the right of the icon, or to the left on the right-hand side of the screen.
    const nw = n.querySelector('.bn').offsetWidth + 6, left = s.x > W * 0.62;
    n.classList.toggle('left', left);
    n.style.transform = `translate(${Math.round(left ? s.x - 13 - nw : s.x - 13)}px, ${Math.round(s.y - 44)}px)`;
    n.classList.toggle('me', s.id === me);
    const nameBox = left ? { l: s.x - 13 - nw, r: s.x + 13, t: s.y - 44, b: s.y - 18 } : { l: s.x - 13, r: s.x + 13 + nw, t: s.y - 44, b: s.y - 18 };
    const iconBox = { l: s.x - 13, r: s.x + 13, t: nameBox.t, b: nameBox.b };
    const hit = box => placed.some(p => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t);
    const named = !hit(nameBox);
    n.classList.toggle('named', named);
    placed.push(named ? nameBox : iconBox);
  });
}
