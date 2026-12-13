// Cover: title, hook, chips, Start (and Resume when a game is saved). A click anywhere (outside buttons and links) or Enter moves on to Mara's story.
import { esc, patch, inline } from './dom.js';
import { isPhone } from './phone.js';

const ICON = {
  role: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
  deal: 'M11 17l2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.5-3.5M12 7l-2.5 2.5a1.6 1.6 0 0 0 2.2 2.2L14 9.5l4.5 4.5L21 11.5 17 7.5 14.5 6.5zM3 11.5l2.5-2.5L9 7l1 1M5 13l3 3M7 15l2 2',
  storm: 'M7 16.5a4 4 0 0 1-.6-7.95A6 6 0 0 1 18 9a3.5 3.5 0 0 1 .5 7M12.5 12l-2 4h3l-2 4', // storm cloud with lightning
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'
};
const icon = k => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k] || ICON.map}"/></svg>`;

export function renderCover(el, C, visible, resumable) {
  el.hidden = !visible;
  document.body.classList.toggle('on-cover', visible);
  if (!visible) { el._html = null; return; }
  const u = C.ui.cover;
  // Phones lead with the quick game (5 roles, ~4 min); laptops lead with the full game.
  const full = c => `<button type="button" class="${c}" data-act="cover-start" data-k="start"><span>${esc(u.start)}</span><small>${esc(u.start_sub)}</small></button>`;
  const quick = c => `<button type="button" class="${c}" data-act="cover-quick" data-k="quick"><span>${esc(u.quick)}</span><small>${esc(u.quick_sub)}</small></button>`;
  // Title in Cinzel (engraved serif) with the gold subtitle beneath it, between thin rules.
  patch(el, `<div class="inner"><h1 class="h ctitle" data-t="${esc(u.title)}">${esc(u.title)}</h1>
    <p class="kicker csub">${esc(u.kicker)}</p>
    <p class="hook">${esc(u.hook)}</p>
    <ul class="cchips">${u.chips.map(([k, t]) => `<li>${icon(k)}${esc(t)}</li>`).join('')}</ul>
    <div class="cbtns">${isPhone() ? quick('btn start') + full('btn2 lg quick') : full('btn start') + quick('btn2 lg quick')}
      ${resumable ? `<button type="button" class="btn2 lg" data-act="resume">${esc(u.resume)}</button>` : ''}
      <button type="button" class="btn2 lg" data-act="cover-howto">${esc(u.howto)}</button></div>
    <p class="hint" aria-hidden="true">${esc(u.hint)}</p>
    <p class="fine">${inline(u.fine)}</p></div>
    ${u.build ? `<p class="cbuild">${esc(u.build)}</p>` : ''}`);
}
