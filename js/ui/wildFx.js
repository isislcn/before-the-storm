// After the wildcard vote: a clear result card over the displacement scene: your call, how far it moved the world,
// and the delayed effect of earlier moves that prepared for it (or worked against it).
import { esc, patch } from './dom.js';
import { shift, prepBefore } from '../state.js';

const sg = v => (v > 0 ? '▲ +' : v < 0 ? '▼ −' : '± ') + Math.abs(v);

/** next: show the Next button (phone: Mara comes after it). */
export function renderWildFx(el, C, state, visible, next) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.wild, o = C.wildcard.options[state.wild.choice], s = shift(state) || { dx: 0, dy: 0 };
  const prep = prepBefore({ ...state, round: state.wild.round });
  const pill = (v, n) => `<span class="wv ${v >= 0 ? 'up' : 'dn'}"><b>${sg(v)}</b> ${esc(n)}</span>`;
  patch(el, `<span class="k">${esc(ui.fx_kicker)}</span><h3>${esc(o.t)}</h3>` +
    `<div class="wvs">${pill(s.dx, ui.fx_x)}${pill(s.dy, ui.fx_y)}</div>` +
    `<div class="wp"><span class="k">${esc(ui.fx_prep)}</span>` +
    (prep.length ? `<ul>${prep.map(p => `<li class="${p.good ? 'g' : 'b'}"><span aria-hidden="true">${p.good ? '✓' : '✗'}</span> ${esc(p.t)} <small>(${esc(C.ui.end.round.replace('{n}', p.round + 1))}, ${p.good ? '+3' : '−3'})</small></li>`).join('')}</ul>` : `<span class="muted">${esc(ui.fx_none)}</span>`) +
    `</div>` + (next ? `<button type="button" class="btn wnext" data-act="wild-next">${esc(ui.fx_next)}</button>` : ''));
}

/** Stack the result card above Mara's box at the left of the map, so the scene stays in view; push Mara down if they would overlap. */
const WILD_LEFT = 38; // CSS px (about 2/5 inch) further left than the column edge, so more of the scene shows
export function placeWildFx(wf, m) {
  if (!m) return;
  const on = !(wf.hidden || m.hidden || window.innerWidth < 900);
  m.classList.toggle('wnarrow', on); wf.classList.toggle('wnarrow', on); // laptop: both 1/2 inch narrower on the right, slightly smaller type
  if (!on) { m.style.marginTop = ''; m.style.left = ''; return; }
  const lc = document.getElementById('left'), L = (lc && !lc.hidden ? lc.getBoundingClientRect().right : 0) + 16 - WILD_LEFT;
  const GAP = 24, top = Math.max(150, Math.min(246, window.innerHeight - wf.offsetHeight - GAP - m.offsetHeight - 16)); // ~1 inch below the news bar when there is room
  m.style.left = Math.round(L + m.offsetWidth / 2) + 'px';
  wf.style.left = Math.round(L) + 'px';
  wf.style.width = m.offsetWidth + 'px';
  wf.style.top = top + 'px';
  const base = m.getBoundingClientRect().top - (parseFloat(m.style.marginTop) || 0);
  const need = top + wf.offsetHeight + GAP - base;
  m.style.marginTop = need + 'px'; // Mara sits exactly GAP below the result card
}
