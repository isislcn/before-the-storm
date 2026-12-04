# 04 · Architecture

## Phase 1 (build now): one player + 7 AI, fully static

```
play.html   (game; index.html is the Insights landing page)
 ├─ <script src="src/engine/hexworld.js">        global HexWorld
 └─ <script type="module" src="js/main.js">
       ├─ loads content/*.json with fetch()
       ├─ state.js   createGame(role, seed), applyPick(), applyWildcard(), aiPicks(), outcome()
       ├─ timer.js   phase clock: cartoon → deal → decide → disaster
       ├─ ai.js      AI choices (pure function of state + seeded random)
       └─ ui/*.js    render(state) per panel; events call state functions then re-render
```

- **State is one plain object**; UI modules only read it. All changes go through pure functions in `state.js` (easy to test and later to sync over the network).
- Seeded random (`mulberry32`) so a game can be replayed from `?seed=1234`.
- `fetch()` of JSON needs a server: GitHub Pages is fine; locally use VS Code **Live Server** (or `python3 -m http.server`).
- The canvas is created once; clips change with `world.setClip()`.
- Save progress in `localStorage` (wrapped in try/catch) so a refresh doesn't lose the game.

### State shape

```js
{
  seed, role: 'pac', round: 0, phase: 'cartoon'|'deal'|'decide'|'disaster'|'wildcard'|'debrief',
  phaseEndsAt, picks: [decisionIndex,...], aiPicks: [{roleId: idx}...],
  hist: [{x:46,y:44}, ...], poolBonus: 0,
  wild: { round: 1|2, done: false, choice: null },
  mara: { open: false, line: '', mood: 'neutral', tag: '' }
}
```

## Phase 2 (later, only when prompt 10 is run): play with friends

- Same static site, plus a tiny realtime backend: **Firebase Realtime Database** (free tier, no server to run).
- `js/net/room.js` adapter: `createRoom()`, `joinRoom(code)`, `claimRole(id)`, `submitPick()`, `onState(cb)`.
- The host's browser is the referee: it runs `state.js` and writes the state; others write only their picks. AI fills any role nobody claims when the Decide timer ends.
- Room link: `play.html?room=ABCD`. Lobby shows the 8 roles with who has claimed them.
- Facilitator mode `?host=1`: big timer, Skip phase, force wildcard, show all picks.
- Firebase config goes in `js/net/firebase-config.js` (public keys are fine for Firebase; lock the database with rules that only allow writes under `rooms/<code>`; rooms expire after 24 h).
