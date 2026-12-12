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
import { renderCover } from './ui/cover.js';
import { renderBrief } from './ui/brief.js';
import { renderGlossary, toggleGlossary } from './ui/glossary.js';
import { createGuide, guideSeen } from './ui/guide.js';
import { createCoverBg } from './ui/coverBg.js';
import { createCoverCursor } from './ui/coverCursor.js';
import { watchAIS } from './ui/aisTip.js';
import { createFlatMap } from './ui/flatMap.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const urlSeed = /^\d+$/.test(params.get('seed') || '') ? Number(params.get('seed')) >>> 0 : null;
const urlWild = { 2: 1, 3: 2 }[params.get('wild')];

let C, S = null, world, timer, clipSt, aiOpen = null, momentT = 0, wildT = 0, lastSpoken = -1, lastSpots = [];
let nextSeed = urlSeed ?? (Date.now() >>> 0);
let screen = 'cover', beat = 0, guide, resumeS = null, coverBg, coverCur, flat = null; // before a game: cover → brief (Mara's story + how to play) → picker

function set(s) { S = s; save(S); render(); }

function render() {
  const inGame = !!S, ph = S && S.phase;
  renderHeader($('header'), C, { pill: !S ? -1 : ph === 'debrief' ? 3 : S.round, guide: inGame && ph !== 'debrief' && ph !== 'wildcard' });
  const onCover = !S && (screen === 'cover' || screen === 'brief');
  renderCover($('cover'), C, onCover, resumeS);
  if (onCover) coverBg.start(); else coverBg.stop();
  if (!S && screen === 'cover') coverCur.start(); else coverCur.stop(); // the ring stays off over Mara's story
  renderBrief($('brief'), C, !S && screen === 'brief', beat);
  renderPicker($('picker'), C, !S && screen === 'picker');
  syncFlatMap(!S && screen === 'picker');
  renderBeams($('beams'), C, lastSpots, S && S.role);
  ['phase', 'left', 'right'].forEach(id => { $(id).hidden = !inGame; });
  $('clip').hidden = !inGame || ph === 'debrief';
  $('tray').hidden = !inGame || ph === 'debrief' || ph === 'wildcard';
  const voted = inGame && ph === 'wildcard' && S.wild.done;
  const evOpen = inGame && !!(S.ev && S.ev.open) && ph !== 'wildcard' && ph !== 'debrief';
  renderEvent($('event'), C, S, evOpen);
  renderMara($('mara'), C, S || {}, inGame && !evOpen && S.mara.open && (ph !== 'wildcard' || voted) && ph !== 'debrief');
  renderWildcard($('wildcard'), C, inGame && ph === 'wildcard' && !voted, S && S.role);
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
  placeBubble();
}

/** The picker's flat map: rebuilt when the picker's canvas is new, stopped when the picker is hidden. */
function syncFlatMap(on) {
  const cv = $('pmap');
  if (!on || !cv) { if (flat) flat.stop(); return; }
  if (!flat || flat.canvas !== cv) { if (flat) flat.stop(); flat = createFlatMap(cv, C.roles); flat.canvas = cv; }
  flat.start();
}

/** Mara's reaction to a card sits over that card, as a preview (desktop only). */
function placeBubble() {
  const b = $('mara');
  if (b.hidden || !b.classList.contains('bubble') || window.innerWidth < 900) { b.style.left = b.style.top = b.style.width = ''; return; }
  const c = document.querySelector('#tray .card[aria-pressed=true]');
  if (!c) return;
  const r = c.getBoundingClientRect();
  b.style.width = r.width + 'px'; b.style.left = r.left + 'px'; b.style.top = Math.max(70, r.top - b.offsetHeight - 6) + 'px';
}

