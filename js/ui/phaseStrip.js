// 4 phase pills; current one amber, earlier ones teal.
import { esc, patch } from './dom.js';
import { PHASES } from '../state.js';

export function renderPhaseStrip(el, C, state) {
  const cur = state.phase === 'debrief' ? 4 : state.phase === 'wildcard' ? -1 : PHASES.indexOf(state.phase);
  const html = PHASES.map((p, i) => {
    const cls = i === cur ? 'on' : i < cur ? 'done' : '';
    return `<span class="p ${cls}"${i === cur ? ' aria-current="step"' : ''}>${esc(C.ui.phases[p])}</span>`;
  }).join('');
  patch(el, html);
}
