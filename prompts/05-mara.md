# 05 · Mara

---

Add `js/ui/mara.js`: the Mara card from the mockup (`reference/screenshots/03-mara-after-wildcard.png`): illustrated face SVG copied from `mara_svg` in `reference/mockup-Main.dc.html` with 3 moods (happy, worried, neutral — swap only brows and mouth paths), small mood label (relieved / worried / thinking), a tag line in amber caps ("After your move", "After the typhoon", "Wildcard · after your vote", "2040"), name "Mara, a fisher on Kadavu, Fiji", her line in quotes, "Got it".

Show her: after a card is picked (decision `mara`/`mood`), after the disaster clip ends (round `mara[0]` if the round moved toward the top-right, else `mara[1]`, worried mood), after the wildcard, and in the debrief. Centre of the map area, 520 px wide, never over the decision tray. Esc closes. Fade/slide 200 ms (none with reduced motion).
