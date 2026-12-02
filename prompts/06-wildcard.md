# 06 · Wildcard emergency session

---

Build `js/ui/wildcard.js` to match `reference/screenshots/02-wildcard.png` and `docs/01-game-design.md`:

- Triggers once, at the start of the seeded round (2 or 3), before the news cartoon. Pauses the phase timer.
- Full-screen: 6 px red (#ef4444) pulsing inset frame with red glow, dark-red veil, scrolling yellow/black hazard stripe bar at the top of the screen and on the card header ("WILDCARD · EMERGENCY SESSION").
- Card 900 px wide, shakes twice on entry. Left: 112 px countdown ring (amber stroke emptying over 25 s) with "0:25" big and "to decide", "All 8 players vote now". Right: headline 30 px, body, real-world term, 3 option buttons (title, one line, real-world term).
- Choice → `applyWildcard`, map dot jumps (×2), Mara reacts with the option's line, then the round continues. Timeout → "Wait and see".
- Camera plays `move` behind it; back to `tour` after.
- `role="alertdialog"`, focus moves to the first option, focus trapped until answered. Reduced motion: no shake, no stripe scroll, keep the red frame static.
- Add `?wild=2` / `?wild=3` URL option to force the round for testing.
