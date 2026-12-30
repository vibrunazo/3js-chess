// The battles, staged like an animated series: the victim defends itself, the attacker has an answer to that, and then a
// finishing move. Every two characters have a fight of their own; fights/book.js says which one.
// Nobody is hurt: the beaten piece turns up a moment later on the bench beside the board.
//
// Everything here gets a stage: { board, scene, fx, show (anime.js), camera, sound(name, options), ui, step(at) }.
import { prop } from './assets.js';
import { clock, ease, every, wait } from './clock.js';
import { answer, ENDS, fightOf, FINISHERS, TRICKS } from './fights/book.js';
import { place, throwThing } from './fights/sights.js';
import { blink, frame, ki, settle } from './fights/stage.js';

const TEMPO = 1.1; // a fight is a little faster than the rest of the game: about five seconds for an ordinary one

/** The big entrance: the world falls away, a face crosses the picture, and power breaks loose. */
async function awaken(S, a, v, colours) {
  v.face(a.at, 0.12); a.face(v.at, 0.12); const end = S.show.void(v.at.clone().lerp(a.at, 0.4), colours); S.hideWorld(true); S.shots.low(a, 0.16); a.play('charge', { fade: 0.1 }); S.sound('charge'); const aura = S.show.aura(a, colours, { wide: 2.1, high: 2.9 }); aura.grow(0.45, 0.5); S.show.word('menace', S.f.beside(a), { colour: colours[1], size: 0.66, seconds: 1.0, up: 0.25 });
  wait(0.14).then(() => { v.group.visible = false; }); // the picture belongs to the attacker alone
  const stop = every((dt) => { if (Math.random() < dt * 40) S.fx.rise(a.at, { n: 2, colours, spread: 0.9 }); if (Math.random() < dt * 8) S.fx.rubble(a.at, { n: 1, speed: 1.2, up: 2.4, gravity: 1.5, size: 0.05, life: 1 }); S.camera.shake(0.025); }); a.power(0.5, colours[1]); await wait(0.45); S.ui?.cutin(a, colours); S.sound('cutin'); await wait(0.85);
  S.shots.face(a, 0.05); a.play('roar', { fade: 0.04 }); a.power(1, colours[1]); S.sound('power'); S.show.overlay.flash(0.5); S.show.overlay.impact(0.9); S.show.wave(a.at.clone().setY(S.ground + 0.05), { colour: colours[0], size: 5, seconds: 0.6 }); S.show.wave(a.point(0.5), { facing: S.f.D, colour: colours[1], size: 3.4, seconds: 0.5 }); S.fx.gale(a.at, { n: 26, speed: 7 }); S.fx.burst(a.point(0.5), { n: 30, colours }); S.camera.shake(0.2); aura.grow(1.05, 0.15); await wait(0.5); stop(); aura.end(0.5); a.power(0); v.group.visible = true; return end;
}

/** Plays a capture. Afterwards the victim is out of sight and the attacker stands on `to`. grand: the attacker's reply
 *  is the big entrance. answer, trick, move and end put other parts in place of the pair's own (null leaves one out), for looking at them. */
export async function battle(S, a, v, to, { grand = false, ...other } = {}) {
  clock.tempo = TEMPO; S.ground = to.y; a.busy = v.busy = true; v.mood = a.mood = null; frame(S, a, v); a.sign.visible = v.sign.visible = false; a.disc.visible = false; const fight = { ...fightOf(a, v), ...other }, c = ki(a), d = ki(v); v.play('stance');
  a.look(v.at); v.face(a.at, 0.1); S.shots.side(0.3); if (fight.answer) { await answer(fight.answer)(S, a, v, d, c); await settle(S, a, v); }
  if (grand) { const world = await awaken(S, a, v, c); world(); S.hideWorld(false); S.shots.side(0.2); } else if (fight.trick) { await TRICKS[fight.trick](S, a, v, c, d); await settle(S, a, v); }
  await FINISHERS[fight.move](S, a, v, () => ENDS[fight.end ?? 'burst'](S, v, c), c);
  a.power(0); a.coat(null); a.body.rotation.set(0, 0, 0); a.body.position.set(0, a.floor, 0); a.body.scale.set(1, 1, 1); a.group.scale.setScalar(1); a.mixer.timeScale = 1; if (a.steed) a.steed.pace = a.steed.air = 0; S.show.lines(0, 0.15); if (!S.camera.keep) S.shots.side(0.2, 1, -0.3); // and back to the board
  if (a.at.distanceTo(to) > 0.05) { if (a.piece === 'knight') await a.leap(to, { height: 0.5, seconds: 0.3 }); else await blink(S, a, to); S.sound('land'); S.fx.gale(to, { n: 8, size: 0.08, speed: 2 }); }
  a.at.copy(to); clock.tempo = 1; a.disc.visible = true; a.sign.visible = a.constructor.symbols; a.play('proud', { fade: 0.12 }); await a.turn(a.home); await wait(grand ? 0.3 : 0.05); a.busy = false; a.idle();
}

/** The end of a game: the piece that gave checkmate beats the king, takes its square, and then its crown. Afterwards the
 *  camera is in front of the winner. brief: without the big entrance. */
export async function checkmate(S, a, v, { brief = false, ...other } = {}) {
  const to = v.at.clone(); S.ground = to.y; a.busy = v.busy = true; a.mood = v.mood = null; frame(S, a, v); S.sound('gong'); v.play('shiver', { fade: 0.15 }); v.face(a.at, 0.2); // there is no way out
  S.camera.shot({ pos: S.p(-1.0, 2.2, 1.0), look: S.p(0, 0, 0.72), lens: 36, roll: 0.05, seconds: 0.35 }); S.show.wave(to.clone().setY(S.ground + 0.04), { colour: '#ff3b2f', size: 1.8, seconds: 0.6 }); await wait(brief ? 0.5 : 0.8);
  await battle(S, a, v, to, { grand: !brief, ...other });
  a.busy = true; a.play('proud', { fade: 0.1 }); a.turn(0, 0.2); S.camera.shot({ pos: to.clone().add({ x: 0.75, y: 0.75, z: 3.0 }), look: to.clone().setY(to.y + a.height * 0.82), lens: 38, roll: -0.05, seconds: 0.3 });
  const crown = place(S, prop('gear_crown'), null, to.clone().setY(to.y + 4), 0.5); S.sound('twinkle'); await throwThing(S, crown, to.clone().setY(to.y + a.height * (a.piece === 'king' || a.piece === 'queen' ? 1.3 : 1.05)), { seconds: 0.5, spin: 7, axis: 'y', curve: ease.in });
  crown.end(); await a.wear('crown'); S.sound('equip'); S.fx.burst(a.point(1.05), { n: 16, colours: ['#ffd84a', '#ffffff'], speed: 3.5 }); await a.squash(0.18, 0.84);
}
