// How a beaten fighter leaves. Each gets (stage, victim, colours); when it ends the victim is out of sight.
// Nobody is hurt: the beaten piece turns up a moment later on the bench beside the board.
import * as THREE from 'three';
import { ease, every, hold, rand, tween, wait } from '../clock.js';
import { crystals, place, sign, stars, throwThing } from './sights.js';
import { ICE, LIGHT, SOOT, STONE, TAU, fling, turnOver } from './stage.js';

const down = (S, v) => { v.at.y = S.ground; turnOver(v, 0); };

export const ENDS = {
  /** Turns into light and flies apart. */
  async burst(S, v, colours) {
    v.coat(LIGHT); S.sound('dissolve'); v.mixer.timeScale = 0.12; v.disc.visible = false; await tween(0.34, (t) => v.body.scale.set(1 - 0.25 * t, 1 + 0.25 * t, 1 - 0.25 * t), ease.in);
    v.group.visible = false; S.fx.burst(v.point(0.5), { n: 30, colours, speed: 7, size: 0.08 }); for (let i = 0; i < 5; i++) S.fx.rise(v.at, { n: 6, colours, spread: 0.45 }); S.show.wave(v.at.clone().setY(S.ground + 0.04), { colour: colours[1], size: 2 }); await wait(0.22);
  },

  /** Blown right off the island, until there is only a twinkle in the sky. */
  async horizon(S, v, colours) {
    const { D } = S.f, from = v.at.clone(), out = D.clone().multiplyScalar(17); v.play('tumble', { fade: 0.02 }); v.disc.visible = false; S.sound('blastoff'); S.show.lines(0.75, 0.05); S.shots.after(0.18); let next = 0;
    await tween(0.7, (t) => { v.at.copy(from).addScaledVector(out, t).setY(from.y + 6.5 * t); turnOver(v, -t * 16); v.group.scale.setScalar(Math.max(0.05, 1 - 0.75 * t)); if (t > next) { next += 0.05; S.fx.puff(v.point(0.4), { n: 2, size: 0.16, speed: 0.4, life: 0.5, colours: ['#ffffff', colours[1]] }); } }, ease.linear);
    v.group.visible = false; S.show.lines(0, 0.2); S.sound('twinkle'); const star = v.at.clone(); S.fx.burst(star, { n: 8, speed: 5, size: 0.16, life: 0.35, colours: ['#ffffff'] }); S.show.wave(star, { facing: S.f.A, size: 1.6, seconds: 0.3 }); await wait(0.22);
  },

  /** Smashed into the ground, which cracks. */
  async crater(S, v, colours) {
    down(S, v); v.disc.visible = false; v.play('tumble', { fade: 0.02 }); v.body.rotation.x = -1.35; v.at.y = S.ground - 0.06; S.show.crack(v.at.clone().setY(S.ground), colours[1]); S.fx.rubble(v.at); S.fx.gale(v.at); S.sound('quake'); S.camera.shake(0.2); await wait(0.42); await ENDS.burst(S, v, colours);
  },

  /** Falls slowly, as if there were all the time in the world. */
  async fall(S, v, colours) { down(S, v); v.play('Death_A', { once: true, speed: 0.75, fade: 0.08 }); S.show.lines(0.3); await wait(0.55); S.sound('bodyfall'); S.fx.gale(v.at, { n: 10, size: 0.1, speed: 2 }); S.show.lines(0); await ENDS.burst(S, v, colours); },

  /** Burns to embers that the wind takes away. */
  async embers(S, v) {
    down(S, v); v.coat(SOOT); v.play('hurt'); v.disc.visible = false; S.sound('fire'); const stop = every((dt) => { if (Math.random() < dt * 40) S.fx.rise(v.at, { n: 2, colours: ['#ff7a1f', '#ffd94d', '#ff3b1f'], spread: 0.4, up: 3 }); }); await wait(0.45); stop();
    tween(0.35, (t) => v.body.scale.set(1 - 0.4 * t, 1 - 0.95 * t, 1 - 0.4 * t), ease.in); S.fx.puff(v.point(0.4), { n: 18, colours: ['#4a3f45', '#2b2428', '#ff8a3d'], size: 0.17, up: 1.6 }); await wait(0.35); v.group.visible = false; await wait(0.1);
  },

  /** Frozen solid, a moment of silence, and it shatters. */
  async frozen(S, v) {
    down(S, v); v.coat(ICE); v.mixer.timeScale = 0; v.disc.visible = false; S.sound('ice'); const spikes = crystals(S, v.at, 7, { colour: '#bdf4ff', high: v.height * 1.05, wide: 0.42 }); await wait(0.55);
    S.sound('shatter'); S.show.overlay.flash(0.5); hold(0.08); S.camera.shake(0.12); S.fx.rubble(v.point(0.5), { n: 30, colours: ['#dff6ff', '#9fdcff', '#ffffff'], size: 0.1, speed: 4 }); S.fx.burst(v.point(0.5), { n: 20, colours: ['#ffffff', '#8fe6ff'] }); spikes.end(); v.group.visible = false; await wait(0.28);
  },

  /** A gate of shadow opens and swallows the victim. */
  async abyss(S, v, colours) {
    down(S, v); const at = v.at.clone().setY(S.ground + 0.03), gate = sign(S, at, colours, { size: 0.78, points: 7, dark: true }); v.disc.visible = false; S.sound('portal'); S.show.word('menace', at.clone().setY(at.y + 1.55), { colour: colours[1], seconds: 1.0 });
    const stop = every((dt) => { if (Math.random() < dt * 30) S.fx.rise(at, { n: 2, colours: [colours[1], colours[2]], spread: 0.7, up: 3 }); }); await wait(0.3); v.play('hurt'); const y = v.at.y;
    await tween(0.7, (t) => { v.at.y = y - (v.height + 0.4) * t; v.group.rotation.y += 0.12 * t; v.group.scale.setScalar(1 - 0.35 * t); }, ease.in); v.group.visible = false; stop(); await gate.close();
  },

  /** Squashed as thin as paper, and a breath of wind takes the leaf away. */
  async flat(S, v) {
    down(S, v); v.disc.visible = false; v.play('hurt'); S.sound('hit_big'); S.fx.gale(v.at, { n: 14 }); tween(0.12, (t) => v.body.scale.set(1 + 0.55 * t, 1 - 0.94 * t, 1 + 0.55 * t), ease.out); S.shots.side(0.2, 0.85); await wait(0.42); S.sound('whoosh'); const from = v.at.clone(), { D, A } = S.f;
    await tween(0.72, (t) => { v.at.copy(from).addScaledVector(D, 0.4 * t + 1.6 * t * t).addScaledVector(A, 0.45 * Math.sin(t * 9)).setY(from.y + 1.7 * t + 0.25 * Math.sin(t * 11)); v.body.rotation.set(0.9 * Math.sin(t * 10), t * 5, 0.8 * Math.sin(t * 8)); v.group.scale.setScalar(1 - 0.6 * t * t); }, ease.linear); v.group.visible = false; S.sound('twinkle'); S.fx.burst(v.at, { n: 6, speed: 3, colours: ['#ffffff'] }); await wait(0.12);
  },

  /** Stars around the head, a wobble, and down it goes. */
  async dizzy(S, v) {
    down(S, v); v.disc.visible = false; S.shots.side(0.2, 0.8); v.play('dizzy', { fade: 0.08, speed: 1.6 }); const ring = stars(S, v); S.sound('twinkle'); const from = v.at.clone(); await tween(0.65, (t) => { v.at.copy(from).addScaledVector(S.f.A, 0.16 * Math.sin(t * 13)); v.group.rotation.y += 0.05; }, ease.linear); v.play('Death_A', { once: true, speed: 1.5 }); await wait(0.35); S.sound('bodyfall'); S.fx.gale(v.at, { n: 12, size: 0.12, speed: 2.6 }); ring.end(); await wait(0.12); S.sound('dissolve', { rate: 1.3 }); S.fx.puff(v.point(0.25), { n: 22, size: 0.24, speed: 2 }); v.group.visible = false; await wait(0.15);
  },

  /** Driven into the ground like a nail, three knocks deep. */
  async nail(S, v, colours) {
    down(S, v); v.disc.visible = false; v.play('dangle'); const y = v.at.y; S.shots.side(0.15, 0.85); for (let i = 1; i <= 3; i++) { const o = place(S, 'hammer', colours, v.point(1).add({ x: 0, y: 0.5, z: 0 }), 0.42); o.group.rotation.y = Math.random() * 6; const top = v.at.y + v.height + 0.05 - 0.36; await tween(0.09, (t) => { o.group.position.y = top + 0.9 * (1 - t); }, ease.in); S.sound('hit_big', { rate: 0.85 + i * 0.15 }); S.camera.shake(0.1); S.fx.gale(v.at.clone().setY(S.ground), { n: 8, size: 0.09 }); v.at.y = y - v.height * 0.3 * i; if (i === 1) S.show.crack(v.at.clone().setY(S.ground), colours[1], 1.2); o.group.position.y -= 0.12; await wait(0.09); o.end(); }
    await wait(0.12); S.sound('drop'); await tween(0.14, (t) => { v.at.y = y - v.height * (0.9 + 0.25 * t); }); v.group.visible = false; S.fx.puff(v.at.clone().setY(S.ground), { n: 10, size: 0.13 }); await wait(0.2);
  },

  /** Swells up like a balloon and whizzes off with the air running out. */
  async balloon(S, v) {
    down(S, v); v.disc.visible = false; v.play('dangle', { speed: 2 }); S.shots.side(0.2, 0.95); S.sound('charge', { rate: 1.6 }); await tween(0.45, (t) => { v.body.scale.set(1 + 0.75 * t, 1 + 0.12 * t, 1 + 0.75 * t); v.at.y = S.ground + 0.35 * t; }, ease.out); S.sound('blastoff', { rate: 1.4 }); const from = v.at.clone(), { D, A } = S.f; let last = from;
    await tween(0.85, (t) => { const k = 1 - t, at = from.clone().addScaledVector(D, 0.9 * Math.sin(t * 9) + 0.5 * t).addScaledVector(A, 0.6 * Math.sin(t * 13)).setY(from.y + 0.9 * Math.abs(Math.sin(t * 7)) + 0.9 * t * t); v.at.copy(at); turnOver(v, t * 19, t * 12); v.body.scale.set(1 + 0.75 * k, 1 + 0.12 * k, 1 + 0.75 * k); S.fx.puff(last, { n: 1, size: 0.12, speed: 0.3, life: 0.4 }); last = at; if (t > 0.8) v.group.scale.setScalar((1 - t) * 5 + 0.01); }, ease.linear); v.group.visible = false; S.sound('twinkle'); S.fx.burst(v.at, { n: 8, speed: 4, colours: ['#ffffff'] }); await wait(0.15);
  },

  /** Turns to stone from the shock, and the stone falls to pieces. */
  async crumble(S, v) {
    down(S, v); v.coat(STONE); v.mixer.timeScale = 0; v.disc.visible = false; S.sound('no', { rate: 0.7 }); S.fx.puff(v.point(0.5), { n: 10, colours: ['#cfc8c0', '#9a948e'] }); S.shots.side(0.2, 0.82); await wait(0.4); S.show.cuts(v.point(0.5), 3, '#2b2428', 0.08); await wait(0.25);
    S.sound('quake'); S.sound('shatter', { rate: 0.7 }); hold(0.05); S.fx.rubble(v.point(0.7), { n: 26, colours: ['#9a948e', '#7f7973', '#b9b2aa'], size: 0.12, speed: 1.8, up: 1.4 }); S.fx.rubble(v.point(0.3), { n: 14, size: 0.15, speed: 1.2, up: 0.8, colours: ['#9a948e', '#7f7973'] }); S.fx.puff(v.point(0.4), { n: 14, colours: ['#cfc8c0', '#e4ded6'], size: 0.2 }); v.group.visible = false; await wait(0.36);
  },

  /** Spins like a top, faster and faster, and drills itself into the ground. */
  async top(S, v, colours) {
    down(S, v); v.disc.visible = false; v.play('dangle'); S.shots.side(0.2, 0.9); S.sound('whoosh', { rate: 0.8 }); const y = v.at.y, r = v.group.rotation.y, from = v.at.clone(); let next = 0;
    await tween(0.95, (t) => { v.group.rotation.y = r + 60 * t * t; v.body.scale.set(1 - 0.35 * t, 1 + 0.2 * t, 1 - 0.35 * t); v.at.copy(from).addScaledVector(S.f.D, 0.25 * Math.sin(t * 12) * (1 - t)).addScaledVector(S.f.A, 0.25 * Math.cos(t * 12) * (1 - t)); if (t > 0.5) v.at.y = y - (v.height + 0.3) * ((t - 0.5) * 2) ** 2; if (t > next) { next += 0.07; S.fx.gale(v.at.clone().setY(S.ground), { n: 3, size: 0.1, speed: 2.4 }); if (t > 0.5) S.fx.rubble(from, { n: 3, size: 0.07 }); } if (t > 0.55 && next < 9) S.camera.shake(0.03); }, ease.linear); v.group.visible = false; S.show.crack(from, colours[1], 1); await wait(0.12);
  },

  /** Knows when it is beaten: a bow, and a light from above takes it home. */
  async ascend(S, v, colours) {
    down(S, v); v.disc.visible = false; S.shots.side(0.25, 0.9); v.face(S.p(-1.5), 0.1); v.play('bow', { once: true, speed: 1.5, fade: 0.08 }); await wait(0.5); const ring = sign(S, v.at.clone().setY(S.ground + 0.03), colours, { size: 0.6, points: 8 }), glow = S.show.beam(v.at.clone().setY(S.ground), new THREE.Vector3(0, 1, 0), colours, { far: 7, wide: 0.36, seconds: 0.85 }); S.sound('dissolve'); v.play('dangle', { speed: 0.6 }); v.coat(LIGHT); const y = v.at.y;
    await tween(0.65, (t) => { v.at.y = y + 5 * t * t; v.group.rotation.y += 0.09; v.group.scale.setScalar(1 - 0.5 * t); }, ease.linear); v.group.visible = false; S.sound('twinkle'); ring.close(); await glow;
  },

  /** Hits the ground, and again, and again, off over the edge. */
  async bounce(S, v) {
    const { D } = S.f; let from = v.at.clone(); v.disc.visible = false; v.play('tumble', { fade: 0.02 }); for (const [far, high, s] of [[1.2, 1.0, 0.3], [1.1, 0.7, 0.26], [1.3, 1.3, 0.34]]) { const to = from.clone().addScaledVector(D, far).setY(S.ground); await fling(S, v, to, { high, seconds: s, turns: 1.5 }); S.sound('bodyfall', { rate: 1.3 }); S.fx.gale(to, { n: 8, size: 0.1, speed: 2.4 }); S.camera.shake(0.06); v.squash(0.12, 0.6); if (far === 1.2) S.shots.after(0.3); from = to; }
    S.sound('twinkle'); S.fx.puff(v.point(0.3), { n: 16, size: 0.2 }); v.group.visible = false; await wait(0.2);
  },

  /** Head first in the ground, legs in the air. */
  async stuck(S, v, colours) {
    down(S, v); v.disc.visible = false; v.play('panic', { speed: 1.2, fade: 0.02 }); turnOver(v, Math.PI); v.at.y = S.ground - v.height * 0.42; S.show.crack(v.at.clone().setY(S.ground), colours[1], 1.2); S.fx.rubble(v.at.clone().setY(S.ground)); S.shots.side(0.2, 0.8); S.sound('drop'); await wait(0.6); S.sound('dissolve', { rate: 1.4 }); const y = v.at.y; await tween(0.16, (t) => { v.at.y = y - 0.5 * t; }, ease.in); v.group.visible = false; S.fx.puff(v.at.clone().setY(S.ground), { n: 14, size: 0.18 }); await wait(0.2);
  },

  /** Bones: the whole skeleton falls apart, and the skull rolls away. */
  async scatter(S, v, colours) {
    down(S, v); v.disc.visible = false; v.play('hurt'); S.shots.side(0.15, 0.85); await wait(0.18); S.sound('shatter', { rate: 0.8 }); v.group.visible = false; S.fx.puff(v.point(0.4), { n: 10, colours: ['#e4ded6', colours[1]] }); const bits = Array.from({ length: 7 }, () => place(S, 'bone', colours, v.point(rand(0.2, 0.8)), 0.2)), head = place(S, 'skull', colours, v.point(0.85), 0.42), { D, A } = S.f, floor = S.ground + 0.08;
    bits.forEach((o) => { o.group.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); throwThing(S, o, S.home.clone().addScaledVector(D, rand(-0.5, 0.9)).addScaledVector(A, rand(-0.7, 0.7)).setY(floor), { seconds: rand(0.3, 0.45), high: rand(0.3, 0.8), spin: rand(6, 14), axis: 'z' }).then(() => S.sound('step_stone', { rate: rand(1.1, 1.5) })); });
    await throwThing(S, head, v.at.clone().addScaledVector(D, 0.3).setY(S.ground + 0.17), { seconds: 0.34, high: 0.5, spin: 5 }); S.sound('drop'); await throwThing(S, head, v.at.clone().addScaledVector(D, 1.5).addScaledVector(A, 0.2).setY(S.ground + 0.17), { seconds: 0.5, spin: TAU * 1.5, curve: ease.out }); await wait(0.12); for (const o of [...bits, head]) { S.fx.puff(o.group.position, { n: 2, size: 0.1 }); o.end(); } S.sound('dissolve', { rate: 1.4 });
  },
};
export const END_NAMES = Object.keys(ENDS);
