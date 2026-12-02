# 03 · HUD layout (static first)

---

Build the in-round screen as in `reference/screenshots/01-round.png`, rendering from state (one module per panel in `js/ui/`):

- Header: logo card, round pills (Round 1 · 2026–30 / Round 2 · 2030–35 / Round 3 · 2035–40 / 2040 debrief), timer card, "How to play", "Insights · the real research behind it".
- Phase strip: "This round ≈ 4¾ min" + 4 phase pills with times from `rounds.json → timing_seconds`.
- Left: You play card (role icon/colour, goal, 2 personal meters /100, Change role) and AI players list (icon, name, status).
- Right: future map (quadrant labels, axis labels "Shared money on the table →" and "Islands' control ↑", trail S→1→2→3, pulsing current dot, highlighted current quadrant, "Latest shift … Heading for …" line), World meters (all "/ 100" with the real-world term under each), Island gap bars with a red range bar for the gap.
- Bottom: clip strip (REC CLIP badge, place, status line, Real-world term line) and the decision tray (round title, news line, 3 decision cards with effect pills, Lock-in button disabled until a card is chosen).
- Remove the debug bar from prompt 01 (keep clip buttons inside the clip strip, as in the screenshot).

Use the exact sizes/colours from the mockup. No timers yet. Show me how it compares to the screenshot.
