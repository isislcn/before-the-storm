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

/** The action cards a role holds in a round. Each round deck is a pool: a game shows 2 helpful cards and 1 tempting one
 *  (dx + dy < 0), drawn and ordered with the game seed, so replays differ but a reload shows the same three. */
const drawn = new Map();
const isBad = c => c.dx + c.dy < 0;
export function deckOf(role, round, seed = 0, avoid = null) {
  const pool = (role.decks && role.decks[round]) || role.dec;
  if (pool.length <= 3) return pool;
  const av = avoid && avoid.size ? [...avoid].sort().join(',') : '';
  const key = `${role.id}|${round}|${seed}|${av}`;
  if (!drawn.has(key)) {
    let h = 0; for (const ch of role.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const rng = mulberry32(((seed >>> 0) ^ 0xdec0) + 31337 * (round + 1) + h);
    const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // Cards that repeat a deal on the table (or one already taken) go to the back of the pool: used only if the pool runs short.
    let pick;
    if (!av) {
      pick = mix(pool.filter(c => !isBad(c))).slice(0, 2).concat(mix(pool.filter(isBad)).slice(0, 1));
      if (pick.length < 3) pick = pick.concat(mix(pool.filter(c => !pick.includes(c))).slice(0, 3 - pick.length));
    } else {
      // Avoid repeats first; if too few cards are left, a second tempting card comes before a repeat.
      const ok = pool.filter(c => !overlaps(c, avoid)), okG = mix(ok.filter(c => !isBad(c))), okB = mix(ok.filter(isBad));
      pick = okG.slice(0, 2).concat(okB.slice(0, 1));
      const rest = okG.slice(2).concat(okB.slice(1), mix(pool.filter(c => !ok.includes(c))));
      pick = pick.concat(rest.slice(0, 3 - pick.length));
    }
    drawn.set(key, mix(pick));
  }
  return drawn.get(key);
}

/** What a card, deal or wildcard option is about (e.g. a debt pause clause, the vulnerability index), from its words.
 *  Two items that share a topic are the same idea, so the game never offers it twice in one round or after it is taken. */
const TOPICS = [
  ['swap', /debt-for-resilience|swap debt/], ['pause', /pause clause|climate-resilient debt|snooze/],
  ['mvi', /\bmvi\b|vulnerability index|on vulnerability|by vulnerability/], ['relfund', /relocation fund/],
  ['mobility', /mobility clause|relocation clause/], ['relocate', /relocation pathway|planned relocation/], ['host', /\bhost/],
  ['firstloss', /first[- ]loss/], ['micro', /micro-insurance|msme/], ['lastmile', /last-mile delivery|delivery model|mobile money|mobile network|phone payouts|through phones/],
  ['riskdata', /data analysts|fund the posts|own data team|risk-data team/], ['pooldata', /pool data services|hazard records|long data records/],
  ['eo', /earth observation/], ['premium', /co-?pay|co-financing of premiums|multi-year premium support|pay premiums|pay your premium/],
  ['habit', /habitability/], ['open', /open methodology|open the model|open your model/], ['matchmaking', /matchmaking/]
];
export function topics(x) { const s = `${x.t || ''} ${x.term || ''}`.toLowerCase().replace(/\([^)]*not used\)/g, ''); return TOPICS.filter(([, re]) => re.test(s)).map(([k]) => k); }
const overlaps = (x, set) => topics(x).some(k => set.has(k));

/** Does this (e.g. a wildcard option) repeat a move the player already made or a deal they took? Then it reads "Speed up: …". */
export function repeats(state, x) {
  const done = new Set();
  state.picks.forEach((_, r) => { const c = myCard(state, r); if (c && !c.idle) topics(c).forEach(k => done.add(k)); });
  (state.deals || []).forEach((id, r) => { const o = id != null && offerFrom(state, id, r); if (o) topics(o).forEach(k => done.add(k)); });
  return overlaps(x, done);
}

/** Time ran out with no card picked: the player "waited to see". picks[round] = IDLE; the role's idle card says what that cost. */
export const IDLE = -1;
const idleOf = role => ({ fx: [], hidden: [], dx: 0, dy: 0, ...((C.idle || {})[role.id] || {}), idle: true });
/** Topics the player's cards should not repeat in a round: this round's offers. */
function avoidFor(state, round) {
  const set = new Set();
  firstPerPartner(drawOffers(state, round)).forEach(o => topics(o).forEach(k => set.add(k)));
  return set;
}
/** The player's three cards this round (with repeats of deals swapped out). */
export function myDeck(state, round = state.round) {
  const d = deckOf(roleById(state.role), round, state.seed, avoidFor(state, round));
  if (!state.quick || d.length <= 2) return d;
  // Quick game: two cards a round (plus Wait and see), one sound move and one tempting one when the deck has both.
  const g = d.find(c => !isBad(c)), b = d.find(isBad);
  return g && b ? d.filter(c => c === g || c === b) : d.slice(0, 2);
}
/** Wildcard options this player sees (indices into C.wildcard.options): the ones their role can lead on, plus Wait and see last.
 *  Quick game: two options plus Wait and see. */