/* ---------- phase side effects ---------- */
function afterPhaseStart() {
  clearTimeout(momentT); momentT = 0; clearTimeout(wildT); wildT = 0;
  const ph = S.phase, rd = C.rounds[S.round];
  if (ph === 'wildcard' && S.wild.done) { afterWildVote(); return; } // reloaded between the vote and the resume
  // Climate News plays this round's disaster once (10 s); the rest of the round holds its last frame.
  if (ph === 'cartoon') world.play(rd.clip, showPending);
  if (ph === 'deal') { showPending(); if (aiOpen == null && G.dealOf(S) == null) aiOpen = (dealOffers(C, S)[0] || {}).id ?? null; }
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
function enter(phase, s = S) { set(G.startPhase(s, phase, Date.now())); afterPhaseStart(); }

function onTick(sec) {
  if (!S || S.phase === 'debrief') return;
  setTimer(C.ui.phases[S.phase], fmt(sec), true);
  if (S.phase === 'wildcard') setWildTime(sec, G.phaseSeconds('wildcard'));
  finalCount(sec);
  if ((sec === 60 || sec === 30 || sec === 10) && sec !== lastSpoken) {
    lastSpoken = sec; announce(fill(C.ui.timer.aria, { phase: C.ui.phases[S.phase], time: fmt(sec) }));
  }
}
/** Last 5 seconds of the deal window or Decide: a large number over the map and a red, pulsing clock. */
function finalCount(sec) {
  const on = !!S && (S.phase === 'deal' || S.phase === 'decide') && sec > 0 && sec <= 5 && !(S.ev && S.ev.open) && !guide.running();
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
  resumeS = null;
  let s = G.createGame({ role: id, seed: nextSeed, wildRound: urlWild });
  nextSeed = Date.now() >>> 0;
  aiOpen = null;
  if (!guideSeen()) { // first game: show the screen guide before the clock starts
    S = s; render();
    guide.start(() => { if (S && S.phaseEndsAt === 0) { enter('cartoon', S); refocus(); } });
    return;
  }
  enter('cartoon', s);
  refocus();
}
/** Replay the guide mid-game: the phase clock holds while it is up. */
function replayGuide() {
  if (!S || guide.running()) return;
  const wasRunning = timer.running(), left = timer.left();
  timer.stop();
  guide.start(() => {
    if (!S || !wasRunning || S.phase === 'debrief') return;
    set({ ...S, phaseEndsAt: Date.now() + left });
    timer.run(S.phaseEndsAt);
  });
}
function go(to, focus) {
  screen = to; render();
  const f = focus && document.querySelector(focus); if (f) f.focus();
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
  const d = G.deckOf(C.roles.find(r => r.id === S.role), S.round, S.seed)[i];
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
  const card = G.deckOf(C.roles.find(r => r.id === S.role), S.round, S.seed)[S.picks[S.round] ?? 0];
  // Mara reacts to your move; her hopeful round line is added only if the world moved toward Cooperative Resilience.
  set(G.openMara({ ...S, who: true }, up && rd.mara_up ? `${card.mara} ${rd.mara_up}` : card.mara, up ? 'happy' : card.mood || 'worried', C.ui.mara.tags[rd.clip]));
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
  set(G.openMara(G.applyWildcard(S, i), line, mood, tag));
  setTimer(C.ui.phases.wildcard, fmt(0), false);
  if (!world.current() || world.current() === 'overview') world.play(C.wildcard.clip, null, { seconds: 9, hold: true });
  refocus('#mara button');
  wildT = setTimeout(afterWildVote, prep ? 12000 : 8000);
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
  S = null; save(null); aiOpen = null; screen = 'picker'; world.show('overview'); render();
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
    else if (a === 'resume') { if (resumeS) { const r = resumeS; resumeS = null; S = r.phase === 'debrief' ? r : { ...r, phaseEndsAt: Date.now() + G.phaseSeconds(r.phase) * 1000 }; afterPhaseStart(); refocus(); } }
    else if (a === 'brief-close') go('cover', '#cover .start');
    else if (a === 'cover-start') { beat = 0; go('brief', '#brief [data-k=bnext]'); }
    else if (a === 'cover-howto') { beat = 0; go('brief'); const h = $('howstrip'); h.scrollIntoView({ block: 'nearest' }); h.classList.add('flash'); h.querySelector('button').focus(); }
    else if (a === 'brief-next') { beat++; render(); }
    else if (a === 'brief-back') { beat = Math.max(0, beat - 1); render(); }
    else if (a === 'to-picker') go('picker', '.rolecard');
    else if (a === 'to-brief') go('brief', '#brief [data-k=bnext]');
    else if (a === 'gloss') toggleGlossary($('gloss'));
    else if (a === 'gloss-close') toggleGlossary($('gloss'), false);
    else if (a === 'guide') replayGuide();
    else if (a === 'clip') { world.play(b.dataset.id); renderClipStrip($('clip'), C, clipSt, world.current()); }
  });
  // Role picker: hovering or focusing a role card lights up where that player sits on the map.
  const hot = e => { const c = e.target.closest && e.target.closest('.rolecard'); if (flat) flat.highlight(c ? c.dataset.id : null); };
  $('picker').addEventListener('mouseover', hot); $('picker').addEventListener('focusin', hot);
  $('picker').addEventListener('mouseleave', () => { if (flat) flat.highlight(null); });
  addEventListener('resize', () => { if (flat) flat.resize(); });
  // In a round: hovering or focusing a player (list row or deal chip) lights up its spot on the map.
  const beamHot = e => {
    const b = e.target.closest && e.target.closest('[data-act="ai"][data-id]'), id = b ? b.dataset.id : null;
    document.querySelectorAll('.beam.hot').forEach(n => { if (n.dataset.beam !== id) n.classList.remove('hot'); });
    if (id) { const n = document.querySelector(`.beam[data-beam="${id}"]`); if (n) n.classList.add('hot'); }
  };
  document.addEventListener('mouseover', beamHot); document.addEventListener('focusin', beamHot);
  // Cover: a click anywhere outside its buttons and links opens Mara's story.
  $('cover').addEventListener('click', e => { if (screen === 'cover' && !S && !e.target.closest('button, a')) { beat = 0; go('brief', '#brief [data-k=bnext]'); } });
  document.addEventListener('keydown', e => {
    const onCtl = e.target.closest && e.target.closest('button, a, input, select, textarea');
    if (e.key === 'Escape' && !$('gloss').hidden) { toggleGlossary($('gloss'), false); return; }
    if (!S && screen === 'brief' && e.key === 'Escape') { go('cover', '#cover .start'); return; }
    if (!S && screen === 'cover' && e.key === 'Enter' && !onCtl) { e.preventDefault(); beat = 0; go('brief', '#brief [data-k=bnext]'); return; }
    if (!S && screen === 'brief' && !(e.target.closest && e.target.closest('input, textarea, select')) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const max = C.ui.brief.story.length - 1;
      beat = Math.max(0, Math.min(max, beat + (e.key === 'ArrowRight' ? 1 : -1))); render(); return;
    }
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
  guide = createGuide(C);
  watchAIS(C.ui.ais);
  addEventListener('resize', placeBubble);
  coverBg = createCoverBg($('coverbg'), () => document.querySelector('#cover .ctitle'));
  coverCur = createCoverCursor($('cover'));
  renderGlossary($('gloss'), C);
  bind();
  // Always open on the cover; a saved game can be resumed from there.
  const saved = load();
  if (saved && C.roles.some(r => r.id === saved.role) && (urlSeed == null || saved.seed === urlSeed)) resumeS = saved;
  render();
}
boot();
