// Insights page: the five no-regret moves as one screen — each move against the four futures and the wildcard.
import { esc } from '../ui/dom.js';

const COLS = ['tr', 'tl', 'br', 'bl', 'wild'];

export function fiveHTML(I, O, L) {
  const F = I.five, col = c => c === 'wild' ? { name: F.wild, color: 'var(--bad)' } : O[c];
  const head = `<tr><th scope="col">${esc(F.move)}</th>${COLS.map(c => `<th scope="col" style="--c:${col(c).color}">${esc(col(c).name)}</th>`).join('')}</tr>`;
  const rows = I.five_moves.map((m, i) => `<tr><th scope="row"><span class="n">${i + 1}</span><div>
      <span class="nm"><b>${esc(m.name)}</b><span class="ftag ${m.robust ? 'ok' : 'cond'}"><span aria-hidden="true">${m.robust ? '✓' : '!'}</span>${esc(m.tag)}</span></span>
      <span class="mt">${esc(m.t)}</span></div></th>
    ${COLS.map(c => `<td style="--c:${col(c).color}">${esc(m.c[c])}</td>`).join('')}</tr>`).join('');
  return `<section id="five" class="slide"><h2 class="h">${esc(F.title)}</h2>
    <div class="fm-wrap"><table class="fm"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
    <div class="who" aria-label="${esc(F.who_title)}">${F.who.map(w => `<div><span class="k">${esc(w.h)}</span>${esc(w.t)}</div>`).join('')}</div>
    <div class="wfoot"><p class="key-line">${esc(F.key)}</p><p class="ask"><span>${esc(L.ask)}</span>${esc(F.ask)}</p></div></section>`;
}
