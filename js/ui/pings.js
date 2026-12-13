// Payout pings: while a clip shows its payout, a small phone ping rises over each home the money reaches.
// Homes it misses get no ping (the engine greys them). Decorative only: the news panel says the same in words.
let pool = [];

export function renderPings(el, homes) {
  const paid = homes.filter(h => h.paid);
  while (pool.length < paid.length) { const n = document.createElement('span'); n.className = 'ping'; n.innerHTML = '<svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><rect x="1" y="1" width="10" height="14" rx="2" fill="#04201d" stroke="currentColor" stroke-width="1.4"/><circle cx="6" cy="12" r="1" fill="currentColor"/></svg>'; el.appendChild(n); pool.push(n); }
  pool.forEach((n, i) => {
    const h = paid[i];
    if (!h) { n.style.display = 'none'; return; }
    n.style.display = '';
    n.style.opacity = Math.min(1, h.a * 1.2);
    n.style.transform = `translate(${Math.round(h.x - 9)}px, ${Math.round(h.y - 26)}px)`;
    n.style.animationDelay = `${(i % 5) * 0.18}s`;
  });
}
