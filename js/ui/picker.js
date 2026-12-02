// Role picker: 4×2 role cards. No role pre-selected.
import { esc, fill, patch, iconBox, rgba } from './dom.js';
import { fmt } from '../timer.js';
import { PHASES, phaseSeconds } from '../state.js';

export function renderPicker(el, C, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.picker;
  patch(el, `<div class="hd"><div><span class="kicker">${esc(ui.step)}</span><h1 class="h title" style="margin:0">${esc(ui.title)}</h1>` +
    `<span class="muted" style="font-size:14px">${esc(ui.intro)}</span></div>` +
    `<div class="chips">${PHASES.map(p => `<span class="chip">${esc(C.ui.phases[p])} ${fmt(phaseSeconds(p))}</span>`).join('')}</div></div>` +
    `<div class="grid">${C.roles.map(r => `<button type="button" class="rolecard" data-act="role" data-id="${r.id}" data-k="role-${r.id}" style="border-color:${rgba(r.color, 0.5)}">` +
      `<span class="w">${iconBox(r, 44, 26, 12)}<span><span class="h nm">${esc(r.name)}</span><span class="k">${esc(ui.kinds[r.kind])}</span></span></span>` +
      `<span class="who">${esc(r.who)}</span><span class="goal">${esc(r.goal)}</span>` +
      `<span class="go" style="color:${r.color}">${esc(fill(ui.play_as, { name: r.name }))}</span></button>`).join('')}</div>`);
}
