// AI players list. Click a player during the deal window to see its likely offer.
import { esc, fill, patch, iconBox, termLine } from './dom.js';
import { leanIndex } from '../ai.js';

const statusClass = s => (/deal|pool/.test(s) ? 'deal' : /ready|locked|picked/.test(s) ? 'ready' : 'other');

export function renderAiList(el, C, state, openId) {
  const ui = C.ui, others = C.roles.filter(r => r.id !== state.role);
  const rd = C.rounds[state.round];
  const picks = state.aiPicks[state.round];
  const rows = others.map((r, i) => {
    let st = rd.ai_status[i] || '';
    if (state.phase === 'decide') st = ui.ai.locked;
    if (state.phase === 'disaster' && picks) st = ui.ai.picked;
    const open = openId === r.id;
    const d = r.dec[picks && picks[r.id] != null ? picks[r.id] : leanIndex(r)];
    const offer = open ? `<div class="offer" id="offer-${r.id}"><span class="k">${esc(fill(ui.ai.offer_kicker, { name: r.name }))}</span>` +
      `<b>${esc(d.t)}</b><span class="muted">${esc(d.d)}</span>${termLine(ui, d.term)}</div>` : '';
    return `<button type="button" class="r" data-act="ai" data-id="${r.id}" data-k="ai-${r.id}" aria-expanded="${open}" aria-controls="offer-${r.id}">` +
      `${iconBox(r, 32, 19, 9)}<span style="min-width:0;flex:1"><span class="n">${esc(r.name)}</span><span class="s ${statusClass(st)}">${esc(st)}</span></span></button>${offer}`;
  }).join('');
  patch(el, `<div class="hd"><span class="kicker">${esc(ui.ai.title)}</span><span>${esc(ui.ai.sub)}</span></div>${rows}`);
}
