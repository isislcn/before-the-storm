// 2040 debrief: outcome, Mara in 2040, the player's moves, the five moves that hold up, buttons.
import { esc, inline, patch, rgba, fill, iconBox } from './dom.js';
import { face } from './mara.js';
import { outcome, deckOf, myCard, offerFrom, prepBefore } from '../state.js';
import { isPhone } from './phone.js';

export function renderDebrief(el, C, state, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.end, q = outcome(state), O = C.outcomes.outcomes[q], R = C.roles.find(r => r.id === state.role);
  const card = (role, r, i) => role.id === state.role ? myCard(state, r) : deckOf(role, r, state.seed)[i];
  const made = new Set(state.picks.map((i, r) => card(R, r, i).term));
  const dealLine = r => {
    const id = (state.deals || [])[r], ap = state.aiPicks[r] || {}, role = C.roles.find(x => x.id === id);
    return role && ap[id] != null ? `<span class="term">${esc(ui.deal)}: ${esc(role.name)} → ${esc((offerFrom(state, id, r) || card(role, r, ap[id])).t)}</span>` : '';
  };
  // What a move did later: its delayed or unintended consequence, with the costs that were hidden on the card.
  const later = c => c.later ? `<span class="later"><b>${esc(ui.later)}</b> ${esc(c.later)}${(c.hidden || []).map(h => ` <span class="pill ${h.g ? 'g' : 'b'}">${esc(h.a)} ${esc(h.n)}</span>`).join('')}</span>` : '';
  const moves = state.picks.map((i, r) => { const c = card(R, r, i); return `<li class="mv"><b>${esc(ui.round.replace('{n}', r + 1))}</b><span>${esc(c.t)}<span class="term">${esc(c.term)}</span>${later(c)}${dealLine(r)}</span></li>`; });
  // The wildcard on its own: your call, its effect, and the delayed effect of moves that prepared for it (or didn't).
  let wild = '';
  if (state.wild.choice != null) {
    const o = C.wildcard.options[state.wild.choice], wi = state.hist.findIndex(p => p.k === 'W'), a = state.hist[wi - 1], b = state.hist[wi];
    const sg = v => (v > 0 ? '▲ +' : v < 0 ? '▼ −' : '± ') + Math.abs(Math.round(v));
    const fx = a && b ? `<span class="wfx"><span class="${b.x >= a.x ? 'up' : 'dn'}">${sg(b.x - a.x)} ${esc(C.ui.wild.fx_x)}</span><span class="${b.y >= a.y ? 'up' : 'dn'}">${sg(b.y - a.y)} ${esc(C.ui.wild.fx_y)}</span></span>` : '';
    const prep = prepBefore({ ...state, round: state.wild.round });
    wild = `<div class="wbox"><h3>${esc(ui.wild_title)} <small>${esc(ui.round.replace('{n}', state.wild.round))} → ${esc(ui.round.replace('{n}', state.wild.round + 1))}</small></h3>` +
      `<div class="wrow"><b>${esc(ui.wild_call)}</b><span>${esc(o.t)}<span class="term">${esc(o.term)}</span></span></div>` +
      `<div class="wrow"><b>${esc(ui.wild_effect)}</b>${fx}</div>` +
      `<div class="wrow"><b>${esc(ui.wild_delay)}</b>` + (prep.length ? `<ul>${prep.map(p => `<li class="${p.good ? 'g' : 'b'}"><span aria-hidden="true">${p.good ? '✓' : '✗'}</span> ${esc(p.t)} <small>(${esc(ui.round.replace('{n}', p.round + 1))}, ${p.good ? '+3' : '−3'})</small></li>`).join('')}</ul>` : `<span class="muted">${esc(ui.wild_none)}</span>`) + `</div></div>`;
  }
  const five = C.insights.five_moves.map(m => {
    const on = (m.terms || []).some(t => made.has(t));
    const t = m.kw ? esc(m.t).replace(esc(m.kw), `<strong>${esc(m.kw)}</strong>`) : esc(m.t);
    return `<li><span class="ck${on ? ' on' : ''}" aria-hidden="true">✓</span><span>${t}<span class="g">${esc(m.game)}</span></span>${on ? '<span class="sr-only">(you made this move)</span>' : ''}</li>`;
  }).join('');
  const head = `<span class="kicker">${esc(ui.kicker)}</span>` +
    `<h2 class="h name" style="color:${O.color}">${esc(O.name)}</h2><p class="otext">${esc(O.text)}</p>` +
    `<div class="mbox">${face(q === 'tr' || q === 'tl' ? 'happy' : 'worried', 52)}<div><span class="tag">${esc(ui.mara)}</span><q>${esc(O.mara)}</q></div></div>`;
  // A reminder of who you were, right above your moves.
  const you = `<p class="played" style="--c:${R.color}">${iconBox(R, 26, 16, 7)}<span>${esc(fill(ui.played, { name: R.pick_name || R.long || R.name }))}</span></p>`;
  const quote = ui.five_quote ? `<blockquote class="bquote wide"><p>${inline(ui.five_quote)} <a class="qsrc" href="insights.html#references">${esc(ui.five_cite || '')} ↗</a></p></blockquote>` : '';
  const acts = `<div class="acts"><button type="button" class="btn teal" data-act="again" data-k="again">${esc(ui.again)}</button>` +
    `<a class="btn2 lg" href="insights.html">${esc(ui.insights)}</a></div>`;
  let changed;
  if (isPhone()) { // two swipeable pages: your 2040 (with Mara and your moves) · what holds up
    const P = C.ui.phone.pages, nx = n => `<button type="button" class="btn2 pnext" data-act="ph-pg" data-n="${n}">${esc(P[n])} ›</button>`, tabs = P.map((t, i) => `<button type="button" role="tab" data-act="ph-pg" data-n="${i}" aria-selected="${i === 0}">${esc(t)}</button>`).join('');
    changed = patch(el, `<div class="ptabs" role="tablist">${tabs}</div><div class="pgs">` +
      `<section class="pg" aria-label="${esc(P[0])}">${head}${you}<h3>${esc(ui.moves)}</h3><ol>${moves.join('')}</ol>${wild}${nx(1)}</section>` +
      `<section class="pg" aria-label="${esc(P[1])}"><h3>${esc(ui.five)}</h3><span class="term">${esc(ui.five_sub)}</span><ul class="five">${five}</ul>${quote}${acts}</section></div>`);
  } else changed = patch(el, head +
    `<div class="cols"><div>${you}<h3>${esc(ui.moves)}</h3><ol>${moves.join('')}</ol>${wild}</div>` +
    `<div><h3>${esc(ui.five)}</h3><span class="term">${esc(ui.five_sub)}</span><ul class="five">${five}</ul></div></div>` + quote + acts);
  el.style.borderTop = `4px solid ${O.color}`;
  el.style.boxShadow = `0 10px 40px rgba(0,0,0,.35), 0 0 0 1px ${rgba(O.color, 0.15)}`;
  if (changed) { const h = el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
