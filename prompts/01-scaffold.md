# 01 · Scaffold and 3D world

---

Create the project skeleton from CLAUDE.md:

- `index.html` with a full-screen `<canvas id="world">`, Google Fonts (Space Grotesk 600, Inter 400/600), `css/base.css`, `css/game.css`, `<script src="src/engine/hexworld.js"></script>`, then `<script type="module" src="js/main.js"></script>`.
- `css/base.css` with the tokens and panel class from `docs/02-visual-style.md`.
- `js/main.js`: load all `content/*.json` with `fetch` (relative paths), then `HexWorld.create(canvas, {style:'glass', clip:'tour', maxDpr:1.5, onStatus})`. Pause rendering when `document.hidden` (destroy/recreate is not needed; the engine pauses if you stop calling it, check the engine API and add a `pause/resume` there only if it has none).
- A temporary debug bar (bottom-left) with buttons for each clip in `content/clips.json` that call `world.setClip(id)`; show the `onStatus` text (status big, term small).
- Add `.nojekyll` and a minimal `404.html` that links back to `index.html`.

Tell me how to open it with Live Server and what I should see.
