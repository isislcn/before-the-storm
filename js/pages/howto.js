// how-to-play.html: renders content/how-to-play.md.
import { loadContent } from '../content.js';
import { md } from '../md.js';
import { esc } from '../ui/dom.js';
import { frame } from './common.js';

(async () => {
  const C = await loadContent(['ui']);
  frame(C, 'howto');
  const text = await fetch('content/how-to-play.md').then(r => r.text());
  let saved = null; try { saved = JSON.parse(localStorage.getItem('before-the-storm:v2')); } catch (e) { /* ignore */ }
  // Came here from a game in progress: offer the way straight back to it.
  const resume = saved && saved.phase !== 'debrief' ? `<p class="back"><a class="btn-ghost" href="index.html?resume">${esc(C.ui.howto.resume)}</a></p>` : '';
  const back = `<p class="back"><a class="btn-ghost" href="index.html">${esc(C.ui.howto.back)}</a></p>`;
  const [how, about = ''] = md(text).split(/<hr\s*\/?>/);
  document.getElementById('doc').innerHTML = `${resume}<div class="howto-how">${how}</div><div class="howto-about">${about}${back}</div>`;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') location.href = 'index.html'; });
})();
