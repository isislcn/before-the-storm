// Screen guide: spotlights each panel in turn (auto-advances every few seconds, no time bar; pauses while the mouse is on the tip). Skip top-left or Esc.
// Shown once on the first game of each mode (remembered in localStorage); the header Guide button replays it.
import { esc, fill } from './dom.js';

const BASE = 'before-the-storm:guide-seen', STEP_MS = 3500;
let KEY = BASE; // remembered per mode: the first full game and the first quick game each show the guide once
export const setGuideMode = quick => { KEY = quick ? BASE + '-quick' : BASE; };
export const guideSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ } };

export function createGuide(C) {
  const g = C.ui.guide;
  let el = null, steps = [], i = 0, done = null, prevFocus = null;

  const visible = s => { const n = document.querySelector(s.sel); return n && n.offsetParent !== null && n.getBoundingClientRect().height > 0 ? n : null; };

  function place() {
    const s = steps[i], n = visible(s);
    if (!n) return;
    const r = n.getBoundingClientRect(), pad = 6, hole = el.querySelector('.ghole'), tip = el.querySelector('.gtip');
    Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const tw = tip.offsetWidth, th = tip.offsetHeight, W = innerWidth, H = innerHeight, gap = 16;
    let x, y;
    if (r.right + gap + tw < W - 12) { x = r.right + gap; y = r.top; }          // right of the panel
    else if (r.left - gap - tw > 12) { x = r.left - gap - tw; y = r.top; }    // left of it
    else { x = r.left + r.width / 2 - tw / 2; y = r.top - gap - th > 12 ? r.top - gap - th : r.bottom + gap; } // above / below
    tip.style.left = Math.max(12, Math.min(x, W - tw - 12)) + 'px';
    tip.style.top = Math.max(12, Math.min(y, H - th - 12)) + 'px';
  }

  function show(k) {
    i = k;
    if (i >= steps.length) { end(); return; }
    const s = steps[i], last = i === steps.length - 1;
    el.querySelector('.gtip').innerHTML = `<p class="kicker">${esc(fill(g.count, { n: i + 1, total: steps.length }))}</p>
      <h3 class="h">${esc(s.h)}</h3><p class="gt">${esc(s.t)}</p>
      <div class="gact"><span class="muted">${esc(g.foot)}</span><button type="button" class="btn teal gnext">${esc(last ? g.done : g.next)}</button></div>`;
    arm();
    el.querySelector('.gnext').addEventListener('click', () => show(i + 1));
    el.querySelector('.glive').textContent = `${s.h}. ${s.t}`;
    const n = visible(s); // on small screens the panel may be below the fold: bring it into view first
    if (n) { const r = n.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) n.scrollIntoView({ block: 'center' }); }
    place();
    el.querySelector('.gnext').focus();
  }

  let t = 0;
  function arm() { clearTimeout(t); t = setTimeout(() => { if (el) show(i + 1); }, STEP_MS); }
  function end() {
    clearTimeout(t);
    if (!el) return;
    el.remove(); el = null; markSeen();
    removeEventListener('resize', place); removeEventListener('scroll', place, true); document.removeEventListener('keydown', onKey, true);
    if (prevFocus && document.contains(prevFocus)) prevFocus.focus();
    const f = done; done = null; if (f) f();
  }
  function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); end(); } }

  return {
    running: () => !!el,
    /** onEnd runs when the guide finishes or is skipped. */
    start(onEnd) {
      if (el) return;
      steps = g.steps.filter(visible);
      if (!steps.length) { markSeen(); if (onEnd) onEnd(); return; }
      done = onEnd; prevFocus = document.activeElement;
      el = document.createElement('div');
      el.className = 'guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', g.open);
      el.innerHTML = `<div class="ghole"></div><div class="gtip panel"></div>
        <button type="button" class="gskip">${esc(g.skip)}</button><p class="sr-only glive" aria-live="polite"></p>`;
      el.querySelector('.gskip').addEventListener('click', end);
      const tip = el.querySelector('.gtip');
      tip.addEventListener('mouseenter', () => clearTimeout(t)); tip.addEventListener('mouseleave', arm);
      document.body.appendChild(el);
      addEventListener('resize', place); addEventListener('scroll', place, true); document.addEventListener('keydown', onKey, true);
      show(0);
    }
  };
}
