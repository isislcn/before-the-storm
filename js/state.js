// Game state and pure update functions. No DOM. Every function returns a new state.
import { aiPick, leanIndex } from './ai.js';

let C = null; // content: { roles, rounds, timing, wildcard, outcomes }

/** Give state.js the loaded content (call once after fetching JSON). */
export function useContent(content) { C = content; }

export const PHASES = ['cartoon', 'deal', 'decide', 'disaster'];

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A fresh, independent RNG for one round of one game (stable across reloads). */
export function rngFor(seed, round) { return mulberry32((seed >>> 0) + 7919 * (round + 1)); }

const lo = () => C.outcomes.clamp[0], hi = () => C.outcomes.clamp[1];
export const clamp = (v, a = lo(), b = hi()) => Math.max(a, Math.min(b, v));
const clamp100 = v => Math.max(0, Math.min(100, Math.round(v)));
const roleById = id => C.roles.find(r => r.id === id);
const last = s => s.hist[s.hist.length - 1];

/** The action cards a role holds in a round: the round's event deck if it has one, else its standing cards. */
export function deckOf(role, round) { return (role.decks && role.decks[round]) || role.dec; }

export function createGame({ role, seed, wildRound }) {
  const wr = wildRound === 1 || wildRound === 2 ? wildRound : (mulberry32(seed >>> 0)() < 0.5 ? 1 : 2);
  const st = C.outcomes.start;
  return {
    v: 1, seed, role, round: 0, phase: 'cartoon', phaseEndsAt: 0, pausedLeft: 0,
    sel: null, picks: [], aiPicks: [], deals: [], hist: [{ x: st.x, y: st.y, k: 'S' }],
    pool: { ais: false, tri: false }, poolBonus: 0,
    wild: { round: wr, done: false, choice: null },
    mara: { open: false, line: '', mood: 'neutral', tag: '' },
    who: false, ev: null, evSeen: []
  };
}

export function phaseSeconds(phase) {
  const t = C.timing;
  return phase === 'disaster' ? t.disaster_debrief : t[phase] || 0;
}

export function startPhase(state, phase, now) {
  return { ...state, phase, phaseEndsAt: now + phaseSeconds(phase) * 1000, pausedLeft: 0 };
}

/** Take one AI player's offer this round (one deal per round). */
/** The offers made to the player's role (AI partners that would actually approach this role). */
export function offersFor(roleId) { return (C.deals && C.deals[roleId]) || []; }
/** This round's offers: up to 3 drawn at random from the role's list (seeded, so a reload shows the same), one per partner. */
export const MAX_OFFERS = 3;
export function roundOffers(state, round = state.round) {
  const all = offersFor(state.role).slice(), rng = mulberry32(((state.seed || 0) ^ 0x5eed) + 104729 * (round + 1));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const out = [];
  all.forEach(o => { if (out.length < MAX_OFFERS && !out.some(x => x.from === o.from)) out.push(o); });
  return out;
}
/** What this AI player proposes to the player this round, or null if it makes no offer. */
export function offerFrom(state, fromId, round = state.round) { return roundOffers(state, round).find(o => o.from === fromId) || null; }

export function takeDeal(state, roleId) {
  const deals = (state.deals || []).slice();
  if (deals[state.round] != null || roleId === state.role || !offerFrom(state, roleId)) return state;
  deals[state.round] = roleId;
  return { ...state, deals };
}
export const dealOf = (state, round = state.round) => (state.deals || [])[round] ?? null;

/** Highlight a card (not locked yet). */
export function selectCard(state, idx) { return { ...state, sel: idx }; }

/** Lock in the player's decision for this round. */
export function applyPick(state, idx) {
  const picks = state.picks.slice(); picks[state.round] = idx;
  return { ...state, sel: idx, picks };
}

function poolFrom(pool, term) {
  return { ais: pool.ais || /\bAIS\b/.test(term), tri: pool.tri || /Triangular cooperation/i.test(term) };
}
function withPool(state, pool) { return { ...state, pool, poolBonus: (pool.ais ? 15 : 0) + (pool.tri ? 8 : 0) }; }

