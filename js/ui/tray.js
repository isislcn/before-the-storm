// Decision tray: round title, news/phase note, 3 decision cards (or "who gained what"), main button.
import { esc, fill, patch, pills, termLine, dealIcon } from './dom.js';
import { eventDue, whoGained, isLastRound, dealOf, deckOf, myDeck, myCard, offerFrom, meters } from '../state.js';
import { previous, delta } from './status.js';
import { dealOffers } from './aiList.js';
import { isPhone } from './phone.js';

function whoHtml(C, state) {
  const ui = C.ui.who, w = whoGained(state), picks = state.aiPicks[state.round] || {};
  const row = g => {
    const x = w[g], items = x.gains.map(f => `<span class="pill g">${esc(f.a)} ${esc(f.n)}</span>`).join(' ') +
      '';
    const costs = x.costs.length ? `<span class="costs"><span class="cl">${esc(ui.cost)}</span>${x.costs.map(f => `<span class="pill b">${esc(f.a)} ${esc(f.n)}</span>`).join(' ')}</span>` : '';
    return `<div class="row"><b>${esc(ui.rows[g])}</b>${items || `<span class="muted">${esc(ui.nothing)}</span>`}${costs}</div>`;
  };
  const deal = (state.deals || [])[state.round];
  const ai = C.roles.filter(r => picks[r.id] != null && !r.merged).map(r => `<li>${fill(esc(ui.ai_row), { name: `<b>${esc(r.name)}</b>`, t: esc(((r.id === deal && offerFrom(state, r.id)) || deckOf(r, state.round, state.seed)[picks[r.id]]).t) })}${r.id === deal ? ` <span class="pill g">${esc(ui.deal)}</span>` : ''}</li>`).join('');
  // The hidden cost of the player's own move (tempting cards show only their upside until now).
  const mine = myCard(state);
  const hid = mine && mine.hidden && mine.hidden.length ? `<div class="hidcost" role="note"><b>⚠ ${esc(ui.hidden)}:</b> ${mine.hidden.map(f => `<span class="pill b">${esc(f.a)} ${esc(f.n)}</span>`).join(' ')}</div>` : '';
  // Your private goal this round: your two meters, with the change since the round began.
  const R = C.roles.find(r => r.id === state.role), m = meters(state).mine, pm = (previous(state) || { mine: [] }).mine;
  const goal = `<div class="row goal" style="--c:${R.color}"><b>${esc(ui.goal)}</b>${R.m.map((n, i) => `<span class="gm">${esc(n)} <b>${m[i]}</b> ${delta(m[i], pm[i]) || '<span class="dl">±0</span>'}</span>`).join('')}</div>`;
  const auto = mine && mine.idle ? `<div class="autolock" role="note">${state.auto ? '⏱ ' : ''}${fill(esc(state.auto ? ui.timeout : ui.waited), { t: `<b>${esc(mine.t)}</b>` })} ${esc(mine.d)}</div>` : '';
  return `<div class="gained" aria-label="${esc(ui.title)}">${auto}${hid}${goal}<span class="kicker">${esc(ui.title)}</span>` +
    ['islands', 'funders', 'market'].map(row).join('') +
    `<details data-k="who-ai"><summary>${esc(ui.ai_title)}</summary><ul>${ai}</ul></details></div>`;
}

/** Deal window: the open offers as big buttons (or the deal you took). */
function dealStrip(C, state) {
  const ui = C.ui.tray, taken = dealOf(state);
  if (taken != null) {
    const r = C.roles.find(x => x.id === taken);
    return `<div class="deals done"><span class="dealt" style="--c:${r.color}">${dealIcon(15)} ${esc(fill(ui.deal_taken, { name: r.name }))}</span><span class="note">${esc(ui.deal_next)}</span></div>`;
  }
  const offers = dealOffers(C, state);
  return `<div class="ask dealask"><span class="aar" aria-hidden="true">${dealIcon(15)}</span><b>${esc(ui.deal_ask)}</b></div><div class="deals"><span class="lbl">${esc(ui.deal_lbl)}</span>` +
    offers.map(r => `<button type="button" class="dchip" data-act="ai" data-id="${r.id}" data-k="dchip-${r.id}" style="--c:${r.color}">${esc(r.short || r.name)} →</button>`).join('') +
    `<span class="muted">${esc(ui.deal_more)}</span></div>`;
}

