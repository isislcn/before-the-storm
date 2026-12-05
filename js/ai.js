// AI players: deterministic-with-noise, no network calls.
// 60 % lean card, 25 % card best for the world's weaker axis, 15 % random.

const argmax = (arr, f) => arr.reduce((b, x, i) => (f(x) > f(arr[b]) ? i : b), 0);

/** The card this role leans toward (also shown as its "offer" in the deal window). */
export function leanIndex(role, deck = role.dec) {
  if (role.kind === 'island') return argmax(deck, d => d.dy);
  if (role.kind === 'funder') return argmax(deck, d => d.dx);
  if (role.kind === 'market') {
    // its cheap-cover card: the micro-insurance / cheapest cover option
    const i = deck.findIndex(d => /micro-insurance/i.test(d.term));
    return i >= 0 ? i : argmax(deck, d => d.dx);
  }
  return argmax(deck, d => d.dx + d.dy); // broker
}

export function weakAxisIndex(role, pos, deck = role.dec) {
  return pos.x <= pos.y ? argmax(deck, d => d.dx) : argmax(deck, d => d.dy);
}

export function aiPick(role, pos, rng, deck = role.dec) {
  const r = rng();
  if (r < 0.6) return leanIndex(role, deck);
  if (r < 0.85) return weakAxisIndex(role, pos, deck);
  return Math.floor(rng() * deck.length) % deck.length;
}
