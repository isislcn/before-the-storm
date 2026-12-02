# 08 · How to play + About page, and Insights page

---

1. `how-to-play.html`: render `content/how-to-play.md` (write a tiny markdown-to-HTML function for headings, lists, bold/italic, links; no library). Same header/footer and Glass Atlas style, static background (a still image is fine: render one frame of the engine `tour` clip into a canvas behind it, paused). Readable in one minute. "Back to the game" button.
2. `insights.html`: the paper, visualised, from `content/insights.json`, `content/glossary.json` and `content/references.json`:
   - Hero with the key question and the paper citation.
   - 6 big number tiles with superscript note links.
   - The 6 drivers as cards, each saying where it shows up in the game.
   - The 2×2 futures map (same as the game map) with the 4 futures; mark the 4th as "our addition".
   - The habitability wildcard.
   - Five moves that work in every future, each linked to the game moves.
   - Glossary: metaphor ↔ real-world term.
   - **References**: all 44 notes, numbered, `id="ref-N"`, every URL linked (new tab, `rel="noopener"`), notes without URLs as plain text.
   - Footer credit (see `docs/08-sources.md`).
3. Header links on all three pages point to each other with relative paths; the game resumes when you come back.
