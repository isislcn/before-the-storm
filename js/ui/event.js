// Event card: the round's event (metaphor title, story, real-world terms), shown after Climate News. The round's cards respond to it.
import { esc, patch } from './dom.js';
import { face, maraLine } from './mara.js';

export function renderEvent(el, C, state, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ev = C.rounds[state.round].event, ui = C.ui.event;
  // Mara's reaction to the event sits beside the card, shown at the same time.
  // The Respond button heads the side column, above Mara's reaction (or sits by the title when there is no reaction).
  const btn = `<button type="button" class="evgo" data-act="event-close" data-k="event">${esc(ui.got_it)}</button>`;
  const mara = ev.mara ? `<div class="evside">${btn}<aside class="evmara">${face('worried', 56)}<span class="who">${esc(C.ui.mara.name)}</span><p class="q">${maraLine(ev.mara)}</p></aside></div>` : '';
  const fresh = patch(el, `<div class="evmain"><div class="evtop"><h2 class="h" id="evH">${esc(ev.title)}</h2>` +
    (ev.mara ? '' : btn) + `</div>` +
    ev.body.map(p => `<p>${esc(p)}</p>`).join('') + `<p class="evfoot">${esc(ev.term)}</p></div>${mara}` +
    '');
  if (fresh) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}
