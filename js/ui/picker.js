// Landing: context, the players in one line, Mara, then 4×2 role cards. No role pre-selected.
import { esc, fill, patch, iconBox, rgba, inline } from './dom.js';
import { fmt } from '../timer.js';
import { PHASES, phaseSeconds } from '../state.js';
import { face } from './mara.js';

export function renderPicker(el, C, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.picker;
  const ctx = `<div class="ctx"><div><span class="kicker">${esc(ui.kicker)}</span><h1 class="h title">${esc(ui.headline)}</h1>` +
    ui.context.map(p => `<p>${esc(p)}</p>`).join('') + `</div>` +
    `<aside class="meet">${face('neutral', 64)}<div><b class="h">${esc(ui.mara_title)}</b><p>${esc(ui.mara)}</p></div></aside>` +
    `<p class="players">${inline(ui.roles_line)}</p></div>`;
  patch(el, ctx + `<div class="hd"><h2 class="h pick">${esc(ui.title)}</h2>` +
    `<div class="chips">${PHASES.map(p => `<span class="chip">${esc(C.ui.phases[p])} ${fmt(phaseSeconds(p))}</span>`).join('')}</div></div>` +
    `<div class="grid">${C.roles.map(r => `<button type="button" class="rolecard" data-act="role" data-id="${r.id}" data-k="role-${r.id}" style="border-color:${rgba(r.color, 0.5)}">` +
      `<span class="w">${iconBox(r, 44, 26, 12)}<span><span class="h nm">${esc(r.name)}</span><span class="k">${esc(ui.kinds[r.kind])}</span></span></span>` +
      `<span class="who">${esc(r.who)}</span><span class="goal">${esc(r.goal)}</span>` +
      `<span class="go" style="color:${r.color}">${esc(fill(ui.play_as, { name: r.name }))}</span></button>`).join('')}</div>`);
}
