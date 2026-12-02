// Clip strip: REC CLIP badge, place, metaphor status line, real-world term, clip buttons.
import { esc, patch } from './dom.js';

export function renderClipStrip(el, C, st, currentClip) {
  const ui = C.ui.clip;
  patch(el, `<span class="rec">${esc(ui.badge)}</span>` +
    `<div class="txt" aria-live="polite"><span class="lab"><strong>${esc(st.label)}</strong> <span class="muted">· ${esc(st.where)}</span></span>` +
    `<span class="st">${esc(st.status)}</span>` +
    (st.term ? `<span class="term">${esc(ui.term)} <b>${esc(st.term)}</b></span>` : '') + `</div>` +
    `<div class="btns" role="group" aria-label="${esc(ui.group)}">` +
    C.clips.map(c => `<button type="button" data-act="clip" data-id="${c.id}" data-k="clip-${c.id}" aria-pressed="${c.id === currentClip}">${esc(c.label)}</button>`).join('') + `</div>`);
}
