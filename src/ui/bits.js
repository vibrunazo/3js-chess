// Small helpers for everything in this folder.
import { sound } from '../audio.js';
import { clock } from '../game/clock.js';
import { ICONS } from './icons.js';

export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
export const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000 / clock.base));
export const button = (icon, kind, press) => { const b = el(`<button class="b ${kind}" data-b="${icon}">${ICONS[icon]}</button>`); b.onclick = (e) => { e.stopPropagation(); sound('tap'); press(b); }; return b; };
export const picture = async (img, src) => { img.src = await src; };
