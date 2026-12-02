# Before the Storm

A short online foresight game based on the NYU × UNOSSC paper *Financing Resilience Toward 2040*. Players take one of 8 roles (island groups, funders, the risk market, the UNOSSC broker). Over 3 rounds (2026–30, 2030–35, 2035–40) they choose how to pay for disasters before they happen, and the world drifts toward one of four futures for 2040.

This folder is a **starter kit for VS Code + Claude Code**. Every design decision has already been made (see `docs/06-decisions.md`). You only paste the prompts in order.

## What you need

- VS Code with the Claude Code extension (or Claude Code in the terminal)
- A GitHub account
- Nothing else: no Node, no build step. The game is plain HTML, CSS and JavaScript.

## How to build it (about 10 prompts)

1. Unzip this folder and open `before-the-storm/` in VS Code.
2. Open Claude Code in that folder. It reads `CLAUDE.md` automatically.
3. Open `prompts/00-start-here.md` and paste its prompt into Claude Code.
4. Then paste `prompts/01-…` through `prompts/10-…`, one at a time. After each one, open the page it tells you to check (right-click `index.html` → "Open with Live Server", or just double-click it).
5. Follow `docs/05-deploy-github-pages.md` to put it online. Players then join at `https://<your-username>.github.io/before-the-storm/`.

If something looks off, paste `prompts/99-fix-anything.md` with a one-line description of what you see.

## Folder map

```
CLAUDE.md                 Rules Claude Code follows in every prompt
docs/                     The design, already decided
  01-game-design.md       Loop, timings, roles, scoring, wildcard, endings
  02-visual-style.md      Glass Atlas look, colours, fonts, 3D engine, recorded clips
  03-content-guide.md     How the game talks: metaphor first, technical term second
  04-architecture.md      Files, state, AI players, multiplayer later
  05-deploy-github-pages.md
  06-decisions.md         Every default, so you don't have to choose
  07-test-checklist.md
  08-sources.md           How references are shown
prompts/                  Copy-paste prompts, in order
content/                  All game text and numbers as JSON (edit text here, not in code)
src/engine/hexworld.js    The 3D world and recorded disaster clips (finished, reuse as is)
reference/                Mockup screenshots, the mockup source, and the paper text (not uploaded to GitHub: listed in .gitignore)
```

## Changing words or numbers later

All player-facing text lives in `content/*.json`. Edit a line there and refresh; no code change needed.
