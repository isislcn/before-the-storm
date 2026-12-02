# 02 · Game state (no UI yet)

---

Create `js/state.js` (pure functions, no DOM) and `js/ai.js` exactly as specified in `docs/01-game-design.md` and `docs/04-architecture.md`:

- `createGame({role, seed})`, `startPhase(state, phase, now)`, `applyPick(state, idx)`, `applyAiPicks(state, rng)`, `applyRoundDrift(state)`, `applyWildcard(state, optionIdx)`, `meters(state)`, `islandGap(state)`, `quadrant(pos)`, `outcome(state)`, `whoGained(state)`.
- Seeded RNG (`mulberry32`) from `?seed=` or `Date.now()`; wildcard round chosen from the seed (round 2 or 3).
- Map maths: start (46,44), ×2 player move, round drift from `rounds.json`, 0.25× AI moves, clamp 6–94.
- Create `content/ui.json` with every button label and short UI string used by the game (Lock in & play the disaster, Next round →, See 2040 →, Got it, Skip ▸, Change role, Play again, How to play, Insights · the real research behind it, etc.).
- Create `tests.html` that runs plain `console.assert` tests in the browser for the maths (quadrants, clamping, a seeded full game that always ends in the same quadrant) and prints PASS/FAIL on the page.

Tell me to open `tests.html` and what PASS looks like.
