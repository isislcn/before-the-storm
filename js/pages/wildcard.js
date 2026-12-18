// Insights page: the habitability wildcard as one card, stress-testing the four futures.
import { esc } from '../ui/dom.js';

const list = (items, cls) => `<ul class="pts ${cls}">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

export function wildcardHTML(I, O, L, sup) {
  const W = I.wildcard, S = W.split;
  const side = s => `<div><h5>${esc(s.h)}</h5><ul>${s.lines.map(l => `<li class="${l.ok ? 'ok' : 'no'}"><span aria-hidden="true">${l.ok ? '✓' : '✗'}</span>${esc(l.t)}</li>`).join('')}</ul></div>`;
  const across = W.across.map(a => `<li style="--c:${O[a.id].color}"><b>${esc(O[a.id].name)}</b>${esc(a.t)}${sup(a.refs)}<em>${esc(a.test)}</em></li>`).join('');
  return `<section id="wildcard" class="slide"><h2 class="h">${esc(L.wildcard)}</h2>
    <article class="scard wcard" style="--c:var(--bad)" aria-label="${esc(W.name)}">
      <header class="sc-head"><span class="wicon" aria-hidden="true">⚡</span><div><p class="kicker">${esc(W.n)} · ${esc(W.kicker)}</p>
        <h3>${esc(W.name)}${sup(W.refs)}</h3><p class="tagline">${esc(W.tagline)}</p></div>
        <span class="count">${esc(L.wild_tag)}</span></header>
      <div class="sc-body">
        <div><h4>${esc(L.shock)}</h4><p class="shock">${esc(W.shock)}</p>
          <div class="wstats">${W.stats.map(s => `<div><span class="v h">${esc(s.v)}</span><span class="l">${esc(s.l)}${sup(s.refs)}</span></div>`).join('')}</div></div>
        <figure class="vis split"><p class="vt">${esc(S.title)}${sup(S.refs)}</p><div class="cols">${side(S.a)}${side(S.b)}</div></figure>
      </div>
      <h4>${esc(W.across_title)}</h4><ol class="across row">${across}</ol>
      <div class="sc-body"><div><h4>${esc(L.watch)}</h4>${list(W.watch, 'watch')}</div>
        <div><h4>${esc(W.act_label)}</h4>${list(W.act, 'act')}</div></div>
      <div class="wfoot"><p class="key-line">${esc(W.key)}</p>${W.ask ? `<p class="ask"><span>${esc(L.ask)}</span>${esc(W.ask)}</p>` : ''}</div>
    </article></section>`;
}
