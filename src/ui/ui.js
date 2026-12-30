// Everything that lies over the 3D picture: buttons, the score bar, prizes. Pictures only.
import { sound, toggle } from '../audio.js';
import { HATS } from '../game/assets.js';
import { Actor } from '../game/actor.js';
import { every, clock } from '../game/clock.js';
import { face, thing } from '../game/portraits.js';
import { VILLAGES } from '../game/villages.js';
import { armies, canOpenChest, chestPrice, openChest, save, store } from '../progress.js';
import { ICONS } from './icons.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000 / clock.base));
const button = (icon, kind, press) => { const b = el(`<button class="b ${kind}" data-b="${icon}">${ICONS[icon]}</button>`); b.onclick = (e) => { e.stopPropagation(); sound('tap'); press(b); }; return b; };
const picture = async (img, src) => { img.src = await src; };
const hatPicture = (hat, dark) => thing(`hat_${hat}`, { dark, look: 0.22, far: 3.1 });

export class Ui {
  constructor(app, root) { this.app = app; this.root = root; }

  #screen(name) { this.root.replaceChildren(); this.root.className = name; this.pointer = null; this.parts = {}; const corner = el('<div class="corner right"></div>'); this.root.append(corner); this.corner = corner; }

  #switches(...more) {
    const flip = (icon, key) => { const b = button(icon, 'small', () => b.classList.toggle('off', !toggle(key))); b.classList.toggle('off', !store[key]); return b; };
    this.corner.append(...more, flip('sound', 'sound'), flip('music', 'music'));
    if (document.fullscreenEnabled) this.corner.append(button('full', 'small', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})));
  }

  // ---- map ----

  map() {
    this.#screen('map'); this.#switches(); const bar = el('<div class="bottom"></div>'), go = button('swords', 'big go hidden', () => this.app.attack(this.target));
    const army = el('<button class="b card" data-b="army"><img alt=""></button>'), chest = el('<button class="b card" data-b="chest"><img alt=""><i class="meter"><i></i></i></button>');
    army.onclick = () => { sound('tap'); this.#armies(); }; chest.onclick = () => { sound('tap'); this.#hats(); }; picture(army.firstChild, face(store.army)); picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 }));
    bar.append(army, go, chest); this.root.append(bar); Object.assign(this.parts, { go, army, chest }); this.#meter(chest);
  }

  play(village) { this.target = village; this.parts.go?.classList.toggle('hidden', !village); }

  #meter(where) { const m = where.querySelector('.meter i'); m.style.width = `${Math.min(100, store.coins / chestPrice() * 100)}%`; where.classList.toggle('ready', canOpenChest()); }

  #sheet(kind) { const s = el(`<div class="sheet ${kind}"><div class="panel"></div></div>`); s.onclick = (e) => { if (e.target === s) close(); }; const close = () => { s.remove(); }; this.root.append(s); return { panel: s.firstChild, close, sheet: s }; }

  #armies() {
    const { panel, close } = this.#sheet('armies'), mine = armies(), row = el('<div class="row"></div>');
    for (const v of VILLAGES) {
      const has = mine.includes(v.id), c = el(`<button class="army ${has ? '' : 'closed'} ${store.army === v.id ? 'on' : ''}" data-army="${v.id}"><img alt=""><span class="crew"><img alt=""><img alt=""></span>${has ? '' : ICONS.lock}</button>`), [king, pawn, queen] = c.querySelectorAll('img');
      picture(king, face(v.id, 'king', 'w', !has)); picture(pawn, face(v.id, 'pawn', 'w', !has)); picture(queen, face(v.id, 'queen', 'w', !has)); row.append(c);
      c.onclick = () => { if (!has) { sound('uhuh'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return; } sound('yay'); store.army = v.id; if (store.match?.army !== v.id) store.match = null; save(); for (const o of row.children) o.classList.toggle('on', o === c); picture(this.parts.army.firstChild, face(v.id)); this.app.screen.dress?.(v.id); setTimeout(close, 550); };
    }
    panel.append(row, button('check', 'ok', close));
  }

  #hats() {
    const { panel, close } = this.#sheet('hats'), top = el('<div class="prize"><button class="chest"><img alt=""><i class="meter"><i></i></i></button></div>'), grid = el('<div class="grid"></div>'), chest = top.firstChild;
    const fill = () => { this.#meter(chest); this.#meter(this.parts.chest); grid.replaceChildren(...HATS.map((h) => {
      const has = store.hats.includes(h), c = el(`<button class="hat ${has ? '' : 'closed'} ${store.off.includes(h) ? 'off' : ''}" data-hat="${h}"><img alt=""></button>`); picture(c.firstChild, hatPicture(h, !has));
      c.onclick = () => { if (!has) return sound('uhuh'); sound('pop'); store.off = store.off.includes(h) ? store.off.filter((x) => x !== h) : [...store.off, h]; save(); c.classList.toggle('off'); }; return c; })); };
    picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 })); chest.onclick = async () => { await this.#unbox(chest); fill(); }; fill(); panel.append(top, grid, button('check', 'ok', close));
  }

  /** Opens the chest if there are coins enough: the lid jumps and out comes a hat. */
  async #unbox(chest) {
    if (!canOpenChest()) { sound('uhuh'); chest.classList.remove('shake'); void chest.offsetWidth; chest.classList.add('shake'); return; }
    const hat = openChest(); sound('chest'); chest.classList.add('opening'); const img = chest.querySelector('img'); await sleep(0.5); await picture(img, thing('chest_open', { look: 0.55, far: 4.4 }));
    const prize = el('<div class="prizehat"><b class="rays"></b><img alt=""></div>'); await picture(prize.lastChild, hatPicture(hat)); this.root.append(prize); sound('tada'); await sleep(1.7); prize.remove(); chest.classList.remove('opening'); picture(img, thing('chest_shut', { look: 0.42, far: 4.4 })); this.#meter(chest);
  }

  // ---- match ----

  match(match) {
    this.#screen('match'); this.game = match; const left = el('<div class="corner left"></div>'); left.append(button('home', 'small', () => this.app.toMap(match.id)));
    const symbols = button('symbols', 'small', () => { Actor.symbols = store.symbols = !store.symbols; save(); symbols.classList.toggle('off', !store.symbols); for (const a of match.board.all) a.sign.visible = store.symbols; }); symbols.classList.toggle('off', !store.symbols); this.#switches(symbols);
    const bar = el('<div class="tug"><img class="me" alt=""><i><b></b></i><img class="foe" alt=""></div>'), tools = el('<div class="tools"></div>'), undo = button('undo', 'tool', () => match.undo()), hint = button('bulb', 'tool', () => match.hint());
    tools.append(undo, hint); this.root.append(left, bar, tools); picture(bar.children[0], face(match.armies.w, 'king', 'w')); picture(bar.children[2], face(match.armies.b, 'king', 'b')); Object.assign(this.parts, { bar, undo, hint }); this.tools(false);
  }

  turn(side) { this.parts.bar?.classList.toggle('mine', side === 'w'); this.parts.bar?.classList.toggle('theirs', side === 'b'); }
  tools(on, undo = false) { this.parts.hint?.classList.toggle('idle', !on); this.parts.undo?.classList.toggle('idle', !on || !undo); }
  balance(mine, theirs) { const b = this.parts.bar?.querySelector('b'); if (b) b.style.width = `${Math.max(8, Math.min(92, 50 + (mine - theirs) / Math.max(12, mine + theirs) * 62))}%`; }
  duel(on) { this.root.classList.toggle('duel', on); }

  /** Coins hop off a captured piece. */
  coins(n, [x, y]) {
    for (let i = 0; i < Math.min(9, n); i++) setTimeout(() => { sound('coin', { volume: 0.7 }); const c = el(`<span class="coin" style="left:${x}px;top:${y}px;--dx:${(Math.random() - 0.5) * 120}px">${ICONS.coin}</span>`); this.root.append(c); setTimeout(() => c.remove(), 900); }, i * 80);
  }

  /** A hand that shows a move: where() gives [from, to] on screen. null puts it away. */
  hand(where, rounds = Infinity) {
    this.pointer?.(); this.pointer = null; if (!where) return; const h = el(`<span class="hand">${ICONS.hand}</span>`); this.root.append(h); let t = 0;
    const stop = every((dt) => { t += dt; if (t / 1.9 > rounds) return this.hand(null); const [a, b] = where(), k = t % 1.9, go = Math.max(0, Math.min(1, (k - 0.5) / 0.7)), e = go * go * (3 - 2 * go), press = (k > 0.3 && k < 0.5) || (k > 1.25 && k < 1.45); h.style.transform = `translate(${a[0] + (b[0] - a[0]) * e}px,${a[1] + (b[1] - a[1]) * e}px) scale(${press ? 0.82 : 1})`; h.style.opacity = k > 1.7 ? 0 : 1; });
    this.pointer = () => { stop(); h.remove(); };
  }

  /** The end of a game: stars, coins for the chest, a newly won army, and what to do next. */
  async result({ score, id, star, before, after, earned, unlocked }) {
    this.tools(false); const stars = [1, 2, 3].map((n) => `<span class="s ${n <= before ? 'on' : ''}">${ICONS.star}</span>`).join('');
    const s = el(`<div class="sheet result ${score === 1 ? 'won' : score ? 'even' : 'lost'}"><div class="panel"><div class="stars">${stars}</div><div class="won-army"></div><div class="prize"><span class="purse">${ICONS.coin}<em>${store.coins}</em></span><button class="chest"><img alt=""><i class="meter"><i></i></i></button></div><div class="row go"></div></div></div>`);
    const chest = s.querySelector('.chest'), purse = s.querySelector('em'), row = s.querySelector('.go'); picture(chest.firstChild, thing('chest_shut', { look: 0.42, far: 4.4 })); this.#meter(chest); this.root.append(s);
    store.coins += earned; save(); // booked at once: leaving early loses nothing
    chest.onclick = async () => { if (chest.classList.contains('opening')) return; await this.#unbox(chest); purse.textContent = store.coins; };
    await sleep(0.5); if (!s.isConnected) return;
    if (after > before) { const o = s.querySelectorAll('.s')[after - 1]; o.classList.add('on', 'new'); sound('star'); await sleep(0.7); }
    const from = store.coins - earned; for (let i = 1; i <= 12; i++) { const c = Math.round(from + earned * i / 12); if (!s.isConnected) return; purse.textContent = c; chest.querySelector('.meter i').style.width = `${Math.min(100, c / chestPrice() * 100)}%`; if (i % 2) sound('coin', { volume: 0.7 }); await sleep(0.07); }
    this.#meter(chest); purse.textContent = store.coins;
    if (unlocked && id !== 'humans') { const w = s.querySelector('.won-army'); w.innerHTML = '<b class="rays"></b><img alt=""><img alt=""><img alt="">'; const p = ['knight', 'king', 'queen']; await Promise.all([...w.querySelectorAll('img')].map((img, i) => picture(img, face(id, p[i], 'w')))); w.classList.add('show'); sound('tada'); await sleep(0.8); }
    if (!s.isConnected) return;
    const map = button('home', 'mid', () => this.app.toMap(id, unlocked)), again = button('again', score === 1 ? 'mid' : 'big', () => this.app.attack(id)), next = button('next', 'big', () => (unlocked ? this.app.toMap(id, true) : this.app.attack(id)));
    row.append(...(score === 1 ? (unlocked ? [again, next] : [map, next]) : [map, again])); row.classList.add('show'); void star;
  }
}
