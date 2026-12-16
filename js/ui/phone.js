// Phone layout (≤640 px, portrait). A round goes one step at a time:
// Climate News (the disaster fills the screen) → the event card → the deal card → the decision cards → Impact.
// After the news the map is hidden, since it does nothing on a phone. The game logic is shared with the laptop
// layout; this module only draws the phone's own pieces.
import { esc, fill, patch, pills, dealIcon } from './dom.js';
import { face } from './mara.js';
import { PHASES, deckOf, myDeck, myCard, dealOf, offerFrom, meters, islandGap, isLastRound } from '../state.js';
import { playerItems, dealOffers } from './aiList.js';

const MQ = matchMedia('(max-width:640px)');
export const isPhone = () => MQ.matches;

const $ = id => document.getElementById(id);
const COLS = ['#5eead4', '#fbbf24', '#63b3ed', '#f87171'];
const QCOL = { tl: '#f6ad55', tr: '#2dd4bf', bl: '#ef4444', br: '#a78bfa' };
const first = s => (String(s).match(/^.*?[.!?](?=\s|$)/) || [s])[0];

let C = null, cb = {}, ix = 0, ixRound = -1, clock = '', from = null, shownImpact = '';

export const phoneIx = () => ix;
export function phoneClock(t) { clock = t; const n = $('phClock'); if (n && n.textContent !== t) n.textContent = t; }
/** Before a move is locked in: remember where the world stood, so the Impact screen can animate from there. */
export function markImpactFrom(S) { from = { pos: S.hist[S.hist.length - 1], m: meters(S), gap: islandGap(S).gap, round: S.round }; }

export function initPhone(content, callbacks) {
  C = content; cb = callbacks;
  document.body.classList.toggle('phone', MQ.matches);
  MQ.addEventListener('change', () => { document.body.classList.toggle('phone', MQ.matches); cb.render(); });
  // Cards: the one in the middle of the row is the one you are looking at.
  document.addEventListener('scroll', e => {
    const t = e.target;
    if (t instanceof Element && t.matches('#tray .cards') && isPhone()) { clearTimeout(t._st); t._st = setTimeout(() => settle(t), 90); }
    if (t instanceof Element && t.matches('.end .pgs')) syncTabs(t);
    if (t instanceof Element) hint(t);
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'ph-nodeal') cb.toDecide();
    else if (a === 'ph-card') toCard(Number(b.dataset.n));
    else if (a === 'card' && isPhone()) { const n = Number(b.dataset.i); requestAnimationFrame(() => toCard(n)); } // tapping a card at the edge brings it to the middle (after the redraw)
    else if (a === 'ph-pg') { const s = document.querySelector('.end .pgs'), n = Number(b.dataset.n); if (s) s.scrollTo({ left: n * s.clientWidth, behavior: 'smooth' }); }
  });
  addEventListener('resize', () => { if (isPhone()) place(); });
}