/** AI players choose their decision for the current round. */
export function applyAiPicks(state, rng) {
  const picks = {};
  let pool = state.pool;
  const pos = last(state);
  C.roles.forEach(r => {
    if (r.id === state.role) return;
    const deck = deckOf(r, state.round);
    let i = aiPick(r, pos, rng, deck);
    if (dealOf(state) === r.id) i = leanIndex(r, deck); // a deal locks the AI into the offer it made
    picks[r.id] = i;
    pool = poolFrom(pool, deck[i].term);
  });
  const aiPicks = state.aiPicks.slice(); aiPicks[state.round] = picks;
  return withPool({ ...state, aiPicks }, pool);
}

/** Move the world: 2× player move + round drift + 0.25× each AI move (1× for the AI you made a deal with). */
export function applyRoundDrift(state) {
  const R = roleById(state.role), rd = C.rounds[state.round], m = C.outcomes.move_multiplier;
  const d = deckOf(R, state.round)[state.picks[state.round] ?? 0];
  let ax = 0, ay = 0;
  const ai = state.aiPicks[state.round] || {};
  const deal = dealOf(state);
  // The deal partner's move this round is its offer to you, counted in full (4 × 0.25).
  Object.keys(ai).forEach(id => { const x = (id === deal && offerFrom(state, id)) || deckOf(roleById(id), state.round)[ai[id]], wgt = id === deal ? 4 : 1; ax += wgt * x.dx; ay += wgt * x.dy; });
  const p = last(state);
  const np = { x: clamp(p.x + m * d.dx + rd.ai[0] + 0.25 * ax), y: clamp(p.y + m * d.dy + rd.ai[1] + 0.25 * ay), k: String(state.round + 1) };
  return withPool({ ...state, hist: state.hist.concat([np]) }, poolFrom(state.pool, d.term));
}

/** Apply the wildcard option (×2 move) and mark the wildcard as done. */
export function applyWildcard(state, optionIdx) {
  const o = C.wildcard.options[optionIdx], m = C.outcomes.move_multiplier, p = last(state);
  const np = { x: clamp(p.x + m * o.dx), y: clamp(p.y + m * o.dy), k: 'W' };
  return { ...state, hist: state.hist.concat([np]), wild: { ...state.wild, done: true, choice: optionIdx } };
}

/** Is this round's event card still to be read? */
export function eventDue(state) { return !!C.rounds[state.round].event && !(state.evSeen || []).includes(state.round); }
/** Open the event card. leftMs = phase time to give back on close (the clock holds while it is read); null = just re-reading it. */
export function openEvent(state, leftMs) { return { ...state, ev: { open: true, left: leftMs } }; }
/** Close the event card, mark it read and (if the clock was held) restart the phase with the time it had left. */
export function closeEvent(state, now, resume = true) {
  const ev = state.ev || {}, evSeen = (state.evSeen || []).concat(state.evSeen?.includes(state.round) ? [] : [state.round]);
  const s = { ...state, ev: null, evSeen };
  return resume && ev.left != null ? { ...s, phaseEndsAt: now + Math.max(1000, ev.left) } : s;
}

export function openMara(state, line, mood, tag) { return { ...state, mara: { open: true, line, mood, tag } }; }
export function closeMara(state) { return { ...state, mara: { ...state.mara, open: false } }; }

/** Did the last round's net move head toward Cooperative Resilience (top-right)? */
export function movedUp(state) {
  const a = state.hist[state.hist.length - 2], b = last(state);
  return !!a && (b.x - a.x) + (b.y - a.y) > 0;
}

export function shift(state) {
  if (state.hist.length < 2) return null;
  const a = state.hist[state.hist.length - 2], b = last(state);
  return { dx: Math.round(b.x - a.x), dy: Math.round(b.y - a.y) };
}

