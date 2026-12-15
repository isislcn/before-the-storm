// Boots the game: loads content, creates the 3D world, runs the round loop.
import { loadContent } from './content.js';
import { applyLite } from './lite.js';
import * as G from './state.js';
import { createTimer, fmt } from './timer.js';
import { createWorld, reducedMotion } from './world.js';
import { save, load } from './save.js';
import { fill, inline } from './ui/dom.js';
import { renderHeader, setTimer } from './ui/header.js';
import { renderPhaseStrip } from './ui/phaseStrip.js';
import { renderRolePanel, sizeRolePanel, setRoleFolded } from './ui/rolePanel.js';
import { renderMiniMeters } from './ui/miniMeters.js';
import { renderAiList, dealOffers } from './ui/aiList.js';
import { renderFutureMap, renderMiniMap } from './ui/futureMap.js';
import { renderMeters } from './ui/meters.js';
import { renderGaps } from './ui/gaps.js';
import { renderClipStrip } from './ui/clipStrip.js';
import { renderTray } from './ui/tray.js';
import { renderMara } from './ui/mara.js';
import { renderEvent } from './ui/event.js';
import { renderWildcard, setWildTime, flashMs } from './ui/wildcard.js';
import { renderDebrief } from './ui/debrief.js';
import { renderPicker } from './ui/picker.js';
import { renderBeams } from './ui/beams.js';
import { renderPings } from './ui/pings.js';
import { renderDealPops } from './ui/dealPops.js';
import { renderWildFx, placeWildFx } from './ui/wildFx.js';
import { renderCover, hideFsTip } from './ui/cover.js';
import { renderBrief } from './ui/brief.js';
import { renderGlossary, toggleGlossary } from './ui/glossary.js';
import { createGuide, guideSeen, setGuideMode } from './ui/guide.js';
import { createCoverBg } from './ui/coverBg.js';
import { createCoverCursor } from './ui/coverCursor.js';
import { watchAIS } from './ui/aisTip.js';
import { createFlatMap } from './ui/flatMap.js';
import { initPhone, renderPhone, isPhone, phoneClock, markImpactFrom, phoneIx } from './ui/phone.js';
import { renderPause } from './ui/pause.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const urlSeed = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) >>> 0 : null;
const urlWild = { 2: 1, 3: 2 }[params.get('wild')];

let quickMode = false; // chosen on the cover: Quick game or Full game
let lastRole = null, lastHidden = '', mapFolded = true; // the right column folded to a mini map
let C, S = null, world, timer, clipSt, aiOpen = null, momentT = 0, wildT = 0, foldT = 0, lastSpoken = -1, lastSpots = [];
let nextSeed = urlSeed ?? (Date.now() >>> 0);
let wildStep = 0; // after the wildcard vote: 0 = the result card, 1 = Mara (one at a time)
let paused = null; // ms left on the clock while the game is paused (tab hidden or ⏸)
const MAP_LIFT = 32; // CSS px (about 1/3 inch)
const NEWS_DROP = 48; // laptop, Climate News: the clip sits 1/2 inch lower while the decision cards are hidden
const CLIP_LAPTOP = 7, EVENT_FOLD = 6000; // laptop: seconds of disaster in Climate News; an unanswered event card folds into the news bar
let screen = 'cover', beat = 0, guide, resumeS = null, coverBg, coverCur, flat = null; // before a game: cover → brief (Mara's story + how to play) → picker

function set(s) { S = s; save(S); render(); }

