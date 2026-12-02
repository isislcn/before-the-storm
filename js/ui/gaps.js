// Island gap: three coverage bars and a red range bar for best − worst.
import { esc } from './dom.js';
import { islandGap } from '../state.js';

const COLS = ['#f6ad55', '#4fd1c5', '#63b3ed'];

export function renderGaps(el, C, state) {
  const ui = C.ui.gap, g = islandGap(state), v = [g.car, g.pac, g.ind];
  if (!el._built) {
    el.innerHTML = `<span class="hd">${esc(ui.title)} <span>${esc(ui.sub)}</span></span>` + ui.rows.map((n, i) =>
      `<div class="g"><span>${esc(n)}</span><div class="bar" role="meter" aria-label="${esc(n)}" aria-valuemin="0" aria-valuemax="100" data-b="${i}"><i style="width:0;background:${COLS[i]}"></i></div><span data-v="${i}"></span></div>`).join('') +
      `<div class="g gap"><span>${esc(ui.gap)}</span><div class="range" aria-hidden="true"><i></i></div><span data-v="gap"></span></div>`;
    el._built = true;
  }
  v.forEach((x, i) => {
    el.querySelector(`[data-v="${i}"]`).textContent = x;
    const b = el.querySelector(`[data-b="${i}"]`); b.setAttribute('aria-valuenow', x); b.firstChild.style.width = x + '%';
  });
  const r = el.querySelector('.range i'); r.style.left = g.lo + '%'; r.style.width = g.gap + '%';
  el.querySelector('[data-v="gap"]').textContent = g.gap;
}
