// Boots the game: loads content, creates the 3D world, runs the round loop.
import { loadContent } from './content.js';
import * as G from './state.js';
import { createTimer, fmt } from './timer.js';
import { createWorld, reducedMotion } from './world.js';
import { save, load } from './save.js';
import { fill, inline } from './ui/dom.js';
import { renderHeader, setTimer } from './ui/header.js';
import { renderPhaseStrip } from './ui/phaseStrip.js';
import { renderRolePanel } from './ui/rolePanel.js';
import { renderAiList, dealOffers } from './ui/aiList.js';
import { renderFutureMap } from './ui/futureMap.js';
import { renderMeters } from './ui/meters.js';
import { renderGaps } from './ui/gaps.js';
import { renderClipStrip } from './ui/clipStrip.js';
import { renderTray } from './ui/tray.js';
import { renderMara } from './ui/mara.js';
import { renderEvent } from './ui/event.js';
import { renderWildcard, setWildTime, FLASH_MS } from './ui/wildcard.js';
import { renderDebrief } from './ui/debrief.js';
import { renderPicker } from './ui/picker.js';
import { renderBeams } from './ui/beams.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const urlSeed = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) >>> 0 : null;
const urlWild = { 2: 1, 3: 2 }[params.get('wild')];

let C, S = null, world, timer, clipSt, aiOpen = null, momentT = 0, wildT = 0, lastSpoken = -1, lastSpots = [];
let nextSeed = urlSeed ?? (Date.now() >>> 0);

function set(s) { S = s; save(S); render(); }

function render() {
  const inGame = !!S, ph = S && S.phase;
  renderHeader($('header'), C, { pill: !S ? -1 : ph === 'debrief' ? 3 : S.round });
  renderPicker($('picker'), C, !S);
  renderBeams($('beams'), C, lastSpots, S && S.role);
  ['phase', 'left', 'right'].forEach(id => { $(id).hidden = !inGame; });
  $('clip').hidden = $('tray').hidden = !inGame || ph === 'debrief';
  const voted = inGame && ph === 'wildcard' && S.wild.done;
  const evOpen = inGame && !!(S.ev && S.ev.open) && ph !== 'wildcard' && ph !== 'debrief';
  renderEvent($('event'), C, S, evOpen);
  renderMara($('mara'), C, S || {}, inGame && !evOpen && S.mara.open && (ph !== 'wildcard' || voted) && ph !== 'debrief');
  renderWildcard($('wildcard'), C, inGame && ph === 'wildcard' && !voted);
  renderDebrief($('end'), C, S, inGame && ph === 'debrief');
  if (!inGame) { setTimer(C.ui.timer.players_ready, C.ui.timer.players_ready_value, false); return; }
  if (ph === 'debrief') setTimer(C.ui.timer.over, C.ui.timer.over_value, false);
  renderPhaseStrip($('phase'), C, S);
  renderRolePanel($('rolePanel'), C, S);
  renderAiList($('aiList'), C, S, aiOpen);
  renderFutureMap($('futureMap'), C, S);
  renderMeters($('meters'), C, S);
  renderGaps($('gaps'), C, S);
  if (ph !== 'debrief') { renderTray($('tray'), C, S); renderClipStrip($('clip'), C, clipSt, world.current()); }
}

