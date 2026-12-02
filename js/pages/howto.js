// how-to-play.html: renders content/how-to-play.md.
import { loadContent } from '../content.js';
import { md } from '../md.js';
import { esc } from '../ui/dom.js';
import { frame } from './common.js';

(async () => {
  const C = await loadContent(['ui']);
  frame(C);
  const text = await fetch('content/how-to-play.md').then(r => r.text());
  const back = `<p class="back"><a class="btn" href="index.html">${esc(C.ui.howto.back)}</a></p>`;
  document.getElementById('doc').innerHTML = md(text).replace('<hr>', back + '<hr>') + back;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') location.href = 'index.html'; });
})();
