// One game of chess against a village: whose turn it is, what a tap means, how a move is shown, and how it ends.
import * as THREE from 'three';
import { Chess } from 'chess.js';
import { askHint, askMove } from '../engine/client.js';
import { sound, tune } from '../audio.js';
import { learn, rate, save, starsOf, store, wornGear } from '../progress.js';
import { island, loadArmy } from './assets.js';
import { Show } from './anime.js';
import { Actor } from './actor.js';
import { ARENA, arena } from './arena.js';
import { battle, checkmate } from './battle.js';
import { Board, spot, TOP } from './board.js';
import { MatchCamera } from './camera.js';
import { clock, dropAll, ease, every, pick, tween, wait } from './clock.js';
import { Fx } from './fx.js';
import { sight } from './scenery.js';
import { clouds, gradient, lights } from './sky.js';
import { POWER } from './toon.js';
import { village } from './villages.js';

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const MERCY = 5; // turns a hopeless king holds out before it gives up

export class Match {
  /** A game against a village, or with `drill` (see drill.js) a round of a side mission on the training arena. */
  constructor(app, { id, star, elo, pgn, drill = null }) {
    Object.assign(this, { app, id, star, elo, drill, home: drill ? ARENA : village(id) });
    this.armies = { w: store.army, b: drill?.foe ?? id }; this.chess = drill ? new Chess(drill.fen) : new Chess(); if (pgn) try { this.chess.loadPgn(pgn); } catch { /* start afresh */ }
    this.scene = new THREE.Scene(); this.scene.background = gradient(this.home.sky); this.view = new MatchCamera(); this.camera = this.view.cam;
    this.fx = new Fx(this.scene); this.busy = true; this.chosen = null; this.hopeless = 0; this.quiet = 0; this.earned = 0; this.over = false; this.held = this.drag = this.again = null; this.touch = { at: 0, x: 0, y: 0 };
    this.show = new Show(this.scene, this.fx, this.view, sound); this.overlay = this.show.overlay; this.grand = 0;
    this.stage = { scene: this.scene, fx: this.fx, show: this.show, camera: this.view, sound, ui: app.ui, hideWorld: (on) => this.#hideWorld(on), step: (at) => { sound(`step_${this.home.step}`); this.fx.dust(at); } };
  }

  async open() {
    const [land] = await Promise.all([this.drill ? arena() : island(this.id), loadArmy(this.armies.w, this.drill?.cast('w')), loadArmy(this.armies.b, this.drill?.cast('b'))]);
    lights(this.scene, this.home.light); this.scene.add(land); land.position.y = -0.02; this.land = land;
    this.board = this.stage.board = new Board(this.scene, this.home); this.drift = clouds(this.scene, 9, { x: 34, y: [-9, -3], z: [-26, 12], size: [2, 4] });
    await this.board.setup(this.chess, this.armies, wornGear());
    for (const a of this.board.all) a.onBurp = (who) => { sound('fire', { volume: 0.35 }); this.fx.puff(who.point(0.8), { n: 6, colours: ['#ff7a1f', '#ffd94d'], size: 0.09 }); };
  }

  /** Runs once the match is on screen. */
  async begin() {
    tune(this.armies.b); this.app.ui.match(this); this.#showBalance();
    const { pos, look } = this.view.home; this.view.away = true; this.view.pos.set(6.5, 1.5, 9); this.view.look.set(0, 1.0, 0);
    wait(0.5).then(() => this.view.go(pos.clone(), look.clone(), 1.7)).then(() => { this.view.away = false; });
    await this.board.arrive(this.fx, (a) => { sound('land', { volume: 0.6 }); this.fx.gale(a.at, { n: 3, size: 0.07, speed: 1.6 }); }); clock.hurry = 1;
    if (this.drill && !this.drill.known) await this.#brief(); this.#showLast(); this.#next();
  }

  resize(w, h) {
    const bar = THREE.MathUtils.clamp(0.1 * Math.min(w, h), 46, 80) + (h > w ? 100 : 36); // in a mission everything happens on the far rows: they stay clear of the bar at the top (on a phone on its side it hangs at the left)
    this.view.resize(w, h, w > h && (!this.drill || h <= 480) ? 0.84 : this.drill ? 1 - 2 * bar / h : 0.8);
  }

  update(dt) {
    this.board?.update(dt); this.fx.update(dt); if (this.mine && this.chosen && Math.random() < dt * 9) this.fx.rise(this.chosen.at, { n: 1, colours: POWER.w, spread: 0.4, up: 2.6 }); this.view.update(dt); this.drift?.(dt);
    if (!this.busy && (this.quiet += dt) > 14) { this.quiet = 0; this.#nudge(); }
  }

  close() { this.closed = true; sight.uDuck.value = 0; dropAll(); this.show.close(); this.scene.background?.dispose?.(); this.board?.dispose(); }

  // ---- turns ----

  get mine() { return !this.busy && !this.closed && this.chess.turn() === 'w'; }

  #next() {
    this.#moods(); this.drill?.light(this.chess, this.board); this.app.ui.pips?.(this.drill?.left(this.chess)); if (this.#finished()) return;
    this.#keep();
    this.app.ui.turn(this.chess.turn()); this.quiet = 0;
    if (this.chess.isCheck()) { this.board.mark('danger', this.board.king(this.chess.turn()).square); sound('check'); }
    if (this.chess.turn() === 'w') { this.busy = false; this.app.ui.tools(true, this.chess.history().length > 1); } else this.#enemy();
  }

  /** Remembers the game, so that it goes on after the page was closed. */
  #keep() { if (this.drill) return; store.match = { id: this.id, star: this.star, elo: this.elo, army: this.armies.w, pgn: this.chess.pgn() }; save(); }

  async #enemy() {
    this.busy = true; this.app.ui.tools(false); const king = this.board.king('b'), bubble = this.#thinking(king);
    const [thought] = await Promise.all([this.drill ? this.drill.reply(this.chess) : askMove(this.chess.fen(), this.elo), wait(this.chess.history().length < 4 ? 0.7 : 0.45 + Math.random() * 0.7)]);
    bubble(); if (this.closed) return; await this.move(thought ?? pick(this.chess.moves({ verbose: true })));
  }

