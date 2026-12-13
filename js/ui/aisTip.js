// "AIS" anywhere in the game gets a small hover/focus bubble spelling it out (text nodes only, never attributes).
export function watchAIS(full) {
  const RX = /\bAIS\b/;
  const wrap = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n =>
      RX.test(n.nodeValue) && !n.parentElement.closest('abbr, script, style, button[data-act="role"] .k') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const hits = []; while (w.nextNode()) hits.push(w.currentNode);
    hits.forEach(n => {
      const parts = n.nodeValue.split(/\b(AIS)\b/), f = document.createDocumentFragment();
      parts.forEach(p => {
        if (p !== 'AIS') { if (p) f.appendChild(document.createTextNode(p)); return; }
        const a = document.createElement('abbr');
        a.className = 'tip'; a.textContent = 'AIS'; a.dataset.tip = full; a.setAttribute('aria-label', `AIS (${full})`);
        if (!n.parentElement.closest('button, a')) a.tabIndex = 0; // focusable for keyboard users, unless already inside a control
        f.appendChild(a);
      });
      n.replaceWith(f);
    });
  };
  wrap(document.body);
  // One fixed-position bubble (a CSS ::after would be clipped by scrolling panels).
  const tip = document.createElement('div'); tip.className = 'aistip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);
  const show = e => {
    const a = e.target.closest && e.target.closest('abbr.tip'); if (!a) return;
    tip.textContent = a.dataset.tip; tip.hidden = false;
    const r = a.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
    tip.style.top = (r.top - tip.offsetHeight - 8 < 4 ? r.bottom + 8 : r.top - tip.offsetHeight - 8) + 'px';
  };
  const hide = e => { if (e.target.closest && e.target.closest('abbr.tip')) tip.hidden = true; };
  document.addEventListener('mouseover', show); document.addEventListener('focusin', show);
  document.addEventListener('mouseout', hide); document.addEventListener('focusout', hide);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType === 1) wrap(n); else if (n.nodeType === 3 && n.parentElement && RX.test(n.nodeValue)) wrap(n.parentElement);
  }))).observe(document.body, { childList: true, subtree: true });
}
