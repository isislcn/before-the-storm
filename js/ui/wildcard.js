// Wildcard emergency session: red frame, hazard stripes, ring clock, the options. Focus is trapped.
// Laptop: full size for 8 s, then it folds to a panel on the left; the arrow opens it again. Phone: 4 s, then a bottom sheet.
import { esc, fill, patch, termLine } from './dom.js';
import { fmt } from '../timer.js';
import { phaseSeconds, repeats, wildChoices } from '../state.js';

const CIRC = 314;
const wide = () => window.innerWidth >= 900;
export const flashMs = () => (wide() ? 8000 : 4000);
let trapped = null, miniT = 0;

function trap(e) {
  if (!trapped) return;
  if (e.key === 'Escape') { e.preventDefault(); return; } // must answer
  if (e.key !== 'Tab') return;
  const f = [...trapped.querySelectorAll('button')];
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
}
document.addEventListener('keydown', trap, true);

/** role: only the options this role can lead on are shown (plus "Wait and see"). */
export function renderWildcard(el, C, visible, role, state) {
  const ui = C.ui.wild, w = C.wildcard;
  const show = new Set(state ? wildChoices(state) : w.options.map((o, i) => i).filter(i => !w.options[i].roles || w.options[i].roles.includes(role))); // quick game: 2 + Wait and see
  el.hidden = !visible;
  if (!visible) { el._html = null; el.innerHTML = ''; trapped = null; clearTimeout(miniT); miniT = 0; el.classList.remove('mini'); return; }
  const fresh = patch(el, `<div class="wild-veil"></div><div class="wild-frame" aria-hidden="true"></div><div class="wild-stripe" aria-hidden="true"></div>` +
    `<section class="wild" role="alertdialog" aria-modal="true" aria-labelledby="wildH" aria-describedby="wildB">` +
    `<div class="band" aria-hidden="true"><span>${esc(ui.banner)}</span></div>` +
    `<button type="button" class="wfold" data-act="wild-fold" aria-expanded="true" aria-label="${esc(ui.collapse)}" title="${esc(ui.collapse)}">‹</button>` +
    `<div class="in"><div class="clock"><div class="ring"><svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">` +
    `<circle cx="56" cy="56" r="50" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/>` +
    `<circle id="wildArc" cx="56" cy="56" r="50" fill="none" stroke="#fbbf24" stroke-width="8" stroke-linecap="round" stroke-dasharray="${CIRC}" style="transition:stroke-dashoffset .25s linear"/></svg>` +
    `<div class="c"><span class="v" id="wildTime">${fmt(phaseSeconds('wildcard'))}</span><small>${esc(ui.to_decide)}</small></div></div>` +
    `<span class="vote">${esc(ui.vote)}</span></div>` +
    `<div class="main"><span class="sr-only">${esc(ui.banner)}</span><h2 id="wildH">${esc(w.title)}</h2>` +
    `<div class="bd" id="wildB">${esc(w.body)}</div>${termLine(w.term, 'wterm')}` +
    `<div class="opts">${w.options.map((o, i) => !show.has(i) ? '' : `<button type="button" data-act="wild" data-i="${i}" data-k="wild-${i}">` +
      `<span class="t">${esc(state && repeats(state, o) ? fill(ui.speed_up, { t: o.t }) : o.t)}</span><span class="d">${esc(o.d)}</span><span class="r">${esc(o.term)}</span></button>`).join('')}</div>` +
    `</div></div></section>`);
  if (fresh) {
    trapped = el.querySelector('.wild'); const b = el.querySelector('[data-act="wild"]'); if (b) b.focus();
    // Flash full-screen for 4 s, then shrink to a bar under the clip bar so the sea and the boats stay visible.
    el.classList.remove('mini'); clearTimeout(miniT); miniT = setTimeout(() => fold(el, C, true), flashMs());
    if (!el._wired) { el._wired = true; el.addEventListener('click', e => { if (e.target.closest('[data-act=wild-fold]')) { clearTimeout(miniT); fold(el, C, !el.classList.contains('mini')); } }); }
  }
}

/** Fold the wildcard to its compact form (or open it again); the arrow says which way it goes. */
function fold(el, C, mini) {
  el.classList.toggle('mini', mini);
  const b = el.querySelector('.wfold'), ui = C.ui.wild; if (!b) return;
  b.textContent = mini ? '›' : '‹'; b.setAttribute('aria-expanded', String(!mini));
  b.setAttribute('aria-label', mini ? ui.expand : ui.collapse); b.title = mini ? ui.expand : ui.collapse;
}

export function setWildTime(left, total) {
  const t = document.getElementById('wildTime'), a = document.getElementById('wildArc');
  if (!t) return;
  t.textContent = fmt(left);
  a.style.strokeDashoffset = String(CIRC * (1 - left / total));
  a.setAttribute('stroke', left <= 5 && wide() ? '#ef4444' : '#fbbf24'); // laptop: the last 5 seconds go red
}
