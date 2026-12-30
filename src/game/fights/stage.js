// What every part of a fight is made with: the camera's shots, moving about, and how a blow lands.
//
// S is the stage: { board, scene, fx, show (anime.js), camera, sound(name, options), ui, step(at) }. `frame` adds
//   home     where the victim stands          f.D  the way of the blow          f.A  from the fight towards the camera
//   p(d, s, y)  a point d behind the victim (- in front), s towards the camera, y above the ground
//   shots    the camera's places
import * as THREE from 'three';
import { yawTo } from '../actor.js';
import { ease, hold, rand, tween, wait } from '../clock.js';
import { POWER, toon } from '../toon.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
const flat = (colour) => { const m = new THREE.MeshBasicMaterial({ color: colour }); m.userData.bare = true; return m; }; // no ink around it
export const LIGHT = flat('#ffffff'), SHADOW = flat('#0d0a14'), SOOT = toon({ vertexColors: false, color: '#2b2428', rim: '#ff7a1f', shine: 1.2 }), ICE = toon({ vertexColors: false, color: '#9fe0ff', shine: 1.1 }), STONE = toon({ vertexColors: false, color: '#9a948e', shine: 0.3 }), SNOW = toon({ vertexColors: false, color: '#f4fbff', shine: 0.4 });

/** The colours of a kind of power: [core, middle, edge]. */
export const KI = {
  spirit: null, // the side's own, see POWER
  holy: ['#fffbe0', '#ffd84a', '#ff9d1f'], fire: ['#fff3c4', '#ff9a1f', '#e8330f'], ice: ['#ffffff', '#8fe6ff', '#2f8fe6'], soul: ['#e9ffe9', '#6dffa8', '#12805a'], dark: ['#f0dcff', '#a86bff', '#4a1b9e'], rage: ['#fff0c8', '#ff8a2a', '#b5300c'],
};
export const ki = (who) => KI[who.village.powers[who.piece]] ?? POWER[who.side];

// ---- camera and moving about -------------------------------------------------------------------------------------------

/** Works out the picture for a fight. */
export function frame(S, a, v) {
  const D = v.at.clone().sub(a.at).setY(0).normalize(), A = V(-D.z, 0, D.x); if (A.z < -0.3 || (Math.abs(A.z) <= 0.3 && A.x * v.at.x > 0)) A.negate(); S.home = v.at.clone();
  const at = (from, d, across, up) => from.clone().setY(S.ground).addScaledVector(D, d).addScaledVector(A, across).addScaledVector(UP, up);
  // room for letters beside a fighter who is seen from below
  const beside = (who, up = 0.86) => { const f = at(V(), who === a ? -2 : 2, -1.25, 0).setY(0).normalize(); return who.at.clone().setY(who.at.y + who.height * up).add(V(-f.z, 0, f.x).multiplyScalar(-1.05)); };
  // both stay in the picture, unless they are out of sight, far away or as big as a house
  const both = () => [a, v].filter((x) => x.group.visible && x.group.scale.x < 1.3 && x.at.y - S.ground < 2.6 && x.at.distanceTo(S.home) < 3.1).map((x) => [x.at, x.large ? 0.6 : 0.45]);
  S.f = { D, A, at, beside }; const cam = S.camera, p = S.p = (d = 0, s = 0, y = 0) => at(S.home, d, s, y);
  S.shots = {
    side: (seconds = 0.35, near = 1, shift = -0.55) => cam.shot({ pos: p(shift - 0.15, 4.3 * near, 1.75 * near), look: p(shift, 0, 0.62), seconds, keep: both }),
    low: (who = a, seconds = 0, lean = 0.12, up = 0) => cam.shot({ pos: at(who.at, (2.0 + up) * (who === a ? 1 : -1), 1.25 + 0.6 * up, 0.34), look: at(who.at, 0, 0, who.height * 0.66 + up), lens: 38, roll: lean * (D.x * A.z - D.z * A.x > 0 ? 1 : -1), seconds, drift: at(V(), (who === a ? -0.6 : 0.6), -0.4, 0.06).setY(0.06) }),
    /** The eyes. A rider has a horse's head in front, so that one is seen from further aside. */
    face: (who = a, seconds = 0) => {
      who.group.updateWorldMatrix(true, true); const head = who.model.getObjectByName('head').getWorldPosition(V()), way = who === a ? 1 : -1, far = who.steed ? 1.5 : 1.35, other = who === a ? v : a, along = Math.max(0.3, Math.min(far * (who.steed ? 0.72 : 0.95), a.at.distanceTo(v.at) - (other.large ? 0.85 : 0.45))), across = Math.sqrt(Math.max(0.2, far * far - along * along)); head.y += who.large ? 0.12 : 0.2;
      return cam.shot({ pos: head.clone().addScaledVector(D, along * way).addScaledVector(A, across).setY(head.y + 0.06), look: head, lens: 30, seconds, drift: D.clone().multiplyScalar(-0.35 * way) });
    },
    back: (seconds = 0) => cam.shot({ pos: at(a.at, -1.9, 0.75, 1.35), look: p(0.6, 0, 0.6), lens: 42, seconds }),
    after: (seconds = 0.25) => cam.shot({ pos: at(v.at, -2.2, 2.3, 1.1), look: at(v.at, 1.6, -0.3, 1.0), lens: 44, seconds }),
    /** Low, looking up at something high above the victim. */
    sky: (seconds = 0.25, high = 2.2, d = -0.4) => cam.shot({ pos: p(d - 1.2, 4.0, 1.0), look: p(d, 0, high), lens: 42, seconds }),
    /** From above, for circles on the ground. */
    top: (seconds = 0.3, high = 4.4) => cam.shot({ pos: p(-0.7, 2.3, high), look: p(-0.1, 0, 0.3), lens: 40, seconds }),
    /** Over the victim's shoulder at whoever is coming. */
    front: (seconds = 0.2) => cam.shot({ pos: p(1.7, 0.85, 1.25), look: p(-1.3, 0, 0.75), lens: 42, seconds }),
  };
}

