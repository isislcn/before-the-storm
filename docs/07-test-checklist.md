# 07 · Test checklist

Run through this after prompt 08 and before every deploy.

## Game loop
- [ ] Role picker shows 8 cards with icons, colours and goals; any role can be picked.
- [ ] "Change role" mid-game asks to confirm, then restarts.
- [ ] Phase strip highlights the current phase; timer counts down 0:08 → 1:00 → 0:40 → 0:30. One deal can be taken per round.
- [ ] Skip ends a phase early. On Decide timeout, the highlighted card is locked in.
- [ ] Lock-in plays the round's disaster clip; the map dot jumps clearly (≥ 15 % of width); trail shows S → 1 → 2 → 3.
- [ ] Mara appears after picking and after the disaster, with the right mood.
- [ ] World meters and island gap update; all meters say "/ 100".
- [ ] "Who gained what" lists islands / funders / market, plus each AI pick.
- [ ] Wildcard appears exactly once, in round 2 or 3: red frame, stripes, 0:20 ring, 3 choices. Timeout = "Wait and see".
- [ ] After round 3, "See 2040 →" shows the right future for the dot's quadrant.
- [ ] Play again works without reloading. Refresh mid-game resumes.
- [ ] `?seed=42` gives the same AI picks and wildcard round every time.

## Visual
- [ ] Typhoon: heavy rain, roofs blown off, trees collapse, beams visible on the overview.
- [ ] Drought shows crops and a dried lake; basis-risk line reads "homes and fields were still wiped out".
- [ ] Every big metaphor line has a small "Real-world term" under it.
- [ ] Matches `reference/screenshots/` at 1440×900; still usable at 1280×720 and 1024×768; stacked layout under 900 px.

## Accessibility & performance
- [ ] Everything works with keyboard only (Tab, Enter, Esc closes Mara/How to play).
- [ ] Focus rings visible. Timer has `aria-live="polite"`.
- [ ] `prefers-reduced-motion` stops shake/stripes/camera flights.
- [ ] 30+ fps on a mid laptop; rendering pauses when the tab is hidden.
- [ ] Site < 1 MB excluding fonts; no console errors.

## Pages
- [ ] how-to-play.html: 5 steps + about in two columns, no scroll at 1440×900 or 1280×720; no "How to play" link in its own header.
- [ ] index.html (Insights landing; insights.html redirects here keeping #anchors): hero with paper intro, citation block and a translucent "Run the scenario simulation" button that opens play.html, all on one screen; no "Insights" link in its own header. Order is drivers → bridge → scenarios → wildcard → five moves → matrix. The six driver cards, the wildcard card and the five-moves table each fit one 1440×900 screen (drivers also fit 1280×720); clicking a bridge quadrant opens that scenario card. Each presentation section (paper box → five moves) fills at least one screen, so the next one never shows at the bottom; side ↑ ↓ Top buttons step through them. 4 scenario cards (← → arrows, tabs, arrow keys, swipe; #future-tr etc. opens that card; the 4th is marked "The scenario to avoid"), drivers, five moves, glossary, and all 44 references with working links.
- [ ] Works on GitHub Pages URL (no absolute paths).
