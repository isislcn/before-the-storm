# 05 · Put it online with GitHub Pages

You can also just paste `prompts/09-polish-test-deploy.md` into Claude Code and it will do steps 1–3 for you (it will ask before pushing).

1. **Create the repo.** On github.com → New repository → name it `before-the-storm` → Public → Create.
2. **Push the folder.** In the VS Code terminal, inside `before-the-storm/`:
   ```bash
   git init
   git add .
   git commit -m "Before the Storm v1"
   git branch -M main
   git remote add origin https://github.com/<your-username>/before-the-storm.git
   git push -u origin main
   ```
3. **Turn on Pages.** Repo → Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
4. Wait 1–2 minutes. Your game is at `https://<your-username>.github.io/before-the-storm/`.
5. **Update later:** change files, then `git add . && git commit -m "update" && git push`. Pages refreshes in about a minute.

Tips

- A `.nojekyll` file in the root (prompt 09 adds it) makes GitHub serve every file as-is.
- If the page is blank online but works locally, it's almost always a path starting with `/`. Paste `prompts/99-fix-anything.md` with "blank on GitHub Pages".