function toCard(n) {
  const row = document.querySelector('#tray .cards'), k = row && row.children[n];
  if (k) row.scrollTo({ left: k.offsetLeft - (row.clientWidth - k.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function settle(row) {
  const kids = [...row.children], mid = row.scrollLeft + row.clientWidth / 2;
  let best = 0, d = Infinity;
  kids.forEach((k, i) => { const c = k.offsetLeft + k.offsetWidth / 2, dd = Math.abs(c - mid); if (dd < d) { d = dd; best = i; } });
  if (best !== ix) { ix = best; cb.settle(ix); cb.render(); }
}

function syncTabs(s) {
  const n = Math.round(s.scrollLeft / Math.max(1, s.clientWidth));
  document.querySelectorAll('.end .ptabs button').forEach((b, i) => b.setAttribute('aria-selected', String(i === n)));
}

/** Scroll hint: a soft fade at the bottom edge plus a "↓ more" chip while there is more below. */
function hint(el) {
  if (!el || !isPhone() || !el.matches || !el.matches('.evcard, .mara, .phimp, .phdeal, .end .pg, .gloss, .wild')) return;
  el.dataset.more = C.ui.phone.more;
  el.classList.toggle('scrolly', el.scrollHeight > el.clientHeight + el.scrollTop + 6);
}

/** Pop-ups open right under the news bar (--nb); Mara's preview rides just above the cards. */
function place() {
  const clip = $('clip'), tk = $('phTaken');
  if (clip && !clip.hidden) document.body.style.setProperty('--nb', Math.round(clip.getBoundingClientRect().bottom) + 'px');
  // The event card sits in the middle of the space between the news bar and the status panel.
  const ev = $('event'), nb = clip && !clip.hidden ? clip.getBoundingClientRect().bottom : 150;
  const stEl = $('phStat');
  if (ev && !ev.hidden && stEl && !stEl.hidden && ev.scrollHeight > innerHeight - (innerHeight - stEl.getBoundingClientRect().top) - nb - 18) stEl.hidden = true; // short phone: the event card needs the room
  if (ev && !ev.hidden) { const sbPx = $('phStat') && !$('phStat').hidden ? innerHeight - $('phStat').getBoundingClientRect().top : 0, room = innerHeight - sbPx - nb - 18; document.body.style.setProperty('--evt', Math.round(nb + 8 + Math.max(0, (room - ev.offsetHeight) / 2)) + 'px'); }
  const st = $('phStat'); document.body.style.setProperty('--sb', st && !st.hidden ? Math.round(innerHeight - st.getBoundingClientRect().top) + 'px' : '0px');
  if (tk && !tk.hidden) document.body.style.setProperty('--nb2', Math.round(tk.getBoundingClientRect().bottom) + 'px');
  else document.body.style.removeProperty('--nb2');
}

export function renderPhone(S) {
  const on = isPhone() && !!S, ph = S && S.phase, ui = C.ui.phone;
  ['phTop', 'phDeal', 'phImpact', 'phTaken', 'phStat'].forEach(id => { $(id).hidden = !on; });
  if (!on) { delete document.body.dataset.ph; document.body.classList.remove('nomap'); if (S == null) { ix = 0; ixRound = -1; from = null; } return; }
  if (S.round !== ixRound) { ixRound = S.round; ix = 0; }
  const R = C.roles.find(r => r.id === S.role), items = playerItems(C, S);
  const evOpen = !!(S.ev && S.ev.open), maraSheet = S.mara && S.mara.open && S.mara.tag !== C.ui.mara.tags.pick;
  // One step at a time: the cards only appear in Decide; the map only while the news (or the wildcard) plays.
  document.body.dataset.ph = ph;
  document.body.classList.toggle('nomap', ph === 'deal' || ph === 'decide' || ph === 'disaster' || (ph === 'cartoon' && (evOpen || maraSheet)));

  // Line 1: Round 1 of 3 · Deal ●●○○ · 0:24, and the pause button.
  // The event card belongs to the news: while it is open the status line still says News (the deal clock waits).
  const stepPh = evOpen ? 'cartoon' : ph;
  const cur = PHASES.indexOf(stepPh), pdots = PHASES.map((p, i) => `<i class="${i <= cur ? 'on' : ''}"></i>`).join('');
  const step = ph === 'debrief' ? '' : `<span class="sep">·</span><b>${esc(ui.phases[stepPh] || '')}</b>${cur >= 0 ? `<span class="pp" aria-hidden="true">${pdots}</span>` : ''}`;
  const l1 = `<div class="l1"><span class="st">${esc(fill(ui.round, { n: Math.min(S.round + 1, C.rounds.length), total: C.rounds.length }))}${step}` +
    (ph === 'debrief' || evOpen ? '' : `<span class="sep">·</span><span class="ck" id="phClock">${esc(clock)}</span>`) + `</span>` +
    (ph === 'debrief' ? '' : `<button type="button" class="pz" data-act="pause" aria-label="${esc(C.ui.pause.btn)}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2" width="3" height="10" rx="1" fill="currentColor"/><rect x="8" y="2" width="3" height="10" rx="1" fill="currentColor"/></svg></button>`) + `</div>`;
  // Line 2: your role, then the other players' readiness dots (a flashing dot has a deal for you).
  const dots = items.map(({ r, st, offering, ready }) =>
    `<span class="pdot${ready ? ' on' : ''}${offering ? ' offer' : ''}" style="--c:${r.color}" role="img" aria-label="${esc(`${r.name}: ${offering ? C.ui.ai.offering : st}`)}"></span>`).join('');
  // The news and the event card: a status panel at the bottom (where 2040 is heading + the four world bars).
  // The rest of the round: a tiny copy of the square at the end of the player row.
  const showStat = (ph === 'cartoon' || evOpen) && !maraSheet;
  const now = S.hist[S.hist.length - 1];
  const tiny = showStat ? '' : `<span class="phq" role="img" aria-label="${esc(C.ui.map.title)}">${quads()}<b style="left:${now.x}%;bottom:${now.y}%"></b></span>`;
  const l2 = `<div class="l2"><span class="mine" style="--c:${R.color}"><i></i>${esc(R.short || R.name)}</span><span class="pdots" aria-label="${esc(ui.players)}">${dots}</span>${tiny}</div>`;
  $('phStat').hidden = !showStat;
  if (showStat) status(S, now); else $('phStat')._html = null;
  patch($('phTop'), l1 + (ph === 'debrief' ? '' : l2));
  $('phTop').hidden = ph === 'debrief';

  // The deal card: opens by itself after the news (and the event card), right under the news bar. Take one, or none.
  const taken = dealOf(S), showDeal = ph === 'deal' && taken == null && !evOpen && !maraSheet;
  $('phDeal').hidden = !showDeal;
  if (showDeal) {
    const offers = dealOffers(C, S).slice(0, 3);
    patch($('phDeal'), `<h2 class="h">${dealIcon(18)} ${esc(ui.deal_title)}</h2><p class="ds">${esc(ui.deal_sub)}</p>` +
      offers.map(r => { const o = offerFrom(S, r.id); return `<div class="drow" style="--c:${r.color}"><div class="dt"><span class="who">${esc(r.short || r.name)}</span><b>${esc(o.t)}</b><span class="dd">${esc(first(o.d))}</span><span class="fx">${pills(o.fx || [])}</span></div>` +
        `<button type="button" class="btn take" data-act="deal" data-id="${r.id}">${esc(ui.take)}</button></div>`; }).join('') +
      `<button type="button" class="btn2 nodeal" data-act="ph-nodeal">${esc(ui.no_deal)}</button>`);
  } else $('phDeal')._html = null;

  // The deal you took: its own bar under the news bar for the rest of the round.
  const showTaken = taken != null && (ph === 'decide' || ph === 'deal') && !evOpen;
  $('phTaken').hidden = !showTaken;
  if (showTaken) { const tr = C.roles.find(r => r.id === taken), o = offerFrom(S, taken); patch($('phTaken'), `<span class="ic" style="color:${tr.color}">${dealIcon(16)}</span><span><b>${esc(fill(ui.deal_taken, { name: tr.short || tr.name }))}</b>${o ? ` · ${esc(o.t)}` : ''}</span>`); }

  // Decide: a line that asks for the move on top, then the cards, Mara's reaction to the card in view, the dots, Lock in.
  const deck = myDeck(S), row = document.querySelector('#tray .cards'), tray = $('tray');
  if (tray && !tray.querySelector('.phask')) tray.insertAdjacentHTML('afterbegin', `<div class="phask"><h2 class="h">${esc(ui.ask)}</h2><p>${esc(ui.ask_sub)}</p></div>`);
  if (row && row._ix !== ix) { row._ix = ix; const k = row.children[ix]; if (k) row.scrollLeft = k.offsetLeft - (row.clientWidth - k.offsetWidth) / 2; }
  if (row) {
    [...row.children].forEach((k, i) => k.classList.toggle('inview', i === ix));
    // Keyboard focus follows the card in view (without scrolling), so a redraw never pulls the row back to another card.
    const fa = document.activeElement;
    if (fa && fa.parentElement === row && fa !== row.children[ix] && row.children[ix]) row.children[ix].focus({ preventScroll: true });
    let mm = row.parentElement.querySelector('.phm'), dd = row.parentElement.querySelector('.cdots');
    if (!mm) { mm = document.createElement('div'); mm.className = 'phm'; mm.setAttribute('aria-live', 'polite'); row.after(mm); }
    if (!dd) { dd = document.createElement('div'); dd.className = 'cdots'; mm.after(dd); }
    const d = deck[ix], mh = d ? `<span class="f">${face(d.mood || 'neutral', 34)}</span><p>“${esc(d.mara)}”</p>` : '';
    if (mm._html !== mh) { mm._html = mh; mm.innerHTML = mh; }
    const html = deck.map((_, i) => `<button type="button" data-act="ph-card" data-n="${i}" aria-label="${esc(fill(ui.card_n, { n: i + 1, total: deck.length }))}"${i === ix ? ' aria-current="true"' : ''}></button>`).join('');
    if (dd._html !== html) { dd._html = html; dd.innerHTML = html; }
  }

  place();

  // Impact: the square with the dot moving, four bars counting up, your private goal, the hidden cost, Mara, Next.
  const showI = ph === 'disaster' && S.who;
  $('phImpact').hidden = !showI;
  if (showI) impact(S, R); else { $('phImpact')._html = null; shownImpact = ''; }
  document.querySelectorAll('.evcard, .mara, .phdeal, .end .pg').forEach(hint); // Impact: Next stays pinned at the bottom instead
}

const quads = () => ['tl', 'tr', 'bl', 'br'].map(q => `<i style="--qc:${QCOL[q]}"></i>`).join('');
function status(S, now) {
  const m = meters(S), v = [m.money, m.control, m.covered, islandGap(S).gap], q = C.outcomes.outcomes[(now.y >= 50 ? 't' : 'b') + (now.x >= 50 ? 'r' : 'l')];
  const el = $('phStat'); el.setAttribute('aria-label', C.ui.map.title);
  patch(el, `<div class="sq" aria-hidden="true">${quads()}<b style="left:${now.x}%;bottom:${now.y}%"></b></div>` +
    `<div class="sv"><p class="sh">${esc(C.ui.map.title)} <span style="color:${q.color}">${esc(q.name)}</span></p>` +
    `<ul>${C.ui.map.mini.map(([h], i) => `<li><span>${esc(h)}</span><span class="bar"><i style="width:${v[i]}%;background:${COLS[i]}"></i></span><b>${v[i]}</b></li>`).join('')}</ul></div>`);
}

function impact(S, R) {
  const ui = C.ui.phone, now = S.hist[S.hist.length - 1], m = meters(S), gap = islandGap(S).gap;
  const f = from && from.round === S.round ? from : { pos: S.hist[Math.max(0, S.hist.length - 2)], m, gap };
  const bar = (h, i, a, b, col, bad) => `<li><span class="bh">${esc(h)}</span><span class="bar" role="meter" aria-label="${esc(h)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${b}"><i style="background:${col};width:${a}%" data-to="${b}"></i></span><b class="dv" data-d="${b - a}"${bad ? ' data-bad="1"' : ''}>±0</b></li>`;
  const v0 = [f.m.money, f.m.control, f.m.covered, f.gap], v1 = [m.money, m.control, m.covered, gap];
  const bars = C.ui.map.mini.map(([h], i) => bar(h, i, v0[i], v1[i], COLS[i], i === 3)).join('');
  const goal = `<div class="igoal" style="--c:${R.color}"><span class="gk">${esc(ui.goal)}</span><p>${esc(R.goal)}</p><ul class="ibars">${R.m.map((h, i) => bar(h, i, f.m.mine[i], m.mine[i], i ? '#fbbf24' : R.color)).join('')}</ul></div>`;
  const mine = myCard(S);
  // Waited, or the clock ran out with nothing picked: say so first, as the laptop does, so doing nothing has a visible cost.
  const tu = C.ui.tray, auto = mine && mine.idle ? `<p class="autolock" role="note">${S.auto ? '⏱ ' : ''}${fill(esc(S.auto ? tu.timeout : tu.waited), { t: `<b>${esc(mine.t)}</b>` })} ${esc(mine.d)}</p>` : '';
  const hid = mine && mine.hidden && mine.hidden.length ? `<p class="hidcost"><b>⚠ ${esc(ui.hidden)}:</b> ${mine.hidden.map(x => `<span class="pill b">${esc(x.a)} ${esc(x.n)}</span>`).join(' ')}</p>` : '';
  const O = C.outcomes.outcomes, sq = ['tl', 'tr', 'bl', 'br'].map(q => `<i class="q" style="--qc:${QCOL[q]}"><span>${esc(O[q].name)}</span></i>`).join('');
  // The arrow from where the world stood to where it is now (drawn once the dot has moved). The square is 100×100, y up.
  const x0 = f.pos.x, y0 = 100 - f.pos.y, x1 = now.x, y1 = 100 - now.y, L = Math.hypot(x1 - x0, y1 - y0), k = L > 9 ? (L - 6) / L : 0;
  const arrow = k ? `<svg class="iarrow" viewBox="0 0 100 100" aria-hidden="true"><defs><marker id="iah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>` +
    `<line x1="${x0}" y1="${y0}" x2="${x0 + (x1 - x0) * k}" y2="${y0 + (y1 - y0) * k}" pathLength="1" marker-end="url(#iah)"/></svg>` : '';
  const mara = S.mara && S.mara.line ? `<div class="im"><span class="f">${face(S.mara.mood, 44)}</span><p>${esc(S.mara.line)}</p></div>` : '';
  const key = S.round + '|' + S.hist.length;
  patch($('phImpact'), `<p class="kicker">${esc(fill(ui.impact, { n: S.round + 1 }))}</p><p class="isub">${esc(ui.impact_sub)}</p>` +
    `<div class="isq" role="img" aria-label="${esc(C.ui.map.title)}">${sq}${arrow}<span class="ghost" style="left:${f.pos.x}%;bottom:${f.pos.y}%"></span><span class="dot" style="left:${f.pos.x}%;bottom:${f.pos.y}%" data-x="${now.x}" data-y="${now.y}"></span></div>` +
    `${auto}<ul class="ibars">${bars}</ul>${goal}${hid}${mara}` +
    `<button type="button" class="btn inext" data-act="next">${esc(isLastRound(S) ? ui.see2040 : ui.next)}</button>`);
  if (shownImpact === key) return;
  shownImpact = key;
  const el = $('phImpact'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollTop = 0;
  const go = () => {
    const dot = el.querySelector('.dot'); if (dot) { dot.style.left = dot.dataset.x + '%'; dot.style.bottom = dot.dataset.y + '%'; }
    const ar = el.querySelector('.iarrow'); if (ar) ar.classList.add('on');
    el.querySelectorAll('.ibars i').forEach(i => { i.style.width = i.dataset.to + '%'; });
    const dv = [...el.querySelectorAll('.dv')], t0 = performance.now(), T = reduce ? 0 : 1200;
    const step = t => {
      const k = T ? Math.min(1, (t - t0) / T) : 1;
      dv.forEach(n => { const d = Number(n.dataset.d), v = Math.round(d * k); n.textContent = (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v); const good = n.dataset.bad ? d < 0 : d > 0; n.className = 'dv ' + (d === 0 ? '' : good ? 'up' : 'dn'); });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  requestAnimationFrame(() => requestAnimationFrame(go));
}