export function wildChoices(state) {
  const opts = C.wildcard.options, wait = opts.length - 1;
  const mine = opts.map((o, i) => i).filter(i => i !== wait && (!opts[i].roles || opts[i].roles.includes(state.role)));
  return (state.quick ? mine.slice(0, 2) : mine).concat(wait);
}
/** Any role's cards: the player's own deck for the player's role. */
export function deckFor(state, role, round = state.round) { return role.id === state.role ? myDeck(state, round) : deckOf(role, round, state.seed); }
/** The card the player locked in for a round (the idle card if time ran out), or null. */
export function myCard(state, round = state.round) {
  const i = state.picks[round];
  return i === IDLE ? idleOf(roleById(state.role)) : i == null ? null : myDeck(state, round)[i];
}

export function createGame({ role, seed, wildRound, quick = false }) {
  const wr = wildRound === 1 || wildRound === 2 ? wildRound : quick ? 2 : (mulberry32(seed >>> 0)() < 0.5 ? 1 : 2); // quick game: always between rounds 2 and 3
  const st = C.outcomes.start;
  return {
    v: 2, seed, role, quick, round: 0, phase: 'cartoon', phaseEndsAt: 0, pausedLeft: 0,
    sel: null, picks: [], aiPicks: [], deals: [], hist: [{ x: st.x, y: st.y, k: 'S' }],
    pool: { ais: false, tri: false }, poolBonus: 0,
    wild: { round: wr, done: false, choice: null },
    mara: { open: false, line: '', mood: 'neutral', tag: '' },
    who: false, ev: null, evSeen: []
  };
}

/** Quick game: the same three rounds on a shorter clock (set when a game starts or resumes). */
const QUICK = { cartoon: 7.4, deal: 25, decide: 15, disaster_debrief: 30, wildcard: 15 }; // ~4 min with the wildcard
let quickClock = false, wideClock = false;
export function setQuick(on) { quickClock = !!on; }
/** Laptop (≥ 900 px): the wildcard vote gets the longer clock (timing_seconds.wildcard_laptop). */
export function setWide(on) { wideClock = !!on; }
export function phaseSeconds(phase) {
  const t = quickClock ? QUICK : C.timing;
  if (phase === 'wildcard' && wideClock && t.wildcard_laptop) return t.wildcard_laptop;
  return phase === 'disaster' ? t.disaster_debrief : t[phase] || 0;
}

export function startPhase(state, phase, now) {
  return { ...state, phase, phaseEndsAt: now + phaseSeconds(phase) * 1000, pausedLeft: 0 };
}

/** Take one AI player's offer this round (one deal per round). */
/** The offers made to the player's role (AI partners that would actually approach this role). */
// Quick game: a role folded into a seat (Development Banks → Northern Funders) makes its offers through that seat;
// roles acting in the background ("bg") make none. Re-labelled offers are made once, so they stay the same objects.
const seatOffers = new Map();
export function offersFor(roleId) {
  return ((C.deals && C.deals[roleId]) || []).map(o => {
    const m = (roleById(o.from) || {}).merged;
    if (!m) return o;
    if (m === 'bg' || !roleById(m) || m === roleId) return null;
    if (!seatOffers.has(o)) seatOffers.set(o, { ...o, from: m });
    return seatOffers.get(o);
  }).filter(Boolean);
}
/** This round's offers: up to 3 drawn at random from the role's list (seeded, so a reload shows the same), one per partner. */
export const MAX_OFFERS = 3;
/** Before the player's deck is drawn: the shuffled offers open this round (none seen before; a partner never re-offers what you already agreed with it). */
function drawOffers(state, round) {
  // Offers already shown in an earlier round are not drawn again, so no deal repeats in one game.
  const seen = new Set(); for (let r = 0; r < round; r++) roundOffers(state, r).forEach(o => seen.add(o));
  const all = offersFor(state.role).filter(o => (!o.rounds || o.rounds.includes(round)) && !seen.has(o) && !overlaps(o, takenTopics(state, round, o.from))), rng = mulberry32(((state.seed || 0) ^ 0x5eed) + 104729 * (round + 1));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  if (all.length) return all;
  // Never a round without a deal: once the fresh offers have run out, an earlier offer you did not take comes back.
  const took = new Set(); for (let r = 0; r < round; r++) { const id = (state.deals || [])[r], o = id != null && roundOffers(state, r).find(x => x.from === id); if (o) took.add(o); }
  const again = offersFor(state.role).filter(o => (!o.rounds || o.rounds.includes(round)) && !took.has(o) && !overlaps(o, takenTopics(state, round, o.from)));
  const rng2 = mulberry32(((state.seed || 0) ^ 0xa9a1) + 7907 * (round + 1));
  for (let i = again.length - 1; i > 0; i--) { const j = Math.floor(rng2() * (i + 1)); [again[i], again[j]] = [again[j], again[i]]; }
  return again;
}
/** Topics of the deals the player took before this round (only those with one partner, if given). The same idea with a
 *  different partner in a later round is fine: e.g. a pause clause agreed with the Caribbean, then asked of the Development Banks. */
