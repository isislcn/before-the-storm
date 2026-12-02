// insights.html: the paper, visualised, with all 44 references.
import { loadContent } from '../content.js';
import { esc } from '../ui/dom.js';
import { frame } from './common.js';

const sup = refs => (refs && refs.length ? `<sup>${refs.map(n => `<a href="#ref-${n}" aria-label="Note ${n}">${n}</a>`).join(', ')}</sup>` : '');

/** Escape a note and turn each of its URLs into a link. */
function linkify(text, urls) {
  let html = '', rest = text;
  for (const u of urls) {
    const i = rest.indexOf(u); if (i < 0) continue;
    html += esc(rest.slice(0, i)) + `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`;
    rest = rest.slice(i + u.length);
  }
  return html + esc(rest);
}

(async () => {
  const C = await loadContent(['ui', 'insights', 'glossary', 'references', 'outcomes']);
  frame(C);
  const I = C.insights, L = C.ui.insights_page, O = C.outcomes.outcomes;
  const cite = `<p class="cite">${esc(C.refs.source)}</p>`;
  const futures = Object.fromEntries(I.futures.map(f => [f.id, f]));
  const cell = q => {
    const f = futures[q], o = O[q];
    return `<div class="fut ${q}" style="--c:${o.color}"><span class="badge${f.from === 'ours' ? ' ours' : ''}">${esc(f.from === 'ours' ? L.ours : L.from_paper)}</span>` +
      `<h3 style="color:${o.color}">${esc(f.name)}</h3><p>${esc(f.text)}</p></div>`;
  };

  document.getElementById('doc').innerHTML = `
  <section class="hero panel">
    <h1 class="h">${esc(I.hero.title)}</h1>
    <p class="lede">${esc(I.hero.lede)}</p>
    <p class="key">${esc(I.key_message)}</p>
    ${cite}
    <p><a class="btn" href="index.html">${esc(L.play)}</a></p>
  </section>

  <section><h2 class="h">${esc(L.numbers)}</h2>
    <div class="nums">${I.numbers.map(n => `<div class="num panel"><span class="v h">${esc(n.value)}${sup(n.refs)}</span><span class="l">${esc(n.label)}</span></div>`).join('')}</div>
  </section>

  <section><h2 class="h">${esc(L.drivers)}</h2>
    <div class="drivers">${I.drivers.map(d => `<article class="panel drv"><h3>${esc(d.name)}${sup(d.refs)}</h3><p>${esc(d.text)}</p>` +
      `<p class="ingame"><span>${esc(L.in_game)}</span> ${esc(d.game)}</p></article>`).join('')}</div>
  </section>

  <section><h2 class="h">${esc(L.futures)}</h2>
    <div class="futmap"><div class="yax" aria-hidden="true">${esc(L.y_axis.replace('↑', '→'))}</div>
      <div><div class="grid2">${['tl', 'tr', 'bl', 'br'].map(cell).join('')}</div><div class="xax">${esc(L.x_axis)}</div></div></div>
  </section>

  <section class="panel wildbox"><h2 class="h">${esc(L.wildcard)} · ${esc(I.wildcard.name)}${sup(I.wildcard.refs)}</h2><p>${esc(I.wildcard.text)}</p></section>

  <section><h2 class="h">${esc(L.five)}</h2>
    <ol class="five">${I.five_moves.map(m => `<li class="panel"><b>${esc(m.t)}</b><span class="ingame"><span>${esc(L.in_game)}</span> ${esc(m.game)}</span></li>`).join('')}</ol>
  </section>

  <section><h2 class="h">${esc(L.glossary)}</h2><p class="muted">${esc(L.glossary_sub)}</p>
    <table class="gloss panel"><thead><tr><th scope="col">${esc(L.metaphor)}</th><th scope="col">${esc(L.term)}</th></tr></thead>
    <tbody>${C.glossary.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
  </section>

  <section class="panel refs"><h2 class="h" id="references">${esc(L.refs)}</h2><p class="muted">${esc(L.refs_sub)}</p>
    <ol>${C.refs.references.map(r => `<li id="ref-${r.n}" value="${r.n}">${linkify(r.text, r.urls)}</li>`).join('')}</ol>
    <h3>${esc(L.cite)}</h3>${cite}
  </section>`;
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
})();
