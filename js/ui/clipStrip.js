// News bar (top of screen):
// - the news box, one row: Climate News, the disaster and place | the event headline | what is happening now.
//   Once the event is out, the whole box is a button that reopens the event card (a › tab and hover lift hint at it).
import { esc, patch } from './dom.js';

export function renderClipStrip(el, C, st, currentClip, state) {
  const ui = C.ui.clip, rd = state && C.rounds[state.round], ev = rd && rd.event;
  const showEv = !!(ev && state.phase !== 'cartoon' && !(state.ev && state.ev.open));
  const head = `<span class="lab"><span class="newsk">${esc(ui.news)}</span> <strong>${esc(st.label)}</strong> <span class="muted">· ${esc(st.where)}</span>` +
    (showEv ? `<span class="sep" aria-hidden="true">|</span><span class="evh">${esc(ev.title)}</span>` : '') +
    `<span class="sep" aria-hidden="true">|</span><span class="st">${esc(st.status)}</span></span>`;
  const txt = `<span class="txt" aria-live="polite">${head}</span>`;
  const news = showEv
    ? `<button type="button" class="panel nbox go" data-act="event-open" data-k="event-open" title="${esc(C.ui.event.reopen)}">${txt}<span class="ntab"><span class="sr-only">${esc(C.ui.event.reopen)}</span><span aria-hidden="true">›</span></span></button>`
    : `<div class="panel nbox">${txt}</div>`;
  el.classList.toggle('has-ev', showEv);
  patch(el, news);
}