export function meters(state) {
  const p = last(state), money = Math.round(p.x), control = Math.round(p.y);
  let covered = Math.round(0.5 * p.x + 0.5 * p.y);
  const lastRound = state.picks.length - 1;
  if (lastRound >= 0 && state.picks[lastRound] != null) {
    const d = deckOf(roleById(state.role), lastRound)[state.picks[lastRound]];
    const f = d.fx.find(f => f.n === 'People protected');
    if (f) covered += f.a.includes('↑') ? 6 : -6;
  }
  covered = clamp100(covered);
  const R = roleById(state.role);
  const mine = R.kind === 'island' ? [covered, control] : [Math.round((money + control) / 2), money];
  return { money, control, covered, mine };
}

export function islandGap(state) {
  const { x, y } = last(state);
  const car = clamp100(60 + 0.4 * (x - 50) + 0.1 * (y - 50));
  const pac = clamp100(50 + 0.4 * (x - 50) + 0.2 * (y - 50));
  const ind = clamp100(30 + 0.5 * (x - 50) + 0.3 * (y - 50) + state.poolBonus);
  const hiV = Math.max(car, pac, ind), loV = Math.min(car, pac, ind);
  return { car, pac, ind, lo: loV, hi: hiV, gap: hiV - loV };
}

export function quadrant(pos) { return (pos.y >= 50 ? 't' : 'b') + (pos.x >= 50 ? 'r' : 'l'); }
export function outcome(state) { return quadrant(last(state)); }

const GROUP = { island: 'islands', funder: 'funders', broker: 'funders', market: 'market' };
const ARROW = a => (a.match(/↑/g) || []).length - (a.match(/↓/g) || []).length;

/** One-line summaries per group from the round's picks' effect pills. */
export function whoGained(state, round = state.round) {
  const all = { ...(state.aiPicks[round] || {}) };
  if (state.picks[round] != null) all[state.role] = state.picks[round];
  const out = {};
  ['islands', 'funders', 'market'].forEach(g => {
    const tally = {};
    Object.keys(all).forEach(id => {
      const r = roleById(id); if (GROUP[r.kind] !== g) return;
      deckOf(r, round)[all[id]].fx.forEach(f => { tally[f.n] = (tally[f.n] || 0) + ARROW(f.a); });
    });
    const items = Object.keys(tally).map(n => ({ n, v: tally[n] })).filter(i => i.v !== 0);
    out[g] = {
      gains: items.filter(i => i.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).map(i => ({ a: i.v > 1 ? '↑↑' : '↑', n: i.n })),
      costs: items.filter(i => i.v < 0).sort((a, b) => a.v - b.v).slice(0, 2).map(i => ({ a: i.v < -1 ? '↓↓' : '↓', n: i.n }))
    };
  });
  return out;
}

/** Is the game over (all three rounds played)? */
export function isLastRound(state) { return state.round >= C.rounds.length - 1; }

/** Move to the next round (or the 2040 debrief). */
export function nextRound(state, now) {
  let s = { ...closeMara(state), who: false, sel: null, ev: null };
  if (isLastRound(s)) return { ...s, phase: 'debrief', phaseEndsAt: 0 };
  return startPhase({ ...s, round: s.round + 1 }, 'cartoon', now);
}

/** Is the wildcard due in this round (round 2 or 3, once per game)? It interrupts the deal window. */
export function wildDue(state) { return state.round === state.wild.round && !state.wild.done; }

/** Interrupt the current phase with the wildcard; remember where to resume and how much time was left. */
export function startWildcard(state, resumePhase, leftMs, now) {
  return { ...startPhase(state, 'wildcard', now), wildResume: { phase: resumePhase, left: Math.max(1000, leftMs) } };
}

/** After the vote: go back to the interrupted phase with the time it had left. */
export function resumeAfterWildcard(state, now) {
  const r = state.wildResume || { phase: 'deal', left: phaseSeconds('deal') * 1000 };
  return { ...closeMara(state), phase: r.phase, phaseEndsAt: now + r.left, wildResume: null };
}