/** Turns somebody around the middle of the body: x head over heels (+ forwards), z like a cartwheel. */
export function turnOver(who, x, z = 0) { const c = who.height * 0.5; who.body.rotation.set(x, 0, z); who.body.position.set(c * Math.sin(z), who.floor + c * (1 - Math.cos(x) * Math.cos(z)), -c * Math.sin(x)); }

/** Both are themselves again: the victim where it stood, the attacker in front of it. Between two parts of a fight. */
export async function settle(S, a, v) {
  for (const x of [a, v]) { x.body.rotation.set(0, 0, 0); x.body.position.set(0, x.floor, 0); x.body.scale.set(1, 1, 1); x.group.scale.setScalar(1); x.mixer.timeScale = 1; x.power(0); x.coat(null); x.at.y = S.ground; if (x.steed) x.steed.pace = x.steed.air = 0; }
  v.group.visible = v.disc.visible = true; S.show.lines(0, 0.1); if (v.at.distanceTo(S.home) > 0.05) { const from = v.at.clone(); v.play('stance', { fade: 0.08 }); tween(0.12, (t) => v.at.lerpVectors(from, S.home, t)); } else v.play('stance', { fade: 0.12 });
  const d = a.at.clone().sub(S.home); if (!a.group.visible || d.dot(S.f.D) > -0.35 || Math.abs(d.dot(S.f.A)) > 0.4) { a.group.visible = true; await blink(S, a, S.p(-1.7), { face: S.home, clip: 'stance' }); } a.look(S.home); v.look(a.at);
}

/** Is gone and stands somewhere else in the next picture. */
export async function blink(S, a, to, { face, clip } = {}) {
  S.show.ghost(a, undefined, 0.22); S.sound('blink'); a.group.visible = false; S.fx.burst(a.point(0.5), { n: 5, speed: 3, life: 0.2 }); await wait(0.07); a.at.copy(to); if (face) a.look(face); a.group.visible = true; if (clip) a.play(clip, { fade: 0.02 }); S.fx.burst(a.point(0.5), { n: 5, speed: 3, life: 0.2 });
}

/** Comes within `gap` of the other one, so fast that it leaves its own pictures behind. */
export async function rush(S, a, v, gap, clip) {
  const to = v.at.clone().addScaledVector(S.f.D, -gap), far = a.at.distanceTo(to); v.face(a.at, 0.1); if (far < 0.12) return a.face(v.at, 0.08); if (a.at.distanceTo(v.at) < gap) { await a.face(v.at, 0.06); return back(S, a, to); }
  S.sound('dash'); S.fx.gale(a.at, { n: 8, size: 0.1, speed: 2.4 }); await a.dash(to, { seconds: 0.12 + 0.03 * far, clip, trail: () => S.show.ghost(a) }); S.fx.gale(a.at, { n: 6, size: 0.09, speed: 2 });
}

