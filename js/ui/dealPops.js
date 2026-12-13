// Deal window: each AI player offering you a deal gets a small card over its light beam on the map,
// with the offer in one line and a Take button. Cards that would overlap are nudged apart.
import { esc } from './dom.js';
import { dealOf, offerFrom } from '../state.js';
import { dealOffers } from './aiList.js';

export function renderDealPops(el, C, state, spots) {
  const on = state && state.phase === 'deal' && dealOf(state) == null && !(state.ev && state.ev.open) && window.innerWidth >= 900;
  const offers = on ? dealOffers(C, state) : [];
  const key = offers.map(r => r.id).join(',') + '|' + (state && state.round);
  if (!el._wired) { el._wired = true; el.addEventListener('click', e => { const b = e.target.closest('[data-act=popmore]'); if (!b) return; const p = b.closest('.dpop'); const on = p.classList.toggle('more'); b.setAttribute('aria-expanded', String(on)); }); }
  if (el._key !== key) {
    el._key = key;
    el.innerHTML = offers.map(r => {
      const o = offerFrom(state, r.id);
      return `<div class="dpop" data-pop="${r.id}" style="--c:${r.color}" role="group" aria-label="${esc(C.ui.ai.offer_badge)}: ${esc(r.name)}">` +
        `<span class="k">${esc(C.ui.ai.offer_badge)}</span><b class="who">${esc(r.short || r.name)}</b>` +
        `<span class="t">${esc(o.t)}</span><span class="d">${esc(o.d)}</span>` +
        `<span class="row"><button type="button" class="btn take" data-act="deal" data-id="${r.id}" data-k="pop-${r.id}">${esc(C.ui.ai.take)}</button>` +
        `<button type="button" class="btn2" data-act="popmore" aria-expanded="false" data-k="popd-${r.id}">${esc(C.ui.ai.details)}</button></span><span class="term">${esc(o.term)}</span></div>`;
    }).join('');
  }
  if (!offers.length) return;
  // Keep the cards on the open map: right of the left column, left of the right column, between the news bar and the tray.
  const rect = id => { const n = document.getElementById(id); return n && !n.hidden ? n.getBoundingClientRect() : null; };
  const L = rect('left'), Rr = document.body.classList.contains('rfold') ? null : rect('right'), N = rect('clip'), T = rect('tray');
  const x0 = (L ? L.right : 0) + 8, x1 = (Rr ? Rr.left - 18 : window.innerWidth) - 8, y0 = Math.max(N ? N.bottom : 60, (rect('aiList') || { bottom: 0 }).bottom) + 8, y1 = (T ? T.top : window.innerHeight) - 8;
  const placed = [], W = window.innerWidth, P = 6;
  const pb = rect('aiList'); if (pb && pb.width) placed.push({ l: pb.left, r: pb.right, t: pb.top, b: pb.bottom }); // keep clear of the players bar
  el.classList.toggle('compact', y1 - y0 < 440); // short screens: the offer title and buttons only
  const hit = b => placed.some(p => b.l < p.r + P && b.r > p.l - P && b.t < p.b + P && b.b > p.t - P);
  [...el.children].forEach(n => {
    const s = (spots || []).find(x => x.id === n.dataset.pop);
    const show = s && s.a > 0.35 && s.x > 0 && s.x < W && s.y > 0;
    n.style.visibility = show ? 'visible' : 'hidden';
    if (!show) return;
    const w = n.offsetWidth, h = n.offsetHeight;
    // Candidate boxes around the beam: below, beside (arrow on the left or right edge), then above. A candidate only counts if,
    // after keeping it on the open map, its arrow still points at the beam; the first clear one wins, else the least overlap.
    const ay = s.y - 30, rightFirst = s.x < W * 0.6;
    const below = [0.5, 0.25, 0.75].map(f => ({ l: s.x - w * f, t: s.y + 16, side: 'below' }));
    const sideR = { l: s.x + 26, t: ay - h / 2, side: 'r' }, sideL = { l: s.x - 26 - w, t: ay - h / 2, side: 'l' };
    const above = [0.5, 0.25, 0.75].map(f => ({ l: s.x - w * f, t: s.y - 60 - h, side: 'above' }));
    const tries = [...below, ...(rightFirst ? [sideR, sideL] : [sideL, sideR]), ...above];
    const over = b => placed.reduce((a, p) => a + Math.max(0, Math.min(b.r, p.r) - Math.max(b.l, p.l) + P) * Math.max(0, Math.min(b.b, p.b) - Math.max(b.t, p.t) + P), 0);
    const fits = c => {
      const l = Math.min(Math.max(x0, c.l), x1 - w), t = Math.min(Math.max(y0, c.t), y1 - h), b = { l, r: l + w, t, b: t + h, side: c.side };
      if (c.side === 'below' || c.side === 'above') { b.ax = s.x - l; if (b.ax < 16 || b.ax > w - 16) return null; if (c.side === 'below' ? t < s.y + 6 : t + h > s.y - 24) return null; }
      else { b.ay = ay - t; if (b.ay < 14 || b.ay > h - 14) return null; if (c.side === 'r' ? l < s.x + 10 : l + w > s.x - 10) return null; }
      return b;
    };
    let box = null, best = Infinity;
    for (const c of tries) {
      const b = fits(c); if (!b) continue;
      if (!hit(b)) { box = b; break; }
      const o = over(b); if (o < best) { best = o; box = b; }
    }
    if (!box) { const l = Math.min(Math.max(x0, s.x - w / 2), x1 - w), t = Math.min(Math.max(y0, s.y + 16), y1 - h); box = { l, r: l + w, t, b: t + h, side: 'none' }; }
    n.classList.toggle('below', box.side === 'below');
    n.classList.toggle('side-r', box.side === 'r');
    n.classList.toggle('side-l', box.side === 'l');
    n.classList.toggle('noarrow', box.side === 'none');
    n.style.setProperty('--ax', (box.ax != null ? Math.round(box.ax) : w / 2) + 'px');
    n.style.setProperty('--ay', (box.ay != null ? Math.round(box.ay) : h / 2) + 'px');
    placed.push(box);
    n.style.transform = `translate(${Math.round(box.l)}px, ${Math.round(box.t)}px)`;
  });
}
