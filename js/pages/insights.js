// insights.html: the paper, visualised, with all its references.
import { loadContent } from '../content.js';
import { esc, fill } from '../ui/dom.js';
import { frame } from './common.js';
import { scenariosHTML, bindScenarios } from './scenarios.js';
import { driversHTML, bridgeHTML, matrixHTML } from './drivers.js';
import { wildcardHTML } from './wildcard.js';
import { fiveHTML, shapeHTML } from './fivemoves.js';
import { evidenceHTML, askHTML } from './evidence.js';
import { sectionNav } from './sectionNav.js';
import { abbrNotes } from './abbr.js';

const note = n => `<a href="#ref-${n}" aria-label="Note ${n}">${n}</a>`;
/** Footnote numbers; runs of 3+ consecutive notes collapse to "26–34". */
const sup = refs => {
  if (!refs || !refs.length) return '';
  const out = [];
  for (let i = 0; i < refs.length; i++) {
    let j = i; while (j + 1 < refs.length && refs[j + 1] === refs[j] + 1) j++;
    if (j - i >= 2) { out.push(`${note(refs[i])}–${note(refs[j])}`); i = j; } else out.push(note(refs[i]));
  }
  return `<sup>${out.join(', ')}</sup>`;
};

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
  frame(C, 'insights');
  const I = C.insights, L = C.ui.insights_page, O = C.outcomes.outcomes, P = C.refs.paper;
  const cite = `<p class="cite">${esc(C.refs.source)}</p>`;
  document.getElementById('doc').innerHTML = `
  <section class="hero panel slide" id="intro">
    <div class="hero-grid">
      <aside class="paper-cite">
        <p class="kind">${esc(P.kind)}</p>
        <p class="org"><em>${esc(P.org)}</em></p>
        <h1 class="ptitle">${esc(P.title)}</h1>
        <p class="authors">${esc(P.authors)}</p>
        <p class="advisor">${esc(P.advisor)}</p>
        <p class="date">${esc(P.date)}</p>
      </aside>
      <div>${I.hero.lede.map(t => `<p class="lede">${esc(t)}</p>`).join('')}
        <p class="key">${esc(I.key_message)}</p>
        <p class="cta"><a class="btn-ghost" href="index.html">${esc(L.play)}</a></p></div>
    </div>
  </section>

  ${evidenceHTML(I)}

  ${bridgeHTML(I, O, L)}

  ${driversHTML(I, L, sup)}

  ${scenariosHTML(I, O, L, sup)}

  ${wildcardHTML(I, O, L, sup)}

  ${matrixHTML(I, O, L)}

  ${fiveHTML(I, O, L)}

  ${shapeHTML(I, O)}

  ${askHTML(I, L)}

  <section class="slide endmatter" id="more">
  ${I.limits ? `<div class="gloss-wrap"><details><summary><span class="h">${esc(I.limits.title)}</span></summary><ul class="limits">${I.limits.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details></div>` : ''}
  <div class="gloss-wrap"><details><summary><span class="h">${esc(L.glossary)}</span><span class="muted">${esc(fill(L.glossary_show, { n: C.glossary.length }))}</span></summary>
    <table class="gloss"><thead><tr><th scope="col">${esc(L.metaphor)}</th><th scope="col">${esc(L.term)}</th><th scope="col">${esc(L.def)}</th></tr></thead>
    <tbody>${C.glossary.map(([a, b, d, r]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(d || '')}${sup(r)}</td></tr>`).join('')}</tbody></table></details>
  </div>

  <div class="gloss-wrap refs-wrap" id="references"><details id="refsBox"><summary><span class="h">${esc(L.refs)}</span><span class="muted">${esc(fill(L.refs_show, { n: C.refs.references.length }))}</span></summary>
    <div class="refs"><ol>${C.refs.references.map(r => `<li id="ref-${r.n}" value="${r.n}">${linkify(r.text, r.urls)}</li>`).join('')}</ol>
    <h3>${esc(L.cite)}</h3>${cite}</div></details>
  </div>
  </section>`;
  // Footnote links open the collapsed references, then jump to the note.
  const openRef = id => { const li = id && id.startsWith('ref-') && document.getElementById(id); if (!li) return; document.getElementById('refsBox').open = true; li.scrollIntoView({ block: 'center' }); };
  document.getElementById('doc').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#ref-"]'); if (!a) return;
    e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); openRef(a.getAttribute('href').slice(1));
  });
  document.getElementById('tokens').textContent = L.tokens;
  sectionNav(document.getElementById('doc'), L.secnav);
  abbrNotes(document.getElementById('doc'), I.abbr);
  const open = bindScenarios(document.getElementById('futures'), O, I.futures);
  document.querySelectorAll('#bridge [data-go]').forEach(b => b.addEventListener('click', () => {
    open(b.dataset.go);
    document.getElementById('futures').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) scrollTo(0, 0);
  if (location.hash) { const id = location.hash.slice(1); if (id.startsWith('ref-')) openRef(id); else { const t = document.getElementById(id); if (t) t.scrollIntoView(); } }
})();
