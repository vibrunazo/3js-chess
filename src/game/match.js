// One game of chess against a village: whose turn it is, what a tap means, how a move is shown, and how it ends.
import * as THREE from 'three';
import { Chess } from 'chess.js';
import { askHint, askMove } from '../engine/client.js';
import { sound, tune } from '../audio.js';
import { rate, save, starsOf, store, wornHats } from '../progress.js';
import { island, loadArmy, PIECES, prop } from './assets.js';
import { Actor } from './actor.js';
import { battle } from './battle.js';
import { Board, spot, TOP } from './board.js';
import { MatchCamera } from './camera.js';
import { clock, dropAll, ease, every, pick, tween, wait } from './clock.js';
import { Fx } from './fx.js';
import { clouds, gradient, lights } from './sky.js';
import { village } from './villages.js';

export const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const MERCY = 5; // turns a hopeless king holds out before it gives up

export class Match {
  constructor(app, { id, star, elo, pgn }) {
    Object.assign(this, { app, id, star, elo, home: village(id) });
    this.armies = { w: store.army, b: id }; this.chess = new Chess(); if (pgn) try { this.chess.loadPgn(pgn); } catch { /* start afresh */ }
    this.scene = new THREE.Scene(); this.scene.background = gradient(this.home.sky); this.view = new MatchCamera(); this.camera = this.view.cam;
    this.fx = new Fx(this.scene); this.busy = true; this.chosen = null; this.hopeless = 0; this.quiet = 0; this.earned = 0; this.over = false; this.held = this.drag = null;
    this.stage = { scene: this.scene, fx: this.fx, camera: this.view, sound, step: (at) => { sound(`step_${this.home.step}`); this.fx.dust(at); } };
  }

  async open() {
    const [land] = await Promise.all([island(this.id), loadArmy(this.armies.w), loadArmy(this.armies.b)]);
    lights(this.scene, this.home.light); this.scene.add(land); land.position.y = -0.02; this.land = land;
    this.board = this.stage.board = new Board(this.scene, this.home); this.drift = clouds(this.scene, 9, { x: 34, y: [-9, -3], z: [-26, 12], size: [2, 4] });
    await this.board.setup(this.chess, this.armies, wornHats());
    for (const a of this.board.all) a.onBurp = (who) => { sound('fire', { volume: 0.4 }); this.fx.puff(who.point(0.8), { n: 6, colours: ['#ff7a1f', '#ffd94d'], size: 0.09 }); };
  }

  /** Runs once the match is on screen. */
  async begin() {
    tune(this.id); this.app.ui.match(this); this.#showBalance();
    const { pos, look } = this.view.home; this.view.away = true; this.view.pos.set(7, 3.5, 11); this.view.look.set(0, 0.6, 0);
    this.view.go(pos.clone(), look.clone(), 2.0).then(() => { this.view.away = false; });
    await this.board.arrive((a) => { sound('land', { volume: 0.6 }); this.fx.dust(a.at); }); clock.hurry = 1;
    this.#showLast(); this.#next();
  }

  resize(w, h) { this.view.resize(w, h, w > h ? 0.84 : 0.8); }

  update(dt) {
    this.board?.update(dt); this.fx.update(dt); this.view.update(dt); this.drift?.(dt);
    if (!this.busy && (this.quiet += dt) > (store.games < 3 ? 9 : 22)) { this.quiet = 0; this.#nudge(); }
  }

  close() { this.closed = true; dropAll(); this.scene.background?.dispose?.(); this.board?.dispose(); }

  // ---- turns ----

  get mine() { return !this.busy && !this.closed && this.chess.turn() === 'w'; }

  #next() {
    this.#moods(); if (this.#finished()) return;
    this.#keep();
    this.app.ui.turn(this.chess.turn()); this.quiet = 0;
    if (this.chess.isCheck()) { this.board.mark('danger', this.board.king(this.chess.turn()).square); sound('check'); }
    if (this.chess.turn() === 'w') { this.busy = false; this.app.ui.tools(true, this.chess.history().length > 1); if (store.games === 0 && this.chess.history().length === 0) this.#nudge(); } else this.#enemy();
  }

  /** Remembers the game, so that it goes on after the page was closed. */
  #keep() { store.match = { id: this.id, star: this.star, elo: this.elo, army: this.armies.w, pgn: this.chess.pgn() }; save(); }

  async #enemy() {
    this.busy = true; this.app.ui.tools(false); const king = this.board.king('b'), bubble = this.#thinking(king);
    const [thought] = await Promise.all([askMove(this.chess.fen(), this.elo), wait(this.chess.history().length < 4 ? 0.7 : 0.45 + Math.random() * 0.7)]);
    bubble(); if (this.closed) return; await this.#move(thought ?? pick(this.chess.moves({ verbose: true })));
  }

