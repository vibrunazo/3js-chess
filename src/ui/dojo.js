// The side missions on the screen: the sheet with a card for each, the bar that shows what a round is about, and what comes
// after it. A card shows who fights and, behind a sight, whom it is about; nobody has to read anything.
import { sound } from '../audio.js';
import { face, thing } from '../game/portraits.js';
import { BELTS, MISSIONS } from '../game/missions.js';
import { VILLAGES } from '../game/villages.js';
import { beltOf, isOpen, skillOf, store } from '../progress.js';
import { button, el, picture, sleep } from './bits.js';
import { ICONS } from './icons.js';

const starRow = (n) => [1, 2, 3].map((k) => `<span class="s ${k <= n ? 'on' : ''}">${ICONS.star}</span>`).join('');
const enemy = () => VILLAGES.filter((v) => isOpen(v.id)).at(-1).id;

/** Who fights, and what for: the enemy in a sight, or the queen that a pawn wants to become. */
function goal({ team, goal: what }, mine, theirs) {
  const g = el(`<span class="aim ${what}"><span class="crew">${team.map(() => '<img alt="">').join('')}</span><b class="to">${ICONS.next}</b><span class="prey"><img alt="">${what === 'crown' ? '' : ICONS.sight}</span></span>`);
  g.querySelectorAll('.crew img').forEach((img, i) => picture(img, face(mine, team[i], 'w'))); picture(g.querySelector('.prey img'), what === 'crown' ? face(mine, 'queen', 'w') : face(theirs, what === 'mate' ? 'king' : 'queen', 'b')); return g;
}

/** All missions as cards. Every one is open: which to try is the player's choice. */
export function missionSheet(ui) {
  const { panel, close } = ui.sheet('dojo'), grid = el('<div class="cards"></div>'), foe = enemy(), top = el(`<div class="belt" style="color:${BELTS[beltOf()]}">${ICONS.belt}</div>`);
  for (const m of MISSIONS) { const c = el(`<button class="mission ${skillOf(m.id) >= 3 ? 'done' : ''}" data-mission="${m.id}"><span class="stars">${starRow(skillOf(m.id))}</span></button>`); c.prepend(goal(m, store.army, foe)); c.onclick = () => { sound('power'); ui.app.train(m.id); }; grid.append(c); }
  panel.append(top, grid, button('check', 'ok', close));
}

/** Takes the place of the bar of power: whom it is about, which round this is, and how many moves are left. */
export function goalBar(match) { const { drill, armies } = match, bar = el(`<div class="quest"><span class="rounds">${[1, 2, 3].map((n) => `<i class="${n < drill.round ? 'past' : n === drill.round ? 'now' : ''}"></i>`).join('')}</span><span class="pips"></span></div>`); bar.prepend(goal(drill, armies.w, armies.b)); return bar; }

/** One flame for every move that is left; nothing where nobody counts. */
export function pips(ui, left) {
  const box = ui.root.querySelector('.pips'); if (!box || !Number.isFinite(left)) return; while (box.children.length < left) box.append(el(`<i>${ICONS.flame}</i>`)); [...box.children].forEach((p, i) => p.classList.toggle('out', i >= left));
}

/** A round is won: stars, coins, perhaps a new belt, and on to the next round. */
export async function passed(ui, { drill, before, after, earned, belt }) {
  const s = el(`<div class="sheet result won"><div class="panel"><div class="stars">${starRow(before)}</div><div class="prize"><span class="purse">${ICONS.coin}<em></em></span><button class="chest"><img alt=""><i class="meter"><i></i></i></button></div><div class="row go"></div></div></div>`), count = ui.purse(s, earned), row = s.querySelector('.go'), home = () => ui.app.toMissions();
  ui.root.append(s); await sleep(0.3); if (!s.isConnected) return; if (after > before) { s.querySelectorAll('.stars .s')[after - 1].classList.add('on', 'new'); sound('star'); await sleep(0.6); } await count(); if (!s.isConnected) return;
  if (belt) { const prize = el(`<div class="found"><b class="rays"></b><span class="belt new" style="color:${BELTS[beltOf()]}">${ICONS.belt}</span></div>`); ui.root.append(prize); sound('gong'); sound('found'); await sleep(2); prize.remove(); if (!s.isConnected) return; }
  const again = button('again', 'mid', () => ui.app.train(drill.id, drill.round)); row.append(...(drill.round < 3 ? [button('home', 'mid', home), again, button('next', 'big', () => ui.app.train(drill.id, drill.round + 1))] : [again, button('next', 'big', home)])); row.classList.add('show');
}

/** A round went wrong: the enemy grins, and the big button turns back time. */
export function slipped(ui, match) {
  const { drill, armies } = match, s = el('<div class="sheet result slipped"><div class="panel"><div class="grin"><img alt=""></div><div class="row go show"></div></div></div>'), row = s.querySelector('.go');
  picture(s.querySelector('img'), face(armies.b, drill.goal === 'catch' ? 'queen' : 'king', 'b')); row.append(button('home', 'mid', () => ui.app.toMissions())); if (!drill.most) row.append(button('again', 'mid', () => ui.app.train(drill.id, drill.round, drill.fen))); row.append(button('undo', 'big', () => { s.remove(); match.retry(); })); ui.root.append(s);
}
