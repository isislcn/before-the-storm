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
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType === 1) wrap(n); else if (n.nodeType === 3 && n.parentElement && RX.test(n.nodeValue)) wrap(n.parentElement);
  }))).observe(document.body, { childList: true, subtree: true });
}
