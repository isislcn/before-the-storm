// Folded side panel: under the mini map, the four world measures as a plain heading and a bar each (no scores).
import { esc, patch } from './dom.js';
import { meters, islandGap } from '../state.js';

const COLS = ['#5eead4', '#fbbf24', '#63b3ed', '#f87171'];

export function renderMiniMeters(el, C, state, show) {
  el.hidden = !show;
  if (!show) { el._html = null; return; }
  const m = meters(state), v = [m.money, m.control, m.covered, islandGap(state).gap];
  patch(el, C.ui.map.mini.map(([h, full, note], i) =>
    `<div class="mm" title="${esc(full)}"><span class="mh">${esc(h)}</span>` +
    `<div class="bar" role="meter" aria-label="${esc(full)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v[i]}"><i data-w="${v[i]}" style="background:${COLS[i]}"></i></div>` +
    (note ? `<span class="mn">${esc(note)}</span>` : '') + `</div>`).join(''));
  el.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
}