  #thinking(king) {
    const dots = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); m.position.set(king.at.x + (i - 1) * 0.2, king.at.y + king.height + 0.35, king.at.z); this.scene.add(m); return m; });
    const stop = every(() => dots.forEach((d, i) => { d.position.y = king.at.y + king.height + 0.35 + 0.07 * Math.sin(clock.now * 9 - i); }));
    return () => { stop(); dots.forEach((d) => d.removeFromParent()); };
  }

  /** Shows a move and plays it; {from, to} is always legal here. */
  async #move({ from, to }) {
    this.busy = true; this.app.ui.tools(false); this.#let(); this.board.unmark();
    const m = this.chess.move({ from, to, promotion: 'q' }), a = this.board.actors.get(from), goal = spot(to), S = this.stage; this.#keep();
    this.board.mark('last', from); this.board.mark('last', to); a.setMood(null);
    if (m.captured) {
      const place = m.flags.includes('e') ? to[0] + from[1] : to, victim = this.board.actors.get(place); this.board.actors.delete(place); this.board.reseat(from, to);
      await this.#fight(a, victim, goal); this.board.bench(victim); sound('pop');
      if (m.color === 'w') { this.earned += VALUE[m.captured]; this.app.ui.coins(VALUE[m.captured], this.#onScreen(victim.at)); }
      this.board.side(m.color).filter((x) => x !== a && Math.random() < 0.3).forEach((x) => { x.play(pick(x.village.cheer)); wait(1.3).then(() => { if (!x.busy && !this.closed) x.idle(); }); });
    } else {
      this.board.reseat(from, to); a.busy = true;
      if (a.piece === 'knight') { sound('hoof'); await a.leap(goal, { height: 1.15, seconds: 0.62, land: (at) => { sound('hoof'); sound('land'); this.fx.puff(at, { n: 8, size: 0.09 }); } }); } else { await a.walk(goal, { step: S.step }); sound('drop'); }
      a.at.copy(goal); a.busy = false; a.idle(); a.turn(a.home);
      if (/[kq]/.test(m.flags)) { // the rook runs around its king
        const row = from[1], short = m.flags.includes('k'), rook = this.board.reseat((short ? 'h' : 'a') + row, (short ? 'f' : 'd') + row); await rook.walk(spot(rook.square), { step: S.step, speed: 4 }); rook.at.copy(spot(rook.square)); sound('drop'); rook.idle(); rook.turn(rook.home);
      }
    }
    if (m.promotion) await this.#promote(a, to);
    this.#showBalance(); this.#next();
  }

  async #fight(a, victim, goal) {
    const dir = victim.at.clone().sub(a.at).setY(0).normalize(); this.app.ui.duel(true);
    await this.view.duel(victim.at, dir, 0.5);
    const lines = [0, 0.9].map((back) => new THREE.Line3(this.view.pos, victim.point(0.4).addScaledVector(dir, -back))), p = new THREE.Vector3();
    const hidden = this.board.all.filter((x) => x !== a && x !== victim && lines.some((l) => l.closestPointToPoint(x.point(0.6), true, p).distanceTo(x.point(0.6)) < 0.68));
    tween(0.2, (t) => hidden.forEach((x) => x.body.scale.setScalar(1 - 0.72 * t))); // whoever stands in the way ducks
    await battle(this.stage, a, victim, goal, this.app.joke);
    tween(0.25, (t) => hidden.forEach((x) => x.body.scale.setScalar(0.28 + 0.72 * t)), ease.back).then(() => hidden.forEach((x) => x.body.scale.set(1, 1, 1)));
    clock.hurry = 1; this.app.ui.duel(false); await this.view.back(0.5);
  }

  async #promote(pawn, square) {
    sound('magic'); pawn.busy = true; pawn.play('ready'); this.view.away = true; this.view.duel(pawn.at, new THREE.Vector3(1, 0, 0), 0.5);
    const queen = await Actor.make(this.armies[pawn.side], 'queen', pawn.side); queen.wear(pawn.hat ? pawn.hat.children[0].name.replace('hat_', '') : null);
    await tween(1.1, (t) => { pawn.group.rotation.y += 0.1 + 0.5 * t; pawn.at.y = TOP + 0.5 * t; this.fx.sparkle(pawn.point(Math.random()), { n: 2 }); }, ease.in);
    this.fx.puff(pawn.point(0.5), { n: 26, size: 0.22 }); this.fx.sparkle(pawn.point(0.6), { n: 40, size: 0.08, speed: 4 }); pawn.dispose(); this.board.put(queen, square); sound('tada'); queen.squash(0.4, 1.35); queen.act('dance'); await wait(1.3); await this.view.back();
  }

  // ---- the end ----

  #finished() {
    const c = this.chess, side = c.turn();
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
    const loser = score === 1 ? 'b' : score === 0 ? 'w' : null, king = this.board.king(loser ?? 'b');
    if (loser) {
      const dir = new THREE.Vector3(1, 0, 0); this.view.duel(king.at, dir, 0.8); king.busy = true;
      if (how === 'mate') { sound('gong'); king.play('dizzy'); await wait(1.4); }
      const flag = prop('flag', 0.9); flag.position.copy(king.at).add(new THREE.Vector3(0.36, 0, 0.1)); this.scene.add(flag); sound('boing'); tween(0.4, (t) => flag.scale.setScalar(0.9 * Math.max(0.01, t)), ease.back); every(() => { flag.rotation.z = 0.12 * Math.sin(clock.now * 6); });
      if (king.clips.has('Sit_Floor_Down')) king.play('Sit_Floor_Down', { once: true }).then(() => king.play('Sit_Floor_Idle')); else king.play('sad');
      await wait(1.5); this.view.back(0.8); tune(score === 1 ? 'victory' : 'defeat'); sound(score === 1 ? 'yay' : 'trombone');
      for (const a of this.board.side(loser)) if (a !== king) { a.busy = true; if (score === 1) wait(Math.random() * 0.8).then(() => this.#flee(a)); else a.setMood('sad'); }
    } else { tune('victory'); sound('boing'); }
    for (const a of this.board.all) if (a.side !== loser) { a.busy = true; a.mood = pick(a.village.cheer); a.idle(); if (a.side === 'w') a.turn(Math.random() * 0.8 - 0.4); }
    if (score === 1) { for (let i = 0; i < 4; i++) wait(i * 0.7).then(() => this.fx.confetti(new THREE.Vector3((i % 2 ? 3 : -3), 1.5, 2), 90)); }
    await wait(score === 1 ? 2.2 : 1.6);
    this.app.ui.result({ score, id: this.id, star: this.star, before, after: starsOf(this.id), earned: this.earned, unlocked: score === 1 && !wasOpen });
  }

  async #flee(a) {
    a.play('panic'); const from = a.at.clone(), side = from.x >= 0 ? 1 : -1, to = new THREE.Vector3(side * 8, TOP, from.z - 1); await a.face(to, 0.1);
    await tween(0.4 + (8 - Math.abs(from.x)) / 4.2, (t) => { a.at.lerpVectors(from, to, t); a.at.y = TOP + 0.12 * Math.abs(Math.sin(t * 20)); if (t > 0.93) a.group.scale.setScalar(Math.max(0.01, (1 - t) / 0.07)); }, ease.linear); a.group.visible = false; this.fx.puff(a.at);
  }

  // ---- help ----

  /** Pieces that can be taken for nothing (or for less than they are worth) shiver; a king in check panics. */
  #moods() {
    const c = this.chess, over = c.isGameOver();
    for (const [square, a] of this.board.actors) {
      let mood = null; const foe = a.side === 'w' ? 'b' : 'w', type = c.get(square)?.type;
      if (!over && type === 'k') mood = c.isAttacked(square, foe) ? 'panic' : null;
      else if (!over && a.side === 'w') {
        const by = c.attackers(square, foe).map((s) => VALUE[c.get(s).type] || 99);
        if (by.length && (!c.attackers(square, a.side).length || Math.min(...by) < VALUE[type])) mood = 'shiver';
      }
      a.setMood(mood);
    }
  }

  /** After a while without a move a hand shows one. */
  async #nudge() {
    if (store.games >= 3) { const can = this.board.side('w').filter((a) => this.#targets(a.square).length); const a = pick(can); if (a && !a.busy) { a.squash(0.4, 1.2); a.act('Waving'); } return; }
    const move = await askHint(this.chess.fen()); if (move && this.mine && !this.chosen) this.app.ui.hand(() => [this.#onScreen(this.board.actors.get(move.from)?.point(0.5) ?? spot(move.from)), this.#onScreen(spot(move.to))]);
  }

  async hint() {
    if (!this.mine) return; const fen = this.chess.fen(), move = await askHint(fen); if (!move || !this.mine || fen !== this.chess.fen()) return;
    this.#let(); sound('hint'); this.board.unmark('hint'); this.board.mark('hint', move.from); this.board.mark('hint', move.to);
    const a = this.board.actors.get(move.from); a.squash(0.4, 1.3); this.quiet = 0; this.app.ui.hand(() => [this.#onScreen(a.point(0.5)), this.#onScreen(spot(move.to))], 2);
  }

  async undo() {
    if (!this.mine || this.chess.history().length < 2) return; this.busy = true; sound('whistle_down'); this.#let();
    this.chess.undo(); this.chess.undo(); this.hopeless = 0; for (const a of this.board.all) this.fx.puff(a.point(0.3), { n: 1, size: 0.12 });
    await this.board.setup(this.chess, this.armies, wornHats()); sound('pop'); this.#showBalance(); this.#showLast(); this.#next();
  }

  #showLast() { const m = this.chess.history({ verbose: true }).at(-1); if (m) { this.board.mark('last', m.from); this.board.mark('last', m.to); } }

  // ---- touch and mouse ----

  #targets(square) { return this.chess.moves({ square, verbose: true }); }

  #onScreen(at) { const p = at.clone().project(this.camera); return [(p.x + 1) / 2 * this.app.width, (1 - p.y) / 2 * this.app.height]; }

  #choose(a) {
    this.#let(); const moves = this.#targets(a.square); this.app.ui.hand(null); this.quiet = 0;
    if (!moves.length) { sound('uhuh'); a.act('no'); const k = this.board.king('w'); if (this.chess.isCheck() && a !== k) k.squash(0.4, 1.35); return false; }
    this.chosen = a; sound('select'); this.board.unmark('hint'); this.board.mark('chosen', a.square); for (const s of new Set(moves.map((m) => m.to))) this.board.mark(this.board.actors.has(s) || moves.some((m) => m.to === s && m.flags.includes('e')) ? 'take' : 'move', s);
    a.squash(0.25, 1.18); a.play('ready'); a.turn(0.5, 0.2); return true;
  }

  #let() { const a = this.chosen; this.chosen = null; this.board.unmark('chosen', 'move', 'take', 'hint'); this.app.ui.hand(null); if (a && !a.busy) { a.idle(); a.turn(a.home); if (this.drag) a.at.copy(spot(a.square)); } this.drag = null; }

  press(ray) {
    if (this.view.away && !this.over && clock.hurry === 1) { clock.hurry = 4; return; } if (!this.mine) return;
    const { square, floor, actor } = this.board.aim(ray), can = (s) => this.chosen && this.#targets(this.chosen.square).some((m) => m.to === s);
    const onOwn = actor?.side === 'w', centred = floor && square && Math.hypot(floor.x - spot(square).x, floor.z - spot(square).z) < 0.36;
    if (can(square) && (!onOwn || centred)) return void this.#move({ from: this.chosen.square, to: square });
    if (actor?.side === 'b' && can(actor.square)) return void this.#move({ from: this.chosen.square, to: actor.square });
    const own = onOwn ? actor : this.board.actors.get(square); if (own?.side === 'w') { if (own === this.chosen) { this.#let(); return; } if (this.#choose(own)) this.held = own; return; }
    if (own || actor) { const foe = actor ?? own; if (!foe.busy) { sound('laugh'); foe.act(pick(['no', 'laugh'])); } } this.#let();
  }

  /** Dragging lifts the piece, legs kicking. */
  pull(ray) {
    if (!this.held || this.held !== this.chosen || !this.mine) return; const { floor } = this.board.aim(ray); if (!floor) return;
    if (!this.drag) { this.drag = true; this.held.play('dangle'); } this.held.at.set(THREE.MathUtils.clamp(floor.x, -4.4, 4.4), TOP + 0.5, THREE.MathUtils.clamp(floor.z + 0.1, -4.4, 4.4));
  }

  /** A drag that was interrupted: the piece goes back to its square. */
  cancel() { const a = this.held; this.held = null; if (a && this.drag) { this.drag = null; a.at.copy(spot(a.square)); a.play('ready'); } }

  release(ray) {
    const a = this.held; this.held = null; if (!a || !this.drag) return; this.drag = null; const { square } = this.board.aim(ray); a.at.copy(spot(a.square));
    if (square && this.#targets(a.square).some((m) => m.to === square)) { a.at.copy(spot(a.square)); return void this.#move({ from: a.square, to: square }); } sound('pop'); a.play('ready');
  }
}