  #thinking(king) {
    const dots = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.position.set(king.at.x + (i - 1) * 0.2, king.at.y + king.height + 0.35, king.at.z); this.scene.add(m); return m; });
    const stop = every(() => dots.forEach((d, i) => { d.position.y = king.at.y + king.height + 0.35 + 0.07 * Math.sin(clock.now * 9 - i); }));
    return () => { stop(); dots.forEach((d) => d.removeFromParent()); };
  }

  /** Shows a move and plays it; {from, to} is always legal here. */
  async move({ from, to }) {
    this.busy = true; this.app.ui.tools(false); this.#let(); this.board.unmark();
    const m = this.chess.move({ from, to, promotion: 'q' }), a = this.board.actors.get(from), goal = spot(to), S = this.stage; this.#keep();
    this.board.mark('last', from); this.board.mark('last', to); a.setMood(null);
    if (m.captured) {
      const place = m.flags.includes('e') ? to[0] + from[1] : to, victim = this.board.actors.get(place); this.board.actors.delete(place); this.board.reseat(from, to);
      this.board.beaten.add(victim); await this.#fight(a, victim, goal, m); this.board.beaten.delete(victim); this.board.bench(victim);
      if (m.color === 'w' && !this.drill) { this.earned += VALUE[m.captured]; this.app.ui.coins(VALUE[m.captured], this.#onScreen(victim.at)); }
      this.board.side(m.color).filter((x) => x !== a && Math.random() < 0.3).forEach((x) => { x.play(pick(x.village.cheer)); wait(1.3).then(() => { if (!x.busy && !this.closed) x.idle(); }); });
    } else {
      this.board.reseat(from, to); a.busy = true;
      await this.#go(a, goal);
      a.at.copy(goal); a.busy = false; a.idle(); a.turn(a.home);
      if (/[kq]/.test(m.flags)) { // the rook runs around its king
        const row = from[1], short = m.flags.includes('k'), rook = this.board.reseat((short ? 'h' : 'a') + row, (short ? 'f' : 'd') + row); await this.#go(rook, spot(rook.square)); rook.at.copy(spot(rook.square)); rook.idle(); rook.turn(rook.home);
      }
    }
    if (m.promotion) await this.#promote(a, to);
    this.#showBalance(); this.#next();
  }

  /** A move without a fight: knights leap, everybody else is there before you can see it. */
  async #go(a, goal) {
    const far = a.at.distanceTo(goal), colours = POWER[a.side], ring = () => this.show.wave(goal.clone().setY(TOP + 0.03), { colour: colours[1], size: 0.9, seconds: 0.35 });
    if (a.piece === 'knight') { sound('hoof'); this.fx.gale(a.at, { n: 6, size: 0.08, speed: 2 }); const trail = every(() => { if (Math.random() < 0.5) this.fx.sparkle(a.point(0.2), { n: 1, colours, speed: 0.4, up: 0, gravity: 1, size: 0.06, life: 0.4 }); }); await a.leap(goal, { height: 1.3, seconds: 0.5, land: (at) => { sound('land'); sound('hoof'); this.fx.gale(at, { n: 12, size: 0.1, speed: 3 }); ring(); } }); trail(); return; }
    await a.face(goal, 0.08); a.play(a.large ? 'charge' : 'lunge', { fade: 0.06 }); await wait(0.1); sound('dash'); this.fx.gale(a.at, { n: 6, size: 0.08, speed: 1.8 }); await a.dash(goal, { seconds: 0.13 + 0.035 * far, clip: 'lunge', trail: () => this.show.ghost(a) }); sound('drop'); this.fx.gale(goal, { n: 6, size: 0.08, speed: 1.8 }); ring();
  }

  /** The big entrance is for the big moments: a rook or queen is taken, a king strikes, the first blow of a game - and now and then. */
  #isGrand(m) { const last = this.chess.history().length - this.grand, big = VALUE[m.captured] >= 5 || m.piece === 'k'; const yes = !this.grand || (big && last > 1) || (last > 8 && Math.random() < 0.4); if (yes) this.grand = this.chess.history().length; return yes; }

  /** Whoever stands near a fight, or between it and the camera, makes room, and so do the crystals on the corners and the
   *  bench. (Trees and houses do it by themselves, see scenery.js.)
   *  near: how far away the others stay. Returns a function that brings them all back. */
  room(a, victim, near = 2.6) {
    const dir = victim.at.clone().sub(a.at).setY(0).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x), { all, benched, gems } = this.board; if (side.z < -0.3 || (Math.abs(side.z) <= 0.3 && side.x * victim.at.x > 0)) side.negate(); this.others = all.filter((x) => x !== a && x !== victim);
    const far = (o) => o.position.clone().sub(victim.at).setY(0), aside = [...this.others.map((x) => x.group).filter((o) => { const d = far(o); return d.length() < near || d.dot(side) > -0.4 || (Math.abs(d.dot(side)) < 1.6 && d.dot(dir) > 0); }), ...[...benched.w, ...benched.b].map((x) => x.group).filter((o) => far(o).length() < 2.6 || far(o).dot(side) > -0.4), ...gems.filter((o) => far(o).length() < 3.2)].map((o) => [o, o.scale.x]);
    tween(0.16, (t) => { for (const [o, k] of aside) o.scale.setScalar(k * Math.max(0.001, 1 - t)); }).then(() => { for (const [o] of aside) o.visible = false; });
    return () => { for (const [o, k] of aside) { o.visible = true; tween(0.22, (t) => o.scale.setScalar(k * Math.max(0.001, t)), ease.back).then(() => o.scale.setScalar(k)); } };
  }

  async #fight(a, victim, goal, m) {
    this.app.ui.duel(true); const back = this.room(a, victim); await battle(this.stage, a, victim, goal, { grand: this.app.fight?.grand ?? (!this.chess.isCheckmate() && this.#isGrand(m)), ...this.app.fight });
    back(); clock.hurry = 1; this.app.ui.duel(false); await this.view.back(0.4);
  }

  /** For the biggest scenes only the board stays. */
  #hideWorld(on) { this.land.visible = !on; this.drift.group.visible = !on; for (const x of [...this.others, ...this.board.benched.w, ...this.board.benched.b]) x.group.visible = !on; }

  async #promote(pawn, square) {
    const colours = POWER[pawn.side], at = pawn.at.clone(), side = pawn.side === 'w' ? -1 : 1; sound('charge'); pawn.busy = true; pawn.play('charge'); this.app.ui.duel(true); this.view.shot({ pos: at.clone().add(new THREE.Vector3(1.2, 0.5, side * 2.3)), look: at.clone().setY(TOP + 0.8), lens: 38, roll: 0.08, seconds: 0.35 }); pawn.turn(side < 0 ? Math.PI - 0.4 : 0.4, 0.2);
    const queen = await Actor.make(this.armies[pawn.side], 'queen', pawn.side); queen.wear(pawn.wears); const aura = this.show.aura(pawn, colours, { wide: 2, high: 3 }); aura.grow(1, 0.9); this.show.word('menace', at.clone().add(new THREE.Vector3(side * 1.0, 1.15, 0.4 * -side)), { colour: colours[1], size: 0.55, seconds: 1 });
    await tween(1.0, (t) => { pawn.at.y = TOP + 0.35 * t; pawn.power(t, colours[1]); if (Math.random() < 0.5) this.fx.rise(at, { n: 3, colours }); this.view.shake(0.03 * t); }, ease.in);
    this.show.overlay.flash(1); sound('power'); aura.drop(); pawn.dispose(); this.board.put(queen, square); queen.busy = true; queen.group.rotation.y = side < 0 ? Math.PI - 0.4 : 0.4; queen.play('roar'); this.show.wave(at.clone().setY(TOP + 0.04), { colour: colours[1], size: 4 }); this.fx.burst(queen.point(0.5), { n: 34, colours }); const glow = this.show.aura(queen, colours); glow.grow(1, 0.1); await wait(0.7); queen.play('proud'); glow.end(0.5); await wait(0.5); this.app.ui.duel(false); await this.view.back(0.4); queen.busy = false; queen.idle(); queen.turn(queen.home);
  }

  // ---- the end ----

  #finished() {
    const c = this.chess, side = c.turn(), how = this.drill?.judge(c); if (this.drill) { if (how) this.#dismiss(how === 'won'); return !!how; }
    if (c.isCheckmate()) { this.#end(side === 'b' ? 1 : 0, 'mate'); return true; }
    if (c.isGameOver()) { this.#end(0.5, 'draw'); return true; }
    if (side === 'b') { // a king who has lost everything gives up: finding the mate is hard for a beginner
      const { mine, theirs, men } = this.balance(); this.hopeless = men <= 2 && theirs <= 3 && mine - theirs >= 9 ? this.hopeless + 1 : 0;
      if (this.hopeless > MERCY) { this.#end(1, 'surrender'); return true; }
    }
    return false;
  }

  balance() {
    let mine = 0, theirs = 0, men = 0;
    for (const row of this.chess.board()) for (const p of row) if (p) { if (p.color === 'w') mine += VALUE[p.type]; else { theirs += VALUE[p.type]; if (p.type !== 'k') men++; } }
    return { mine, theirs, men };
  }

  #showBalance() { const { mine, theirs } = this.balance(); this.app.ui.balance(mine, theirs); }

  async #end(score, how) {
    this.busy = true; this.over = true; this.app.ui.tools(false); store.match = null; const before = starsOf(this.id), wasOpen = store.stars[this.id] > 0;
    rate(this.elo, score); if (score === 1) store.stars[this.id] = Math.max(before, this.star); this.earned += score === 1 ? 15 + 5 * this.star : score === 0.5 ? 10 : 6; save();
    if (score === 0.5) { tune('victory'); sound('gong'); for (const x of this.board.all) { x.busy = true; x.play('proud'); } await wait(1.4); } else await this.#finale(score === 1 ? 'w' : 'b');
    if (this.closed) return; this.app.ui.result({ score, id: this.id, star: this.star, before, after: starsOf(this.id), earned: this.earned, unlocked: score === 1 && !wasOpen, how });
  }

  /** Before the first try: a look at the enemy it is about, who laughs, or at the square where the pawn wants to go. */
  async #brief() {
    const { drill, board, show } = this, at = drill.target(this.chess), who = board.actors.get(at); if (!who) { board.mark('gate', at); const p = spot(at); sound('twinkle'); for (const size of [1.2, 2]) show.wave(p.clone().setY(TOP + 0.04), { colour: '#ffd84a', size, seconds: 0.7 }); this.fx.rise(p, { n: 26, colours: ['#fff3c4', '#ffd84a', '#ffb52e'], spread: 0.35, up: 3 }); return void await wait(0.9); }
    const eye = who.at.clone().add(new THREE.Vector3(who.at.x > 0 ? -1.3 : 1.3, 0.95, 2.5)), line = eye.clone().sub(who.at).setY(0), long = line.length(); line.normalize(); const aside = board.all.filter((x) => { const d = x.at.clone().sub(who.at).setY(0), k = d.dot(line); return x !== who && k > 0.2 && k < long + 1 && Math.sqrt(Math.max(0, d.lengthSq() - k * k)) < 0.9; }); for (const x of aside) x.group.visible = false; // nobody stands in the way
    this.app.ui.duel(true); await this.view.shot({ pos: eye, look: who.at.clone().setY(TOP + 0.7), lens: 34, roll: -0.06, seconds: 0.45 }); board.mark('aim', at); show.wave(who.at.clone().setY(TOP + 0.04), { colour: '#ff3b2f', size: 1.8 }); sound('laugh'); who.play('laugh', { fade: 0.1 }); show.word('menace', who.at.clone().add(new THREE.Vector3(0.1, 1.75, 0)), { colour: '#ff3b2f', size: 0.7, seconds: 1.1 });
    await wait(1.15); who.idle(); this.app.ui.duel(false); const back = this.view.back(0.45); await wait(0.3); for (const x of aside) x.group.visible = true; await back; clock.hurry = 1;
  }

  /** The end of a round of a side mission. A lost one is no defeat: the enemy laughs, and the last move can be taken back. */
  async #dismiss(won) {
    const { drill, board } = this; this.busy = this.over = true; this.app.ui.tools(false); board.unmark('flee', 'later');
    if (won) { const got = learn(drill.id, drill.round); await this.#finale('w', drill.round < 3 || got.after === got.before); if (!this.closed) this.app.ui.passed({ ...got, drill }); return; }
    const foe = board.actors.get(drill.goal === 'crown' ? board.king('b').square : drill.target(this.chess)) ?? board.king('b'); foe.play('laugh', { fade: 0.1 }); sound('laugh'); this.show.wave(foe.at.clone().setY(TOP + 0.04), { colour: POWER.b[1], size: 2.2 }); this.show.word('menace', foe.at.clone().add(new THREE.Vector3(0, 1.7, 0)), { colour: POWER.b[1], size: 0.8, seconds: 1.2 });
    await wait(1.4); if (this.closed) return; foe.idle(); this.app.ui.slipped(this);
  }

  /** After a lost round: back to where it could still be won. */
  async retry() { if (!this.drill || !this.over) return; this.over = false; await this.drill.rewind(this.chess); await this.#rewound(); }

  /** Who gave checkmate: the piece that moved. After castling that is the rook, when it is the one that attacks the king. */
  #mater() {
    const m = this.chess.history({ verbose: true }).at(-1), rook = /[kq]/.test(m.flags) && (m.to[0] === 'g' ? 'f' : 'd') + m.to[1], at = this.board.king(m.color === 'w' ? 'b' : 'w').square;
    return this.board.actors.get(rook && this.chess.attackers(at, m.color).includes(rook) ? rook : m.to);
  }

  /** The end of a game that somebody won. After checkmate the piece that gave it beats the king in a fight of its own; a king
   *  that has given up kneels before the other one. Then the winner lets all its power go, and the wave sweeps the other army
   *  off the board. brief: in half the time. */
  async #finale(winner, brief = false) {
    const { board } = this, mate = this.chess.isCheckmate(), beaten = board.king(winner === 'w' ? 'b' : 'w'), hero = mate ? this.#mater() : board.king(winner), colours = POWER[winner], side = mate ? 1 : winner === 'w' ? -1 : 1, up = (y) => hero.at.clone().setY(TOP + y), won = winner === 'w'; let back; this.ending = true; this.app.ui.duel(true); for (const x of board.all) x.busy = true;
    if (mate) { board.unmark(); back = this.room(hero, beaten, 4.2); await checkmate(this.stage, hero, beaten, { brief, ...this.app.fight }); }
    else {
      const eye = beaten.at.clone().add(new THREE.Vector3(beaten.at.x > 0 ? -1.4 : 1.4, 0.9, 2.3)), line = eye.clone().sub(beaten.at).setY(0), long = line.length(); line.normalize(); // nobody stands between the camera and the beaten king
      const aside = board.all.filter((x) => { const d = x.at.clone().sub(beaten.at).setY(0), k = d.dot(line); return x !== beaten && k > 0.2 && k < long + 1 && Math.sqrt(Math.max(0, d.lengthSq() - k * k)) < 1.1; }); for (const x of aside) x.group.visible = false;
      sound('gong'); beaten.play('kneel', { fade: 0.3 }); this.view.shot({ pos: eye, look: beaten.at.clone().setY(TOP + 0.5), lens: 36, seconds: brief ? 0.35 : 0.6 }); await wait(brief ? 0.75 : 1.2); for (const x of aside) x.group.visible = true;
    }
    hero.turn(side < 0 ? Math.PI : 0, 0.1); hero.play('charge'); if (!mate) this.view.shot({ pos: up(0.5).add(new THREE.Vector3(1.3, 0, side * 2.6)), look: up(0.85), lens: 40, roll: 0.1, seconds: 0.25 }); const aura = this.show.aura(hero, colours, { wide: 2.6, high: 3.6 }); aura.grow(0.8, 0.8); sound('charge'); if (!mate) this.show.word('menace', up(1.9), { colour: colours[1], seconds: 1 }); const rising = every((dt) => { if (Math.random() < dt * 50) this.fx.rise(hero.at, { n: 3, colours, spread: 1 }); this.view.shake(0.03); }); await tween(brief || mate ? 0.45 : 0.95, (t) => hero.power(t, colours[1]));
    back?.(); hero.play('roar', { fade: 0.04 }); sound('power'); sound('explosion'); this.show.overlay.impact(1); this.show.overlay.flash(0.8); aura.grow(1.1, 0.1); this.view.back(0.35); await wait(0.12); this.show.blast(hero.point(0.5), colours, { size: 1.6, seconds: 0.6 });
    for (const size of [9, 7]) this.show.wave(up(0.06), { colour: colours[size === 9 ? 0 : 1], size, seconds: 0.95, thin: 0.12 }); const flying = board.side(beaten.side).filter((x) => !mate || x !== beaten).map((x) => wait(x.at.distanceTo(hero.at) / 11).then(() => this.#blowAway(x, hero.at))); this.view.shake(0.3); await Promise.all([wait(0.7), ...flying]); if (mate) { board.actors.delete(beaten.square); board.bench(beaten); } // it is all right, and has a seat on the bench
    rising(); aura.end(0.6); hero.power(0); if (!brief) tune(won ? 'victory' : 'defeat');
    for (const x of board.side(winner)) { x.mood = pick(x.village.cheer); x.idle(); if (won) x.turn(Math.random() * 0.6 - 0.3, 0.3); } if (won) { sound('win'); for (let i = 0; i < (brief ? 2 : 5); i++) wait(i * 0.35).then(() => { const at = new THREE.Vector3((i % 2 ? 1 : -1) * (2 + Math.random()), 3 + Math.random(), -2 + Math.random() * 2); sound('boom', { volume: 0.6 }); this.fx.burst(at, { n: 40, colours: [['#ffd84a', '#ffffff'], ['#4fc3ff', '#ffffff'], ['#ff5a3a', '#ffe9a0']][i % 3], speed: 7, life: 0.9, drag: 2.4, size: 0.1 }); this.show.wave(at, { facing: this.view.pos.clone().sub(at), size: 1.8, colour: '#ffffff' }); }); } this.app.ui.duel(false); await wait(brief ? 0.7 : 1.5); this.ending = false; clock.hurry = 1;
  }

  async #blowAway(a, from) {
    const D = a.at.clone().sub(from).setY(0).normalize(), at = a.at.clone(), spin = 6 + Math.random() * 8; a.disc.visible = a.sign.visible = false; a.play('tumble', { fade: 0.03 }); sound('whoosh', { volume: 0.6 }); this.fx.burst(a.point(0.5), { n: 6 });
    await tween(0.95, (t) => { a.at.copy(at).addScaledVector(D, 12 * t); a.at.y = at.y + 5.5 * t - 2 * t * t; a.body.rotation.x = -spin * t; a.group.scale.setScalar(Math.max(0.02, 1 - 0.8 * t)); }, ease.linear); a.group.visible = false; this.fx.burst(a.at, { n: 5, size: 0.14, speed: 4, colours: ['#ffffff'] });
  }

  // ---- help ----

  /** Pieces that can be taken for nothing (or for less than they are worth) put up their guard, and so does a king in check. */
  #moods() {
    const c = this.chess, over = c.isGameOver();
    for (const [square, a] of this.board.actors) {
      let mood = null; const foe = a.side === 'w' ? 'b' : 'w', type = c.get(square)?.type;
      if (!over && type === 'k') mood = c.isAttacked(square, foe) ? 'guard' : null;
      else if (!over && a.side === 'w') {
        const by = c.attackers(square, foe).map((s) => VALUE[c.get(s).type] || 99);
        if (by.length && (!c.attackers(square, a.side).length || Math.min(...by) < VALUE[type])) mood = 'guard';
      }
      a.setMood(mood);
    }
  }

  /** After a while without a move somebody who could go shows off. Which move to play is the player's business. */
  #nudge() { const a = pick(this.board.side('w').filter((x) => !x.mood && this.#targets(x.square).length)); if (a && !a.busy && a !== this.chosen) { a.act('salute'); this.fx.rise(a.at, { n: 8, colours: POWER.w, spread: 0.4 }); } }

  /** Only when asked: light streams from a piece to a good square for it. */
  async hint() {
    if (!this.mine) return; const fen = this.chess.fen(), move = await (this.drill ? this.drill.coach(this.chess) : askHint(fen)); if (!move || !this.mine || fen !== this.chess.fen()) return;
    this.#let(); this.drill?.light(this.chess, this.board); sound('hint'); this.board.unmark('hint'); this.board.mark('hint', move.from); this.board.mark('hint', move.to); this.quiet = 0; this.board.stream(move.from, move.to, this.board.actors.get(move.from).piece === 'knight');
    const a = this.board.actors.get(move.from); a.act('salute'); this.fx.rise(a.at, { n: 10, colours: POWER.w, spread: 0.4 });
  }

  async undo() {
    if (!this.mine || this.chess.history().length < 2) return; this.busy = true; this.#let(); this.chess.undo(); this.chess.undo(); await this.#rewound();
  }

  async #rewound() {
    sound('rewind'); this.show.overlay.flash(0.6); this.hopeless = 0; if (this.drill) this.drill.stray = 0; for (const a of this.board.all) this.fx.burst(a.point(0.3), { n: 2, speed: 3, colours: POWER[a.side] });
    await this.board.setup(this.chess, this.armies, wornGear()); this.#showBalance(); this.#showLast(); this.#next();
  }

  #showLast() { const m = this.chess.history({ verbose: true }).at(-1); if (m) { this.board.mark('last', m.from); this.board.mark('last', m.to); } }

  // ---- touch and mouse ----

  #targets(square) { return this.chess.moves({ square, verbose: true }); }

  #onScreen(at) { const p = at.clone().project(this.camera); return [(p.x + 1) / 2 * this.app.width, (1 - p.y) / 2 * this.app.height]; }

  #choose(a) {
    this.#let(); const moves = this.#targets(a.square); this.quiet = 0;
    if (!moves.length) { sound('no'); a.act('no'); const k = this.board.king('w'); if (this.chess.isCheck() && a !== k) this.show.wave(k.at.clone().setY(TOP + 0.04), { colour: '#ff3b2f', size: 1.3 }); return false; }
    this.chosen = a; sound('select'); this.board.unmark('hint'); this.board.mark('chosen', a.square); for (const s of new Set(moves.map((m) => m.to))) this.board.mark(this.board.actors.has(s) || moves.some((m) => m.to === s && m.flags.includes('e')) ? 'take' : 'move', s);
    a.play('charge'); a.power(0.55, POWER.w[1]); a.turn(Math.PI - 0.5, 0.15); this.fx.rise(a.at, { n: 8, colours: POWER.w, spread: 0.4 }); this.show.wave(a.at.clone().setY(TOP + 0.03), { colour: POWER.w[1], size: 0.8, seconds: 0.3 }); return true;
  }

  #let() { const a = this.chosen; this.chosen = null; this.board.unmark('chosen', 'move', 'take', 'hint'); if (a) a.power(0); if (a && !a.busy) { a.idle(); a.turn(a.home); if (this.drag) a.at.copy(spot(a.square)); } this.drag = null; }

  /** The square the chosen piece `a` should go to, by where the ray points; null for none. */
  #goal(point, a, dropping) { return this.board.goal(point, a, new Set(this.#targets(a.square).map((m) => m.to)), dropping); }

  press(ray, x, y) {
    if ((this.ending || (this.view.away && !this.over)) && clock.hurry === 1) { clock.hurry = 4; return; } if (!this.mine) return;
    const point = this.board.aim(ray), { square, actor } = point, a = this.chosen, own = actor?.side === 'w' ? actor : this.board.actors.get(square), to = a && this.#goal(point, a), now = performance.now();
    if (a && (actor === a || (own === a && !to))) { // on the chosen piece itself: the finger may be about to drag it, so what it means shows when it lifts
      const nervous = now - this.touch.at < 300 && Math.hypot(x - this.touch.x, y - this.touch.y) < 16; this.held = a; this.again = nervous ? null : { to }; return; // a nervous double tap is one tap
    }
    if (to) return void this.move({ from: a.square, to });
    if (own?.side === 'w') { this.touch = { at: now, x, y }; if (this.#choose(own)) this.held = own; return; }
    if (own || actor) { const foe = actor ?? own; if (!foe.busy) { sound('no'); foe.act(pick(['no', 'proud'])); } } this.#let();
  }

  /** Dragging lifts the piece into the air. */
  pull(ray) {
    if (!this.held || this.held !== this.chosen || !this.mine) return; const { floor } = this.board.aim(ray); if (!floor) return;
    if (!this.drag) { this.drag = true; this.held.play('hover'); } this.held.at.set(THREE.MathUtils.clamp(floor.x, -4.4, 4.4), TOP + 0.5, THREE.MathUtils.clamp(floor.z + 0.1, -4.4, 4.4));
  }

  /** A drag that was interrupted: the piece goes back to its square. */
  cancel() { const a = this.held; this.held = this.again = null; if (a && this.drag) { this.drag = null; a.at.copy(spot(a.square)); a.play('charge'); } }

  release(ray) {
    const a = this.held, { again } = this; this.held = this.again = null; if (!a || a !== this.chosen || !this.mine) return;
    if (!this.drag) { if (again?.to) this.move({ from: a.square, to: again.to }); else if (again) this.#let(); return; }
    this.drag = null; const to = this.#goal(this.board.aim(ray), a, true); a.at.copy(spot(a.square)); if (to) return void this.move({ from: a.square, to }); sound('drop'); a.play('charge');
  }
}
