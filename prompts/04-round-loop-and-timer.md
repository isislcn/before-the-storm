# 04 · Role picker, round loop and timers

---

1. Role picker overlay (`reference/screenshots/00-pick-role.png`): title, one-line intro "Three rounds, under 5 minutes each. Watch out for a surprise wildcard.", 4×2 role cards, "Play as <role> →". "Change role" asks to confirm and returns here.
2. `js/timer.js`: phases cartoon 0:15 → deal 2:00 → decide 0:45 → disaster 1:45 (from JSON). Timer card shows phase name + m:ss with `aria-live="polite"`. Skip ▸ button ends the phase. On decide timeout, lock the highlighted card (or the first card).
3. Phase behaviour: cartoon = `tour` clip + news line; deal = AI statuses from `rounds.json`, clicking an AI player shows a small offer tooltip built from its likely pick; decide = cards selectable; disaster = play the round clip (`rounds.json → clip`), apply picks + AI + drift, animate the map dot (600 ms), update meters.
4. After round 3 → "See 2040 →".
5. Save state to localStorage on every change; resume on load.

Test: play a full game with Skip and tell me the quadrant it ended in for `?seed=42`.
