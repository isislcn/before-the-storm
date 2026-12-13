// Deal window: each AI player offering you a deal gets a small card over its light beam on the map,
// with the offer in one line and a Take button. Cards that would overlap are nudged apart.
import { esc } from './dom.js';
import { dealOf, offerFrom } from '../state.js';
import { dealOffers } from './aiList.js';

// UNOSSC (New York) opens to its left when there is room; the Risk Market to its right; the Caribbean and the Development Banks
// open downward (South America, Africa); the Pacific opens to its left, toward Japan, and the Northern Donors sit left of it.
// Cards with a set side are placed first, so the others make way for them.
const PREFER = { un: 'l', car: 'below', mdb: 'below', risk: 'r', pac: 'l' };
const RANK = id => (PREFER[id] === 'below' ? 0 : id === 'pac' ? 1 : 2);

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
  const placed = [], W = window.innerWidth, P = 6, RP = rect('rolePanel');
  // Keep clear of the players bar and, with the map folded, the mini map and its KPI box in the top-right corner.
  ['aiList', 'minimap', 'minimeters'].forEach(id => { const b = rect(id); if (b && b.width) placed.push({ l: b.left, r: b.right, t: b.top, b: b.bottom }); });
  el.classList.toggle('compact', y1 - y0 < 440); // short screens: the offer title and buttons only
  const hit = b => placed.some(p => b.l < p.r + P && b.r > p.l - P && b.t < p.b + P && b.b > p.t - P);
  const at = {}; // placed boxes by partner id
  [...el.children].sort((a, b) => RANK(a.dataset.pop) - RANK(b.dataset.pop)).forEach(n => {
    const s = (spots || []).find(x => x.id === n.dataset.pop);
    const show = s && s.a > 0.35 && s.x > 0 && s.x < W && s.y > 0;
    n.style.visibility = show ? 'visible' : 'hidden';
    if (!show) return;
    // Room is kept for the card with its Details open, so opening them never pushes it under a neighbour or the tray.
    const was = n.classList.contains('more'); n.classList.add('more');
    const w = n.offsetWidth, hx = n.offsetHeight; n.classList.toggle('more', was);
    const h = Math.min(hx, Math.max(n.offsetHeight, y1 - y0));
    // Candidate boxes around the beam: below, beside (arrow on the left or right edge), then above. A candidate only counts if,
    // after keeping it on the open map, its arrow still points at the beam; the first clear one wins, else the least overlap.
    const ay = s.y - 30, rightFirst = s.x < W * 0.6;
    const below = [0.5, 0.25, 0.75].map(f => ({ l: s.x - w * f, t: s.y + 16, side: 'below' }));
    const sideR = { l: s.x + 26, t: ay - h / 2, side: 'r' }, sideL = { l: s.x - 26 - w, t: ay - h / 2, side: 'l' };
    const above = [0.5, 0.25, 0.75].map(f => ({ l: s.x - w * f, t: s.y - 60 - h, side: 'above' }));
    let tries = [...below, ...(rightFirst ? [sideR, sideL] : [sideL, sideR]), ...above];
    const pref = PREFER[n.dataset.pop]; // some partners have a set side, so neighbouring offers don't collide
    if (pref === 'r') tries = [sideR, ...tries];
    if (pref === 'l') tries = [{ ...sideL, wide: true }, ...tries]; // may use the open map under the You play card
    if (n.dataset.pop === 'nth' && at.pac) tries = [{ l: Math.min(s.x - 26 - w, at.pac.l - 2 * P - w), t: ay - h / 2, side: 'l' }, ...tries]; // left of the Pacific's card
    if (pref === 'below') tries = [{ l: s.x - 14, t: s.y + 40, side: 'below', loose: true, wide: true }, ...tries]; // well below, over South America (the beam sits by the left panel, so the arrow may sit at the card's edge)
    const over = b => placed.reduce((a, p) => a + Math.max(0, Math.min(b.r, p.r) - Math.max(b.l, p.l) + P) * Math.max(0, Math.min(b.b, p.b) - Math.max(b.t, p.t) + P), 0);
    const fits = c => {
      const t = Math.min(Math.max(y0, c.t), y1 - h), xl = c.wide && (!RP || t > RP.bottom + 8) ? 8 : x0; // the open map under the You play card
      const l = Math.min(Math.max(xl, c.l), x1 - w), b = { l, r: l + w, t, b: t + h, side: c.side };
      if (c.side === 'below' || c.side === 'above') { b.ax = s.x - l; const m = c.loose ? 2 : 16; if (b.ax < m || b.ax > w - m) return null; if (c.side === 'below' ? t < s.y + 6 : t + h > s.y - 24) return null; }
      else { b.ay = ay - t; if (b.ay < 14 || b.ay > h - 14) return null; if (c.side === 'r' ? l < s.x + 10 : l + w > s.x - 10) return null; }
      return b;
    };
    let box = null, best = Infinity, clear = false;
    for (const c of tries) {
      const b = fits(c); if (!b) continue;
      if (!hit(b)) { box = b; clear = true; break; }
      const o = over(b); if (o < best) { best = o; box = b; }
    }
    if (!clear) { // nothing clear around the beam (short screens): the nearest free spot on the open map, without an arrow
      let free = null, dist = Infinity;
      for (let t = y0; t <= y1 - h; t += 8) for (const xl of [x0, ...(RP && t > RP.bottom + 8 ? [8] : [])]) for (let l = xl; l <= x1 - w; l += 12) {
        const b = { l, r: l + w, t, b: t + h, side: 'none' }, d = Math.hypot(l + w / 2 - s.x, t + h / 2 - s.y);
        if (!hit(b) && d < dist) { dist = d; free = b; }
      }
      if (free) box = free;
      else if (!box) { const l = Math.min(Math.max(x0, s.x - w / 2), x1 - w), t = Math.min(Math.max(y0, s.y + 16), y1 - h); box = { l, r: l + w, t, b: t + h, side: 'none' }; }
    }
    n.classList.toggle('below', box.side === 'below');
    n.classList.toggle('side-r', box.side === 'r');
    n.classList.toggle('side-l', box.side === 'l');
    n.classList.toggle('noarrow', box.side === 'none');
    n.style.setProperty('--ax', (box.ax != null ? Math.round(box.ax) : w / 2) + 'px');
    n.style.setProperty('--ay', (box.ay != null ? Math.round(box.ay) : h / 2) + 'px');
    placed.push(box); at[n.dataset.pop] = box;
    n.style.transform = `translate(${Math.round(box.l)}px, ${Math.round(box.t)}px)`;
  });
}
