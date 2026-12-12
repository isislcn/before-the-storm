// how-to-play.html: renders content/how-to-play.md.
import { loadContent } from '../content.js';
import { md } from '../md.js';
import { esc } from '../ui/dom.js';
import { frame } from './common.js';

(async () => {
  const C = await loadContent(['ui']);
  frame(C, 'howto');
  const text = await fetch('content/how-to-play.md').then(r => r.text());
  const back = `<p class="back"><a class="btn-ghost" href="index.html">${esc(C.ui.howto.back)}</a></p>`;
  const [how, about = ''] = md(text).split(/<hr\s*\/?>/);
  document.getElementById('doc').innerHTML = `<div class="howto-how">${how}</div><div class="howto-about">${about}${back}</div>`;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') location.href = 'index.html'; });
})();
