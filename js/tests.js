// Browser tests for the game maths (open tests.html through a local server).
import { loadContent } from './content.js';
import * as G from './state.js';
import { aiPick, leanIndex } from './ai.js';

const out = document.getElementById('out');
let pass = 0, fail = 0;
function ok(cond, name) {
  console.assert(cond, name);
  cond ? pass++ : fail++;
  out.insertAdjacentHTML('beforeend', `<li class="${cond ? 'ok' : 'bad'}">${cond ? 'PASS' : 'FAIL'} · ${name}</li>`);
}

/** Plays a whole game the way "Skip" does: first card each round, "Wait and see" on the wildcard. */
export function playSkipGame(C, role, seed, pickFn = () => 0, wildOpt = C.wildcard.options.length - 1) {
  let s = G.createGame({ role, seed });
  for (let r = 0; r < C.rounds.length; r++) {
    if (r === s.wild.round && !s.wild.done) s = G.applyWildcard(s, wildOpt);
    s = G.applyPick(s, pickFn(r));
    s = G.applyAiPicks(s, G.rngFor(s.seed, s.round));
    s = G.applyRoundDrift(s);
    if (r < C.rounds.length - 1) s = { ...s, round: s.round + 1 };
  }
  return s;
}

(async () => {
  const C = await loadContent(['roles', 'rounds', 'deals', 'wildcards', 'outcomes', 'ui', 'clips', 'insights']);
  G.useContent(C);

  // Quadrants
  ok(G.quadrant({ x: 50, y: 50 }) === 'tr', 'quadrant(50,50) = tr (Cooperative Resilience)');
  ok(G.quadrant({ x: 49.9, y: 50 }) === 'tl', 'quadrant(49.9,50) = tl');
  ok(G.quadrant({ x: 50, y: 49.9 }) === 'br', 'quadrant(50,49.9) = br');
  ok(G.quadrant({ x: 46, y: 44 }) === 'bl', 'start (46,44) is Retrenchment & Exposure');

  // Clamping
  ok(G.clamp(-20) === 6 && G.clamp(200) === 94 && G.clamp(50) === 50, 'clamp keeps the dot inside 6–94');
  let s = G.createGame({ role: 'pac', seed: 1 });
  const WAIT = C.wildcard.options.length - 1; // "Wait and see" is always the last option
  for (let i = 0; i < 6; i++) s = G.applyWildcard(s, WAIT);
  const p = s.hist[s.hist.length - 1];
  ok(p.x === 6 && p.y === 6, 'repeated "Wait and see" stops at (6,6)');

  // RNG and wildcard round
  const a = G.mulberry32(42), b = G.mulberry32(42);
  ok([1, 2, 3, 4, 5].every(() => a() === b()), 'mulberry32 is repeatable for the same seed');
  const wr = G.createGame({ role: 'car', seed: 42 }).wild.round;
  ok(wr === 1 || wr === 2, `wildcard is in round 2 or 3 (seed 42 → round ${wr + 1})`);
  ok(G.createGame({ role: 'car', seed: 7, wildRound: 2 }).wild.round === 2, '?wild=3 forces round 3');

  // Player move is ×2 and visibly the biggest jump (≥ 15 % of the map)
  s = G.createGame({ role: 'pac', seed: 5 });
  s = G.applyPick(s, 1); s = G.applyAiPicks(s, G.rngFor(5, 0)); s = G.applyRoundDrift(s);
  const d = Math.hypot(s.hist[1].x - s.hist[0].x, s.hist[1].y - s.hist[0].y);
  ok(d >= 15, `round-1 move is ≥ 15 % of the map (${d.toFixed(1)})`);

  // AI picks
  const risk = C.roles.find(r => r.id === 'risk');
  ok(/micro-insurance/i.test(risk.dec[leanIndex(risk)].term), 'Risk Market leans to its cheap-cover card');
  const r1 = G.rngFor(42, 0), r2 = G.rngFor(42, 0);
  ok(C.roles.every(r => aiPick(r, { x: 46, y: 44 }, r1) === aiPick(r, { x: 46, y: 44 }, r2)), 'AI picks repeat for the same seed');

  // Meters and gap
  s = G.createGame({ role: 'ind', seed: 3 });
  const m = G.meters(s), g = G.islandGap(s);
  ok(m.money === 46 && m.control === 44 && m.covered === 45, 'meters at the start: 46 / 44 / 45');
  ok(g.car > g.pac && g.pac > g.ind, 'Caribbean starts highest, Indian Ocean lowest');
  ok(g.gap === g.hi - g.lo, 'gap = best − worst');
  const ind = C.roles.find(r => r.id === 'ind');
  let sd = 3; while (!G.deckOf(ind, 0, sd).some(d => /\bAIS\b/.test(d.term))) sd++;
  s = G.createGame({ role: 'ind', seed: sd });
  s = G.applyPick(s, G.deckOf(ind, 0, sd).findIndex(d => /\bAIS\b/.test(d.term))); s = G.applyRoundDrift(s);
  ok(s.poolBonus >= 15, 'an AIS pool pick adds the pool bonus');
  const pools = C.roles.every(r => r.decks.every((p, i) => { const d = G.deckOf(r, i, 7); return d.length === 3 && d.filter(c => c.dx + c.dy < 0).length === 1; }));
  ok(pools, 'every round shows 3 cards: 2 helpful, 1 tempting');
  ok(JSON.stringify(G.deckOf(ind, 1, 7)) === JSON.stringify(G.deckOf(ind, 1, 7)), 'the same seed draws the same cards');

  // Deals: one per round, the partner plays its offer and counts in full
  let dg = G.createGame({ role: 'pac', seed: 21 });
  const [p1, p2] = G.roundOffers(dg).map(o => o.from);
  dg = G.takeDeal(dg, p1); const dg2 = G.takeDeal(dg, p2);
  ok(G.dealOf(dg2) === p1, 'only one deal per round (a second deal is ignored)');
  const ro = G.roundOffers(dg);
  ok(ro.length === 3 && new Set(ro.map(o => o.from)).size === 3, 'each round draws 3 offers from different partners');
  ok(JSON.stringify(G.roundOffers(G.createGame({ role: 'pac', seed: 21 }))) === JSON.stringify(ro), 'the same seed draws the same offers');
  // An offer comes back only when a round would otherwise have none (and then only one you did not take).
  ok(C.roles.every(r => [1, 2, 3, 4, 5].every(sd => { const g = G.createGame({ role: r.id, seed: sd }); const seen = new Set(); return [0, 1, 2].every(k => { const o = G.roundOffers(g, k), fresh = o.filter(x => !seen.has(x)); o.forEach(x => seen.add(x)); return fresh.length === o.length || fresh.length === 0; }); })), 'no deal offer repeats within a game unless the fresh offers ran out');
  ok(C.roles.every(r => [1, 2, 3, 4, 5].every(sd => [0, 1, 2].every(k => G.roundOffers(G.createGame({ role: r.id, seed: sd }), k).length > 0))), 'every round has at least one deal offer');
  const me = C.roles.find(m => C.roles.some(r => r.id !== m.id && !G.offersFor(m.id).some(o => o.from === r.id))).id;
  const none = C.roles.find(r => r.id !== me && !G.offersFor(me).some(o => o.from === r.id)).id;
  ok(G.dealOf(G.takeDeal(G.createGame({ role: me, seed: 1 }), none)) == null, 'no deal with a partner that made your role no offer');
  ok(G.offersFor('mdb').some(o => o.from === 'risk' && /first-loss/i.test(o.term)), 'Risk Market can offer Dev Banks a first-loss deal');
  const sth = C.roles.find(r => r.id === p1);
  dg = G.applyAiPicks(G.applyPick(dg, 0), G.rngFor(21, 0));
  ok(dg.aiPicks[0][p1] === leanIndex(sth, G.deckOf(sth, 0, dg.seed)), 'the deal partner plays the offer it made');
  const noDeal = G.applyRoundDrift(G.applyAiPicks(G.applyPick(G.createGame({ role: 'pac', seed: 21 }), 0), G.rngFor(21, 0)));
  const withDeal = G.applyRoundDrift(dg);
  const d0 = G.deckOf(sth, 0, dg.seed), off = G.offerFrom(dg, p1);
  const want = G.clamp(noDeal.hist[1].x - 0.25 * d0[noDeal.aiPicks[0][p1]].dx + off.dx);
  ok(Math.abs(withDeal.hist[1].x - want) < 1e-9, 'the deal partner\'s move counts 1× instead of 0.25×');

  // Seeded full games
  const q1 = G.outcome(playSkipGame(C, 'pac', 42)), q2 = G.outcome(playSkipGame(C, 'pac', 42));
  ok(q1 === q2, `seed 42 (Pacific, Skip-only) always ends in the same quadrant: ${q1} · ${C.outcomes.outcomes[q1].name}`);
  const qs = C.roles.map(r => G.outcome(playSkipGame(C, r.id, 42)));
  ok(qs.every(q => /^(tr|tl|br|bl)$/.test(q)), `seed 42, every role ends in a valid future (${qs.join(' ')})`);
  const bad = G.outcome(playSkipGame(C, 'car', 42, () => 2));
  ok(typeof bad === 'string', `Caribbean always picking its third card ends in ${C.outcomes.outcomes[bad].name}`);

  // who gained what
  s = playSkipGame(C, 'mdb', 9);
  const w = G.whoGained(s, 0);
  ok(['islands', 'funders', 'market'].every(k => Array.isArray(w[k].gains)), 'whoGained gives islands / funders / market rows');

  document.getElementById('sum').innerHTML = fail ? `<span class="bad">FAIL · ${fail} failed, ${pass} passed</span>` : `<span class="ok">PASS · all ${pass} tests passed</span>`;
})().catch(e => { document.getElementById('sum').innerHTML = `<span class="bad">FAIL · ${e.message}</span>`; console.error(e); });
