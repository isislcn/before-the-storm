// 2040 debrief: outcome, Mara in 2040, the player's moves, the five moves that hold up, buttons.
import { esc, patch, rgba } from './dom.js';
import { face } from './mara.js';
import { outcome, deckOf, offerFrom } from '../state.js';

export function renderDebrief(el, C, state, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.end, q = outcome(state), O = C.outcomes.outcomes[q], R = C.roles.find(r => r.id === state.role);
  const card = (role, r, i) => deckOf(role, r, state.seed)[i];
  const made = new Set(state.picks.map((i, r) => card(R, r, i).term));
  const dealLine = r => {
    const id = (state.deals || [])[r], ap = state.aiPicks[r] || {}, role = C.roles.find(x => x.id === id);
    return role && ap[id] != null ? `<span class="term">${esc(ui.deal)}: ${esc(role.name)} → ${esc((offerFrom(state, id, r) || card(role, r, ap[id])).t)}</span>` : '';
  };
  const moves = state.picks.map((i, r) => `<li class="mv"><b>${esc(ui.round.replace('{n}', r + 1))}</b><span>${esc(card(R, r, i).t)}<span class="term">${esc(card(R, r, i).term)}</span>${dealLine(r)}</span></li>`);
  if (state.wild.choice != null) {
    const o = C.wildcard.options[state.wild.choice];
    moves.splice(state.wild.round, 0, `<li class="mv"><b style="color:#ffb7a3">${esc(ui.wild)}</b><span>${esc(o.t)}<span class="term">${esc(o.term)}</span></span></li>`);
  }
  const five = C.insights.five_moves.map(m => {
    const on = (m.terms || []).some(t => made.has(t));
    return `<li><span class="ck${on ? ' on' : ''}" aria-hidden="true">✓</span><span>${esc(m.t)}<span class="g">${esc(m.game)}</span></span>${on ? '<span class="sr-only">(you made this move)</span>' : ''}</li>`;
  }).join('');
  const changed = patch(el, `<span class="kicker">${esc(ui.kicker)}</span>` +
    `<h2 class="h name" style="color:${O.color}">${esc(O.name)}</h2><p>${esc(O.text)}</p>` +
    `<span class="term">${esc(q === 'bl' ? ui.note_ours : ui.note_paper)}</span>` +
    `<div class="mbox">${face(q === 'tr' || q === 'tl' ? 'happy' : 'worried', 52)}<div><span class="tag">${esc(ui.mara)}</span><q>${esc(O.mara)}</q></div></div>` +
    `<div class="cols"><div><h3>${esc(ui.moves)}</h3><ol>${moves.join('')}</ol></div>` +
    `<div><h3>${esc(ui.five)}</h3><span class="term">${esc(ui.five_sub)}</span><ul class="five">${five}</ul></div></div>` +
    `<div class="acts"><button type="button" class="btn teal" data-act="again" data-k="again">${esc(ui.again)}</button>` +
    `<a class="btn2 lg" href="insights.html">${esc(ui.insights)}</a></div>`);
  el.style.borderTop = `4px solid ${O.color}`;
  el.style.boxShadow = `0 10px 40px rgba(0,0,0,.35), 0 0 0 1px ${rgba(O.color, 0.15)}`;
  if (changed) { const h = el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