function render() {
  const inGame = !!S, ph = S && S.phase;
  document.body.classList.toggle('in-game', inGame);
  document.body.classList.toggle('picking', inGame && (ph === 'deal' || ph === 'decide')); // room under the cards for Mara's preview
  renderHeader($('header'), C, { pill: !S ? -1 : ph === 'debrief' ? 3 : S.round, guide: inGame && ph !== 'debrief' && ph !== 'wildcard' });
  const onCover = !S && (screen === 'cover' || screen === 'brief');
  renderCover($('cover'), C, onCover, resumeS);
  document.body.classList.toggle('on-cover', !S && screen === 'cover');
  document.body.classList.toggle('on-picker', !S && screen === 'picker');
  if (onCover) coverBg.start(); else coverBg.stop();
  if (!S && screen === 'cover') coverCur.start(); else coverCur.stop(); // the ring stays off over Mara's story
  renderBrief($('brief'), C, !S && screen === 'brief', beat);
  renderPicker($('picker'), C, !S && screen === 'picker');
  syncFlatMap(!S && screen === 'picker');
  lift();
  renderBeams($('beams'), C, lastSpots, S && S.role);
  const hid = C.roles.filter(r => r.merged).map(r => r.id).join();
  if (world && hid !== lastHidden) { lastHidden = hid; world.hideBeams(hid ? hid.split(',') : []); }
  if (world && (S ? S.role : null) !== lastRole) { lastRole = S ? S.role : null; world.setRole(lastRole); }
  ['phase', 'left', 'right'].forEach(id => { $(id).hidden = !inGame; });
  $('aiList').hidden = !inGame || ph === 'debrief';
  $('clip').hidden = !inGame || ph === 'debrief';
  $('tray').hidden = !inGame || ph === 'debrief' || ph === 'wildcard';
  const voted = inGame && ph === 'wildcard' && S.wild.done;
  const evOpen = inGame && !!(S.ev && S.ev.open) && ph !== 'wildcard' && ph !== 'debrief';
  renderEvent($('event'), C, S, evOpen);
  renderMara($('mara'), C, S || {}, inGame && !evOpen && S.mara.open && (ph !== 'wildcard' || (voted && wildStep === 1)) && ph !== 'debrief' && !(isPhone() && ph === 'disaster')); // phone: Mara speaks on the Impact screen
  renderWildcard($('wildcard'), C, inGame && ph === 'wildcard' && !voted, S && S.role, S);
  renderWildFx($('wildfx'), C, S, voted && S.wild.choice != null && !(isPhone() && wildStep === 1), isPhone() && wildStep === 0);
  placeWildFx($('wildfx'), $('mara'));
  $('rtab').setAttribute('aria-label', C.ui.map.fold); $('rtab').title = C.ui.map.fold;
  renderDebrief($('end'), C, S, inGame && ph === 'debrief');
  if (!inGame || ph === 'debrief') { $('minimap').hidden = true; $('rtab').hidden = true; $('minimeters').hidden = true; document.body.classList.remove('rfold'); }
  if (!inGame || ph === 'debrief') renderDealPops($('dealpops'), C, S, lastSpots);
  renderPause($('pause'), C, inGame && paused != null);
  if (!inGame) { renderPhone(S); setTimer(C.ui.timer.players_ready, C.ui.timer.players_ready_value, false); return; }
  if (ph === 'debrief') setTimer(C.ui.timer.over, C.ui.timer.over_value, false);
  renderPhaseStrip($('phase'), C, S);
  renderRolePanel($('rolePanel'), C, S);
  renderAiList($('aiList'), C, S, aiOpen);
  renderFutureMap($('futureMap'), C, S);
  document.body.classList.toggle('rfold', mapFolded);
  // Laptop debrief: the card's right edge lines up with the end of the phase strip (the Impact step) above it.
  $('end').style.right = ph === 'debrief' && window.innerWidth >= 900 ? Math.round(window.innerWidth - $('phase').getBoundingClientRect().right) + 'px' : '';
  $('rtab').hidden = mapFolded || $('right').hidden || ph === 'debrief';
  if (!$('rtab').hidden) { const r = $('futureMap').getBoundingClientRect(); $('rtab').style.top = Math.round(r.top + r.height / 2) + 'px'; }
  renderMiniMap($('minimap'), C, S, mapFolded && window.innerWidth >= 900);
  renderMeters($('meters'), C, S);
  renderGaps($('gaps'), C, S);
  if (ph !== 'debrief') { renderTray($('tray'), C, S); renderClipStrip($('clip'), C, clipSt, world.current(), S); }
  sizeRolePanel($('rolePanel'), $('clip'));
  placeEvent();
  renderMiniMeters($('minimeters'), C, S, mapFolded && ph !== 'debrief' && window.innerWidth >= 900);
  placeBubble();
  renderDealPops($('dealpops'), C, S, lastSpots); // after the news bar and tray, whose size it reads
  renderPhone(S); // last: it reads the news bar and the cards
}

/** The picker's flat map: rebuilt when the picker's canvas is new, stopped when the picker is hidden. */
function syncFlatMap(on) {
  const cv = $('pmap');
  if (!on || !cv) { if (flat) flat.stop(); return; }
  if (!flat || flat.canvas !== cv) { if (flat) flat.stop(); flat = createFlatMap(cv, C.roles); flat.canvas = cv; }
  flat.start();
}

