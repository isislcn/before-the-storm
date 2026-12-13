// "You play" card: role, who, goal and 2 personal meters. Folds to a short card (name + two bars, no numbers)
// whose height matches the phase strip + news bar beside it.
import { esc, patch, iconBox } from './dom.js';
import { meters } from '../state.js';
import { previous, mark, delta, LOW } from './status.js';

let folded = true; // the game starts with a clean screen: the card folded

const chev = d => `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d === 'up' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;

/** The guide shows the full card; the game then starts folded. */
export function setRoleFolded(v) { const was = folded; folded = v; return was; }

function wireFold(el) {
  if (el._wired) return; el._wired = true;
  el.addEventListener('click', e => {
    if (!e.target.closest('[data-act="rolefold"]')) return;
    folded = !folded; el._html = null; el.dispatchEvent(new CustomEvent('refold', { bubbles: true }));
  });
}

export function renderRolePanel(el, C, state) {
  wireFold(el);
  const R = C.roles.find(r => r.id === state.role), m = meters(state).mine, ui = C.ui;
  const cols = [R.color, '#fbbf24'], fold = folded && window.innerWidth >= 900;
  const pm = state.phase === 'disaster' ? previous(state) : null;
  el.classList.toggle('folded', fold);
  const btn = `<button type="button" class="rfbtn" data-act="rolefold" aria-expanded="${!fold}" aria-label="${esc(fold ? ui.role.unfold : ui.role.fold)}" title="${esc(fold ? ui.role.unfold : ui.role.fold)}">${chev(fold ? 'down' : 'up')}</button>`;
  const bar = (i, n) => `<div class="bar${m[i] <= LOW ? ' low' : ''}" role="meter" aria-label="${esc(n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${m[i]}"><i data-w="${m[i]}" style="background:${cols[i]}"></i></div>`;
  const ident = `<div class="ident">${iconBox(R, 34, 20, 9)}<div class="idt"><span class="kicker">${esc(ui.role.you_play)}</span><div class="h name">${esc(R.name)}</div>` +
    `</div>${btn}</div>` + (fold ? '' : `<div class="sub">${esc(R.who)}</div>`);
  patch(el, fold
    ? ident + R.m.map((n, i) => `<div class="mini"><span>${esc(n)}</span>${bar(i, n)}</div>`).join('')
    : ident + `<p class="goal">${esc(R.goal)}</p>` +
      R.m.map((n, i) => `<div class="mrow"><div class="top2"><span>${esc(n)}</span><span>${delta(m[i], pm && pm.mine[i])}${mark(m[i], ui.meters)}${m[i]} ${esc(ui.meters.of)}</span></div>${bar(i, n)}</div>`).join(''));
  el.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
}

/** Folded: stretch the card to the bottom of the news bar so the two line up. */
export function sizeRolePanel(el, clip) {
  el.style.height = '';
  if (!el.classList.contains('folded') || !clip || clip.hidden) { el.style.minHeight = ''; return; }
  // At least down to the news bar; taller when a long role name wraps, so both bars always fit.
  el.style.minHeight = Math.max(70, Math.round(clip.getBoundingClientRect().bottom - el.getBoundingClientRect().top)) + 'px';
}
