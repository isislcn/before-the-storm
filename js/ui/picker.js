// Role picker: the players in one line, then 4×2 role cards. No role pre-selected. (Context and Mara come first, in the briefing.)
import { esc, fill, patch, iconBox, rgba, inline } from './dom.js';
import { fmt } from '../timer.js';
import { PHASES, phaseSeconds } from '../state.js';
import { isPhone } from './phone.js';

export function renderPicker(el, C, visible) {
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const ui = C.ui.picker, ph = isPhone();
  patch(el, `<div class="hd"><div><button type="button" class="btn2 back" data-act="to-brief">${esc(ui.back)}</button><h2 class="h pick">${esc(ui.title)}</h2>` +
    `<p class="players">${inline(ui.roles_line)}</p></div>` +
    `<div class="chips">${PHASES.map(p => `<span class="chip">${esc(C.ui.phases[p])} ${fmt(phaseSeconds(p))}</span>`).join('')}</div></div>` +
    `<div class="pmap"><canvas id="pmap" aria-hidden="true"></canvas></div>` +
    `<div class="grid${C.roles.some(r => r.merged) ? ' five' : ''}">${C.roles.filter(r => !r.merged).map(r => card(r, ui, ph)).join('')}</div>`);
}

/** Laptop: the whole card is the button. Phone: only Play starts the game, so a tap on a card just looks at it (and lights it on the map). */
function card(r, ui, ph) {
  const tag = ph ? 'div' : 'button', style = `border-color:${rgba(r.color, 0.5)};--c:${r.color};--cg:${rgba(r.color, 0.28)}`;
  const nm = esc(r.pick_name || r.long || r.name), play = esc(fill(ui.play_as, { name: r.name }));
  const go = ph ? `<button type="button" class="go" data-act="role" data-id="${r.id}" data-k="role-${r.id}" style="color:${r.color}" aria-label="${play} ${nm}">${play}</button>`
    : `<span class="go" style="color:${r.color}">${play}</span>`;
  return `<${tag}${ph ? '' : ' type="button"'} class="rolecard" ${ph ? '' : `data-act="role" data-k="role-${r.id}" `}data-id="${r.id}" style="${style}">` +
    `<span class="w">${iconBox(r, 44, 26, 12)}<span><span class="h nm">${nm}</span><span class="k">${esc(ui.kinds[r.kind])}</span></span></span>` +
    `<span class="who">${esc(r.who_pick || r.who)}</span><span class="goal">${esc(r.goal)}</span>${go}</${tag}>`;
}
