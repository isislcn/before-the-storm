// Insights page: small translucent side buttons — previous section, next section, back to top.
import { esc } from '../ui/dom.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function sectionNav(main, N) {
  const nav = document.createElement('nav');
  nav.className = 'secnav'; nav.setAttribute('aria-label', N.label);
  nav.innerHTML = `<button type="button" data-go="prev" aria-label="${esc(N.prev)}" title="${esc(N.prev)}">↑</button>` +
    `<button type="button" data-go="next" aria-label="${esc(N.next)}" title="${esc(N.next)}">↓</button>` +
    `<button type="button" data-go="top" class="totop" aria-label="${esc(N.top)}" title="${esc(N.top)}">${esc(N.top_short)}</button>`;
  document.body.appendChild(nav);
  const secs = () => [...main.children].filter(el => el.tagName === 'SECTION');
  const go = el => el ? el.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' }) : window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
  nav.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const s = secs(), tops = s.map(x => x.getBoundingClientRect().top);
    if (b.dataset.go === 'top') return go(null);
    let cur = 0; tops.forEach((t, i) => { if (t <= 120) cur = i; });
    if (b.dataset.go === 'next') return go(s[cur + 1]);
    const k = tops[cur] < -20 ? cur : cur - 1;
    go(k > 0 ? s[k] : null);
  });
  const update = () => {
    const atTop = window.scrollY < 40, atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    nav.querySelector('[data-go=prev]').disabled = atTop;
    nav.querySelector('.totop').disabled = atTop;
    nav.querySelector('[data-go=next]').disabled = atEnd;
  };
  addEventListener('scroll', update, { passive: true }); update();
}
