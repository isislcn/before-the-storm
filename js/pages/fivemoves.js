// Insights page: the five no-regret moves as one screen — each move against the four futures and the wildcard.
import { esc } from '../ui/dom.js';

const COLS = ['tr', 'tl', 'br', 'bl', 'wild'];

export function fiveHTML(I, O, L) {
  const F = I.five, col = c => c === 'wild' ? { name: F.wild, color: 'var(--bad)' } : O[c];
  const head = `<tr><th scope="col">${esc(F.move)}</th>${COLS.map(c => `<th scope="col" style="--c:${col(c).color}">${esc(col(c).name)}</th>`).join('')}</tr>`;
  const rows = I.five_moves.map((m, i) => `<tr><th scope="row"><span class="n">${i + 1}</span><div>
      <span class="nm"><b>${esc(m.name)}</b></span>
      <span class="mt">${esc(m.t)}</span></div></th>
    ${COLS.map(c => `<td style="--c:${col(c).color}">${esc(m.c[c])}</td>`).join('')}</tr>`).join('');
  return `<section id="five" class="slide"><h2 class="h">${esc(F.title)}</h2>
    <div class="fm-wrap"><table class="fm"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
</section>`;
}

/** Shape toward Future 1, hedge against Futures 3 and 4, prepare for the wildcard. */
export function shapeHTML(I, O) {
  const S = I.shape; if (!S) return '';
  const col = c => c.id === 'wild' ? { name: I.wildcard.n, color: 'var(--bad)' } : O[c.id];
  return `<section id="shape" class="slide"><h2 class="h">${esc(S.title)}</h2><p class="intro">${esc(S.lede)}</p>
    <div class="shp">${S.cols.map(c => `<div style="--c:${col(c).color}"><span class="k">${esc(c.k)} · ${esc(col(c).name)}</span><b>${esc(c.t)}</b>
      <ul class="pts">${c.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
}
