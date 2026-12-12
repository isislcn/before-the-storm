// Meter status: "!!" at or below 30, "✓" at or above 70; during Impact, the change since the round began (▲ +8 / ▼ −5).
import { esc } from './dom.js';
import { meters } from '../state.js';

export const LOW = 30, HIGH = 70;

/** Meters before the latest round's move (null at the start of the game). */
export function previous(state) {
  if (!state.hist || state.hist.length < 2) return null;
  return meters({ ...state, hist: state.hist.slice(0, -1), picks: state.picks.slice(0, -1) });
}

export function mark(v, ui) {
  if (v <= LOW) return `<span class="st lo" title="${esc(ui.low)}">!!<span class="sr-only"> ${esc(ui.low)}</span></span>`;
  if (v >= HIGH) return `<span class="st hi" title="${esc(ui.high)}">✓<span class="sr-only"> ${esc(ui.high)}</span></span>`;
  return '';
}

export function delta(now, before) {
  if (before == null || now === before) return '';
  const d = now - before;
  return `<span class="dl ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲ +' : '▼ −'}${Math.abs(d)}</span>`;
}
