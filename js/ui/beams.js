// Labels on the 3D light beams: role icon, plus a short name where there is room.
import { esc, rgba } from './dom.js';

let built = null;
const sigOf = C => C.roles.map(r => (r.short || r.name) + (r.merged ? '*' : '')).join('|'); // the quick game renames seats

function build(el, C) {
  el.innerHTML = C.roles.map(r => `<span class="beam" data-beam="${r.id}" style="--c:${r.color}">` +
    `<span class="bi" style="border-color:${rgba(r.color, 0.7)};background:${rgba(r.color, 0.22)}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${r.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${r.icon}"/></svg></span>` +
    `<span class="bn">${esc(r.short || r.name)}</span></span>`).join('');
  built = { el, sig: sigOf(C), items: Object.fromEntries([...el.children].map(n => [n.dataset.beam, n])) };
}

/** spots: [{id,x,y,a}] in CSS px from the engine; me = the player's role id.
 *  Your role (enlarged) and a hovered player are placed first; any icon that would overlap one already placed is nudged
 *  up (or sideways) until it is clear, and its name shows only if that also fits. */
export function renderBeams(el, C, spots, me) {
  if (!built || built.el !== el || built.sig !== sigOf(C)) build(el, C);
  const placed = [], W = window.innerWidth, P = 4;
  const hit = box => placed.some(p => box.l < p.r + P && box.r > p.l - P && box.t < p.b + P && box.b > p.t - P);
  const rank = s => (s.id === me ? 0 : built.items[s.id] && built.items[s.id].classList.contains('hot') ? 1 : 2);
  [...spots].sort((a, b) => rank(a) - rank(b) || a.y - b.y).forEach(s => {
    const n = built.items[s.id]; if (!n) return;
    const R = C.roles.find(r => r.id === s.id);
    const show = !(R && R.merged) && s.a > 0.35 && s.x > 0 && s.x < W && s.y > 0;
    const mine = s.id === me;
    n.style.opacity = show ? Math.min(mine ? 1 : 0.8, s.a + 0.2) : 0; // other players' badges stay translucent
    if (!show) return;
    n.classList.toggle('mine', mine);
    const big = mine || rank(s) === 1, half = big ? 18 : 13; // enlarged icons take more room
    const nw = n.querySelector('.bn').offsetWidth + 6, natural = s.x > W * 0.62;
    // Candidate spots near the beam (natural, sideways, then up), each with the name on either side of the icon.
    // The first spot where icon + name both fit wins; failing that, the first spot where the icon alone fits (name hidden).
    const tries = [[0, 0], [44, -6], [-44, -6], [0, -32], [44, -34], [-44, -34], [0, -62]];
    const iconAt = (x, y) => ({ l: x - half, r: x + half, t: y - 44 - (half - 13), b: y - 18 + (half - 13) });
    const nameAt = (x, y, left) => left ? { l: x - 13 - nw, r: x + half, t: y - 44, b: y - 18 } : { l: x - half, r: x + 13 + nw, t: y - 44, b: y - 18 };
    let pick = null, iconOnly = null;
    for (const [tx, ty] of tries) {
      const x = s.x + tx, y = s.y + ty, icon = iconAt(x, y);
      if (hit(icon)) continue;
      if (!iconOnly) iconOnly = { x, y, icon, left: natural };
      const side = [natural, !natural].find(l => { const b = nameAt(x, y, l); return b.l > 0 && b.r < W && !hit(b); });
      if (side !== undefined) { pick = { x, y, left: side, box: nameAt(x, y, side) }; break; }
    }
    const at = pick || iconOnly || { x: s.x, y: s.y, icon: iconAt(s.x, s.y), left: natural };
    n.classList.toggle('left', at.left);
    n.style.transform = `translate(${Math.round(at.left ? at.x - 13 - nw : at.x - 13)}px, ${Math.round(at.y - 44)}px)`;
    n.classList.toggle('named', !!pick);
    placed.push(pick ? pick.box : at.icon);
  });
}
