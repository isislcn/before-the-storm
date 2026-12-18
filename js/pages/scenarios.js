// Insights page: the four futures as a stack of cards with arrows, tabs, keys and swipe.
import { esc, fill } from '../ui/dom.js';

const QUADS = ['tl', 'tr', 'bl', 'br'];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Tiny 2×2 map with this card's quadrant filled. */
function quadIcon(id) {
  const pos = { tl: [0, 0], tr: [1, 0], bl: [0, 1], br: [1, 1] };
  return `<svg class="qicon" viewBox="0 0 56 56" aria-hidden="true">` +
    QUADS.map(q => `<rect x="${4 + pos[q][0] * 25}" y="${4 + pos[q][1] * 25}" width="23" height="23" rx="4" class="${q === id ? 'on' : ''}"/>`).join('') +
    `</svg>`;
}

function visual(v, L) {
  const head = `<p class="vt">${esc(v.title)}</p>`;
  if (v.type === 'flow') {
    return `<figure class="vis flow">${head}<ol>${v.steps.map(s => `<li><b>${esc(s.t)}</b><small>${esc(s.term)}</small></li>`).join('')}</ol>` +
      `<figcaption>${esc(v.foot)}</figcaption></figure>`;
  }
  if (v.type === 'loop') { // two vicious circles: each list ends by feeding its own first step
    // A 4-step cycle drawn clockwise: 1 → 2 ↓ 3 ← 4 ↑ (back to 1). DOM order stays 1–4 for screen readers.
    const loop = s => `<div class="lp"><h5>${esc(s.h)}</h5><div class="cyc"><ol>${s.steps.map((t, i) => `<li class="s${i + 1}">${esc(t)}</li>`).join('')}</ol>` +
      `<span class="a a1" aria-hidden="true">→</span><span class="a a2" aria-hidden="true">↓</span><span class="a a3" aria-hidden="true">←</span><span class="a a4" aria-hidden="true">↑</span></div></div>`;
    return `<figure class="vis loop">${head}<div class="cols">${loop(v.a)}${loop(v.b)}</div>${v.foot ? `<figcaption>${esc(v.foot)}</figcaption>` : ''}</figure>`;
  }
  if (v.type === 'split') {
    const side = s => `<div><h5>${esc(s.h)}</h5><ul>${s.lines.map(l => `<li class="${l.ok ? 'ok' : 'no'}"><span aria-hidden="true">${l.ok ? '✓' : '✗'}</span>${esc(l.t)}</li>`).join('')}</ul></div>`;
    return `<figure class="vis split">${head}<div class="cols">${side(v.a)}${side(v.b)}</div></figure>`;
  }
  return `<figure class="vis bars">${head}${v.bars.map(b =>
    `<div class="bar"><span class="bl">${esc(b.t)}</span><span class="track"><i style="width:${b.v}%"></i></span><span class="ar ${(b.good ?? b.up) ? 'good' : 'bad'}">${b.up ? '↑' : '↓'}</span></div>`).join('')}` +
    `<figcaption>${esc(L.illus)}</figcaption></figure>`;
}

