// Everything that lies over the 3D picture: buttons, the score bar, prizes. Pictures only.
import { sound, toggle } from '../audio.js';
import { GEAR, ON_BACK } from '../game/gear.js';
import { Actor } from '../game/actor.js';
import { clock, wait } from '../game/clock.js';
import { cut, face, gearPicture, thing } from '../game/portraits.js';
import { VILLAGES } from '../game/villages.js';
import { armies, canOpenChest, chestPrice, openChest, save, store } from '../progress.js';
import { button, el, picture, sleep } from './bits.js';
import { goalBar, missionSheet, passed, pips, slipped } from './dojo.js';
import { ICONS } from './icons.js';

const TURN = { fox: 0.85, comet: 1.25, oni: -0.85 }, gear = (name, dark) => gearPicture(name, dark, TURN[name] ?? (ON_BACK.has(name) ? 0.35 : -0.5), name === 'halo' ? 0.6 : 0);

export class Ui {
  constructor(app, root) { this.app = app; this.root = root; }

  #screen(name) { this.root.replaceChildren(); this.root.className = name; this.parts = {}; const corner = el('<div class="corner right"></div>'); this.root.append(corner); this.corner = corner; }

  #switches(...more) {
    const flip = (icon, key) => { const b = button(icon, 'small', () => b.classList.toggle('off', !toggle(key))); b.classList.toggle('off', !store[key]); return b; };
    this.corner.append(...more, flip('sound', 'sound'), flip('music', 'music'));
    const filled = !!globalThis.Capacitor || (!document.fullscreenElement && matchMedia('(display-mode: fullscreen)').matches); // the installed game (public/manifest.json) has no bars to hide
    if (document.fullscreenEnabled && !filled) this.corner.append(button('full', 'small', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})));
  }

  /** One step back, for a phone's Back button (see phone.js): closes what lies over the map, or leaves the match. False when there is only the map. */
  back() {
    if (this.root.classList.contains('duel') || this.root.querySelector('.found')) return true; // no button works now, so this one doesn't either
    const sheet = this.root.querySelector('.sheet'), over = sheet?.classList.contains('result'), way = (sheet ?? this.root).querySelector('[data-b="home"]') ?? (over ? sheet.querySelector('[data-b="next"]') : null);
    if (way) way.click(); else if (sheet && !over) sheet.click(); return !!(way || sheet);
  }

  // ---- map ----

  map() {
    this.#screen('map'); this.#switches(); const bar = el('<div class="bottom"></div>'), go = button('swords', 'big go hidden', () => this.app.attack(this.target));
    const army = el('<button class="b card" data-b="army"><img alt=""></button>'), chest = el('<button class="b card" data-b="chest"><img alt=""><i class="meter"><i></i></i></button>');
    army.onclick = () => { sound('tap'); this.#armies(); }; chest.onclick = () => { sound('tap'); this.#gear(); }; picture(army.firstChild, face(store.army)); picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 }));
    bar.append(army, go, chest); this.root.append(bar); Object.assign(this.parts, { go, army, chest }); this.meter(chest);
  }

  /** How much of the window the map's buttons cover, from each edge, in pixels. */
  room() {
    const edge = 6, bar = this.root.querySelector('.bottom')?.getBoundingClientRect(), top = this.corner?.getBoundingClientRect(), w = innerWidth, h = innerHeight, upright = h > w;
    if (!bar || !this.root.classList.contains('map')) return upright ? { top: 56, right: edge, bottom: 150, left: edge } : { top: edge, right: 130, bottom: edge, left: edge };
    const flare = 0.2 * Math.min(bar.width, bar.height); return upright ? { top: top.bottom, right: edge, bottom: h - bar.top + flare, left: edge } : { top: edge, right: w - bar.left + flare, bottom: edge, left: edge };
  }

  play(village) { this.target = village; this.parts.go?.classList.toggle('hidden', !village); }

  meter(where) { const m = where.querySelector('.meter i'); m.style.width = `${Math.min(100, store.coins / chestPrice() * 100)}%`; where.classList.toggle('ready', canOpenChest()); }

  sheet(kind) { const s = el(`<div class="sheet ${kind}"><div class="panel"></div></div>`); s.onclick = (e) => { if (e.target === s) close(); }; const close = () => { s.remove(); }; this.root.append(s); return { panel: s.firstChild, close, sheet: s }; }

  #armies() {
    const { panel, close } = this.sheet('armies'), mine = armies(), row = el('<div class="row"></div>');
    for (const v of VILLAGES) {
      const has = mine.includes(v.id), c = el(`<button class="army ${has ? '' : 'closed'} ${store.army === v.id ? 'on' : ''}" data-army="${v.id}"><img alt=""><span class="crew"><img alt=""><img alt=""></span>${has ? '' : ICONS.lock}</button>`), [king, pawn, queen] = c.querySelectorAll('img');
      picture(king, face(v.id, 'king', 'w', !has)); picture(pawn, face(v.id, 'pawn', 'w', !has)); picture(queen, face(v.id, 'queen', 'w', !has)); row.append(c);
      c.onclick = () => { if (!has) { sound('no'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return; } sound('power'); store.army = v.id; if (store.match?.army !== v.id) store.match = null; save(); for (const o of row.children) o.classList.toggle('on', o === c); picture(this.parts.army.firstChild, face(v.id)); this.app.screen.dress?.(v.id); setTimeout(close, 550); };
    }
    panel.append(row, button('check', 'ok', close));
  }

  #gear() {
    const { panel, close } = this.sheet('gears'), top = el('<div class="prize"><button class="chest"><img alt=""><i class="meter"><i></i></i></button></div>'), grid = el('<div class="grid"></div>'), chest = top.firstChild;
    const fill = () => { this.meter(chest); this.meter(this.parts.chest); grid.replaceChildren(...GEAR.map((h) => {
      const has = store.gear.includes(h), c = el(`<button class="gear ${has ? '' : 'closed'} ${store.off.includes(h) ? 'off' : ''}" data-gear="${h}"><img alt=""></button>`); picture(c.firstChild, gear(h, !has));
      c.onclick = () => { if (!has) return sound('no'); sound('equip'); store.off = store.off.includes(h) ? store.off.filter((x) => x !== h) : [...store.off, h]; save(); c.classList.toggle('off'); }; return c; })); };
    picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 })); chest.onclick = async () => { await this.unbox(chest); fill(); }; fill(); panel.append(top, grid, button('check', 'ok', close));
  }

  /** Opens the chest if there are coins enough: it shakes, bursts, and there is a new piece of gear. */
  async unbox(chest) {
    if (!canOpenChest()) { sound('no'); chest.classList.remove('shake'); void chest.offsetWidth; chest.classList.add('shake'); return; }
    const found = openChest(); sound('chest'); chest.classList.add('opening'); const img = chest.querySelector('img'); await sleep(0.5); await picture(img, thing('chest_open', { look: 0.55, far: 4.4 }));
    const prize = el('<div class="found"><b class="rays"></b><img alt=""></div>'); await picture(prize.lastChild, gear(found, false)); this.root.append(prize); sound('found'); await sleep(1.7); prize.remove(); chest.classList.remove('opening'); picture(img, thing('chest_shut', { look: 0.42, far: 4.4 })); this.meter(chest);
  }

  // ---- match ----

  match(match) {
    this.#screen('match'); this.game = match; const left = el('<div class="corner left"></div>'); left.append(button('home', 'small', () => (match.drill ? this.app.toMissions() : this.app.toMap(match.id))));
    const symbols = button('symbols', 'small', () => { Actor.symbols = store.symbols = !store.symbols; save(); symbols.classList.toggle('off', !store.symbols); for (const a of match.board.all) a.sign.visible = store.symbols; }); symbols.classList.toggle('off', !store.symbols); this.#switches(symbols);
    const bar = match.drill ? goalBar(match) : el('<div class="tug"><img class="me" alt=""><i><b></b></i><img class="foe" alt=""></div>'), tools = el('<div class="tools"></div>'), undo = button('undo', 'tool', () => match.undo()), hint = button('bulb', 'tool', () => match.hint());
    tools.append(undo, hint); this.root.append(left, bar, tools); Object.assign(this.parts, { undo, hint }); if (!match.drill) { picture(bar.children[0], face(match.armies.w, 'king', 'w')); picture(bar.children[2], face(match.armies.b, 'king', 'b')); this.parts.bar = bar; } this.tools(false);
  }

  turn(side) { this.parts.bar?.classList.toggle('mine', side === 'w'); this.parts.bar?.classList.toggle('theirs', side === 'b'); }
  tools(on, undo = false) { this.parts.hint?.classList.toggle('idle', !on); this.parts.undo?.classList.toggle('idle', !on || !undo); }
  balance(mine, theirs) { const b = this.parts.bar?.querySelector('b'); if (b) b.style.width = `${Math.max(8, Math.min(92, 50 + (mine - theirs) / Math.max(12, mine + theirs) * 62))}%`; }
  duel(on) { this.root.classList.toggle('duel', on); }

  /** Coins hop off a captured piece. */
  coins(n, [x, y]) {
    for (let i = 0; i < Math.min(9, n); i++) setTimeout(() => { sound('coin', { volume: 0.7 }); const c = el(`<span class="coin" style="left:${x}px;top:${y}px;--dx:${(Math.random() - 0.5) * 120}px">${ICONS.coin}</span>`); this.root.append(c); setTimeout(() => c.remove(), 900); }, i * 80);
  }

  /** The attacker's face on a band across the whole picture. */
  async cutin(actor, [light, mid, deep]) {
    const band = el(`<div class="cutin ${actor.side === 'w' ? 'us' : 'foe'}" style="--light:${light};--mid:${mid};--deep:${deep}"><img alt=""></div>`); band.firstChild.src = await cut(actor.village.id, actor.piece, actor.side); this.root.append(band); band.style.setProperty('animation-duration', `${0.85 / clock.base}s`); await wait(0.85); band.remove();
  }

  /** The purse and the chest on a sheet, for coins that are booked already. Returns what counts them into the purse. */
  purse(s, earned) {
    const chest = s.querySelector('.chest'), purse = s.querySelector('em'), from = store.coins - earned, show = (c) => { purse.textContent = c; chest.querySelector('.meter i').style.width = `${Math.min(100, c / chestPrice() * 100)}%`; }; picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 })); show(from);
    chest.onclick = async () => { if (chest.classList.contains('opening')) return; await this.unbox(chest); purse.textContent = store.coins; };
    return async () => { for (let i = 1; i <= 12; i++) { if (!s.isConnected) return; show(Math.round(from + earned * i / 12)); if (i % 2) sound('coin', { volume: 0.7 }); await sleep(0.07); } this.meter(chest); purse.textContent = store.coins; };
  }

  /** The end of a game: stars, coins for the chest, a newly won army, and what to do next. */
  async result({ score, id, star, before, after, earned, unlocked }) {
    this.tools(false); const stars = [1, 2, 3].map((n) => `<span class="s ${n <= before ? 'on' : ''}">${ICONS.star}</span>`).join('');
    const s = el(`<div class="sheet result ${score === 1 ? 'won' : score ? 'even' : 'lost'}"><div class="panel"><div class="stars">${stars}</div><div class="won-army"></div><div class="prize"><span class="purse">${ICONS.coin}<em></em></span><button class="chest"><img alt=""><i class="meter"><i></i></i></button></div><div class="row go"></div></div></div>`);
    store.coins += earned; save(); const count = this.purse(s, earned), row = s.querySelector('.go'); this.root.append(s); // booked at once: leaving early loses nothing
    await sleep(0.5); if (!s.isConnected) return;
    if (after > before) { const o = s.querySelectorAll('.s')[after - 1]; o.classList.add('on', 'new'); sound('star'); await sleep(0.7); }
    await count(); if (!s.isConnected) return;
    if (unlocked && id !== 'humans') { const w = s.querySelector('.won-army'); w.innerHTML = '<b class="rays"></b><img alt=""><img alt=""><img alt="">'; const p = ['knight', 'king', 'queen']; await Promise.all([...w.querySelectorAll('img')].map((img, i) => picture(img, face(id, p[i], 'w')))); w.classList.add('show'); sound('found'); await sleep(0.8); }
    if (!s.isConnected) return;
    const map = button('home', 'mid', () => this.app.toMap(id, unlocked)), again = button('again', score === 1 ? 'mid' : 'big', () => this.app.attack(id)), next = button('next', 'big', () => (unlocked ? this.app.toMap(id, true) : this.app.attack(id)));
    row.append(...(score === 1 ? (unlocked ? [again, next] : [map, next]) : [map, again])); row.classList.add('show'); void star;
  }

  // ---- side missions (see dojo.js) ----

  missions() { missionSheet(this); }
  pips(left) { pips(this, left); }
  passed(got) { return passed(this, got); }
  slipped(match) { slipped(this, match); }
}
