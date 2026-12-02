# 06 · Decisions already made

Claude Code: use these. Do not ask the owner.

| Topic | Decision |
|---|---|
| Name | **Before the Storm** — subtitle "A foresight game · toward 2040" |
| Tech | Static HTML/CSS/ES modules, no build, GitHub Pages |
| 3D | `src/engine/hexworld.js`, style `glass` |
| Players | v1: 1 human + 7 AI. v2: rooms via Firebase (prompt 10) |
| Rounds | 3: 2026–30 (typhoon, Fiji), 2030–35 (drought, Madagascar), 2035–40 (rising sea, Maldives) |
| Phase times | 0:15 · 2:00 · 0:45 · 1:45 = 4:45 per round; Skip button in single-player |
| Wildcard | habitability, once, random at start of round 2 or 3, 0:25, default "Wait and see" on timeout |
| Map | x = shared money, y = islands' control, start (46, 44), move ×2, clamp 6–94 |
| Futures | tr Cooperative Resilience · tl Fragmented Patchwork · br Managed Dependency · bl Retrenchment & Exposure |
| Narrator | Mara, fisher on Kadavu, Fiji; 3 moods |
| Default role on picker | none selected; cards in a 4×2 grid |
| Language | English only in v1; all text in JSON so translation is easy later |
| Analytics | none |
| Cookies | none; `localStorage` only for resume |
| Sound | none in v1 |
| Mobile < 900 px | stacked layout: map canvas on top (40 vh), panels below; no hover-only features |
| Licence | code MIT; content © the paper's authors, cited on the Insights page |
| Pages | `index.html` (game), `how-to-play.html` (how to play + about), `insights.html` (paper, visualised, with all 44 references) |
| Header links | "How to play" and "Insights · the real research behind it" open in the same tab; the game resumes from `localStorage` on return |
| Credits | "Based on *Financing Resilience Toward 2040*, NYU Center for Global Affairs × UNOSSC, November 2026" in footer of every page |
