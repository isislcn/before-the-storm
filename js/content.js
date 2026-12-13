// Loads content/*.json with relative paths and returns one content object.
const FILES = ['roles', 'rounds', 'deals', 'wildcards', 'outcomes', 'clips', 'ui', 'glossary', 'insights', 'references'];

export async function loadContent(only = FILES) {
  const got = await Promise.all(only.map(f => fetch(`content/${f}.json`).then(r => {
    if (!r.ok) throw new Error(`content/${f}.json: ${r.status}`);
    return r.json();
  })));
  const raw = Object.fromEntries(only.map((f, i) => [f, got[i]]));
  return {
    raw,
    ui: raw.ui,
    roles: raw.roles && raw.roles.roles,
    rolesLite: raw.roles && raw.roles.lite,
    idle: raw.roles && raw.roles.idle,
    rounds: raw.rounds && raw.rounds.rounds,
    timing: raw.rounds && raw.rounds.timing_seconds,
    deals: raw.deals && raw.deals.offers,
    wildcard: raw.wildcards && raw.wildcards.wildcards[0],
    outcomes: raw.outcomes,
    clips: raw.clips && raw.clips.clips,
    glossary: raw.glossary && raw.glossary.terms,
    insights: raw.insights,
    refs: raw.references
  };
}
