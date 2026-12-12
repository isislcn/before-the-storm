// Header: logo · round pills · timer card · How to play · Insights.
import { esc, fill, patch, LOGO } from './dom.js';

/** here: 'howto' | 'insights' | '' — the current page's own link is left out. */
export function siteHeader(ui, middle = '', right = '', here = '') {
  const onInsights = here === 'insights'; // the logo always leads to the game's start page
  return `<a class="logo panel" href="index.html">${LOGO}<span><span class="t">${esc(ui.title)}</span>` +
    (onInsights ? '' : `<span class="s">${esc(ui.subtitle)}</span>`) + `</span></a>` +
    middle +
    `<div class="toplinks">${right}` +
    (here === 'howto' ? '' : `<a class="navlink panel" href="how-to-play.html">${esc(ui.nav.howto)}</a>`) +
    (here === 'insights' ? '' : `<a class="navlink panel" href="insights.html"><span class="a">${esc(ui.nav.insights)}</span></a>`) + `</div>`;
}

/** view: { pill: -1..3, guide: show the Guide button } */
export function renderHeader(el, C, view) {
  const ui = C.ui;
  const names = C.rounds.map((r, i) => fill(ui.round_pill, { n: i + 1, years: r.years })).concat(ui.debrief_pill);
  const pillsHtml = `<nav class="rounds panel" aria-label="Rounds">${names.map((n, i) => `<span class="${i === view.pill ? 'on' : ''}"${i === view.pill ? ' aria-current="step"' : ''}>${esc(n)}</span>`).join('')}</nav>`;
  const timer = `<div class="timer panel" id="timerCard"><span class="l" id="timerLabel"></span><span class="v" id="timerValue"></span>` +
    `<button type="button" class="skip" id="skipBtn" data-act="skip" aria-label="${esc(ui.timer.skip_aria)}">${esc(ui.timer.skip)}</button></div>`;
  const tools = (view.guide ? `<button type="button" class="navlink panel" data-act="guide" aria-label="${esc(ui.guide.open_aria)}">? ${esc(ui.guide.open)}</button>` : '') +
    `<button type="button" class="navlink panel" data-act="gloss">${esc(ui.gloss.open)}</button>`;
  patch(el, siteHeader(ui, pillsHtml, timer + tools));
}

/** Update only the timer text (called every tick). */
export function setTimer(label, value, canSkip) {
  const l = document.getElementById('timerLabel'), v = document.getElementById('timerValue'), b = document.getElementById('skipBtn');
  if (!l) return;
  if (l.textContent !== label) l.textContent = label;
  if (v.textContent !== value) v.textContent = value;
  b.hidden = !canSkip;
  document.getElementById('timerCard').classList.toggle('noskip', !canSkip);
}
