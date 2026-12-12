// Event card: the round's event (metaphor title, story, real-world terms), shown after Climate News. The round's cards respond to it.
import { esc, patch, termLine } from './dom.js';
import { face } from './mara.js';

export function renderEvent(el, C, state, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ev = C.rounds[state.round].event, ui = C.ui.event;
  // Mara's reaction to the event sits beside the card, shown at the same time.
  const mara = ev.mara ? `<aside class="evmara">${face('worried', 56)}<span class="who">${esc(C.ui.mara.name)}</span><q>${esc(ev.mara)}</q></aside>` : '';
  const fresh = patch(el, `<div class="evmain"><span class="k">${esc(ev.kicker)}</span><h2 class="h" id="evH">${esc(ev.title)}</h2>` +
    ev.body.map(p => `<p>${esc(p)}</p>`).join('') + termLine(ev.term, 'evterm') + `</div>${mara}` +
    `<div class="act"><button type="button" data-act="event-close" data-k="event">${esc(ui.got_it)}</button></div>`);
  if (fresh) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}
