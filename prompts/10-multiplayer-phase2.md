# 10 · (Later) Play with friends online

Only run this once the single-player version is live and you're happy with it. You will need a free Firebase account; Claude Code will walk you through the clicks.

---

Implement phase 2 from `docs/04-architecture.md`:

- `js/net/room.js` adapter over Firebase Realtime Database (load the Firebase modular SDK from the official gstatic CDN; this is the one allowed exception to the no-CDN rule).
- Lobby: "Create a room" → 4-letter code + share link `index.html?room=CODE`; joiners see the 8 roles with who has claimed them and claim one; host presses Start. Empty roles are AI.
- The host's browser runs `state.js` and writes the shared state; players write only their pick and wildcard vote. If the host leaves, the next player becomes host.
- Timers come from the host's clock (`phaseEndsAt`), never local. No Skip for players; host has Skip.
- Wildcard: everyone votes in 25 s; majority wins, ties → "Wait and see".
- Facilitator view `?room=CODE&host=1`: big timer, all picks, force wildcard, next phase.
- Database rules: writes only under `rooms/<code>`, players only to their own pick; rooms deleted after 24 h (store `createdAt`; host cleans up old rooms on create).
- Walk me step by step through creating the Firebase project and pasting the config into `js/net/firebase-config.js`. Keep single-player working with no room code.
