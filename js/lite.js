// Quick game = the 5-seat lite version. The Pacific Islands are the only island seat (Caribbean and AIS act in the background),
// and Northern Donors + Development Banks as one "Northern Funders" seat. The merged roles keep acting in the background
// (their picks still move the world and the island gap) but have no seat: no card, no label, no deal offers.
// Applied in place on the loaded content, so every panel picks it up; switching back restores the originals.
let saved = null;

export function applyLite(C, on) {
  const L = C.rolesLite; if (!L) return;
  if (!saved) saved = { roles: C.roles.map(r => ({ ...r })), ui: JSON.parse(JSON.stringify(pick(C.ui, L.ui_keys))) };
  C.roles.forEach((r, i) => { Object.keys(r).forEach(k => delete r[k]); Object.assign(r, saved.roles[i]); });
  put(C.ui, saved.ui);
  if (!on) return;
  C.roles.forEach(r => {
    if (L.merge[r.id]) r.merged = L.merge[r.id];
    if (L.seats[r.id]) Object.assign(r, L.seats[r.id], { seat: true });
  });
  put(C.ui, L.ui);
}

/** Role ids that play as part of this seat (the seat itself first). */
export function seatIds(C, id) { return [id, ...C.roles.filter(r => r.merged === id).map(r => r.id)]; }

const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, get(o, k)]));
const get = (o, k) => k.split('.').reduce((a, x) => a && a[x], o);
const put = (o, vals) => Object.entries(vals).forEach(([k, v]) => { const p = k.split('.'), last = p.pop(); const t = p.reduce((a, x) => a[x], o); t[last] = v; });
