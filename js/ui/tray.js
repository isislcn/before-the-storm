// Decision tray: round title, news/phase note, 3 decision cards (or "who gained what"), main button.
import { esc, fill, patch, pills, termLine } from './dom.js';
import { whoGained, isLastRound, dealOf, deckOf, offerFrom } from '../state.js';
import { dealOffers } from './aiList.js';

function whoHtml(C, state) {
  const ui = C.ui.who, w = whoGained(state), picks = state.aiPicks[state.round] || {};
  const row = g => {
    const x = w[g], items = x.gains.map(f => `<span class="pill g">${esc(f.a)} ${esc(f.n)}</span>`).join(' ') +
      (x.costs.length ? ` <span class="muted">${esc(ui.cost)}</span> ` + x.costs.map(f => `<span class="pill b">${esc(f.a)} ${esc(f.n)}</span>`).join(' ') : '');
    return `<div class="row"><b>${esc(ui.rows[g])}</b>${items || `<span class="muted">${esc(ui.nothing)}</span>`}</div>`;
  };
  const deal = (state.deals || [])[state.round];
  const ai = C.roles.filter(r => picks[r.id] != null).map(r => `<li>${fill(esc(ui.ai_row), { name: `<b>${esc(r.name)}</b>`, t: esc(((r.id === deal && offerFrom(state, r.id)) || deckOf(r, state.round)[picks[r.id]]).t) })}${r.id === deal ? ` <span class="pill g">${esc(ui.deal)}</span>` : ''}</li>`).join('');
  return `<div class="gained" aria-label="${esc(ui.title)}"><span class="kicker">${esc(ui.title)}</span>` +
    ['islands', 'funders', 'market'].map(row).join('') +
    `<details data-k="who-ai"><summary>${esc(ui.ai_title)}</summary><ul>${ai}</ul></details></div>`;
}

/** Deal window: the open offers as big buttons (or the deal you took). */
function dealStrip(C, state) {
  const ui = C.ui.tray, taken = dealOf(state);
  if (taken != null) {
    const r = C.roles.find(x => x.id === taken);
    return `<div class="deals done"><span class="pill g">${esc(fill(ui.deal_taken, { name: r.name }))}</span><span class="muted">${esc(C.ui.ai.deal_hint)}</span></div>`;
  }
  const offers = dealOffers(C, state);
  return `<div class="deals"><span class="lbl">${esc(ui.deal_lbl)}</span>` +
    offers.map(r => `<button type="button" class="dchip" data-act="ai" data-id="${r.id}" data-k="dchip-${r.id}" style="--c:${r.color}">${esc(r.short || r.name)} →</button>`).join('') +
    `<span class="muted">${esc(ui.deal_more)}</span></div>`;
}

export function renderTray(el, C, state) {
  const ui = C.ui.tray, R = C.roles.find(r => r.id === state.role), rd = C.rounds[state.round], ph = state.phase;
  const locked = ph === 'disaster', canPick = ph === 'deal' || ph === 'decide';
  const note = locked ? ui.locked_note : ph === 'deal' ? ui.deal_note : ph === 'decide' ? ui.decide_note : fill(ui.news, { news: rd.news });
  let btn;
  if (locked) btn = `<button type="button" class="btn" data-act="next" data-k="main">${esc(isLastRound(state) ? ui.see2040 : ui.next)}</button>`;
  else btn = `<button type="button" class="btn" data-act="lock" data-k="main"${ph === 'decide' && state.sel != null ? '' : ' disabled'}>${esc(ui.lock)}</button>`;
  const open = el.querySelector('details[open]') != null;
  const body = locked && state.who ? whoHtml(C, state) :
    `<div class="cards" role="group" aria-label="${esc(fill(ui.title, { n: state.round + 1, years: rd.years, name: R.name }))}">` + deckOf(R, state.round).map((d, i) => {
      const on = state.sel === i;
      return `<button type="button" class="card${locked && !on ? ' dim' : ''}" data-act="card" data-i="${i}" data-k="card-${i}" aria-pressed="${on}"${canPick ? '' : ' disabled'}>` +
        `<span class="t">${esc(d.t)}</span><span class="d">${esc(d.d)}</span>` +
        `<span class="rt">${esc(d.term)}</span><span class="fx">${pills(d.fx)}</span></button>`;
    }).join('') + `</div>`;
  const evBtn = rd.event && ph !== 'cartoon' ? `<button type="button" class="btn2 evbtn" data-act="event-open" data-k="event-open">${esc(C.ui.event.reopen)}</button>` : '';
  const changed = patch(el, `<div class="hd"><div><div class="h">${esc(fill(ui.title, { n: state.round + 1, years: rd.years, name: R.name }))}</div>` +
    (ph === 'deal' ? dealStrip(C, state) : `<div class="note">${esc(note)}</div>`) + `</div><div class="hbtns">${evBtn}${btn}</div></div>${body}`);
  if (changed && open) { const d = el.querySelector('details'); if (d) d.open = true; }
}
