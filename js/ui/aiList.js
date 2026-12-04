// AI players list. Click a player during the deal window to see its likely offer.
import { esc, fill, patch, iconBox, termLine } from './dom.js';
import { leanIndex } from '../ai.js';
import { dealOf } from '../state.js';

const statusClass = s => (/deal|pool/.test(s) ? 'deal' : /ready|locked|picked/.test(s) ? 'ready' : 'other');

/** AI players actively offering the human a deal this round (from the round's AI status lines). */
export function dealOffers(C, state) {
  const st = C.rounds[state.round].ai_status;
  return C.roles.filter(r => r.id !== state.role).filter((r, i) => statusClass(st[i] || '') === 'deal');
}

function dealButton(ui, state, r) {
  const deal = dealOf(state);
  if (deal === r.id) return `<span class="taken">${esc(ui.ai.taken)}</span><span class="muted small">${esc(ui.ai.deal_hint)}</span>`;
  if (state.phase !== 'deal') return '';
  if (deal != null) return `<span class="muted small">${esc(ui.ai.one_deal)}</span>`;
  return `<button type="button" class="btn take" data-act="deal" data-id="${r.id}" data-k="deal-${r.id}">${esc(ui.ai.take)}</button><span class="muted small">${esc(ui.ai.deal_hint)}</span>`;
}

export function renderAiList(el, C, state, openId) {
  const ui = C.ui, others = C.roles.filter(r => r.id !== state.role);
  const rd = C.rounds[state.round];
  const picks = state.aiPicks[state.round];
  const rows = others.map((r, i) => {
    let st = rd.ai_status[i] || '';
    if (state.phase === 'decide') st = ui.ai.locked;
    if (state.phase === 'disaster' && picks) st = ui.ai.picked;
    if (dealOf(state) === r.id) st = ui.ai.deal_status;
    const open = openId === r.id, offering = state.phase === 'deal' && dealOf(state) == null && statusClass(st) === 'deal';
    const d = r.dec[picks && picks[r.id] != null ? picks[r.id] : leanIndex(r)];
    const offer = open ? `<div class="offer" id="offer-${r.id}"><span class="k">${esc(fill(ui.ai.offer_kicker, { name: r.name }))}</span>` +
      `<b>${esc(d.t)}</b><span class="muted">${esc(d.d)}</span>${termLine(d.term)}${dealButton(ui, state, r)}</div>` : '';
    return `<button type="button" class="r${offering ? ' offering' : ''}" data-act="ai" data-id="${r.id}" data-k="ai-${r.id}" aria-expanded="${open}" aria-controls="offer-${r.id}">` +
      `${iconBox(r, 28, 17, 8)}<span style="min-width:0;flex:1"><span class="n">${esc(r.name)}</span><span class="s ${statusClass(st)}">${esc(st)}</span></span>${offering ? `<span class="badge-deal">${esc(ui.ai.offer_badge)}</span>` : ''}</button>${offer}`;
  }).join('');
  patch(el, `<div class="hd"><span class="kicker">${esc(ui.ai.title)}</span><span>${esc(ui.ai.sub)}</span></div>${rows}`);
}
