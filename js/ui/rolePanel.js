// "You play" card: role, goal, 2 personal meters, Change role.
import { esc, patch, iconBox } from './dom.js';
import { meters } from '../state.js';

export function renderRolePanel(el, C, state) {
  const R = C.roles.find(r => r.id === state.role), m = meters(state).mine, ui = C.ui;
  const cols = [R.color, '#fbbf24'];
  patch(el, `<div class="row"><span class="kicker">${esc(ui.role.you_play)}</span>` +
    `<button type="button" class="btn2" data-act="change-role" data-k="change">${esc(ui.role.change)}</button></div>` +
    `<div class="ident">${iconBox(R, 40, 24, 10)}<div><div class="h name">${esc(R.name)}</div><div class="sub">${esc(R.who)}</div></div></div>` +
    `<p>${esc(R.goal)}</p>` +
    R.m.map((n, i) => `<div class="mrow"><div class="top2"><span>${esc(n)}</span><span>${m[i]} ${esc(ui.meters.of)}</span></div>` +
      `<div class="bar" role="meter" aria-label="${esc(n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m[i]}"><i data-w="${m[i]}" style="background:${cols[i]}"></i></div></div>`).join(''));
  el.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
}
