// Glossary drawer: plain words first, technical term underneath. Non-modal, so it can stay open beside the briefing or the game.
import { esc } from './dom.js';

export function renderGlossary(el, C) {
  const g = C.ui.gloss;
  el.innerHTML = `<div class="g-hd"><div><h2 class="h" id="glossH">${esc(g.title)}</h2><p class="muted">${esc(g.sub)}</p></div>
    <button type="button" class="gx" data-act="gloss-close" aria-label="${esc(g.close)}">✕</button></div>
    <button type="button" class="btn teal gback" data-act="gloss-close">${esc(g.back)}</button>
    <dl>${C.glossary.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
}

export function toggleGlossary(el, open = el.hidden) {
  el.hidden = !open;
  if (open) el.querySelector('.gx').focus();
}
