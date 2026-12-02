// AI players: deterministic-with-noise, no network calls.
// 60 % lean card, 25 % card best for the world's weaker axis, 15 % random.

const argmax = (arr, f) => arr.reduce((b, x, i) => (f(x) > f(arr[b]) ? i : b), 0);

/** The card this role leans toward (also shown as its "offer" in the deal window). */
export function leanIndex(role) {
  if (role.kind === 'island') return argmax(role.dec, d => d.dy);
  if (role.kind === 'funder') return argmax(role.dec, d => d.dx);
  if (role.kind === 'market') {
    // its cheap-cover card: the micro-insurance / cheapest cover option
    const i = role.dec.findIndex(d => /micro-insurance/i.test(d.term));
    return i >= 0 ? i : argmax(role.dec, d => d.dx);
  }
  return argmax(role.dec, d => d.dx + d.dy); // broker
}

export function weakAxisIndex(role, pos) {
  return pos.x <= pos.y ? argmax(role.dec, d => d.dx) : argmax(role.dec, d => d.dy);
}

export function aiPick(role, pos, rng) {
  const r = rng();
  if (r < 0.6) return leanIndex(role);
  if (r < 0.85) return weakAxisIndex(role, pos);
  return Math.floor(rng() * role.dec.length) % role.dec.length;
}
