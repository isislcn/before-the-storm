# 03 · Content guide

## Voice

- Plain English, short sentences, present tense. A 14-year-old should get it; a finance minister should not feel talked down to.
- **Metaphor first, technical term second.** Big line: "Pre-arranged insurance and financing paid out: cash on phones in 72 hours". Small line: "Pre-arranged payout from the regional risk pool".
- Disasters are real and serious. Describe what happens to homes, fields and families. No jokes about suffering, no "cute" wording.
- Basis risk is always shown as damage that wasn't paid for: "The insurance didn’t pay out, but homes and fields were still wiped out" (flooded, destroyed, blown away). Never "burned".
- Islands in close-ups are fictional; the places named (Fiji, Madagascar, Maldives, Tuvalu, Caribbean) are real places from the paper.
- Mara speaks in first person, one or two sentences, concrete (boat, roof, phone, well, cousin).

## Where text lives

| File | What |
|---|---|
| `content/roles.json` | role names, goals, meters, decisions, Mara reactions |
| `content/rounds.json` | years, news line, AI status lines, Mara round lines, phase timings |
| `content/wildcards.json` | wildcard headline, body, options |
| `content/outcomes.json` | 4 futures for 2040 |
| `content/glossary.json` | metaphor ↔ real-world term pairs (also shown on the Insights page) |
| `content/clips.json` | clip labels |
| `content/ui.json` | button labels and short UI strings (create in prompt 02) |
| `content/how-to-play.md` | the one-pager text |
| `content/insights.json` | the visualised paper |
| `content/references.json` | all 44 notes from the paper with URLs |

## Real-world term line

Show the professional term on its own, with no "Real-world term:" label, in muted 11.5 px. Use the glossary wording.
