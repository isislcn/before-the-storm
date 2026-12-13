// Mara's story: a popup over the cover. Three short beats, her face changes with each; How to play underneath.
import { esc, fill, patch } from './dom.js';
import { face } from './mara.js';
import { isPhone } from './phone.js';

export function renderBrief(el, C, visible, beat) {
  el.hidden = !visible;
  if (!visible) { el._html = null; el._open = false; return; }
  const u = C.ui.brief, S = u.story, n = Math.max(0, Math.min(beat, S.length - 1)), b = S[n], last = n === S.length - 1;
  const changed = patch(el, `<div class="bbox panel${el._open ? ' still' : ''}" role="dialog" aria-modal="true" aria-labelledby="briefH">
    <button type="button" class="bx" data-act="brief-close" aria-label="${esc(u.close)}">✕</button>
    <div class="story">
      <div class="bface m-${b.mood}">${face(b.mood, 120)}</div>
      <div class="btext"><p class="kicker" id="briefH">${esc(u.kicker)} · ${esc(fill(u.step, { n: n + 1, total: S.length }))}</p>
        <p class="say" aria-live="polite">“${esc(b.t)}”</p>
        <div class="bnav"><span class="dots" aria-hidden="true">${S.map((_, i) => `<i class="${i === n ? 'on' : i < n ? 'done' : ''}"></i>`).join('')}</span>
          <button type="button" class="btn2 lg arr" data-act="brief-back" data-k="bback" aria-label="${esc(u.back)}"${n === 0 ? ' disabled' : ''}>←</button>
          ${last ? `<button type="button" class="btn" data-act="to-picker" data-k="bnext">${esc(u.pick)}</button>`
                 : `<button type="button" class="btn teal arr" data-act="brief-next" data-k="bnext" aria-label="${esc(u.next)}">→</button>`}</div></div></div>
    <section class="howstrip" id="howstrip" aria-labelledby="howH"><div class="hs-hd"><h2 class="h" id="howH">${esc(u.howto_title)}</h2>
      <span class="hs-links"><button type="button" class="btn2 hs-gloss" data-act="gloss">${esc(C.ui.gloss.open)}</button>
      <a class="btn2 alink" href="how-to-play.html">${esc(u.more)}</a>
      ${last ? '' : `<button type="button" class="btn2 skipto" data-act="to-picker">${esc(u.skip)}</button>`}</span></div>
      <ol>${(isPhone() && u.howto_phone || u.howto).map((s, i) => `<li><span class="no">${i + 1}</span><b>${esc(s.h)}</b><span>${esc(s.t)}</span></li>`).join('')}</ol>${isPhone() ? `<p class="rhint">${esc(u.rules_hint)}</p>` : ''}</section></div>`);
  el._open = true;
  if (changed) { const f = el.querySelector('.bface'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; }
}
