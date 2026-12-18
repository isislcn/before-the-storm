// Insights page: the evidence brief (findings slide + ten-cases slide), and the closing ask of UNOSSC.
import { esc, inline } from '../ui/dom.js';

/** "Ten cases … (tap to open)" → title + small hint. */
const split = t => { const m = /^(.*?)\s*\(([^)]+)\)$/.exec(t); return m ? [m[1], m[2]] : [t, '']; };

/** Key finding in two tones: first sentence muted, the rest bright, with one word in amber. */
function findingHTML(E) {
  if (E.finding.includes('**')) return inline(E.finding) + (E.finding_src ? `<cite>${esc(E.finding_src)}</cite>` : ''); // a quote, highlights in **…**
  const m = /^(.*?[.!?])\s+(.*)$/.exec(E.finding);
  if (!m) return esc(E.finding);
  let rest = esc(m[2]);
  if (E.finding_em) rest = rest.replace(esc(E.finding_em), `<em>${esc(E.finding_em)}</em>`);
  return `<span class="f1">${esc(m[1])}</span> <span class="f2">${rest}</span>`;
}

/** Closing line and link to the brief; either can be left out (link.hidden hides the button). */
function bridge(E) {
  const link = E.link && !E.link.hidden ? `<a class="btn-ghost" href="${esc(E.link.href)}" target="_blank" rel="noopener">${esc(E.link.label)} →</a>` : '';
  return E.bridge || link ? `<div class="ebridge">${E.bridge ? `<p>${esc(E.bridge)}</p>` : ''}${link}</div>` : '';
}

export function evidenceHTML(I) {
  const E = I.evidence, [casesTitle, casesHint] = split(E.cases_title);
  const stats = E.stats.map(s => `<div class="estat"><span class="v h">${esc(s.value)}</span><span class="l">${esc(s.label)}</span>${s.note ? `<span class="n">${esc(s.note)}</span>` : ''}</div>`).join('');
  const chans = E.channels.map((c, i) => `<div class="chan"><span class="no">${i + 1}</span><b>${esc(c.name)}</b><span>${esc(c.eases)}</span></div>`).join('');
  const groups = E.case_groups.map(g => `<div class="cgroup${/caution/i.test(g.mechanism) ? ' warn' : ''}"><h3>${esc(g.mechanism)}</h3>` +
    g.cases.map(c => `<details class="case"><summary><span class="ch"><b>${esc(c.name)}</b><span class="rg">${esc(c.region)}</span></span>${c.gist ? `<span class="gist">${esc(c.gist)}</span>` : ''}</summary>` +
      `<p>${esc(c.what)}</p><p class="lesson">${esc(c.lesson)}</p></details>`).join('') + `</div>`).join('');
  const list = (title, items, cls, tag) => `<div class="elist ${cls}"><h3>${esc(title)}</h3><${tag}>${items.map(t => `<li>${esc(t)}</li>`).join('')}</${tag}></div>`;
  return `<section id="evidence" class="slide">${E.kicker ? `<p class="ekicker">${esc(E.kicker)}</p>` : ''}<h2 class="h">${esc(E.title)}</h2>
    <p class="finding">${findingHTML(E)}</p>
    <div class="estats">${stats}</div>
    <h3 class="esub">${esc(E.channels_title)}</h3><div class="chans">${chans}</div></section>
  <section id="cases" class="slide"><h2 class="h">${esc(casesTitle)}${casesHint ? ` <small class="hint muted">${esc(casesHint)}</small>` : ''}</h2>${E.cases_sub ? `<p class="intro">${esc(E.cases_sub)}</p>` : ''}
    <div class="cgroups">${groups}</div>
    <div class="erow">${list(E.gaps_title, E.gaps, 'gaps', 'ul')}${list(E.recs_title, E.recs, 'recs', 'ol')}</div>
    ${bridge(E)}</section>`;
}

export function askHTML(I, L) {
  const A = I.ask, S = A.simulation;
  const lesson = x => typeof x === 'string' ? esc(x) : `<b>${esc(x.k)}</b> ${esc(x.t)}`;
  return `<section id="ask" class="slide"><h2 class="h">${esc(A.title)}</h2><p class="intro">${esc(A.lede)}</p>
    <ol class="asks">${A.items.map((x, i) => `<li><span class="no">${i + 1}</span><div><b>${esc(x.head)}</b><span>${x.em ? esc(x.body).replace(esc(x.em), `<strong>${esc(x.em)}</strong>`) : esc(x.body)}</span></div></li>`).join('')}</ol>
    ${A.others ? `<div class="who">${A.others.map(w => `<div><span class="k">${esc(w.h)}</span>${esc(w.t)}</div>`).join('')}</div>` : ''}
    <div class="simlearn"><h3>${esc(S.title)}</h3><ul>${S.items.map(t => `<li>${lesson(t)}</li>`).join('')}</ul></div>
    ${A.key ? `<div class="wfoot"><p class="key-line">${esc(A.key)}</p>${A.ask ? `<p class="ask"><span>${esc(L.ask)}</span>${esc(A.ask)}</p>` : ''}</div>` : ''}</section>`;
}
