// Insights page: fine-print notes that spell out the abbreviations used on each slide (or scenario card).
import { esc } from '../ui/dom.js';

/** Append "ABBR full name · …" to `box` for every abbreviation found in `text`, in order of first use. */
function addNote(box, text, dict, re) {
  const seen = [];
  for (const m of text.matchAll(re)) if (!seen.includes(m[1])) seen.push(m[1]);
  if (!seen.length) return;
  const p = document.createElement('p');
  p.className = 'abbr';
  p.innerHTML = seen.map(k => `<b>${esc(k)}</b> ${esc(dict[k])}`).join(' · ');
  box.appendChild(p);
}

/** All text under `el`, with a space between text nodes (adjacent elements otherwise run together). */
function words(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
  while (w.nextNode()) out.push(w.currentNode.nodeValue);
  return out.join(' ');
}

export function abbrNotes(root, dict) {
  if (!dict) return;
  const keys = Object.keys(dict).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(?<![\\w-])(${keys.join('|')})(?![\\w-])`, 'g');
  root.querySelectorAll('#futures .scard').forEach(c => addNote(c, words(c), dict, re));
  root.querySelectorAll('section.slide:not(#futures):not(#intro):not(#more)').forEach(s => addNote(s, words(s), dict, re));
  const g = root.querySelector('.gloss-wrap:not(.refs-wrap) details');
  if (g) addNote(g, words(g), dict, re);
}