/** A jump backwards, eyes on the other one. */
export async function back(S, a, to) {
  const from = a.at.clone(); S.sound('whoosh'); a.play('Dodge_Backward', { once: true, fade: 0.04 }); await tween(0.26, (t) => { a.at.lerpVectors(from, to, t); a.at.y += 1.6 * t * (1 - t); }, ease.linear); a.at.y = S.ground; S.sound('land'); S.fx.gale(a.at, { n: 6, size: 0.08, speed: 1.8 });
}

/** Stays at a distance: comes closer when far away, jumps back when too close for a shot. */
export async function keep(S, a, v, gap) {
  const far = a.at.distanceTo(v.at); v.face(a.at, 0.1); if (far > gap + 0.5) return rush(S, a, v, gap); if (far > gap - 0.3) return a.face(v.at, 0.08);
  await a.face(v.at, 0.06); return back(S, a, v.at.clone().addScaledVector(S.f.D, -gap));
}

/** Jumps in an arc, `turns` times head over heels (+ forwards). */
export async function hop(S, who, to, { high = 0.6, seconds = 0.32, clip = 'Jump_Idle', turns = 0, quiet = false } = {}) {
  const from = who.at.clone(); if (!quiet) S.sound('whoosh'); who.play(clip, { fade: 0.05 });
  await tween(seconds, (t) => { who.at.lerpVectors(from, to, t); who.at.y += 4 * high * t * (1 - t); if (turns) turnOver(who, turns * TAU * t); if (who.steed) who.steed.air = Math.sin(Math.PI * t); }, ease.linear); turnOver(who, 0); if (who.steed) who.steed.air = 0; if (!quiet && to.y < S.ground + 0.1) { S.sound('land'); S.fx.gale(who.at, { n: 5, size: 0.08, speed: 1.8 }); }
}

/** Somebody is thrown through the air and tumbles backwards. */
export async function fling(S, v, to, { high = 0.8, seconds = 0.36, turns = 1, curve = ease.linear } = {}) {
  const from = v.at.clone(); v.disc.visible = false; v.play('tumble', { fade: 0.03 });
  await tween(seconds, (t) => { v.at.lerpVectors(from, to, t); v.at.y += 4 * high * t * (1 - t); turnOver(v, -turns * TAU * t); }, curve); turnOver(v, 0);
}

/** Is pushed along the way of the blow, heels in the ground. */
export function slide(S, who, d, seconds = 0.22) { const from = who.at.clone(), to = from.clone().addScaledVector(S.f.D, d); return tween(seconds, (t) => { who.at.lerpVectors(from, to, t); if (Math.random() < 0.6) S.fx.puff(who.at, { n: 1, size: 0.1, speed: 0.6 }); }, ease.out); }

/** A blow lands. heavy 0..2: how much the whole picture feels it. */
export function blow(S, v, { heavy = 0, colours, word, sound = 'hit', at = v.point(0.58) } = {}) {
  S.sound(sound); S.fx.hit(at, colours); v.play('hurt', { fade: 0.02 }); S.camera.punch(2 + heavy * 3.5); S.camera.shake(0.04 + heavy * 0.09); hold(0.035 + heavy * 0.05); if (heavy >= 1) { S.show.overlay.impact(heavy); S.show.wave(at, { facing: S.f.A, size: 1.5 + heavy, seconds: 0.3 }); }
  if (word) S.show.word(word, at.clone().addScaledVector(S.f.A, 0.4).add(V(rand(-0.3, 0.3), 0.55, 0)), { size: 0.8 + heavy * 0.35, colour: heavy ? '#ff3b2f' : '#ffcf2e' });
}

/** Two blades, or a blade and a guard: sparks between them. */
export function parry(S, at, { word = false, much = 1 } = {}) { S.sound('clang'); S.fx.burst(at, { n: 14 * much, colours: ['#ffffff', '#ffe9a0', '#ffb43b'] }); S.camera.punch(3); S.camera.shake(0.06); hold(0.05); if (word) S.show.word('clang', at.clone().addScaledVector(S.f.A, 0.4).add(V(0, 0.5, 0)), { colour: '#8fe6ff', size: 0.7, seconds: 0.5 }); }

export { yawTo };
