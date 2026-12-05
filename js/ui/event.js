// Event card: the round's event (metaphor title, story, real-world terms), shown after Climate News. The round's cards respond to it.
import { esc, patch, termLine } from './dom.js';

export function renderEvent(el, C, state, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ev = C.rounds[state.round].event, ui = C.ui.event;
  const fresh = patch(el, `<span class="k">${esc(ev.kicker)}</span><h2 class="h" id="evH">${esc(ev.title)}</h2>` +
    ev.body.map(p => `<p>${esc(p)}</p>`).join('') + termLine(ev.term, 'evterm') +
    `<div class="act"><button type="button" data-act="event-close" data-k="event">${esc(ui.got_it)}</button></div>`);
  if (fresh) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}
