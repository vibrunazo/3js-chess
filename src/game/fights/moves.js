// The finishing moves of fighters on foot. Each gets (stage, attacker, victim, end, colours): `end` is one of ends.js,
// already bound to this fight; call it when the victim has had enough. A move that ends the fight in its own way
// leaves the victim out of sight and doesn't call it.
//
// ENDINGS (at the bottom) says which ends suit a move, the best one first.
import { ease, every, hold, rand, tween, wait } from '../clock.js';
import { double, place, stroke, throwThing, tornado } from './sights.js';
import { SHADOW, TAU, V, blink, blow, fling, hop, keep, rush, slide, turnOver, yawTo } from './stage.js';
import { arm } from './things.js';

const NIGHT = ['#cfd6ff', '#5a5cff', '#1a1440'];

export const MOVES = {
  /** One cut: past the other one in a blink, a moment of silence, and only then it shows. */
  async cut(S, a, v, end, c) {
    const { D, A } = S.f; await rush(S, a, v, 1.75); S.shots.side(0.25, 0.92); a.play('lunge', { fade: 0.08 }); S.sound('shing'); a.power(0.7, c[1]); S.show.lines(0.45, 0.2); S.fx.gale(a.at, { n: 8, size: 0.08, speed: 1.6 }); await wait(0.34);
    S.sound('dash'); S.show.ghost(a, c[1]); S.show.arc(v.point(0.5), D, { colour: c[1], size: 1.15, lean: 0.5, seconds: 0.2 }); const to = S.p(1.45); await a.dash(to, { seconds: 0.11, trail: () => S.show.ghost(a, c[1]), turn: true }); a.play('lunge', { fade: 0.02 }); v.mixer.timeScale = 0.05; S.show.lines(0, 0.05); S.shots.side(0.3, 1, 0.5); S.fx.gale(a.at, { n: 8, size: 0.1, speed: 2.4 });
    await wait(0.36); S.sound('clang', { volume: 0.7 }); a.power(0); v.mixer.timeScale = 1; S.show.word('slash', v.point(0.9).addScaledVector(A, 0.5), { colour: '#ff3b2f', size: 1.05 }); S.show.cuts(v.point(0.55), 3, '#ffffff', 0.06); await wait(0.1); blow(S, v, { heavy: 1.2, colours: c, sound: 'slash_big' }); a.play('proud', { fade: 0.3 }); await end();
  },

  /** A flurry of blows from all sides, up into the air and down again. */
  async flurry(S, a, v, end, c) {
    const { D, A } = S.f; await rush(S, a, v, 0.62); S.shots.side(0.22, 0.88); S.show.lines(0.5, 0.2);
    for (const [i, [d, s]] of [[-0.62, 0], [0.6, 0.12], [-0.5, 0.42], [0.55, -0.35], [-0.62, -0.1]].entries()) { if (i) await blink(S, a, v.at.clone().addScaledVector(D, d).addScaledVector(A, s), { face: v.at }); a.play(i % 2 ? 'cross' : 'jab', { fade: 0.02 }); await wait(0.06); blow(S, v, { colours: c, word: i === 1 ? 'hit' : null }); v.at.addScaledVector(D, 0.02); await wait(0.07); }
    a.play('uppercut', { once: true, fade: 0.03 }); await wait(0.16); blow(S, v, { heavy: 1, colours: c, word: 'bam', sound: 'hit_big' }); v.play('tumble', { fade: 0.02 }); v.disc.visible = false; const from = v.at.clone(); S.shots.sky(0.25, 2.2, 0); S.sound('whoosh');
    await tween(0.36, (t) => { v.at.y = from.y + 2.9 * t; turnOver(v, -t * 7); }, ease.out); await blink(S, a, from.clone().addScaledVector(D, -0.35).setY(from.y + 3.35), { face: v.at, clip: 'hover' }); await wait(0.12); a.play('uppercut', { fade: 0.02 }); blow(S, v, { heavy: 0.6, colours: c, sound: 'hit_big' });
    const high = v.at.y; S.shots.side(0.14, 0.95); await tween(0.13, (t) => { v.at.y = high + (from.y - high) * t; }, ease.in); S.show.word('boom', from.clone().addScaledVector(A, 0.5).setY(S.ground + 1.3), { colour: '#ff3b2f', size: 1.2 }); S.show.overlay.impact(1); S.show.wave(from.clone().setY(S.ground + 0.05), { colour: c[1], size: 3.2 }); S.show.lines(0, 0.2);
    const down = a.at.clone(), landed = tween(0.4, (t) => { a.at.lerpVectors(down, S.p(-0.95), t); }, ease.in).then(() => { S.sound('land'); S.fx.gale(a.at, { n: 6, size: 0.08, speed: 2 }); a.play('stance'); }); await Promise.all([landed, end()]);
  },

  /** A leap out of the picture and down again like a falling star. */
  async meteor(S, a, v, end, c) {
    const { D, A } = S.f; v.face(a.at); await a.face(v.at, 0.08); if (a.at.distanceTo(v.at) > 2.4) await rush(S, a, v, 2.1); a.play('charge', { fade: 0.08 }); S.shots.side(0.2); const aura = S.show.aura(a, c, { high: 3.2 }); aura.grow(1, 0.25); a.power(0.9, c[1]); S.sound('power'); await wait(0.3); S.sound('dash'); S.show.crack(a.at, c[1], 1.1); S.fx.gale(a.at); const from = a.at.clone(), top = S.p(-1.5, 0, 4.6); a.play('hover', { fade: 0.05 });
    S.camera.shot({ pos: S.p(-0.4, 3.1, 1.6), look: S.p(-1.35, 0, 5.05), lens: 40, seconds: 0.26 }); await tween(0.32, (t) => a.at.lerpVectors(from, top, t), ease.out); v.play('guard'); S.sound('shing'); S.show.word('menace', top.clone().addScaledVector(D, 1.35).add(V(0, 0.8, 0)), { colour: c[1], size: 0.75, seconds: 0.7 }); await wait(0.42);
    a.play('fly', { fade: 0.04 }); S.sound('blastoff'); S.show.lines(1, 0.05, c[0]); S.shots.side(0.16, 1.05); await wait(0.08); let next = 0; await tween(0.17, (t) => { a.at.lerpVectors(top, S.p(-0.25), t); if (t > next) { next += 0.25; S.show.ghost(a, c[1]); } }, ease.in);
    blow(S, v, { heavy: 2, colours: c, sound: 'explosion' }); S.show.word('boom', v.point(1.3).addScaledVector(A, 0.5), { colour: '#ff3b2f', size: 1.5, seconds: 0.9 }); S.show.blast(v.point(0.3), c, { size: 1.5, seconds: 0.7 }); S.camera.shake(0.32); S.fx.rubble(v.at, { n: 22 }); a.at.y = S.ground; a.play('kneel', { fade: 0.03 }); S.show.lines(0, 0.4); aura.end(0.5); a.power(0); await end();
  },

  /** Three sweeps of a blade, each a sickle of light that flies on. */
  async reap(S, a, v, end, c) {
    const { D } = S.f; await keep(S, a, v, 1.7); S.shots.side(0.25, 0.95); a.power(0.8, c[1]); const aura = S.show.aura(a, c); aura.grow(0.7, 0.3);
    for (const [i, lean] of [0.7, -0.6, 0.05].entries()) { a.play(i % 2 ? 'slashback' : 'slash', { once: true, fade: 0.05 }); S.sound('swing', { rate: 1 - i * 0.08 }); await wait(0.17); S.show.arc(a.point(0.55).addScaledVector(D, 0.4), D, { colour: c[1], size: 0.8 + i * 0.4, lean, seconds: 0.3, fly: a.at.distanceTo(v.at) - 0.2 }); await wait(0.13); blow(S, v, { heavy: i === 2 ? 1.2 : 0, colours: c, sound: i === 2 ? 'slash_big' : 'slash', word: i === 2 ? 'slash' : null }); await wait(0.05); }
    a.power(0); aura.end(0.3); a.play('proud', { fade: 0.2 }); await end();
  },

  /** Across from the left, across from the right, and once from above: a cross of light. */
  async cross(S, a, v, end, c) {
    const { D } = S.f; await rush(S, a, v, 1.5); S.shots.side(0.2, 0.95, 0); a.power(0.7, c[1]); S.show.lines(0.5, 0.15);
    for (const [i, [d, s, lean]] of [[1.4, 0.5, 0.75], [-1.4, 0.5, -0.75]].entries()) { a.play('lunge', { fade: 0.02 }); S.sound('shing', { rate: 1 + 0.2 * i }); await wait(0.12); S.sound('dash'); S.show.arc(v.point(0.55), D.clone().multiplyScalar(Math.sign(d)), { colour: c[1], size: 1.05, lean, seconds: 0.22 }); await a.dash(S.p(d, s), { seconds: 0.09, clip: 'lunge', trail: () => S.show.ghost(a, c[1]) }); S.sound('slash'); S.fx.hit(v.point(0.55), c); v.play('hurt', { fade: 0.02 }); }
    a.look(S.home); await hop(S, a, S.p(-0.3, 0, 2.1), { high: 0.4, seconds: 0.2, clip: 'lift' }); a.look(S.p(1)); await wait(0.06); a.play('chop', { once: true, fade: 0.02 }); await tween(0.15, (t) => { a.at.y = S.ground + 2.1 * (1 - t); }, ease.in); const at = v.point(0.55).addScaledVector(S.f.A, 0.3); stroke(S, at, 0.75, { colour: c[0], wide: 0.14 }); stroke(S, at, -0.75, { colour: c[0], wide: 0.14 }); stroke(S, at, Math.PI / 2, { wide: 0.18 }); blow(S, v, { heavy: 1.5, colours: c, word: 'slash', sound: 'slash_big' }); S.show.crack(S.home, c[1]); a.play('kneel', { fade: 0.03 }); a.power(0); S.show.lines(0, 0.2); await end();
  },

  /** Spins until it is a whirlwind, picks the victim up and lets it go at the top. */
  async cyclone(S, a, v, end, c) {
    await rush(S, a, v, 1.7); S.shots.side(0.25, 1.15, -0.4); a.play('lunge', { fade: 0.06 }); S.sound('swing'); const r = a.group.rotation.y; let turn = 0; const spin = every((dt) => { turn += dt * 26; a.group.rotation.y = r + turn; }); await wait(0.16); const storm = tornado(S, a.at, c, { high: 2.7, wide: 0.95 }); S.sound('whoosh', { rate: 0.6 }); S.sound('blastoff', { rate: 0.6, volume: 0.5 }); await wait(0.2);
    v.play('guard'); await tween(0.24, (t) => { a.at.copy(S.p(-1.7 * (1 - t))); storm.group.position.copy(a.at); }, ease.in); v.play('tumble', { fade: 0.02 }); v.disc.visible = false; S.sound('hit'); S.camera.shake(0.08); let next = 0;
    await tween(0.85, (t) => { const k = t * 22, far = 0.3 + 0.5 * t; v.at.copy(S.p(Math.cos(k) * far, Math.sin(k) * far, 2.5 * t)); turnOver(v, -t * 17); if (t > next) { next += 0.17; S.sound('slash', { volume: 0.6, rate: 1 + t * 0.4 }); S.fx.hit(v.point(0.5), c); } }, ease.linear); storm.close(); spin(); a.group.rotation.y = r; a.play('salute', { fade: 0.03 }); S.sound('power'); S.show.wave(v.at, { facing: S.f.A, colour: c[1], size: 2.2 }); await wait(0.12); a.dash(S.p(-1.1), { seconds: 0.1 }).then(() => { a.look(S.home); a.play('proud', { fade: 0.1 }); });
    await fling(S, v, S.home, { high: 0.1, seconds: 0.2, turns: 0, curve: ease.in }); blow(S, v, { heavy: 1.3, colours: c, word: 'boom', sound: 'hit_big' }); S.fx.gale(S.home); await end();
  },

  /** Suddenly there are six of them, in a ring. */
  async clones(S, a, v, end, c) {
    await rush(S, a, v, 1.3); S.shots.side(0.2, 1.05, 0); a.play('salute', { fade: 0.04, speed: 2 }); S.sound('charge', { rate: 1.6 }); await wait(0.2); a.play('lunge', { fade: 0 }); a.update(0.02); const all = []; S.sound('blink'); S.fx.puff(a.point(0.5), { n: 14 });
    for (let i = 1; i < 6; i++) { const k = i / 6 * TAU, o = double(S, a, { own: true }); o.group.position.copy(S.p(-Math.cos(k) * 1.3, Math.sin(k) * 1.3)); o.look(S.home); S.fx.puff(o.group.position.clone().setY(S.ground + 0.5), { n: 7 }); S.sound('blink', { rate: 1 + i * 0.05 }); all.push(o); await wait(0.055); }
    v.play('search', { fade: 0.03, speed: 1.6 }); S.show.word('menace', S.p(0, 0, 1.75), { colour: c[1], size: 0.6, seconds: 0.6 }); await wait(0.42); S.show.lines(0.6, 0.08);
    for (const [i, o] of all.entries()) { const from = o.group.position.clone(), to = from.clone().lerp(S.home, 1.75); S.sound('dash', { volume: 0.7 }); tween(0.16, (t) => o.group.position.lerpVectors(from, to, t), ease.linear).then(() => { S.fx.puff(o.group.position.clone().setY(S.ground + 0.5), { n: 7 }); o.end(); }); await wait(0.07); S.show.arc(v.point(0.5), to.sub(from).normalize(), { colour: c[1], size: 0.8, lean: i % 2 ? 0.6 : -0.6, seconds: 0.16 }); blow(S, v, { colours: c, sound: 'slash' }); await wait(0.04); }
    await a.dash(S.p(-0.5), { seconds: 0.08 }); a.play('uppercut', { once: true, fade: 0, speed: 1.6 }); await wait(0.09); blow(S, v, { heavy: 1.4, colours: c, word: 'bam', sound: 'hit_big' }); S.show.lines(0, 0.2); a.play('proud', { fade: 0.3 }); await end();
  },

  /** Grows as tall as a tower and puts a foot down. */
  async giant(S, a, v, end, c) {
    await keep(S, a, v, 2.0); S.camera.shot({ pos: S.p(0.4, 4.6, 0.7), look: S.p(-1.1, 0, 1.55), lens: 54, seconds: 0.25 }); a.play('charge', { fade: 0.05 }); const aura = S.show.aura(a, c, { high: 3, wide: 2 }); aura.grow(0.9, 0.3); a.power(0.6, c[1]); S.sound('power', { rate: 0.7 });
    for (const [i, k] of [1.4, 1.9, 2.5].entries()) { const from = a.group.scale.x; S.sound('charge', { rate: 0.8 + 0.2 * i, volume: 0.7 }); S.camera.shake(0.06); await tween(0.15, (t) => { a.group.scale.setScalar(from + (k - from) * t); a.at.copy(S.p(-2.0 - 0.25 * (a.group.scale.x - 1))); }, ease.back); if (i === 1) v.play('shiver', { fade: 0.04 }); } aura.end(0.2); a.power(0); a.play('roar', { fade: 0.04 }); S.sound('laugh', { rate: 0.55 }); await wait(0.32);
    a.play('kick', { fade: 0.05, speed: 0.55, once: true }); const from = a.at.clone(), over = S.p(-0.95); await tween(0.32, (t) => { a.at.lerpVectors(from, over, t); a.at.y = S.ground + 0.5 * Math.sin(Math.PI * t * 0.5); }, ease.out); S.sound('whoosh', { rate: 0.6 }); v.play('panic', { fade: 0.03 }); await tween(0.13, (t) => { a.at.y = S.ground + 0.5 * (1 - t); }, ease.in); a.play('stance', { fade: 0.03 }); blow(S, v, { heavy: 2, colours: c, word: 'boom', sound: 'explosion' }); S.camera.shake(0.3); S.show.crack(S.home, c[1], 2.4); S.fx.rubble(S.home, { n: 20 }); S.fx.gale(S.home, { n: 26 });
    const gone = end(); await wait(0.3); S.sound('blink', { rate: 0.7 }); S.fx.puff(a.point(1), { n: 16, size: 0.3 }); await tween(0.16, (t) => a.group.scale.setScalar(2.5 - 1.5 * t)); a.group.scale.setScalar(1); await gone;
  },

  /** So many fists that nobody can count them. */
  async barrage(S, a, v, end, c) {
    const { D } = S.f; await rush(S, a, v, 0.95); S.shots.side(0.18, 0.78, -0.35); a.power(0.6, c[1]); S.show.lines(0.8, 0.12); v.play('hurt'); const face = S.p(-3); let i = 0, next = 0; const home = v.at.clone();
    await tween(0.95, (t) => { if (t < next) { v.at.copy(home).addScaledVector(D, 0.18 * t + rand(-0.03, 0.03)); return; } next += 0.05; a.play(i++ % 2 ? 'cross' : 'jab', { fade: 0.02, speed: 1.6 }); for (let k = 0; k < 2; k++) { const s = rand(-0.4, 0.4), y = rand(0.25, 1.05), o = place(S, 'fist', c, S.p(-0.8, s, y), rand(0.2, 0.32)); o.group.lookAt(S.p(2, s, y)); throwThing(S, o, S.p(-0.05, s * 0.7, y), { seconds: 0.09, spin: 0 }).then(() => { S.fx.hit(o.group.position, c); o.end(); }); } S.sound('hit', { volume: 0.55, rate: 0.9 + 0.5 * t }); S.camera.shake(0.05); }, ease.linear);
    a.play('salute', { fade: 0.03 }); S.sound('charge', { rate: 2 }); const big = place(S, 'fist', c, S.p(-1.25, 0, 0.7), 0.2); big.group.lookAt(S.p(3, 0, 0.7)); await tween(0.24, (t) => big.group.scale.setScalar(0.2 + 0.85 * t), ease.back); a.play('stab', { once: true, fade: 0, speed: 1.6 }); S.sound('dash'); await throwThing(S, big, S.p(-0.35, 0, 0.7), { seconds: 0.08, spin: 0 }); blow(S, v, { heavy: 1.6, colours: c, word: 'bam', sound: 'hit_big' }); v.look(face); throwThing(S, big, S.p(0.5, 0, 0.7), { seconds: 0.12, spin: 0 }).then(() => big.end()); await slide(S, v, 0.7, 0.14); S.show.lines(0, 0.2); a.power(0); a.play('proud', { fade: 0.2 }); await end();
  },

  /** The lights go out. When they come on again it is over. */
  async nightcut(S, a, v, end, c) {
    await keep(S, a, v, 1.6); S.shots.side(0.2, 0.9, 0); a.play('lunge', { fade: 0.05 }); S.sound('shing'); await wait(0.24); const dawn = S.show.void(S.p(0), NIGHT); S.hideWorld(true); S.sound('portal', { rate: 0.8 }); a.coat(SHADOW); v.coat(SHADOW); v.play('search', { fade: 0.03 }); await wait(0.2); a.group.visible = false; S.sound('blink');
    for (let i = 0; i < 7; i++) { stroke(S, v.point(rand(0.35, 0.7)), [0.5, -0.7, 0.1, 1.2, -0.2, 0.9, -1.1][i], { colour: i % 3 ? '#ffffff' : c[1], long: 4.4, wide: 0.07 }); S.sound('slash', { rate: 1 + i * 0.07, volume: 0.8 }); v.play('hurt', { fade: 0.02 }); S.camera.shake(0.04); await wait(0.1 - i * 0.006); }
    await wait(0.12); a.at.copy(S.p(1.15)); a.look(S.p(4)); a.group.visible = true; a.play('proud', { fade: 0 }); S.show.overlay.flash(0.6); a.coat(null); v.coat(null); dawn(); S.hideWorld(false); v.mixer.timeScale = 0.05; await wait(0.3); S.sound('clang', { volume: 0.7, rate: 1.4 }); await wait(0.06); v.mixer.timeScale = 1; S.show.cuts(v.point(0.5), 3, c[0], 0.03); blow(S, v, { heavy: 1.3, colours: c, word: 'slash', sound: 'slash_big' }); await end();
  },

  /** From one corner of the sky to the next, and the attacker is always there first. */
  async pinball(S, a, v, end, c) {
    await rush(S, a, v, 0.62); a.play('uppercut', { once: true, fade: 0.02 }); await wait(0.14); S.camera.shot({ pos: S.p(0, 5.0, 1.5), look: S.p(0, 0, 1.6), lens: 50, seconds: 0.25 }); blow(S, v, { heavy: 0.6, colours: c, word: 'bam', sound: 'hit_big' }); v.disc.visible = false; S.show.lines(0.5, 0.1);
    for (const [i, [d, s, y]] of [[1.25, -0.2, 1.0], [-1.2, 0.1, 1.5], [0.9, 0.3, 2.0], [-0.7, 0, 0.7], [0.1, 0, 1.75]].entries()) { const to = S.p(d, s, y), way = to.clone().sub(v.at).normalize(); S.sound('whoosh', { rate: 1.2 + 0.1 * i, volume: 0.6 }); const flight = fling(S, v, to, { high: 0, seconds: 0.17, turns: 0.6 }); const trail = every(() => { if (Math.random() < 0.7) S.fx.sparkle(v.point(0.5), { n: 2, colours: c, speed: 0.4, up: 0, gravity: 0, size: 0.08, life: 0.3 }); }); a.group.visible = false; await wait(0.08); a.at.copy(to).addScaledVector(way, 0.5); a.look(v.at); a.group.visible = true; a.play(i % 2 ? 'kick' : 'slash', { once: true, fade: 0, speed: 1.6 }); S.show.ghost(a, c[1], 0.2); await flight; trail(); blow(S, v, { heavy: 0.3, colours: c, sound: 'hit_big' }); }
    a.group.visible = false; await wait(0.05); a.at.copy(S.p(-0.1, 0, 2.55)); a.look(S.p(1)); a.group.visible = true; a.play('lift', { fade: 0 }); await wait(0.1); a.play('chop', { once: true, fade: 0, speed: 1.8 }); await wait(0.08); blow(S, v, { heavy: 0.8, colours: c, sound: 'hit_big' }); await fling(S, v, S.home, { high: 0, seconds: 0.12, turns: 0.5 }); S.shots.side(0.12, 1); blow(S, v, { heavy: 1.2, colours: c, word: 'boom', sound: 'explosion' }); S.fx.gale(S.home); S.show.lines(0, 0.2); a.dash(S.p(-1.2), { seconds: 0.16 }).then(() => { a.look(S.home); S.sound('land'); a.play('stance', { fade: 0.05 }); }); await end();
  },

  /** Picks the victim up, turns it upside down, and comes down from very high. */
  async piledriver(S, a, v, end, c) {
    await rush(S, a, v, 0.55); S.shots.side(0.18, 0.95, 0); a.play('grab', { fade: 0.03 }); v.play('dangle', { fade: 0.03 }); v.disc.visible = false; S.sound('hit'); await tween(0.2, (t) => { v.at.copy(S.p(-0.12 * t, 0, 0.42 * t)); turnOver(v, -Math.PI * t); }); S.sound('blastoff'); S.fx.gale(a.at); S.show.crack(a.at, c[1], 1); S.shots.sky(0.25, 3.1, -0.3); const r = a.group.rotation.y; a.power(0.6, c[1]);
    const both = (y, turn) => { const w = r + turn, x = Math.sin(w) * 0.42, z = Math.cos(w) * 0.42; a.at.copy(S.p(-0.55, 0, y)); a.group.rotation.y = w; v.at.copy(a.at).add(V(x, 0.42, z)); v.group.rotation.y = w + Math.PI; }; await tween(0.36, (t) => both(3.4 * t, 3 * t), ease.out); await tween(0.2, (t) => both(3.4 + 0.12 * t, 3 + 2 * t), ease.linear); S.sound('dash'); S.show.lines(0.9, 0.05); S.shots.side(0.16, 1.05, -0.3);
    await tween(0.24, (t) => { both(3.52 * (1 - t), 5 + 20 * t); if (Math.random() < 0.8) S.fx.burst(v.at, { n: 3, colours: c, speed: 3 }); }, ease.in); v.at.copy(S.home); blow(S, v, { heavy: 1.8, colours: c, word: 'boom', sound: 'explosion' }); S.camera.shake(0.28); S.show.wave(S.p(0, 0, 0.05), { colour: c[1], size: 3 }); S.fx.rubble(S.home, { n: 18 }); S.show.lines(0, 0.2); a.power(0); a.look(S.home); hop(S, a, S.p(-1.2), { high: 0.5, seconds: 0.26, turns: -1 }).then(() => a.play('proud', { fade: 0.1 })); await end();
  },

  /** Takes the victim by the feet, round and round, and lets go. */
  async whirl(S, a, v, end, c) {
    await rush(S, a, v, 0.6); S.shots.side(0.2, 1.05, -0.2); a.play('grab', { fade: 0.03 }); S.sound('hit'); v.play('dangle', { fade: 0.03 }); v.disc.visible = false; const mid = S.p(-0.6), r = yawTo(mid, S.home); a.at.copy(mid); S.show.lines(0.4, 0.3); let next = 0.2;
    await tween(1.0, (t) => { const w = r + TAU * 3 * t * t; a.group.rotation.y = w; v.at.copy(mid).add(V(Math.sin(w) * 0.62, 0.42 + 0.2 * t, Math.cos(w) * 0.62)); v.group.rotation.y = w; v.body.rotation.x = 1.45; if (t * t * 3 > next) { next += 0.5; S.sound('swing', { rate: 0.8 + 0.6 * t }); S.fx.gale(mid, { n: 6, size: 0.1, speed: 3 }); } }, ease.linear);
    a.look(S.p(4)); a.play('toss', { once: true, fade: 0.02 }); S.sound('whoosh'); S.sound('hit_big'); S.show.word('bam', S.p(-0.2, 0.3, 1.5), { colour: '#ff3b2f' }); v.body.rotation.x = 0; v.look(a.at); v.at.copy(S.p(-0.1, 0, 0.6)); S.show.wave(v.at, { facing: S.f.D, colour: c[1], size: 1.8 }); await fling(S, v, S.p(0.35), { high: 0.2, seconds: 0.14, turns: 0.5 }); S.show.lines(0, 0.2); a.play('dizzy', { fade: 0.2 }); await end();
  },

  /** Three steps back, eye on the ball - and the victim is the ball. */
  async homerun(S, a, v, end, c) {
    const { D } = S.f; await keep(S, a, v, 1.9); S.shots.side(0.25, 0.95); a.play('chop', { fade: 0.05, speed: 0.9 }); S.sound('drop'); await wait(0.3); a.play('lunge', { fade: 0.08 }); a.turn(yawTo(a.at, S.home) + 0.9, 0.1); S.sound('run'); v.play(v.steed ? 'lunge' : 'Running_A', { speed: 2, fade: 0.05 }); if (v.steed) v.steed.pace = 1; await tween(0.42, (t) => v.at.copy(S.p(-1.3 * t)), ease.in);
    a.look(S.home); a.play('slash', { once: true, fade: 0, speed: 1.4 }); S.sound('swing'); await wait(0.1); hold(0.2); blow(S, v, { heavy: 2, colours: c, word: 'bam', sound: 'hit_big' }); S.sound('explosion', { volume: 0.6 }); S.show.arc(v.point(0.5), D, { colour: '#ffffff', size: 1.4, lean: 0.15, seconds: 0.24 }); S.show.wave(v.point(0.5), { facing: D, size: 3, seconds: 0.4 }); v.look(a.at); if (v.steed) v.steed.pace = 0; await fling(S, v, S.p(-0.1, 0, 0.3), { high: 0.3, seconds: 0.14, turns: 0.5 }); a.play('salute', { fade: 0.2 }); await end();
  },

  /** Throws the weapon. It hits, and on its way back it hits again. */
  async boomerang(S, a, v, end, c) {
    await keep(S, a, v, 2.1); S.shots.side(0.2, 1.1, 0); a.play('salute', { fade: 0.05 }); a.power(0.6, c[1]); S.sound('shing'); await wait(0.22); a.play('toss', { once: true, fade: 0.02 }); await wait(0.1); const o = place(S, arm(a, c), c, a.point(0.65), 0.62), hit = (word) => { blow(S, v, { heavy: word ? 0.6 : 0, colours: c, sound: 'slash_big', word }); };
    S.sound('swing'); const fly = (to, spin, s = 0.17) => throwThing(S, o, to, { seconds: s, spin, axis: 'y', trail: c }); await fly(v.point(0.6), 12); hit('slash'); await fly(S.p(2.0, -0.6, 0.9), 12, 0.2); S.sound('whoosh', { rate: 1.4 }); await fly(v.point(0.7), -14); hit(null); v.look(S.p(2)); await fly(a.point(0.75), -14, 0.18); S.sound('clang', { volume: 0.7 }); o.group.visible = false; a.play('grab', { fade: 0.02 }); v.play('dizzy', { fade: 0.05, speed: 2 }); await wait(0.16);
    v.look(a.at); a.play('chop', { once: true, fade: 0.02 }); await wait(0.14); o.group.visible = true; o.group.position.copy(a.point(1)); S.sound('blastoff', { rate: 1.4 }); tween(0.2, (t) => o.group.scale.setScalar(0.62 + 0.9 * t)); await throwThing(S, o, v.point(0.6), { seconds: 0.2, high: 0.5, spin: 26, trail: c }); blow(S, v, { heavy: 1.5, colours: c, word: 'boom', sound: 'hit_big' }); S.fx.puff(o.group.position, { n: 8 }); o.end(); a.power(0); a.play('proud', { fade: 0.2 }); await end();
  },

  /** The weapon goes up into the clouds. What comes down again is a good deal bigger. */
  async skyblade(S, a, v, end, c) {
    await keep(S, a, v, 1.8); S.shots.side(0.2); a.play('uppercut', { once: true, fade: 0.04 }); await wait(0.14); S.sound('whoosh', { rate: 1.3 }); const o = place(S, arm(a, c), c, a.point(1), 0.55), up = S.p(-0.1, 0, 4.1); S.shots.sky(0.3, 2.35, -0.5); await throwThing(S, o, up, { seconds: 0.32, spin: 20, curve: ease.out }); o.group.rotation.set(Math.PI / 2, 0, 0); tween(0.4, (t) => o.group.scale.setScalar(0.55 + 1.2 * t), ease.back); a.play('salute', { fade: 0.05 }); S.sound('charge'); S.fx.sparkle(up, { n: 12, colours: c }); v.play('search', { fade: 0.05 }); S.show.word('menace', S.p(1.0, 0, 2.6), { colour: c[1], size: 0.7, seconds: 0.6 }); await wait(0.42);
    v.play('guard', { fade: 0.03 }); a.play('chop', { once: true, fade: 0.03 }); S.sound('blastoff', { rate: 0.7 }); S.show.lines(0.8, 0.05); o.group.rotation.set(Math.PI / 2, 0, 0); o.group.scale.setScalar(3.1); S.shots.side(0.2, 1.25, 0.1); await throwThing(S, o, S.p(0.15, 0, 3.0), { seconds: 0.2, spin: 0, curve: ease.in }); o.group.rotation.set(Math.PI / 2, 0, 0); blow(S, v, { heavy: 2, colours: c, word: 'boom', sound: 'explosion' }); S.show.crack(S.home, c[1], 2.4); S.fx.rubble(S.home, { n: 24 }); S.fx.gale(S.home, { n: 26, speed: 7 }); S.camera.shake(0.3); S.show.lines(0, 0.25);
    const gone = end(); a.play('proud', { fade: 0.2 }); await wait(0.55); S.fx.burst(o.group.position, { n: 24, colours: c }); await tween(0.15, (t) => o.group.scale.setScalar(3.1 * (1 - t) + 0.01)); o.end(); await gone;
  },

  /** Turns into a drill. */
  async drill(S, a, v, end, c) {
    const { D } = S.f; await keep(S, a, v, 2.0); S.shots.side(0.2, 0.95); a.play('charge', { fade: 0.05 }); a.power(0.8, c[1]); S.sound('charge', { rate: 1.5 }); await wait(0.24); a.play('fly', { fade: 0.03 }); a.disc.visible = false; let k = 0; const spin = every((dt) => { k += dt * 32; const m = a.height * 0.5; a.body.rotation.set(1.1, 0, 0); a.group.rotation.z = 0; a.model.rotation.y = k; a.body.position.set(0, a.floor + m * (1 - Math.cos(1.1)), -m * Math.sin(1.1)); });
    S.sound('blastoff', { rate: 1.5 }); S.show.lines(0.8, 0.08, c[0]); const ring = () => S.show.wave(a.point(0.5), { facing: D, colour: c[1], size: 0.8, seconds: 0.25 }); await tween(0.2, (t) => { a.at.copy(S.p(-2.0 + 1.35 * t, 0, 0.12)); }, ease.in); let next = 0; v.play('hurt', { fade: 0.02 }); await tween(0.5, (t) => { a.at.copy(S.p(-0.65 + 0.35 * t, 0, 0.12)); v.at.copy(S.p(0.35 * t + rand(-0.02, 0.02), rand(-0.03, 0.03))); if (t > next) { next += 0.14; ring(); S.sound('hit', { rate: 1.2 + t * 0.5 }); S.fx.hit(S.p(-0.2, 0, 0.6), c); S.fx.gale(S.p(0), { n: 4, size: 0.1 }); S.camera.shake(0.07); } }, ease.linear);
    S.sound('dash'); await tween(0.12, (t) => a.at.copy(S.p(-0.3 + 1.9 * t, 0, 0.12)), ease.linear); spin(); a.model.rotation.y = 0; turnOver(a, 0); a.at.y = S.ground; a.play('kneel', { fade: 0.03 }); S.fx.gale(a.at, { n: 12 }); hold(0.08); blow(S, v, { heavy: 1.5, colours: c, word: 'boom', sound: 'hit_big' }); S.show.wave(v.point(0.5), { facing: D, colour: c[1], size: 2.4 }); S.show.lines(0, 0.2); a.power(0); const r = v.group.rotation.y; tween(0.24, (t) => { v.group.rotation.y = r + TAU * 2 * t; }); await wait(0.24); await end();
  },

  /** Runs up the victim, over its head, and comes back with a heel from the sky. */
  async heel(S, a, v, end, c) {
    await rush(S, a, v, 1.0); S.shots.side(0.18, 0.95, -0.2); S.sound('run'); a.play('Running_A', { speed: 2.4, fade: 0.03 }); await tween(0.16, (t) => { a.at.copy(S.p(-0.95 + 0.6 * t, 0, 1.0 * t)); a.body.rotation.x = -0.9 * t; }, ease.linear); S.sound('hit'); v.squash(0.14, 0.75); S.shots.sky(0.2, 2.0, -0.2); const from = a.at.clone(); a.play('ball', { fade: 0.03 }); S.sound('whoosh', { rate: 1.3 }); await tween(0.34, (t) => { a.at.lerpVectors(from, S.p(-0.25, 0, 2.6), t); turnOver(a, -TAU * 2 * t); }, ease.out); turnOver(a, 0); a.look(S.p(2)); a.play('kick', { once: true, fade: 0.03, speed: 0.8 }); a.power(0.9, c[1]); S.sound('shing'); await wait(0.2); S.shots.side(0.13, 0.95, 0); S.show.lines(0.8, 0.05); S.show.arc(S.p(0, 0, 1.4), S.f.A, { colour: c[1], size: 1.4, lean: 1.5, seconds: 0.2 }); const high = a.at.clone(); await tween(0.12, (t) => a.at.lerpVectors(high, S.p(-0.45, 0, 0.45), t), ease.in); blow(S, v, { heavy: 1.6, colours: c, word: 'bam', sound: 'hit_big' }); S.show.crack(S.home, c[1], 1.6); S.camera.shake(0.2); a.power(0); S.show.lines(0, 0.2); hop(S, a, S.p(-1.1), { high: 0.3, seconds: 0.2 }).then(() => a.play('stance', { fade: 0.08 })); await end();
  },

  // ---- jokes: the kind you find in the same stories ----

  /** Bored, one single tap - and the other one is a dot on the horizon. */
  async onepunch(S, a, v, end, c) {
    await rush(S, a, v, 0.75, 'Walking_A'); S.shots.side(0.3, 0.85); v.play('Cheering'); S.sound('laugh'); a.play('proud'); await wait(0.75); a.play('jab', { once: true, fade: 0.05, speed: 0.6 }); await wait(0.16); hold(0.25); blow(S, v, { heavy: 2, colours: c, word: 'boom', sound: 'explosion' }); S.show.wave(v.point(0.5), { facing: S.f.D, size: 5, seconds: 0.5 }); S.show.wave(v.point(0.5), { facing: S.f.D, size: 3, seconds: 0.35 }); a.play('proud', { fade: 0.4 }); await end();
  },
  /** The attacker has already won and walks past; the other one only finds out a moment later. */
  async already(S, a, v, end, c) {
    await rush(S, a, v, 1.5); S.shots.side(0.3, 0.9, 0); a.play('lunge'); S.sound('shing'); await wait(0.22); S.sound('dash'); await a.dash(S.p(1.0), { seconds: 0.1, trail: () => S.show.ghost(a, c[1]) }); a.play('proud', { fade: 0.2 }); v.play('no', { fade: 0.1 }); await wait(0.3); v.play('Cheering', { fade: 0.1 }); S.sound('laugh'); await wait(0.7); S.sound('clang'); v.mixer.timeScale = 0; v.squash(0.2, 0.9); await wait(0.26); v.mixer.timeScale = 1; S.show.cuts(v.point(0.5), 6, '#ffffff', 0.045); await wait(0.22); blow(S, v, { heavy: 1.5, colours: c, word: 'slash', sound: 'slash_big' }); await end();
  },
  /** One look is enough. */
  async stare(S, a, v) {
    const { D } = S.f; await keep(S, a, v, 2.2); S.shots.face(a); const aura = S.show.aura(a, ['#ffd9e0', '#ff2d4a', '#5a0a1e'], { high: 3.6, wide: 2.6 }); aura.grow(1, 0.5); a.power(1, '#ff2d4a'); a.play('stance'); S.sound('power', { rate: 0.7 }); await wait(0.7); S.shots.side(0); S.show.word('menace', S.f.beside(a, 1), { colour: '#ff2d4a', size: 0.6, seconds: 0.9 }); v.play('shiver', { fade: 0.05 }); await wait(0.45); v.play('panic', { fade: 0.05 }); S.sound('run'); v.turn(yawTo(V(), D), 0.08); v.disc.visible = false; const from = v.at.clone(); let next = 0;
    await tween(0.95, (t) => { v.at.copy(from).addScaledVector(D, 8.5 * t); v.at.y = from.y + 0.12 * Math.abs(Math.sin(t * 26)); if (t > next) { next += 0.07; S.fx.puff(v.at, { n: 3, size: 0.16, speed: 0.7 }); } if (t > 0.92) v.group.scale.setScalar((1 - t) / 0.08 + 0.01); }, ease.in); v.group.visible = false; S.sound('twinkle'); aura.end(0.3); a.power(0);
  },
  /** Reaches for the sword, and holds a fish. It will do. */
  async fish(S, a, v, end, c) {
    await rush(S, a, v, 0.95); S.shots.side(0.2, 0.75, -0.4); a.play('salute', { fade: 0.05 }); S.sound('shing'); const o = place(S, 'fish', c, a.point(1.35), 0.5); o.group.rotation.set(-1.4, yawTo(a.at, S.home), 0, 'YXZ'); await wait(0.36); S.sound('no'); a.play('no', { fade: 0.05 }); v.play('laugh', { fade: 0.05 }); S.sound('laugh', { rate: 1.2 }); o.group.position.copy(a.point(0.75)).addScaledVector(S.f.D, 0.25); await wait(0.42); const hand = (k) => { const w = yawTo(a.at, S.home) + k; o.group.position.copy(a.point(0.72)).add(V(Math.sin(w) * 0.75, 0, Math.cos(w) * 0.75)); o.group.rotation.set(0, w, 0, 'YXZ'); };
    for (const [i, side] of [1, -1, 1].entries()) { a.play(i % 2 ? 'slashback' : 'slash', { once: true, fade: 0.02, speed: 1.4 }); await tween(0.13, (t) => hand(side * 0.9 * (1 - 1.1 * t)), ease.in); S.sound('hit', { rate: 1.4 }); S.sound('step_snow', { rate: 1.3 }); S.fx.puff(v.point(0.8), { n: 4, colours: ['#8fe6ff', '#ffffff'], size: 0.07 }); v.play('hurt', { fade: 0.02 }); v.body.rotation.z = side * 0.35; S.camera.shake(0.05); await wait(0.07); } v.body.rotation.z = 0; a.play('lunge', { fade: 0.04 }); await wait(0.14); a.play('chop', { once: true, fade: 0.02, speed: 1.3 }); S.sound('swing', { rate: 0.7 }); tween(0.14, (t) => { o.group.scale.setScalar(0.5 + 0.9 * t); o.group.position.copy(S.p(-0.5, 0, 1.9 - 1.0 * t)); }, ease.in); await wait(0.14); blow(S, v, { heavy: 1.6, colours: c, word: 'bam', sound: 'hit_big' }); const at = o.group.position.clone(); throwThing(S, o, at.addScaledVector(S.f.A, 1.4).addScaledVector(S.f.D, -0.5).setY(S.ground + 0.1), { seconds: 0.4, high: 0.8, spin: 9 }).then(() => o.end()); a.play('proud', { fade: 0.15 }); await end();
  },
};