/** The event card: centred on the screen, but kept between the news bar and the decision cards with room to spare. */
function placeEvent() {
  const ev = $('event');
  if (ev.hidden || window.innerWidth < 900) { ev.style.top = ''; return; }
  const h = ev.offsetHeight, lo = $('clip').getBoundingClientRect().bottom + 12, tr = $('tray');
  const hi = (tr.hidden ? window.innerHeight : tr.getBoundingClientRect().top) - 24;
  ev.style.top = Math.round(Math.max(lo + h / 2, Math.min(window.innerHeight / 2, hi - h / 2))) + 'px';
}
/** Mara's reaction to a card sits over that card, as a preview (desktop only). */
function placeBubble() {
  const b = $('mara');
  if (!$('wildfx').hidden) return; // the wildcard result places Mara (placeWildFx)
  if (b.hidden || !b.classList.contains('bubble') || window.innerWidth < 900) { b.style.left = b.style.top = b.style.width = ''; return; }
  const c = document.querySelector('#tray .card[aria-pressed=true]');
  if (!c) return;
  const r = c.getBoundingClientRect(), hb = document.querySelector('#tray .hbtns');
  let left = r.left, w = r.width;
  b.style.width = w + 'px';
  // Below the cards when there is room (deal/decide leave a strip for it), else above the card.
  const below = r.bottom + 6 + b.offsetHeight <= window.innerHeight - 4, top = below ? r.bottom + 6 : Math.max(70, r.top - b.offsetHeight - 6);
  // Never cover the Lock in / Next buttons: slide the bubble left of them when it would overlap.
  if (hb) { const h = hb.getBoundingClientRect(); if (top < h.bottom && top + b.offsetHeight > h.top && left + w > h.left - 8) left = Math.max(12, h.left - 8 - w); }
  b.style.left = left + 'px'; b.style.top = top + 'px';
}

/* ---------- phase side effects ---------- */
function afterPhaseStart() {
  clearTimeout(momentT); momentT = 0; clearTimeout(wildT); wildT = 0;
  const ph = S.phase, rd = C.rounds[S.round];
  if (ph === 'decide' && isPhone() && S.sel == null) S = G.selectCard(S, phoneIx()); // phone: the card in view is the one selected
  if (ph === 'wildcard' && S.wild.done) { afterWildVote(); return; } // reloaded between the vote and the resume
  // Climate News plays this round's disaster once (10 s); the rest of the round holds its last frame.
  if (ph === 'cartoon') world.play(rd.clip, showPending, isPhone() ? undefined : { seconds: CLIP_LAPTOP }); // laptop: 7 s of disaster, a 0.4 s pause (cartoon_laptop = 7.4), then the event card
  if (ph === 'deal') { showPending(); if (aiOpen == null && G.dealOf(S) == null && window.innerWidth < 900) aiOpen = (dealOffers(C, S)[0] || {}).id ?? null; }
  if ((ph === 'deal' || ph === 'decide' || ph === 'disaster') && world.current() === 'overview') world.show(rd.clip);
  if (ph === 'disaster' && !S.who) momentT = setTimeout(revealMoment, reducedMotion() || isPhone() ? 300 : 1200); // phone: no map to watch, go straight to Impact
  // Wildcard: the alert flashes first; once it shrinks to a bar, the camera flies to Tuvalu: 3 s of sea rise, then the boats.
  if (ph === 'wildcard') wildT = setTimeout(() => { if (S && S.phase === 'wildcard') world.play(C.wildcard.clip, null, { seconds: 15.2, hold: true, loop: 9 }); }, reducedMotion() ? 0 : flashMs());
  if (ph === 'debrief') { timer.stop(); if (/^b/.test(G.outcome(S))) world.play('move'); else world.show('overview'); render(); return; }
  lastSpoken = -1;
  announce(fill(C.ui.timer.announce_phase, { phase: C.ui.phases[ph], time: fmt(G.phaseSeconds(ph)) }));
  timer.run(S.phaseEndsAt);
  if (S.ev && S.ev.open && S.ev.left != null) timer.stop(); // reloaded while reading the event card: the clock stays held
  render();
  if (ph === 'deal') showOffer();
}
function enter(phase, s = S) { set(G.startPhase(s, phase, Date.now())); afterPhaseStart(); }

function onTick(sec) {
  if (!S || S.phase === 'debrief') return;
  setTimer(C.ui.phases[S.phase], fmt(sec), true);
  phoneClock(fmt(sec));
  if (S.phase === 'wildcard') setWildTime(sec, G.phaseSeconds('wildcard'));
  finalCount(sec);
  if ((sec === 60 || sec === 30 || sec === 10) && sec !== lastSpoken) {
    lastSpoken = sec; announce(fill(C.ui.timer.aria, { phase: C.ui.phases[S.phase], time: fmt(sec) }));
  }
}
/** Last 5 seconds of the deal window or Decide: a large number over the map and a red, pulsing clock. */
function finalCount(sec) {
  const wildVote = !!S && S.phase === 'wildcard' && !S.wild.done && !isPhone(); // laptop: the wildcard vote counts down too
  const on = !!S && (S.phase === 'deal' || S.phase === 'decide' || wildVote) && sec > 0 && sec <= 5 && !(S.ev && S.ev.open) && !guide.running();
  document.body.classList.toggle('final5w', on && wildVote);
  const el = $('count');
  document.body.classList.toggle('final5', on);
  if (!on) { el.hidden = true; return; }
  if (el.textContent !== String(sec) || el.hidden) {
    el.hidden = false; el.textContent = sec; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    if (sec === 5) announce(fill(C.ui.timer.final, { n: 5 }));
  }
}
function onEnd() {
  if (!S) return;
  const ph = S.phase;
  if (ph === 'cartoon') enter('deal');
  else if (ph === 'deal') enter('decide');
  else if (ph === 'decide') lockIn(S.sel ?? 0, S.sel == null); // nothing picked: wait and see, and Impact says what it cost
  else if (ph === 'disaster') next();
  else if (ph === 'wildcard') { if (S.wild.done) afterWildVote(); else wildChoose(C.wildcard.options.length - 1); } // timeout = "Wait and see"
}
function announce(t) { $('live').textContent = t; }

