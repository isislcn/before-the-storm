// Pause: the phase clock stops when the tab is hidden (or on the phone's ⏸ button); one tap resumes.
import { esc, patch } from './dom.js';
import { isPhone } from './phone.js';

export function renderPause(el, C, on) {
  el.hidden = !on;
  if (!on) { el._html = null; return; }
  const u = C.ui.pause;
  patch(el, `<button type="button" class="presume" data-act="unpause"><span class="pt h">${esc(u.title)}</span><span class="ps">${esc(u.sub)}</span><span class="pr">${esc(u.resume)}</span></button>` +
    `<div class="plinks">${isPhone() ? '' : `<button type="button" class="btn2" data-act="pause-guide">${esc(u.guide)}</button>`}` +
    `<button type="button" class="btn2" data-act="pause-gloss">${esc(u.gloss)}</button>` +
    `<a class="btn2" href="how-to-play.html">${esc(u.howto)}</a></div>`);
}
