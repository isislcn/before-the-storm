// Future map: quadrants, trail S → 1 → (W) → 2 → 3, pulsing dot, shift line.
import { esc, fill, rgba } from './dom.js';
import { quadrant, shift, deckOf } from '../state.js';

const LABEL_COL = { tl: '#f9c98c', tr: '#8ff3e1', bl: '#ffab95', br: '#d3bcfb' };
let built = null;

function build(el, C) {
  const ui = C.ui.map, O = C.outcomes.outcomes;
  el.innerHTML = `<div class="hd"><span class="h">${esc(ui.title)}</span><span>${esc(ui.sub)}</span></div>` +
    `<div class="body"><div class="yax" aria-hidden="true">${esc(ui.y_axis.replace('↑', '→'))}</div><div style="flex:1;display:flex;flex-direction:column;gap:4px">` +
    `<div class="sq" role="img">` +
    ['tl', 'tr', 'bl', 'br'].map(q => `<div class="q ${q}" data-q="${q}"></div>`).join('') +
    `<div class="ax" style="left:50%;top:0;bottom:0;width:1px"></div><div class="ax" style="top:50%;left:0;right:0;height:1px"></div>` +
    ['tl', 'tr', 'bl', 'br'].map(q => `<span class="ql ${q}" data-ql="${q}" style="color:${LABEL_COL[q]}">${esc(O[q].name)}</span>`).join('') +
    `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#5eead4" stroke-width="1.6" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/></svg>` +
    `<div class="pts"></div><div class="ghost" hidden></div><div class="dot"></div></div>` +
    `<div class="xax" aria-hidden="true">${esc(ui.x_axis)}</div></div></div>` +
    `<div class="shift"><span class="a"></span><span class="b">${esc(ui.heading)} <strong></strong></span></div>`;
  built = { el, sq: el.querySelector('.sq'), line: el.querySelector('polyline'), pts: el.querySelector('.pts'), dot: el.querySelector('.dot'), ghost: el.querySelector('.ghost'), a: el.querySelector('.shift .a'), q: el.querySelector('.shift strong'), n: -1, timer: 0 };
}

const QCOL = { tl: '#f6ad55', tr: '#5eead4', bl: '#ef6f4c', br: '#b794f4' };
const cl = v => Math.max(0, Math.min(100, v));
/** Where the card you are looking at would push the world (your move only, before the other players'). */
function preview(C, state) {
  if (state.sel == null || (state.phase !== 'deal' && state.phase !== 'decide')) return null;
  const d = deckOf(C.roles.find(r => r.id === state.role), state.round, state.seed)[state.sel], p = state.hist[state.hist.length - 1], m = C.outcomes.move_multiplier || 1;
  return d ? { x: cl(p.x + m * d.dx), y: cl(p.y + m * d.dy) } : null;
}

/** Folded right column: a small square with the four futures, the pulsing dot and the preview of your card. Click to open again. */
export function renderMiniMap(el, C, state, show) {
  el.hidden = !show;
  if (!show) return;
  const h = state.hist, cur = h[h.length - 1], q = quadrant(cur), g = preview(C, state);
  el.setAttribute('aria-label', C.ui.map.unfold);
  el.title = C.ui.map.unfold;
  el.innerHTML = `<span class="mtab" aria-hidden="true">‹</span>` + ['tl', 'tr', 'bl', 'br'].map(k => `<i class="${k}" style="background:${rgba(QCOL[k], k === q ? 0.6 : 0.28)}"></i>`).join('') +
    (g ? `<b class="mg" style="left:calc(14px + (100% - 14px) * ${g.x / 100});top:${100 - g.y}%"></b>` : '') + `<b class="md" style="left:calc(14px + (100% - 14px) * ${cur.x / 100});top:${100 - cur.y}%"></b>`;
}

export function renderFutureMap(el, C, state) {
  if (!built || built.el !== el) build(el, C);
  const ui = C.ui.map, O = C.outcomes.outcomes, h = state.hist, cur = h[h.length - 1], q = quadrant(cur);
  const qcol = { tl: '#f6ad55', tr: '#5eead4', bl: '#ef6f4c', br: '#b794f4' };
  el.querySelectorAll('[data-q]').forEach(d => { d.style.background = rgba(qcol[d.dataset.q], d.dataset.q === q ? 0.42 : 0.1); });
  el.querySelectorAll('[data-ql]').forEach(d => d.classList.toggle('cur', d.dataset.ql === q));
  built.dot.style.left = cur.x + '%'; built.dot.style.top = (100 - cur.y) + '%';
  const g = preview(C, state);
  built.ghost.hidden = !g; if (g) { built.ghost.style.left = g.x + '%'; built.ghost.style.top = (100 - g.y) + '%'; }
  built.sq.setAttribute('aria-label', fill(ui.aria, { x: Math.round(cur.x), y: Math.round(cur.y), q: O[q].name }));
  const drawTrail = () => {
    built.line.setAttribute('points', h.map(p => `${p.x},${100 - p.y}`).join(' '));
    built.pts.innerHTML = h.slice(0, -1).map(p => `<div class="pt${p.k === 'W' ? ' w' : ''}" style="left:${p.x}%;top:${100 - p.y}%">${esc(p.k)}</div>`).join('');
  };
  // Trail catches up after the 600 ms dot move.
  if (h.length !== built.n) { clearTimeout(built.timer); if (built.n < 0) drawTrail(); else built.timer = setTimeout(drawTrail, 600); built.n = h.length; }
  const s = shift(state), sg = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v);
  built.a.textContent = s ? fill(ui.shift, { dx: sg(s.dx), dy: sg(s.dy) }) : ui.start_line;
  built.a.style.color = !s ? '#9cc3cc' : s.dx + s.dy >= 0 ? '#8ff3e1' : '#ffab95';
  built.q.textContent = O[q].name;
}