/* ---------- phase side effects ---------- */
function afterPhaseStart() {
  clearTimeout(momentT); momentT = 0; clearTimeout(wildT); wildT = 0;
  const ph = S.phase, rd = C.rounds[S.round];
  if (ph === 'wildcard' && S.wild.done) { afterWildVote(); return; } // reloaded between the vote and the resume
  if (ph === 'decide' && G.wildDue(S)) { triggerWild('decide', G.phaseSeconds('decide') * 1000); return; } // deal window was cut short
  // Climate News plays this round's disaster once (10 s); the rest of the round holds its last frame.
  if (ph === 'cartoon') world.play(rd.clip, showPending);
  if (ph === 'deal') { showPending(); if (aiOpen == null && G.dealOf(S) == null) aiOpen = (dealOffers(C, S)[0] || {}).id ?? null; }
  // The wildcard interrupts the deal window of round 2 or 3, 15 s in (deal timer pauses, then resumes).
  if (ph === 'deal' && G.wildDue(S)) armWild(reducedMotion() ? 3000 : 15000);
  if ((ph === 'deal' || ph === 'decide' || ph === 'disaster') && world.current() === 'overview') world.show(rd.clip);
  if (ph === 'disaster' && !S.who) momentT = setTimeout(revealMoment, reducedMotion() ? 300 : 1200);
  // Wildcard: the alert flashes first; once it shrinks to a bar, the camera flies to Tuvalu: 3 s of sea rise, then the boats.
  if (ph === 'wildcard') wildT = setTimeout(() => { if (S && S.phase === 'wildcard') world.play(C.wildcard.clip, null, { seconds: 15.2, hold: true }); }, reducedMotion() ? 0 : FLASH_MS);
  if (ph === 'debrief') { timer.stop(); if (/^b/.test(G.outcome(S))) world.play('move'); else world.show('overview'); render(); return; }
  lastSpoken = -1;
  announce(fill(C.ui.timer.announce_phase, { phase: C.ui.phases[ph], time: fmt(G.phaseSeconds(ph)) }));
  timer.run(S.phaseEndsAt);
  if (S.ev && S.ev.open && S.ev.left != null) timer.stop(); // reloaded while reading the event card: the clock stays held
  render();
  if (ph === 'deal') showOffer();
}
/** The wildcard waits while the event card is open. */
function armWild(ms) {
  clearTimeout(wildT);
  wildT = setTimeout(() => {
    if (!S || S.phase !== 'deal' || !G.wildDue(S)) return;
    if (S.ev && S.ev.open) { armWild(5000); return; }
    triggerWild('deal', S.phaseEndsAt - Date.now());
  }, ms);
}
function enter(phase, s = S) { set(G.startPhase(s, phase, Date.now())); afterPhaseStart(); }

function onTick(sec) {
  if (!S || S.phase === 'debrief') return;
  setTimer(C.ui.phases[S.phase], fmt(sec), true);
  if (S.phase === 'wildcard') setWildTime(sec, G.phaseSeconds('wildcard'));
  if ((sec === 60 || sec === 30 || sec === 10) && sec !== lastSpoken) {
    lastSpoken = sec; announce(fill(C.ui.timer.aria, { phase: C.ui.phases[S.phase], time: fmt(sec) }));
  }
}
function onEnd() {
  if (!S) return;
  const ph = S.phase;
  if (ph === 'cartoon') enter('deal');
  else if (ph === 'deal') enter('decide');
  else if (ph === 'decide') lockIn(S.sel ?? 0);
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
  if (t && !t.hidden) t.focus();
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
  timer.stop(); clearTimeout(wildT); wildT = 0; aiOpen = null;
  set(G.startWildcard(G.closeMara(S), resumePhase, leftMs, Date.now()));
  afterPhaseStart();
}

