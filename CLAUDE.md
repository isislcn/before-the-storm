# Project rules for Claude Code: Before the Storm

You are building a static web game deployed on GitHub Pages. Read `docs/` before changing anything. The design is decided; do not ask the owner to make design choices. If something is unspecified, pick the option in `docs/06-decisions.md`, or the simplest option that matches the mockups in `reference/screenshots/`, and say in one line what you picked.

## Hard rules

- **Static only.** Plain HTML, CSS and ES modules. No framework, no bundler, no npm, no build step. Everything must work when served from `https://<user>.github.io/before-the-storm/` (relative paths only, never a leading `/`).
- **No external runtime dependencies** except Google Fonts (Space Grotesk, Inter; Cinzel for the game's cover title and Cormorant Garamond, upright (not italic), for the cover hook line only). No CDNs for JS.
- **Reuse `src/engine/hexworld.js`** for all 3D. It exposes a global `HexWorld` (load it with a classic `<script>` tag before your modules). Do not rewrite the engine; extend it only when a prompt says so.
- **Recorded clips, not generated scenes.** Disasters are keyframe clips in `HexWorld.CLIPS`, played with `world.setClip(id)`. Never rebuild geometry during play.
- **Content lives in `content/*.json`.** Never hard-code player-facing text in JS or HTML (labels like button text may go in `content/ui.json`).
- **Metaphor first, technical term second.** Every disaster, decision and finance idea shows the plain metaphor in large text and the real-world term in small text under it (see `docs/03-content-guide.md`).
- **Desktop-first, 1440×900 target**, but must stay usable at 1280×720 and on a tablet (≥ 900 px wide). Below 900 px show a simple stacked layout without the side panels.
- **Accessibility:** all buttons are real `<button>`s with visible focus; timers are announced with `aria-live="polite"`; respect `prefers-reduced-motion` (pause camera moves, keep the clip on its last frame); colour is never the only signal (pills use ↑/↓ arrows).
- **Performance:** cap device pixel ratio at 1.5; pause rendering when the tab is hidden; the whole site under 1 MB excluding fonts. `reference/` is build material only: never link to it from the site and keep it out of git (it is in `.gitignore`).
- Keep files small and readable. One concern per module.

## File layout (target)

```
index.html            landing: the game (cover → Mara's story → role picker → rounds → 2040 debrief); #anchors forward to insights.html
insights.html         the paper, visualised (Insights), with all references at the end
how-to-play.html      one-pager: how to play + about
play.html             redirect to index.html (keeps old links, ?seed and #anchors working)
css/base.css          tokens and shared components
css/game.css
js/main.js            boots the game, loads content JSON
js/state.js           game state and pure update functions (no DOM)
js/ai.js              AI players
js/ui/*.js            one file per panel (header, phaseStrip, rolePanel, aiList, futureMap, meters, gaps, clipStrip, tray, mara, wildcard, debrief, picker)
js/timer.js           phase clock
js/net/               (phase 2 only) multiplayer adapter
src/engine/hexworld.js
content/*.json
```

## Working style

- After each prompt, tell the owner exactly which page to open and what they should see, in 3 lines or fewer.
- Do not commit or push unless the prompt says so.
- If a prompt conflicts with these rules, these rules win; mention it.
