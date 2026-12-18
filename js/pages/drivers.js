// Insights page: the seven drivers (one screen), the drivers → futures bridge, and the driver × future matrix.
import { esc } from '../ui/dom.js';

export function driversHTML(I, L, sup) {
  return `<section id="drivers" class="slide"><h2 class="h">${esc(L.drivers)}</h2><p class="intro">${esc(I.drivers_intro)}</p>
    <div class="drivers">${I.drivers.map((d, i) => `<article class="drv ${d.axis}">
      <div class="dtop"><h3><span class="no">${i + 1}</span>${esc(d.name)}${sup(d.refs)}</h3><span class="tag">${esc(L.axes[d.axis])}</span></div>
      <div class="stat"><span class="v h">${esc(d.stat.v)}</span><span class="l">${esc(d.stat.l)}${sup(d.stat.refs)}</span></div>
      <p class="line">${esc(d.line)}</p>
      <details class="dmore"><summary>${esc(L.drv_more)}</summary><ul>${d.now.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>
      <p class="q"><span>${esc(L.q)}</span>${esc(d.q)}</p></article>`).join('')}</div></section>`;
}

/** Drivers grouped by role on the left; the 2×2 of futures on the right (quadrants open their card). */
export function bridgeHTML(I, O, L) {
  const B = I.bridge;
  // Axis label: low end · axis name · high end (the y label is rotated, so it reads bottom → top).
  const axis = (cls, a) => `<span class="${cls}"><span class="end">${esc(a.lo)}</span><b>${esc(a.name)}</b><span class="end">${esc(a.hi)}</span></span>`;
  const groups = B.groups.map(g => `<div class="bg ${g.axis}"><span class="k">${esc(g.k)}</span>
    <div class="chips">${g.d.map(n => `<span class="chip"><b>${n}</b>${esc(I.drivers[n - 1].short)}</span>`).join('')}</div>
    <span class="t">${esc(g.t)}</span></div>`).join('');
  const quad = id => {
    const f = I.futures.find(x => x.id === id), o = O[id];
    return `<button type="button" class="q ${id}${f.avoid ? ' avoid' : ''}" data-go="${id}" style="--c:${o.color}"><small>${esc(f.n)}</small>${esc(o.name)}</button>`;
  };
  return `<section id="bridge" class="slide"><h2 class="h">${esc(B.title)}</h2>
    <div class="bridge"><div><h3 class="bsub">${esc(B.left)}</h3><div class="groups">${groups}</div></div>
      <div><h3 class="bsub">${esc(B.right)}</h3><div class="map">${axis('ylab', B.y)}
        <div class="grid">${['tl', 'tr', 'bl', 'br'].map(quad).join('')}</div>
        ${axis('xlab', B.x)}</div>${B.caption ? `<p class="bcap">${esc(B.caption)}</p>` : ''}</div></div></section>`;
}

export function matrixHTML(I, O, L) {
  const M = I.matrix;
  const col = c => c === 'wild' ? { name: I.wildcard.n, color: 'var(--bad)' } : O[c];
  return `<section id="matrix" class="slide"><h2 class="h">${esc(M.title)}</h2>
    <div class="mx-wrap"><table class="mx"><thead><tr><th scope="col"></th>${M.cols.map(c =>
      `<th scope="col" style="--c:${col(c).color}">${esc(col(c).name)}</th>`).join('')}</tr></thead>
    <tbody>${M.rows.map(r => `<tr><th scope="row">${esc(r.d)}</th>${r.c.map((t, k) => `<td style="--c:${col(M.cols[k]).color}">${esc(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
