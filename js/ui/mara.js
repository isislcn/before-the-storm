// Mara: a fisher on Kadavu, Fiji. Face SVG from the approved mockup; moods swap brows + mouth only.
import { esc, patch } from './dom.js';

const BROWS = { happy: 'M24 26.5c1.5-1 3.5-1 5 0M35 26.5c1.5-1 3.5-1 5 0', worried: 'M24 25.2c1.5.4 3.5 1.2 5 2.3M35 27.5c1.5-1.1 3.5-1.9 5-2.3', neutral: 'M24 26h5M35 26h5',
  sad: 'M24 27.6c1.6-.6 3.4-1.5 5-2.8M35 24.8c1.6 1.3 3.4 2.2 5 2.8', determined: 'M24 25c1.7.4 3.4 1.1 5 2.1M35 27.1c1.6-1 3.3-1.7 5-2.1' };
const MOUTH = { happy: 'M27.5 37c2.5 2.4 6.5 2.4 9 0', worried: 'M27.5 39.5c2.5-2.2 6.5-2.2 9 0', neutral: 'M28 38h8',
  sad: 'M27 40.2c2.8-3 7.2-3 10 0', determined: 'M28 38c2.5 1.1 5.5 1.1 8 0' };
const TEAR = '<path class="tear" d="M25.6 33.2c-.9 1.3-1.3 2.1-1.3 2.7a1.3 1.3 0 0 0 2.6 0c0-.6-.4-1.4-1.3-2.7z" fill="#7dd3fc"/>';

export function face(mood = 'neutral', size = 92) {
  const m = BROWS[mood] ? mood : 'neutral';
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">` +
    '<circle cx="32" cy="32" r="32" fill="#14485a"/><path d="M8 64c2-12 11-18 24-18s22 6 24 18z" fill="#2f8f8a"/>' +
    '<path d="M24 52l8 6 8-6" fill="none" stroke="#e6f4f7" stroke-width="1.2" stroke-opacity="0.5"/>' +
    '<rect x="27" y="38" width="10" height="10" rx="3" fill="#8a5538"/><ellipse cx="32" cy="28" rx="17.5" ry="18" fill="#1b1311"/>' +
    '<ellipse cx="32" cy="30" rx="12" ry="14" fill="#9a6243"/><path d="M19 26c0-10 6-15 13-15s13 5 13 15c-3-5-8-7.5-13-7.5S22 21 19 26z" fill="#1b1311"/>' +
    '<circle cx="20.4" cy="34" r="1.4" fill="#f2c14e"/><circle cx="43.6" cy="34" r="1.4" fill="#f2c14e"/>' +
    `<path d="${BROWS[m]}" fill="none" stroke="#1b1311" stroke-width="1.7" stroke-linecap="round"/>` +
    '<g class="eyes"><ellipse cx="27" cy="30.5" rx="1.4" ry="1.8" fill="#1b1311"/><ellipse cx="37" cy="30.5" rx="1.4" ry="1.8" fill="#1b1311"/></g>' +
    '<path d="M32 31.5c-.7 2-.9 3.3.5 3.7" fill="none" stroke="#6e4029" stroke-width="1.2" stroke-linecap="round"/>' +
    `<path d="${MOUTH[m]}" fill="none" stroke="#5a2a1e" stroke-width="1.9" stroke-linecap="round"/>${m === 'sad' ? TEAR : ''}</svg>`;
}

const firstSentence = s => (String(s).match(/^.*?[.!?](?=\s|$)/) || [s])[0];

/** Mara's line in quotes, in full (laptop and phone). */
export function maraLine(line) { return `“${esc(line)}”`; }


/** Card in the centre of the map area. Hidden when state.mara.open is false or an overlay is up. */
export function renderMara(el, C, state, visible) {
  const ui = C.ui.mara, m = state.mara;
  el.hidden = !visible;
  if (!visible) { el._html = null; return; }
  const bubble = m.tag === ui.tags.pick;
  el.classList.toggle('bubble', bubble);
  if (bubble) { // a translucent preview over the card you picked: her first sentence only, no button
    patch(el, `<div class="face">${face(m.mood, 40)}</div><p>“${esc(firstSentence(m.line))}”</p>`);
    return;
  }
  const changed = patch(el, `<div class="face">${face(m.mood, 76)}<span>${esc(ui.moods[m.mood] || ui.moods.neutral)}</span></div>` +
    `<div class="body"><span class="tag">${esc(m.tag)}</span><span class="h nm">${esc(ui.name)}</span>` +
    `<p>${maraLine(m.line)}</p><div class="act"><button type="button" data-act="mara-close" data-k="mara">${esc(ui.got_it)}</button></div></div>`);
  if (changed) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
}