function takenTopics(state, round, from = null) {
  const took = new Set();
  for (let r = 0; r < round; r++) { const id = (state.deals || [])[r], o = id != null && (from == null || id === from) && roundOffers(state, r).find(x => x.from === id); if (o) topics(o).forEach(k => took.add(k)); }
  return took;
}
const firstPerPartner = (list, keep = () => true) => { const out = []; list.forEach(o => { if (out.length < MAX_OFFERS && keep(o) && !out.some(x => x.from === o.from)) out.push(o); }); return out; };
const offerCache = new Map(); // offers depend only on role, seed, game type and the deals taken before the round
export function roundOffers(state, round = state.round) {
  const key = `${state.role}|${state.seed}|${!!state.quick}|${round}|${(state.deals || []).slice(0, round).join(',')}`;
  if (!offerCache.has(key)) offerCache.set(key, freshOffers(state, round));
  return offerCache.get(key);
}
function freshOffers(state, round) {
  const all = drawOffers(state, round);
  // An offer that repeats one of the player's cards this round (when the deck could not avoid it) is dropped and another drawn.
  const deck = myDeck(state, round), dt = new Set(deck.flatMap(topics));
  const out = firstPerPartner(all, o => !overlaps(o, dt));
  return out.length ? out : firstPerPartner(all).slice(0, 1); // the deck could not avoid every offer: keep one deal rather than none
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
    const deck = deckOf(r, state.round, state.seed);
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
  const d = myCard(state) || myDeck(state)[0];
  let ax = 0, ay = 0;
  const ai = state.aiPicks[state.round] || {};
  const deal = dealOf(state);
  // The deal partner's move this round is its offer to you, counted in full (4 × 0.25).
  Object.keys(ai).forEach(id => { const x = (id === deal && offerFrom(state, id)) || deckOf(roleById(id), state.round, state.seed)[ai[id]], wgt = id === deal ? 4 : 1; ax += wgt * x.dx; ay += wgt * x.dy; });
  const p = last(state);
  const np = { x: clamp(p.x + m * d.dx + rd.ai[0] + 0.25 * ax), y: clamp(p.y + m * d.dy + rd.ai[1] + 0.25 * ay), k: String(state.round + 1) };
  return withPool({ ...state, hist: state.hist.concat([np]) }, poolFrom(state.pool, d.term));
}

/** Cards and deals the player took before the wildcard that matter once it comes (prep: { good, mara }), latest first. */
export function prepBefore(state) {
  const R = roleById(state.role), out = [];
  for (let r = Math.min(state.round, state.picks.length) - 1; r >= 0; r--) {
    const id = dealOf(state, r), o = id != null && offerFrom(state, id, r);
    if (o && o.prep) out.push({ round: r, t: o.t, ...o.prep });
    const c = myCard(state, r);
    if (c && c.prep) out.push({ round: r, t: c.t, ...c.prep });
  }
  return out;
}

/** Apply the wildcard option (×2 move), plus a small push from earlier preparation (±3 per prep), and mark the wildcard as done. */
export function applyWildcard(state, optionIdx) {
  const o = C.wildcard.options[optionIdx], m = C.outcomes.move_multiplier, p = last(state);
  const b = prepBefore(state).reduce((a, x) => a + (x.good ? 3 : -3), 0);
  const np = { x: clamp(p.x + m * o.dx + b), y: clamp(p.y + m * o.dy + b), k: 'W' };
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

/** A card's full effect: what it shows now (fx) plus any cost revealed only in the results (hidden). */
export const allFx = d => d.fx.concat(d.hidden || []);

export function meters(state) {
  const p = last(state), money = Math.round(p.x), control = Math.round(p.y);
  let covered = Math.round(0.5 * p.x + 0.5 * p.y);
  const lastRound = state.picks.length - 1;
  if (lastRound >= 0 && state.picks[lastRound] != null) {
    const d = myCard(state, lastRound);
    const net = allFx(d).filter(f => f.n === 'People protected').reduce((a, f) => a + (f.a.includes('↑') ? 1 : -1), 0);
    if (net) covered += net > 0 ? 6 : -6;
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
      const card = id === state.role ? myCard(state, round) : deckFor(state, r, round)[all[id]];
      allFx(card).forEach(f => { tally[f.n] = (tally[f.n] || 0) + ARROW(f.a); });
    });
    // Waiting to see costs everyone: the idle card's costs land on every group.
    const mine = myCard(state, round); if (mine && mine.idle) allFx(mine).forEach(f => { if (GROUP[roleById(state.role).kind] !== g) tally[f.n] = (tally[f.n] || 0) + ARROW(f.a); });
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

/** Is the wildcard due before this round (round 2 or 3, once per game)? It runs as an interlude between rounds. */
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