/** The first is the one that fits best; which one is played depends on who is beaten (see book.js). */
export const ENDINGS = {
  cut: ['fall', 'burst', 'dizzy', 'ascend', 'horizon'], flurry: ['crater', 'dizzy', 'nail', 'burst', 'flat'], meteor: ['crater', 'nail', 'flat', 'burst', 'stuck'], reap: ['fall', 'burst', 'top', 'horizon', 'ascend'], cross: ['crater', 'burst', 'fall', 'top', 'ascend'], cyclone: ['dizzy', 'crater', 'top', 'stuck', 'burst'], clones: ['horizon', 'balloon', 'dizzy', 'burst', 'bounce'], giant: ['flat', 'nail', 'crater', 'stuck', 'balloon'], barrage: ['bounce', 'horizon', 'dizzy', 'burst', 'balloon'], nightcut: ['fall', 'burst', 'ascend', 'dizzy', 'top'], pinball: ['crater', 'stuck', 'dizzy', 'flat', 'nail'], piledriver: ['stuck', 'crater', 'nail', 'flat', 'dizzy'], whirl: ['horizon', 'bounce', 'balloon', 'dizzy', 'top'], homerun: ['horizon', 'bounce', 'balloon', 'top', 'burst'], boomerang: ['fall', 'dizzy', 'bounce', 'burst', 'horizon'], skyblade: ['burst', 'crater', 'flat', 'stuck', 'ascend'], drill: ['top', 'horizon', 'burst', 'balloon', 'dizzy'], heel: ['nail', 'crater', 'flat', 'stuck', 'dizzy'],
  onepunch: ['horizon', 'bounce', 'balloon', 'horizon', 'top'], already: ['horizon', 'fall', 'balloon', 'burst', 'ascend'], stare: [], fish: ['dizzy', 'nail', 'flat', 'balloon', 'horizon'],
};
