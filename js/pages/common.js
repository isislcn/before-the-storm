// Shared header + footer for the static pages.
import { siteHeader } from '../ui/header.js';
import { inline } from '../ui/dom.js';
import { stillBackground } from './still.js';

export function frame(C, here = '') {
  document.getElementById('header').innerHTML = siteHeader(C.ui, '', '', here);
  document.getElementById('foot').innerHTML = inline(C.ui.footer);
  stillBackground(document.getElementById('bg'));
}