/** Keep keyboard users somewhere useful when the focused control disappears. */
function refocus(prefer) {
  const a = document.activeElement;
  if (a && a !== document.body && !a.disabled && document.contains(a) && a.offsetParent !== null) return;
  const q = s => document.querySelector(s);
  const t = (prefer && q(prefer)) || q('#tray .card[aria-pressed=true]:not(:disabled)') || q('#tray .card:not(:disabled)') || q('#tray .btn:not(:disabled)') || q('#skipBtn');
  if (t && !t.hidden) t.focus({ preventScroll: true }); // a sheet opens at its top, not scrolled to its button
}
function closeMaraNow() {
  if (S.phase === 'wildcard' && S.wild.done) { afterWildVote(); return; }
  set(G.closeMara(S)); refocus();
}
/** After the wildcard vote: Mara has reacted over the displacement scene; now start Climate News. */
function afterWildVote() {
  clearTimeout(wildT); wildT = 0;
  if (!S || S.phase !== 'wildcard') return;
  set(G.resumeAfterWildcard(S, Date.now()));
  world.show(C.rounds[S.round].clip); // back to the flat world map
  afterPhaseStart();
  refocus();
}
function triggerWild(resumePhase, leftMs) {
  timer.stop(); clearTimeout(wildT); wildT = 0; aiOpen = null; wildStep = 0;
  set(G.startWildcard(G.closeMara(S), resumePhase, leftMs, Date.now()));
  afterPhaseStart();
}