// Decide: a clear call to pick a card (laptop; the phone has its own line), then a nudge toward Lock in.
const askHtml = (ui, state) => state.sel == null
  ? `<div class="ask"><span class="aar" aria-hidden="true">↓</span><b>${esc(ui.ask)}</b><span class="note">${esc(ui.decide_note)}</span></div>`
  : state.round > 0 ? `<div class="note">${esc(ui.decide_note)}</div>` // the "now lock it in" nudge is for round 1 only
  : `<div class="ask picked"><b>${esc(ui.ask_lock)}</b><span class="aar" aria-hidden="true">→</span></div>`;

export function renderTray(el, C, state) {
  const ui = C.ui.tray, R = C.roles.find(r => r.id === state.role), rd = C.rounds[state.round], ph = state.phase;
  const locked = ph === 'disaster', canPick = ph === 'deal' || ph === 'decide';
  const note = locked ? ui.locked_note : ph === 'deal' ? ui.deal_note : ph === 'decide' ? ui.decide_note : fill(ui.news, { news: rd.news });
  let btn;
  if (locked) btn = `<button type="button" class="btn" data-act="next" data-k="main">${esc(isLastRound(state) ? ui.see2040 : ui.next)}</button>`;
  else if (ph === 'deal') btn = dealOf(state) != null // leave the deal window early; once a deal is taken this is the next step, in gold
    ? `<button type="button" class="btn dealsdone go" data-act="deals-done" data-k="main">${esc(ui.deals_done)}</button>`
    : `<button type="button" class="btn2 lg dealsdone" data-act="deals-done" data-k="main">${esc(ui.deals_done)}</button>`;
  else if (ph === 'cartoon') btn = ''; // Climate News: nothing to press yet
  else { // choosing to do nothing is a move too: Wait and see sits beside Lock in (laptop) or under it (phone)
    const wait = ph === 'decide' ? `<button type="button" class="btn2 lg waitsee" data-act="wait" data-k="wait" title="${esc(ui.wait_tip)}">${esc(ui.wait)}</button>` : '';
    const lock = `<button type="button" class="btn" data-act="lock" data-k="main"${ph === 'decide' && (state.sel != null || isPhone()) ? '' : ' disabled'}>${esc(isPhone() ? ui.lock_long : ui.lock)}</button>`;
    btn = isPhone() ? lock + wait : wait + lock;
  }
  const open = el.querySelector('details[open]') != null;
  const body = locked && state.who ? whoHtml(C, state) :
    `<div class="cards" role="group" aria-label="${esc(fill(ui.title, { n: state.round + 1, years: rd.years, name: R.name }))}">` + myDeck(state).map((d, i) => {
      const on = state.sel === i;
      return `<button type="button" class="card${locked && !on ? ' dim' : ''}" data-act="card" data-i="${i}" data-k="card-${i}" aria-pressed="${on}"${canPick ? '' : ' disabled'}>` +
        `<span class="t">${esc(d.t)}</span><span class="d">${esc(d.d)}</span>` +
        `<span class="fx">${pills(d.fx)}</span><span class="rt">${esc(d.term)}</span></button>`;
    }).join('') + `</div>`;
  el.classList.toggle('asking', ph === 'decide' && state.sel == null); // decide: card edges shimmer until one is picked
  el.classList.toggle('lockready', ph === 'decide' && state.sel != null); // a card is picked: the Lock in button's edge shimmers
  el.classList.toggle('dealt', ph === 'deal' && dealOf(state) != null); // deal taken: the cards shimmer slowly, the next step is the move
  el.classList.toggle('r1', state.round === 0);
  // Laptop: the decision cards stay hidden through Climate News and until the round's event card is answered or folded away.
  const evUp = (ph === 'cartoon' || ph === 'deal') && (eventDue(state) || !!(state.ev && state.ev.open));
  const peek = !isPhone() && (ph === 'cartoon' || evUp);
  el.classList.toggle('peek', peek);
  if (el._peek && !peek && (ph === 'deal' || ph === 'decide')) { el.classList.add('rise'); clearTimeout(el._rt); el._rt = setTimeout(() => el.classList.remove('rise'), 1000); }
  el._peek = peek;
  el.classList.toggle('glassy', canPick); // deal/decide: cards float over the map, translucent until picked
  const changed = patch(el, `<div class="hd"><div><div class="h">${esc(fill(ui.title, { n: state.round + 1, years: rd.years, name: R.name }))}</div>` +
    (ph === 'deal' ? dealStrip(C, state) : ph === 'decide' ? askHtml(ui, state) : `<div class="note">${esc(note)}</div>`) + `</div><div class="hbtns">${btn}</div></div><div id="trayBody" class="tbody">${body}</div>`);
  if (changed && open) { const d = el.querySelector('details'); if (d) d.open = true; }
}