const list = (items, cls = '') => `<ul class="pts ${cls}">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

function card(f, o, i, total, L, sup) {
  const badge = f.avoid && f.path ? ` <span class="avoid-badge">${esc(L.avoid)}</span>` : '';
  const head = `<header class="sc-head">${quadIcon(f.id)}<div><p class="kicker">${esc(f.n)} · ${esc(f.axes)}${badge}</p>` +
    `<h3 style="color:${o.color}">${esc(o.name)}${sup(f.refs)}</h3><p class="tagline">${esc(f.tagline)}</p></div>` +
    `<span class="count">${esc(fill(L.count, { n: i + 1, total }))}</span></header>`;
  if (f.avoid && !f.path) { // short form, for a scenario that is not built out
    return `<article class="scard avoid" style="--c:${o.color}" id="future-${f.id}" aria-label="${esc(o.name)}">${head}
      <p class="avoid-note"><span class="avoid-badge">${esc(L.avoid)}</span> ${esc(f.note)}</p>
      <div class="sc-body"><div>${visual(f.visual, L)}</div>
      <div><h4>${esc(L.looks)}</h4>${list(f.looks)}<h4>${esc(f.act_label)}</h4><p><a href="#five">${esc(f.act_link)}</a></p></div></div></article>`;
  }
  const path = `<h4>${esc(L.path)}</h4><ol class="path">${f.path.map(p => `<li><span class="y">${esc(p.y)}</span><span>${esc(p.t)}${sup(p.refs)}</span></li>`).join('')}</ol>`;
  return `<article class="scard${f.avoid ? ' avoid' : ''}" style="--c:${o.color}" id="future-${f.id}" aria-label="${esc(o.name)}">${head}
    <blockquote class="vig"><span class="when">${esc(f.vignette.when)}</span>${esc(f.vignette.text)}</blockquote>
    <div class="sc-body">
      <div>${visual(f.visual, L)}${path}</div>
      <div><h4>${esc(L.looks)}</h4>${list(f.looks)}
        <h4>${esc(L.watch)}</h4>${list(f.watch, 'watch')}
        <h4>${esc(f.act_label)}</h4>${list(f.act, 'act')}</div>
    </div>
    <div class="sc-foot"><p class="key-line">${esc(f.key)}</p>${f.block ? `<details class="block"><summary>${esc(f.block_label)}</summary><div class="pop">${list(f.block, 'blk')}${sup(f.block_refs)}</div></details>` : ''}</div></article>`;
}

/** HTML for the whole section. Call bindScenarios() after it is in the DOM. */
export function scenariosHTML(I, O, L, sup) {
  const F = I.futures, total = F.length;
  const tabs = F.map((f, i) => `<button type="button" class="stab" data-i="${i}" style="--c:${O[f.id].color}"><i aria-hidden="true"></i>${esc(O[f.id].name)}</button>`).join('');
  return `<section id="futures" class="slide"><h2 class="h">${esc(L.futures)}</h2>
    <div class="deck" role="region" aria-roledescription="carousel" aria-label="${esc(L.deck)}" tabindex="0">
      <div class="deck-nav">
        <button type="button" class="arrow prev" aria-label="${esc(L.prev)}">←</button>
        <div class="stabs">${tabs}</div>
        <button type="button" class="arrow next" aria-label="${esc(L.next)}">→</button>
      </div>
      <div class="stack">${F.map((f, i) => card(f, O[f.id], i, total, L, sup)).join('')}</div>
      <p class="sr" aria-live="polite"></p>
      <p class="hint muted">${esc(L.nav_hint)}</p>
    </div></section>`;
}

export function bindScenarios(root, O, F) {
  const cards = [...root.querySelectorAll('.scard')], tabs = [...root.querySelectorAll('.stab')];
  const live = root.querySelector('.sr'), stack = root.querySelector('.stack');
  let cur = -1;
  function go(i, dir = 1) {
    i = (i + cards.length) % cards.length;
    if (i === cur) return;
    cards.forEach((c, k) => { c.classList.toggle('off', k !== i); c.setAttribute('aria-hidden', k !== i); c.classList.remove('in-next', 'in-prev'); });
    if (cur >= 0 && !reduce.matches) { void cards[i].offsetWidth; cards[i].classList.add(dir > 0 ? 'in-next' : 'in-prev'); }
    tabs.forEach((t, k) => t.setAttribute('aria-current', k === i ? 'true' : 'false'));
    stack.style.setProperty('--c2', O[F[(i + 1) % F.length].id].color);
    stack.style.setProperty('--c3', O[F[(i + 2) % F.length].id].color);
    if (cur >= 0) live.textContent = `${O[F[i].id].name}, ${i + 1} / ${cards.length}`;
    cur = i;
  }
  root.querySelector('.prev').addEventListener('click', () => go(cur - 1, -1));
  root.querySelector('.next').addEventListener('click', () => go(cur + 1, 1));
  tabs.forEach((t, k) => t.addEventListener('click', () => go(k, k >= cur ? 1 : -1)));
  root.querySelector('.deck').addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { go(cur + 1, 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(cur - 1, -1); e.preventDefault(); }
  });
  let x0 = null;
  stack.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  stack.addEventListener('pointerup', e => {
    if (x0 == null) return; const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  const fromHash = F.findIndex(f => location.hash === '#future-' + f.id);
  go(fromHash >= 0 ? fromHash : 0);
  /** Open a card by future id (used by the bridge 2×2). */
  return id => { const k = F.findIndex(f => f.id === id); if (k >= 0) go(k, k >= cur ? 1 : -1); };
}
