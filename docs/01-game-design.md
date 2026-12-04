# 01 · Game design

## The question

How can South-South and triangular cooperation (SSTrC) help Small Island Developing States (SIDS) get money to people **before** a disaster, rather than borrowing after it? Players feel the trade-offs: money vs control, speed vs ownership, cheap now vs trapped later.

## One game = 3 rounds + debrief, about 15–17 minutes

| Phase | Time | What happens |
|---|---|---|
| Climate News | 0:08 | The round's disaster plays (typhoon → flood → landslide), then the camera returns to the flat map. One-line news (`rounds.json → news`). |
| Deal window | 1:00 | Player reads AI offers in the AI list ("offering you a deal", "wants a pool with you"), reads their 3 decision cards. AI players whose status is a deal get a pulsing "Deal offer" badge, the tray shows them as "🤝 Deal offers" buttons, and the first offer opens automatically. Any AI player can be clicked to see its offer. The player may take **one** offer per round ("Take this deal"): that AI is locked into its offer and its move counts 1× instead of 0.25×. |
| Decide | 0:40 | Player picks 1 of 3 decision cards and presses **Lock in my move**. If time runs out, the highlighted card is locked in. |
| Impact + debrief | 0:30 | The future-map dot jumps. Mara reacts. World meters and island gap update. Short "who gained what" list. Then **Next round →**. |
| **Round total** | **2:18** | |

Landing (role picker): a headline, two short context paragraphs (the current state of disaster finance, then what the game asks), a one-line summary of the 8 players, a "Meet Mara" card, then the 8 role cards. Text in `ui.json → picker`.

Wildcard (once per game, during the deal window of round 2 or 3): an **emergency session** interrupts with a **0:20** countdown. See below.

After round 3: **See 2040 →** opens the debrief with the final future, Mara in 2040, and a recap of the player's 3 moves.

Timers are soft in single-player: a **Skip ▸** button ends any phase early. Phase lengths come from `rounds.json → timing_seconds`.

## Roles (8) — `content/roles.json`

| id | Name | Kind | Goal (short) |
|---|---|---|---|
| pac | Pacific Islands (Fiji · Tuvalu · Kiribati) | island | Keep people safe, keep control of risk data |
| car | Caribbean Islands | island | Fast payouts without new debt |
| ind | Indian Ocean & AIS Islands | island | Get a risk pool of your own |
| sth | Southern Partners | funder | Build partnerships, share know-how |
| nth | Northern Donors & Hosts | funder | Value for money, manage migration |
| mdb | Development Banks | funder | Leverage capital, keep ratings |
| risk | Risk Market | market | Grow the market, profitable cover |
| un | UNOSSC · The Broker | broker | Match islands to the right partners |

Each role has 2 personal meters (`m`) and 3 decisions per round (`dec`). The same 3 decisions are offered each round in v1 (round news changes the context). Each decision has:

- `t` title (metaphor), `d` one-line description, `term` real-world term
- `fx` effect pills, e.g. `↑ People protected` (green when good for you, red when bad)
- `dx`, `dy` movement on the future map
- `mara`, `mood` what Mara says after you pick it

The player picks their role on the first screen. The 7 other roles are AI players.

## The future map (the score)

A 2-axis square, 0–100 on each axis:

- **x → Shared money on the table** (international cooperation and finance)
- **y ↑ Islands' control of data and rules** (SIDS agency and capacity)

Quadrants = the four 2040 futures (`content/outcomes.json`):

| | Low money (x < 50) | High money (x ≥ 50) |
|---|---|---|
| **High control (y ≥ 50)** | Fragmented Patchwork | **Cooperative Resilience** |
| **Low control (y < 50)** | Retrenchment & Exposure (our 4th) | Managed Dependency |

Movement per round:

```
new = clamp(old + 2 * (player.dx, player.dy) + round.ai_drift + aiSum, 6, 94)
```

