// World meters, all out of 100, each with its real-world term.
import { esc } from './dom.js';
import { meters } from '../state.js';
import { previous, mark, delta, LOW } from './status.js';

const COLS = ['#5eead4', '#fbbf24', '#63b3ed'];

export function renderMeters(el, C, state) {
  const ui = C.ui.meters, m = meters(state), v = [m.money, m.control, m.covered];
  const pm = state.phase === 'disaster' ? previous(state) : null, pv = pm && [pm.money, pm.control, pm.covered];
  if (!el._built) {
    el.innerHTML = `<span class="kicker">${esc(ui.title)}</span>` + ui.items.map((it, i) =>
      `<div class="mrow"><div class="top2"><span>${esc(it.n)}</span><span data-v="${i}"></span></div>` +
      `<span class="t">${esc(it.term)}</span><div class="bar" role="meter" aria-label="${esc(it.n)}" aria-valuemin="0" aria-valuemax="100" data-b="${i}"><i style="width:0;background:${COLS[i]}"></i></div></div>`).join('') +
      `<div class="gaps" id="gaps"></div>`;
    el._built = true;
  }
  v.forEach((x, i) => {
    el.querySelector(`[data-v="${i}"]`).innerHTML = `${delta(x, pv && pv[i])}${mark(x, ui)}${x} ${ui.of}`;
    el.querySelector(`[data-b="${i}"]`).classList.toggle('low', x <= LOW);
    const b = el.querySelector(`[data-b="${i}"]`); b.setAttribute('aria-valuenow', x); b.firstChild.style.width = x + '%';
  });
}