/* ---------- actions ---------- */
function pickRole(id) {
  const R = C.roles.find(r => r.id === id);
  resumeS = null;
  G.setQuick(quickMode); G.setWide(!isPhone()); applyLite(C, quickMode); setGuideMode(quickMode);
  let s = G.createGame({ role: id, seed: nextSeed, wildRound: urlWild, quick: quickMode });
  nextSeed = Date.now() >>> 0;
  aiOpen = null;
  if (!guideSeen() && !isPhone()) { // first game: show the screen guide before the clock starts (not on phones: the round there is one step at a time)
    S = s; unfoldForGuide();
    guide.start(() => { refoldAfterGuide(); if (S && S.phaseEndsAt === 0) { enter('cartoon', S); refocus(); } });
    return;
  }
  enter('cartoon', s);
  refocus();
}
/** The screen guide points at every panel, so it shows them open; afterwards they fold back as they were. */
let guideFold = null;
function unfoldForGuide() { guideFold = { map: mapFolded, role: setRoleFolded(false) }; mapFolded = false; render(); }
function refoldAfterGuide() { if (!guideFold) return; mapFolded = guideFold.map; setRoleFolded(guideFold.role); guideFold = null; render(); }
/** Replay the guide mid-game: the phase clock holds while it is up. */
function replayGuide() {
  if (!S || guide.running()) return;
  const wasRunning = timer.running(), left = timer.left();
  timer.stop(); unfoldForGuide();
  guide.start(() => {
    refoldAfterGuide();
    if (!S || !wasRunning || S.phase === 'debrief') return;
    set({ ...S, phaseEndsAt: Date.now() + left });
    timer.run(S.phaseEndsAt);
  });
}
/** Back into a saved game, with the time the phase had left when the page was closed. */
function resumeGame() {
  if (!resumeS) return;
  const r = resumeS; resumeS = null;
  G.setQuick(!!r.quick); G.setWide(!isPhone()); quickMode = !!r.quick; applyLite(C, quickMode);
  S = r.phase === 'debrief' ? r : { ...r, pausedLeft: 0, phaseEndsAt: Date.now() + (r.pausedLeft || G.phaseSeconds(r.phase) * 1000) };
  afterPhaseStart(); refocus();
}
/** Glossary: open it beside the game with the clock held; closing it (✕, Back to the game, Esc) restarts the clock. */
let glossHeld = null;
function glossary(open) {
  const el = $('gloss'); open = open ?? el.hidden;
  toggleGlossary(el, open);
  if (open && S && timer.running() && glossHeld == null) { glossHeld = timer.left(); timer.stop(); }
  if (!open && glossHeld != null) {
    const left = glossHeld; glossHeld = null;
    if (S && S.phase !== 'debrief') { set({ ...S, phaseEndsAt: Date.now() + left }); timer.run(S.phaseEndsAt); }
  }
}
function go(to, focus) {
  screen = to; render();
  const f = focus && document.querySelector(focus); if (f) f.focus();
}
/** Scroll the open AI offer (with its Take button) into view inside the left column (desktop only). */
/** Desktop deal window: offers live on the map, so a click on an offering player points to its card there. */
function onMapDeal(id) { return S && S.phase === 'deal' && G.dealOf(S) == null && window.innerWidth >= 900 && !!G.offerFrom(S, id) && !!document.querySelector(`.dpop[data-pop="${id}"]`); }
function flashPop(id) {
  const p = document.querySelector(`.dpop[data-pop="${id}"]`); if (!p) return;
  p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash');
  const t = p.querySelector('[data-act=deal]'); if (t) t.focus({ preventScroll: true });
}
function showOffer() {
  const o = aiOpen && window.innerWidth >= 900 && document.getElementById('offer-' + aiOpen);
  if (o) o.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
}
/** After Climate News: the event card first (the clock holds while it is read), then Mara. */
function showPending() {
  if (!S || (S.ev && S.ev.open)) return;
  if (G.eventDue(S) && (S.phase === 'cartoon' || S.phase === 'deal')) {
    timer.stop();
    set(G.openEvent(S, S.phaseEndsAt - Date.now()));
    refocus('#event button');
    armFold();
    return;
  }
  showPendingMara();
}
/** Laptop: the closing event card shrinks and flies up into the news bar, so players see where to reopen it. */
function flyToNews() {
  const card = document.getElementById('event'), bar = document.querySelector('#clip .nbox');
  if (!card || !bar || isPhone() || reducedMotion()) return;
  const a = card.getBoundingClientRect(), b = bar.getBoundingClientRect(), ghost = card.cloneNode(true);
  ghost.removeAttribute('id'); ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, transform: 'none', zIndex: 30, pointerEvents: 'none', transformOrigin: '0 0', animation: 'none' });
  document.body.appendChild(ghost);
  const sx = b.width / a.width, sy = b.height / a.height;
  const anim = ghost.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${sx}, ${sy})`, opacity: 0.15 }], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' });
  anim.onfinish = () => { ghost.remove(); const n = document.querySelector('#clip .nbox'); if (n) { n.classList.remove('caught'); void n.offsetWidth; n.classList.add('caught'); } };
}
/** Laptop: an event card nobody answers folds itself into the news bar after 6 s (held while the pointer is on it). */
function armFold() {
  clearTimeout(foldT); foldT = 0;
  if (isPhone()) return;
  const t = () => { foldT = 0; if (!S || !(S.ev && S.ev.open)) return; const c = document.getElementById('event'); if (c && (c.matches(':hover') || c.contains(document.activeElement) && document.activeElement !== c.querySelector('button'))) { foldT = setTimeout(t, 1000); return; } closeEventNow(); };
  foldT = setTimeout(t, EVENT_FOLD);
}
function closeEventNow() {
  clearTimeout(foldT); foldT = 0;
  const held = S.ev && S.ev.left != null;
  flyToNews();
  if (S.phase === 'cartoon' && held) { set(G.closeEvent(S, Date.now(), false)); enter('deal'); refocus('#mara button'); return; } // the clip is over: straight to the deal window
  set(G.closeEvent(S, Date.now()));
  if (held) timer.run(S.phaseEndsAt);
  showPendingMara();
  refocus('#mara button');
}
/** Mara waits until the Climate News clip has finished, so she never covers the disaster. */
function showPendingMara() {
  if (!S || !S.maraNext) return;
  const m = S.maraNext;
  set(G.openMara({ ...S, maraNext: null }, m.line, m.mood, m.tag));
  refocus('#mara button');
}
function choose(i) {
  if (!S || (S.phase !== 'deal' && S.phase !== 'decide')) return;
  const d = G.myDeck(S)[i];
  const wasDeal = S.phase === 'deal';
  let s = G.openMara(G.selectCard(S, i), d.mara, d.mood, C.ui.mara.tags.pick);
  if (wasDeal) enter('decide', s); else set(s);
}
function lockIn(i, auto = false) {
  if (!S || S.phase !== 'decide') return;
  markImpactFrom(S);
  let s = G.applyPick({ ...S, auto }, auto ? G.IDLE : i); // time ran out (or Wait and see): the role's idle card
  s = G.applyAiPicks(s, G.rngFor(s.seed, s.round));
  s = G.applyRoundDrift(s);
  s = { ...G.closeMara(s), who: false };
  enter('disaster', s);
}
/** Phone: the deal card comes before the decision cards; taking a deal (or "No deal") moves straight on. */
function toDecide() { if (S && S.phase === 'deal') { enter('decide'); refocus('#tray .card'); } }
/** Phone: swiping to a card selects it in Decide (in the deal window it only changes Mara's preview). */
function phoneSettle(i) { if (S && S.phase === 'decide' && S.sel !== i) set(G.selectCard(S, i)); }
/** Pause: the clock stops (tab hidden, or ⏸ on the phone); resuming gives back the time that was left. */
function pause() {
  if (!S || paused != null || !timer.running() || S.phase === 'debrief' || guide.running()) return;
  paused = timer.left(); timer.stop(); render(); announce(C.ui.pause.title);
  const b = document.querySelector('#pause .presume'); if (b) b.focus();
}
function unpause() {
  if (paused == null) return;
  const left = paused; paused = null;
  if (!S) { render(); return; }
  set({ ...S, phaseEndsAt: Date.now() + left }); timer.run(S.phaseEndsAt); refocus();
}
function revealMoment() {
  clearTimeout(momentT); momentT = 0;
  if (!S || S.phase !== 'disaster' || S.who) return;
  const rd = C.rounds[S.round], up = G.movedUp(S);
  const card = G.myCard(S) || G.myDeck(S)[0];
  // Mara reacts to your move. Her hopeful round line is added only when your own move helped (a tempting card never gets it,
  // even if other players pulled the world up) and the world moved toward Cooperative Resilience.
  const good = card.dx + card.dy >= 0, cheer = up && good && rd.mara_up;
  set(G.openMara({ ...S, who: true }, cheer ? `${card.mara} ${rd.mara_up}` : card.mara, cheer ? 'happy' : card.mood || 'worried', C.ui.mara.tags[rd.clip]));
}
function next() {
  if (!S || S.phase !== 'disaster') return;
  timer.stop(); aiOpen = null;
  set(G.nextRound(S, Date.now()));
  // The wildcard is its own interlude between rounds; the next round then starts from Climate News.
  if (S.phase === 'cartoon' && G.wildDue(S)) { triggerWild('cartoon', G.phaseSeconds('cartoon') * 1000); return; }
  afterPhaseStart();
  refocus();
}
function wildChoose(i) {
  if (!S || S.phase !== 'wildcard' || S.wild.done) return;
  timer.stop(); clearTimeout(wildT); wildT = 0;
  const o = C.wildcard.options[i], prep = G.prepBefore(S)[0];
  // A card or deal taken before the wildcard shapes how it lands: Mara names it.
  const line = prep ? `${o.mara} ${prep.mara}` : o.mara;
  const mood = prep && !prep.good ? 'worried' : o.mood;
  const tag = prep ? fill(prep.good ? C.ui.wild.prep_good : C.ui.wild.prep_bad, { n: prep.round + 1, t: prep.t }) : C.ui.mara.tags.wild;
  // The dot jumps and Mara reacts straight away, over the displacement scene.
  // The scene stops on its current frame; the result card comes first, then Mara (Next), so each can be read in full.
  // Phone: the scene stops on its current frame; the result card comes first, then Mara (Next), each in full.
  // Laptop: the result card and Mara come together over the scene, which keeps playing until Got it.
  const ph1 = isPhone();
  wildStep = ph1 ? 0 : 1;
  if (ph1) world.freeze(C.wildcard.clip);
  else if (world.current() !== C.wildcard.clip) world.play(C.wildcard.clip, null, { seconds: 9, hold: true, loop: 9 }); // voted during the alert, before the scene started: play it now
  set(G.openMara(G.applyWildcard(S, i), line, mood, tag));
  setTimer(C.ui.phases.wildcard, fmt(0), false);
  refocus(ph1 ? '#wildfx [data-act=wild-next]' : '#mara button');
}
function skip() {
  if (!S || S.phase === 'debrief') return;
  if (S.ev && S.ev.open) S = G.closeEvent(S, Date.now(), false);
  timer.stop(); onEnd();
}
function toPicker() {
  timer.stop(); paused = null; clearTimeout(momentT); momentT = 0; clearTimeout(wildT); wildT = 0;
  S = null; save(null); aiOpen = null; screen = 'picker'; world.show('overview'); render();
  const b = document.querySelector('button.rolecard, .rolecard button'); if (b) b.focus();
}

/** Laptop: the whole map sits 1/3 inch higher, clear of the tray; the landslide (a close-up low on the screen) another 1/3 inch;
 *  during Climate News (no decision cards yet) every clip but the wildcard sits 1/2 inch lower. Phone: the typhoon sits 1/3 inch lower. */
let lastLift = null;
function lift() {
  if (!world) return; // the world reports its first status while it is still being created
  const cur = world.current(), news = S && S.phase === 'cartoon' && cur !== C.wildcard.clip;
  const px = isPhone() ? (cur === 'typhoon' ? -MAP_LIFT : 0) : MAP_LIFT + (cur === 'landslide' ? MAP_LIFT : 0) - (news ? NEWS_DROP : 0);
  if (px !== lastLift) { lastLift = px; world.setShift(px); }
}
function onStatus(st) {
  clipSt = st; lift();
  if (!S || S.phase === 'debrief') return;
  renderClipStrip($('clip'), C, clipSt, world.current(), S);
}

function bind() {
  document.addEventListener('refold', () => { render(); const f = document.querySelector('[data-act="rolefold"]'); if (f) f.focus({ preventScroll: true }); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'role') pickRole(b.dataset.id);
    else if (a === 'card') choose(Number(b.dataset.i));
    else if (a === 'deals-done') toDecide();
    else if (a === 'wait') { if (S && S.phase === 'decide') lockIn(G.IDLE); }
    else if (a === 'lock') lockIn(S.sel ?? (isPhone() ? phoneIx() : 0));
    else if (a === 'pause') pause();
    else if (a === 'unpause') unpause();
    else if (a === 'pause-guide') { unpause(); replayGuide(); }
    else if (a === 'pause-gloss') { unpause(); glossary(true); }
    else if (a === 'next') next();
    else if (a === 'skip') skip();
    else if (a === 'wild') wildChoose(Number(b.dataset.i));
    else if (a === 'mara-close') closeMaraNow();
    else if (a === 'event-close') closeEventNow();
    else if (a === 'event-open') { // reading the event card again holds the clock too (the deal window waits)
      if (S && !(S.ev && S.ev.open)) { const run = timer.running() && paused == null; if (run) timer.stop(); set(G.openEvent(S, run ? S.phaseEndsAt - Date.now() : null)); refocus('#event button'); }
    }
    else if (a === 'again') toPicker();
    else if (a === 'deal') { if (S && S.phase === 'deal') { set(G.takeDeal(S, b.dataset.id)); if (isPhone()) toDecide(); else refocus(); } }
    else if (a === 'wild-next') { wildStep = 1; render(); refocus('#mara button'); }
    else if (a === 'mapfold') { mapFolded = !mapFolded; render(); const f = mapFolded ? $('minimap') : $('rtab'); if (f) f.focus({ preventScroll: true }); }
    else if (a === 'ai' && onMapDeal(b.dataset.id)) { flashPop(b.dataset.id); }
    else if (a === 'ai') { aiOpen = aiOpen === b.dataset.id && !b.classList.contains('dchip') ? null : b.dataset.id; render(); showOffer(); }
    else if (a === 'resume') resumeGame();
    else if (a === 'brief-close') go('cover', '#cover .start');
    else if (a === 'cover-start' || a === 'cover-quick') { quickMode = a === 'cover-quick'; G.setQuick(quickMode); applyLite(C, quickMode); beat = 0; go('brief', '#brief [data-k=bnext]'); }
    else if (a === 'fs-tip') hideFsTip();
    else if (a === 'cover-howto') { beat = 0; go('brief'); const h = $('howstrip'); h.scrollIntoView({ block: 'nearest' }); h.classList.add('flash'); h.querySelector('button').focus(); }
    else if (a === 'brief-next') { beat++; render(); }
    else if (a === 'brief-back') { beat = Math.max(0, beat - 1); render(); }
    else if (a === 'to-picker') go('picker', 'button.rolecard, .rolecard button');
    else if (a === 'to-brief') go('brief', '#brief [data-k=bnext]');
    else if (a === 'gloss') glossary();
    else if (a === 'gloss-close') glossary(false);
    else if (a === 'guide') replayGuide();
    else if (a === 'clip') { world.play(b.dataset.id); renderClipStrip($('clip'), C, clipSt, world.current(), S); }
  });
  // Role picker: hovering or focusing a role card lights up where that player sits on the map.
  const hot = e => { const c = e.target.closest && e.target.closest('.rolecard'); if (flat) flat.highlight(c ? c.dataset.id : null); };
  $('picker').addEventListener('mouseover', hot); $('picker').addEventListener('focusin', hot);
  $('picker').addEventListener('mouseleave', () => { if (flat) flat.highlight(null); });
  // Phone: a tap on a role card only looks at it (it lights up, with its spot on the map); Play starts the game.
  $('picker').addEventListener('click', e => {
    const c = e.target.closest('.rolecard'); if (!c || !isPhone() || e.target.closest('button')) return;
    document.querySelectorAll('.rolecard.look').forEach(n => n.classList.toggle('look', n === c)); c.classList.add('look');
    if (flat) flat.highlight(c.dataset.id);
  });
  addEventListener('resize', () => { if (flat) flat.resize(); });
  // In a round: hovering or focusing a player (list row or deal chip) lights up its spot on the map.
  const beamHot = e => {
    const b = e.target.closest && e.target.closest('[data-act="ai"][data-id]'), id = b ? b.dataset.id : null;
    document.querySelectorAll('.beam.hot').forEach(n => { if (n.dataset.beam !== id) n.classList.remove('hot'); });
    if (id) { const n = document.querySelector(`.beam[data-beam="${id}"]`); if (n) n.classList.add('hot'); }
  };
  document.addEventListener('mouseover', beamHot); document.addEventListener('focusin', beamHot);
  // Cover: a click anywhere outside its buttons and links opens Mara's story.
  $('cover').addEventListener('click', e => { if (screen === 'cover' && !S && !e.target.closest('button, a, .fstip')) { quickMode = isPhone(); G.setQuick(quickMode); applyLite(C, quickMode); beat = 0; go('brief', '#brief [data-k=bnext]'); } });
  document.addEventListener('keydown', e => {
    const onCtl = e.target.closest && e.target.closest('button, a, input, select, textarea');
    if (e.key === 'Escape' && !$('gloss').hidden) { glossary(false); return; }
    if (!S && screen === 'brief' && e.key === 'Escape') { go('cover', '#cover .start'); return; }
    if (!S && screen === 'cover' && e.key === 'Enter' && !onCtl) { e.preventDefault(); quickMode = isPhone(); G.setQuick(quickMode); applyLite(C, quickMode); beat = 0; go('brief', '#brief [data-k=bnext]'); return; }
    if (!S && screen === 'brief' && !(e.target.closest && e.target.closest('input, textarea, select')) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const max = C.ui.brief.story.length - 1;
      beat = Math.max(0, Math.min(max, beat + (e.key === 'ArrowRight' ? 1 : -1))); render(); return;
    }
    if (e.key !== 'Escape' || !S) return;
    if (paused != null) { unpause(); return; }
    if (S.ev && S.ev.open) closeEventNow();
    else if (S.mara.open && (S.phase !== 'wildcard' || S.wild.done)) closeMaraNow();
    else if (aiOpen) { aiOpen = null; render(); }
  });
}

async function boot() {
  try { C = await loadContent(); }
  catch (e) {
    console.error(e);
    document.body.insertAdjacentHTML('beforeend', '<div class="panel fatal" role="alert">The game content could not load. Open this folder through a web server (VS Code Live Server, or python3 -m http.server).</div>');
    return;
  }
  G.useContent(C);
  $('world').setAttribute('aria-label', C.ui.canvas_aria);
  $('foot').innerHTML = inline(C.ui.footer);
  clipSt = C.ui.clip.overview;
  world = createWorld($('world'), { onStatus, overview: C.ui.clip.overview, onSpots: sp => { lastSpots = sp; renderBeams($('beams'), C, sp, S && S.role); renderDealPops($('dealpops'), C, S, sp); }, onHomes: h => renderPings($('pings'), h) });
  lift(); addEventListener('resize', lift);
  timer = createTimer({ onTick, onEnd });
  guide = createGuide(C);
  watchAIS(C.ui.ais);
  addEventListener('resize', placeBubble);
  coverBg = createCoverBg($('coverbg'), () => document.querySelector('#cover .ctitle'));
  coverCur = createCoverCursor($('cover'));
  renderGlossary($('gloss'), C);
  initPhone(C, { render, settle: phoneSettle, toDecide });
  $('turn').innerHTML = `<p class="h">${inline(C.ui.phone.turn)}</p><p>${inline(C.ui.phone.turn_sub)}</p>`;
  bind();
  // Always open on the cover; a saved game can be resumed from there.
  const saved = load();
  if (saved && C.roles.some(r => r.id === saved.role) && (urlSeed == null || saved.seed === urlSeed)) resumeS = saved;
  // Leaving the page mid-phase (e.g. for How to play) keeps the time left, so Resume picks up where you were.
  addEventListener('pagehide', () => { if (S && (timer.running() || paused != null)) save({ ...S, pausedLeft: paused ?? timer.left() }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if (resumeS && params.has('resume')) { history.replaceState(null, '', location.pathname); resumeGame(); return; }
  render();
}
boot();