- Start: x 46, y 44 (just inside Retrenchment & Exposure: the default future if nobody acts).
- `round.ai` drift is negative (the world slides toward retrenchment unless pushed).
- `aiSum`: each AI player picks a decision (see AI players). Add `0.25 * (dx, dy)` of each AI pick. Keep it small so the player's move is visibly the biggest jump.
- Draw the trail as a polyline: S → 1 → 2 → 3 with numbered dots; the current dot pulses. Each move must be visibly large (target ≥ 15 % of the map width per round).

## World meters (all out of 100)

- **Shared money on the table** = x
- **Islands' control of data and rules** = y
- **People covered before a disaster** = `round(0.5*x + 0.5*y)` ± the player's last pick (`↑ People protected` adds 6, `↓` takes 6)

Each meter shows the real-world term underneath in small text.

## Island gap

Three bars: Caribbean, Pacific, Indian Ocean (0–100 "covered"). Caribbean starts highest (CCRIF since 2007), Indian Ocean lowest (no pool yet). Gap = best − worst, shown as a red range bar. Choices that build an AIS pool or share know-how shrink the gap; InsurTech-only deals widen it. Formula in `js/state.js`:

```
car = clamp(60 + 0.4*(x-50) + 0.1*(y-50))
pac = clamp(50 + 0.4*(x-50) + 0.2*(y-50))
ind = clamp(30 + 0.5*(x-50) + 0.3*(y-50) + poolBonus)   // poolBonus +15 once any player (human or AI) picks a decision whose term contains "AIS"
                                                          // (ind: Start your own joint regional insurance pool; mdb: Put up starter money), +8 for "Triangular cooperation"
```

## Mara

Mara is a fisher on Kadavu, Fiji (illustrated face, 3 moods: happy, worried, neutral, defined in `reference/mockup-Main.dc.html` as `mara_svg`). She appears:

1. After the player picks a decision (her line from that decision).
2. After the disaster clip (round `mara[0]` if the round's net move went toward Cooperative Resilience, else `mara[1]`).
3. After the wildcard vote.
4. In the 2040 debrief (outcome `mara`).

She is a card in the centre of the map (520 px wide), with "Got it" to close. She never covers the decision tray.

## The wildcard (habitability) — `content/wildcards.json`

- Once per game, in round 2 or round 3 (50/50, from the seed): it interrupts the deal window 15 s in (or as Decide starts if the deal window was cut short). The deal timer pauses and resumes after the vote.
- Full-screen takeover: red pulsing frame, dark red veil, yellow-black hazard stripes, the card shakes once on entry.
- Big headline, one line of context, real-world term.
- **0:20** ring countdown. 3 choices; each moves the map dot by `2 * (dx, dy)` and opens Mara.
- If time runs out: "Wait and see" is applied automatically.
- The camera plays the `move` clip (boats with people leaving Tuvalu for Fiji, New Zealand, Australia) behind the alert.

## AI players (`js/ai.js`)

Simple and deterministic-with-noise, no LLM calls:

- Each AI role has a "lean" toward its goal: islands prefer +y, funders +x, risk market prefers its cheap-cover card, broker prefers the card with the largest `dx + dy`.
- Each round, AI picks: 60 % its lean card, 25 % the card best for the current quadrant's weak axis, 15 % random.
- AI status text in the left list comes from `rounds.json → ai_status` during the deal window, then changes to "AI · locked in" during Decide.
- In the debrief list, show each AI's pick in one line: "Development Banks → Seed money for a new pool".

## Debrief after each round ("who gained what")

In the disaster + debrief phase, under the clip strip, show:

- The shift: "Latest shift: money +12 · island control +20 · Heading for Cooperative Resilience"
- 3 rows: **Islands gained** / **Funders gained** / **Market gained**, each a one-line summary derived from the picks' `fx` pills.
- Mara's round line.

## 2040 debrief

- Outcome name in its colour, outcome text, Mara in 2040, the player's 3 moves (+ wildcard choice) with their real-world terms, and the note: "One of the three futures in the NYU × UNOSSC foresight paper." (or for Retrenchment: "This fourth future is our extension of the paper's cost of inaction.")
- The five moves that hold up in every future (from the paper, see `content/insights.json`).
- Buttons: **Play again** (new role), **Insights · the real research behind it**.
- The camera plays the `move` clip if the outcome is bl or br, otherwise `tour`.