/* ---------- actions ---------- */
function pickRole(id) {
  const R = C.roles.find(r => r.id === id);
  let s = G.createGame({ role: id, seed: nextSeed, wildRound: urlWild });
  nextSeed = Date.now() >>> 0;
  s = { ...s, maraNext: { line: fill(C.ui.mara.intro, { name: R.name }), mood: 'neutral', tag: C.ui.mara.tags.intro } };
  aiOpen = null;
  enter('cartoon', s);
  refocus();
}
/** Scroll the open AI offer (with its Take button) into view inside the left column (desktop only). */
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
    return;
  }
  showPendingMara();
}
function closeEventNow() {
  const held = S.ev && S.ev.left != null;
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
  const d = G.deckOf(C.roles.find(r => r.id === S.role), S.round)[i];
  const wasDeal = S.phase === 'deal';
  let s = G.openMara(G.selectCard(S, i), d.mara, d.mood, C.ui.mara.tags.pick);
  if (wasDeal) enter('decide', s); else set(s);
}
function lockIn(i) {
  if (!S || S.phase !== 'decide') return;
  let s = G.applyPick(S, i);
  s = G.applyAiPicks(s, G.rngFor(s.seed, s.round));
  s = G.applyRoundDrift(s);
  s = { ...G.closeMara(s), who: false };
  enter('disaster', s);
}
function revealMoment() {
  clearTimeout(momentT); momentT = 0;
  if (!S || S.phase !== 'disaster' || S.who) return;
  const rd = C.rounds[S.round], up = G.movedUp(S);
  set(G.openMara({ ...S, who: true }, rd.mara[up ? 0 : 1], up ? 'happy' : 'worried', C.ui.mara.tags[rd.clip]));
}
function next() {
  if (!S || S.phase !== 'disaster') return;
  timer.stop(); aiOpen = null;
  set(G.nextRound(S, Date.now()));
  afterPhaseStart();
  refocus();
}
function wildChoose(i) {
  if (!S || S.phase !== 'wildcard' || S.wild.done) return;
  timer.stop(); clearTimeout(wildT); wildT = 0;
  const o = C.wildcard.options[i];
  // The dot jumps and Mara reacts straight away, over the displacement scene.
  set(G.openMara(G.applyWildcard(S, i), o.mara, o.mood, C.ui.mara.tags.wild));
  setTimer(C.ui.phases.wildcard, fmt(0), false);
  if (!world.current() || world.current() === 'overview') world.play(C.wildcard.clip, null, { seconds: 9, hold: true });
  refocus('#mara button');
  wildT = setTimeout(afterWildVote, 8000);
}
function skip() {
  if (!S || S.phase === 'debrief') return;
  if (S.ev && S.ev.open) S = G.closeEvent(S, Date.now(), false);
  timer.stop(); onEnd();
}
function changeRole() {
  if (S && S.phase !== 'debrief' && !window.confirm(C.ui.role.confirm_change)) return;
  toPicker();
}
function toPicker() {
  timer.stop(); clearTimeout(momentT); momentT = 0; clearTimeout(wildT); wildT = 0;
  S = null; save(null); aiOpen = null; world.show('overview'); render();
  const b = document.querySelector('.rolecard'); if (b) b.focus();
}

function onStatus(st) {
  clipSt = st;
  if (!S || S.phase === 'debrief') return;
  renderClipStrip($('clip'), C, clipSt, world.current());
}

function bind() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a === 'role') pickRole(b.dataset.id);
    else if (a === 'card') choose(Number(b.dataset.i));
    else if (a === 'lock') lockIn(S.sel ?? 0);
    else if (a === 'next') next();
    else if (a === 'skip') skip();
    else if (a === 'wild') wildChoose(Number(b.dataset.i));
    else if (a === 'mara-close') closeMaraNow();
    else if (a === 'event-close') closeEventNow();
    else if (a === 'event-open') { if (S && !(S.ev && S.ev.open)) { set(G.openEvent(S, null)); refocus('#event button'); } }
    else if (a === 'change-role') changeRole();
    else if (a === 'again') toPicker();
    else if (a === 'deal') { if (S && S.phase === 'deal') { set(G.takeDeal(S, b.dataset.id)); refocus(); } }
    else if (a === 'ai') { aiOpen = aiOpen === b.dataset.id && !b.classList.contains('dchip') ? null : b.dataset.id; render(); showOffer(); }
    else if (a === 'clip') { world.play(b.dataset.id); renderClipStrip($('clip'), C, clipSt, world.current()); }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !S) return;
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
  world = createWorld($('world'), { onStatus, overview: C.ui.clip.overview, onSpots: sp => { lastSpots = sp; renderBeams($('beams'), C, sp, S && S.role); } });
  timer = createTimer({ onTick, onEnd });
  bind();
  const saved = load();
  if (saved && C.roles.some(r => r.id === saved.role) && (urlSeed == null || saved.seed === urlSeed)) {
    S = saved;
    afterPhaseStart();
  } else render();
}
boot();
