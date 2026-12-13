// Small DOM helpers shared by the panels.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Fill "{name}" placeholders. */
export const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : ''));

/** Inline markdown: **bold**, *italic*, [text](url). Input is escaped first. */
export function inline(s) {
  return esc(s)
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`);
}

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Role icon in a tinted rounded square. */
export function iconBox(role, box = 36, size = 22, radius = 10) {
  return `<span class="icon" style="width:${box}px;height:${box}px;border-radius:${radius}px;border-color:${rgba(role.color, 0.5)};background:${rgba(role.color, 0.14)}">` +
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${role.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${role.icon}"/></svg></span>`;
}

export const LOGO = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5eead4" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l8.66 5v10L12 22l-8.66-5V7z"/><path d="M6 14c2-1.6 4-1.6 6 0s4 1.6 6 0"/><path d="M12 6v4"/></svg>';

/** Replace innerHTML only when it changed, and keep keyboard focus on the same control. */
export function patch(el, html) {
  if (el._html === html) return false;
  const a = document.activeElement, key = a && el.contains(a) ? a.dataset.k : null;
  el.innerHTML = html; el._html = html;
  if (key) { const n = el.querySelector(`[data-k="${CSS.escape(key)}"]`); if (n) n.focus({ preventScroll: true }); } // never scroll a row back to the focused control
  return true;
}

export const pills = fx => fx.map(f => `<span class="pill ${f.g ? 'g' : 'b'}">${esc(f.a)} ${esc(f.n)}</span>`).join('');
export const termLine = (t, cls = 'term') => `<span class="${cls}">${esc(t)}</span>`;

/** The game's handshake icon (line style, like the cover chips), used wherever a deal is marked. */
export const dealIcon = (size = 14, cls = 'dicon') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 17l2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.5-3.5M12 7l-2.5 2.5a1.6 1.6 0 0 0 2.2 2.2L14 9.5l4.5 4.5L21 11.5 17 7.5 14.5 6.5zM3 11.5l2.5-2.5L9 7l1 1M5 13l3 3M7 15l2 2"/></svg>`;
