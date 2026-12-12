# 06 · Decisions already made

Claude Code: use these. Do not ask the owner.

| Topic | Decision |
|---|---|
| Name | **Before the Storm** — subtitle "A foresight game · toward 2040" |
| Tech | Static HTML/CSS/ES modules, no build, GitHub Pages |
| 3D | `src/engine/hexworld.js`, style `glass` |
| Players | v1: 1 human + 7 AI. v2: rooms via Firebase (prompt 10) |
| Rounds | 3: 2026–30 (typhoon, Fiji), 2030–35 (flood, Maldives), 2035–40 (landslide, Fiji) |
| Phase times | Climate News 0:08 · Deal window 1:00 · Decide 0:40 · Impact + debrief 0:30 ≈ 2¼ min per round; Skip button in single-player |
| Deals | In the deal window the player may take one AI offer per round; that AI is locked into its offer and its move counts 1× (not 0.25×) |
| 3D background | No tour. Each round's disaster plays once for 8 s during Climate News, then the camera flies back to the flat world map and holds; two small typhoons spin on the world map (western Pacific, east of the Caribbean). The world view is framed so all 8 beams (with icon labels) sit between the side panels |
| Wildcard display | Full-screen for 4 s, then a thin bar under the clip bar; the camera then flies to Tuvalu: 3 s of sea rise, then boats leaving |
| Wildcard | habitability, once, in round 2 or 3 (seeded): interrupts the deal window 15 s in (or as Decide starts if the deal window was cut short); deal timer pauses and resumes; 0:20; default "Wait and see" on timeout |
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
| Pages | `index.html` (landing: the game, starting with the cover), `insights.html` (the paper visualised, with all 45 references), `how-to-play.html` (how to play + about, one screen), `play.html` (redirect to `index.html`) |
| Header links | "How to play" and "Insights · the real research behind it" open in the same tab; the game resumes from `localStorage` on return |
| Credits | "Based on *Financing Resilience Toward 2040*, NYU Center for Global Affairs × UNOSSC, November 2026" in footer of every page |

- **Event cards (Dec 2026).** Rounds 1–3 open with an event card from the workshop scenarios (`rounds[].event`): round 1 "Fast money, wrong people" (Scenario 1), round 2 "Every country for itself" (Scenario 4), round 3 "Insured on paper" (Scenario 3). The clock holds while the card is read. Each role answers with that round's own three cards (`roles[].decks[n]`). `dec` is the fallback deck.
