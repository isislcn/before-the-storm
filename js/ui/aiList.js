// Players bar (under the news bar): one small circle per other player in its role colour.
// Empty = still choosing, solid = ready; a flashing circle is offering you a deal (click it to find the offer on the map).
// Narrow screens (no map popups) keep the full list, where the offers live.
import { esc, fill, patch, iconBox, termLine } from './dom.js';
import { leanIndex } from '../ai.js';
import { dealOf, deckOf, roundOffers, offerFrom } from '../state.js';

const statusClass = s => (/deal|pool/.test(s) ? 'deal' : /ready|locked|picked/.test(s) ? 'ready' : 'other');

/** AI players actively offering the human a deal this round (from the round's AI status lines). */
export function dealOffers(C, state) {
  return roundOffers(state).map(o => C.roles.find(r => r.id === o.from)).filter(Boolean);
}

function dealButton(ui, state, r) {
  const deal = dealOf(state);
  if (deal === r.id) return `<span class="taken">${esc(ui.ai.taken)}</span>`;
  if (state.phase !== 'deal') return '';
  if (deal != null) return `<span class="muted small">${esc(ui.ai.one_deal)}</span>`;
  return `<button type="button" class="btn take" data-act="deal" data-id="${r.id}" data-k="deal-${r.id}">${esc(ui.ai.take)}</button>`;
}

/** Each other player's status line for this phase. */
function statusOf(ui, state, rd, r, i, picks) {
  const offer = offerFrom(state, r.id);
  let st = offer ? ui.ai.offering : rd.ai_status[i] || '';
  if (!offer && statusClass(st) === 'deal') st = ui.ai.ready; // only partners with an offer for your role say they are offering
  if (state.phase === 'decide') st = ui.ai.locked;
  if (state.phase === 'disaster' && picks) st = ui.ai.picked;
  if (dealOf(state) === r.id) st = ui.ai.deal_status;
  return st;
}

/** Every other seated player: its status line, whether it is offering you a deal now, and whether it is ready. */
export function playerItems(C, state) {
  const ui = C.ui, others = C.roles.filter(r => r.id !== state.role && !r.merged);
  const rd = C.rounds[state.round], picks = state.aiPicks[state.round];
  const free = state.phase === 'deal' && dealOf(state) == null;
  return others.map(r => {
    const i = C.roles.filter(x => x.id !== state.role).indexOf(r);
    const st = statusOf(ui, state, rd, r, i, picks), offering = free && !!offerFrom(state, r.id);
    return { r, st, offering, ready: statusClass(st) === 'ready' || dealOf(state) === r.id };
  });
}

export function renderAiList(el, C, state, openId) {
  const ui = C.ui, picks = state.aiPicks[state.round], narrow = window.innerWidth < 900;
  const items = playerItems(C, state);
  const nOffer = items.filter(x => x.offering).length;
  el.classList.toggle('narrow', narrow);
  if (!narrow) {
    const dots = items.map(({ r, st, offering, ready }) => {
      const lab = `${r.name}: ${offering ? ui.ai.offering : st}`;
      const cls = `pd${ready ? ' on' : ''}${offering ? ' offer' : ''}`, sty = `style="--c:${r.color}"`;
      return offering
        ? `<button type="button" class="${cls}" ${sty} data-act="ai" data-id="${r.id}" data-k="ai-${r.id}" aria-label="${esc(lab)}" title="${esc(lab)}"></button>`
        : `<span class="${cls}" ${sty} role="img" aria-label="${esc(lab)}" title="${esc(lab)}"></span>`;
    }).join('');
    patch(el, `<span class="kicker">${esc(ui.ai.title)}</span><span class="pdots">${dots}</span>` +
      (nOffer ? `<span class="aioff">${esc(nOffer === 1 ? ui.ai.offering_1 : fill(ui.ai.offering_n, { n: nOffer }))}</span>` : ''));
    return;
  }
  const rows = items.map(({ r, st, offering }) => {
    const open = openId === r.id, offer = offerFrom(state, r.id);
    const deck = deckOf(r, state.round, state.seed), d = deck[picks && picks[r.id] != null ? picks[r.id] : leanIndex(r, deck)];
    const x = offer || d;
    const panel = open ? `<div class="offer" id="offer-${r.id}"><span class="k">${esc(fill(offer ? ui.ai.deal_kicker : ui.ai.offer_kicker, { name: r.name }))}</span>` +
      `<b>${esc(x.t)}</b><span class="muted">${esc(x.d)}</span>${termLine(x.term)}${offer ? dealButton(ui, state, r) : ''}</div>` : '';
    return `<button type="button" class="r${offering ? ' offering' : ''}" data-act="ai" data-id="${r.id}" data-k="ai-${r.id}" aria-expanded="${open}" aria-controls="offer-${r.id}">` +
      `${iconBox(r, 28, 17, 8)}<span style="min-width:0;flex:1"><span class="n">${esc(r.name)}</span><span class="s ${statusClass(st)}">${esc(st)}</span></span></button>${panel}`;
  }).join('');
  patch(el, `<div class="hd"><span class="kicker">${esc(ui.ai.title)}</span>` + (nOffer ? `<span class="aioff">${esc(nOffer === 1 ? ui.ai.offering_1 : fill(ui.ai.offering_n, { n: nOffer }))}</span>` : '') + `</div>${rows}`);
}
