// The battles, staged like an animated series: a fighter gathers power, strikes, and whoever is hit is gone in light, ice
// or a flash on the horizon. Nobody is hurt: the beaten piece turns up a moment later on the bench beside the board.
//
// Everything here gets a stage: { board, scene, fx, show (anime.js), camera, sound(name, options), ui, step(at) }.
import * as THREE from 'three';
import { yawTo } from './actor.js';
import { ease, every, hold, pick, rand, tween, wait } from './clock.js';
import { POWER, toon } from './toon.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const LIGHT = new THREE.MeshBasicMaterial({ color: '#ffffff' }); LIGHT.userData.bare = true; // no ink around it
const SOOT = toon({ vertexColors: false, color: '#2b2428', rim: '#ff7a1f', shine: 1.2 }), ICE = toon({ vertexColors: false, color: '#9fe0ff', shine: 1.1 });

/** The colours of a kind of power: [core, middle, edge]. */
const KI = {
  spirit: null, // the side's own, see POWER
  holy: ['#fffbe0', '#ffd84a', '#ff9d1f'], fire: ['#fff3c4', '#ff9a1f', '#e8330f'], ice: ['#ffffff', '#8fe6ff', '#2f8fe6'], soul: ['#e9ffe9', '#6dffa8', '#12805a'], dark: ['#f0dcff', '#a86bff', '#4a1b9e'], rage: ['#fff0c8', '#ff8a2a', '#b5300c'],
};

// ---- camera and moving about -------------------------------------------------------------------------------------------

/** Works out the picture: D the way of the blow, A from the fight towards the camera. */
function frame(S, a, v) {
  const D = v.at.clone().sub(a.at).setY(0).normalize(), A = V(-D.z, 0, D.x); if (A.z < -0.3 || (Math.abs(A.z) <= 0.3 && A.x * v.at.x > 0)) A.negate();
  const at = (from, d, across, up) => from.clone().setY(S.ground).addScaledVector(D, d).addScaledVector(A, across).addScaledVector(UP, up);
  // room for letters beside a fighter who is seen from below
  const beside = (who, up = 0.86) => { const f = at(V(), who === a ? -2 : 2, -1.25, 0).setY(0).normalize(); return who.at.clone().setY(who.at.y + who.height * up).add(V(-f.z, 0, f.x).multiplyScalar(-1.05)); };
  S.f = { D, A, at, beside }; const cam = S.camera;
  S.shots = {
    side: (seconds = 0.35, near = 1, shift = -0.55) => cam.shot({ pos: at(v.at, shift - 0.15, 4.3 * near, 1.75 * near), look: at(v.at, shift, 0, 0.62), seconds }),
    low: (who = a, seconds = 0, lean = 0.12) => cam.shot({ pos: at(who.at, 2.0 * (who === a ? 1 : -1), 1.25, 0.34), look: at(who.at, 0, 0, who.height * 0.66), lens: 38, roll: lean * (D.x * A.z - D.z * A.x > 0 ? 1 : -1), seconds, drift: at(V(), (who === a ? -0.6 : 0.6), -0.4, 0.06).setY(0.06) }),
    face: (who = a, seconds = 0) => cam.shot({ pos: at(who.at, 1.15 * (who === a ? 1 : -1), 0.42, who.height * 0.86), look: at(who.at, 0, 0, who.height * 0.84), lens: 30, seconds, drift: at(V(), who === a ? -0.35 : 0.35, 0, 0).setY(0) }),
    back: (seconds = 0) => cam.shot({ pos: at(a.at, -1.9, 0.75, 1.35), look: at(v.at, 0.6, 0, 0.6), lens: 42, seconds }),
    after: (seconds = 0.25) => cam.shot({ pos: at(v.at, -2.2, 2.3, 1.1), look: at(v.at, 1.6, -0.3, 1.0), lens: 44, seconds }),
  };
}

/** Is gone and stands somewhere else in the next picture. */
async function blink(S, a, to, { face, clip } = {}) {
  S.show.ghost(a, undefined, 0.22); S.sound('blink'); a.group.visible = false; S.fx.burst(a.point(0.5), { n: 5, speed: 3, life: 0.2 }); await wait(0.07); a.at.copy(to); if (face) a.look(face); a.group.visible = true; if (clip) a.play(clip, { fade: 0.02 }); S.fx.burst(a.point(0.5), { n: 5, speed: 3, life: 0.2 });
}

/** Comes within `gap` of the other one, so fast that it leaves its own pictures behind. */
async function rush(S, a, v, gap, clip) {
  const to = v.at.clone().addScaledVector(S.f.D, -gap), far = a.at.distanceTo(to); v.face(a.at, 0.1); if (far < 0.12) return a.face(v.at, 0.08); if (a.at.distanceTo(v.at) < gap) { await a.face(v.at, 0.06); return back(S, a, to); }
  S.sound('dash'); S.fx.gale(a.at, { n: 8, size: 0.1, speed: 2.4 }); await a.dash(to, { seconds: 0.12 + 0.03 * far, clip, trail: () => S.show.ghost(a) }); S.fx.gale(a.at, { n: 6, size: 0.09, speed: 2 });
}

/** A jump backwards, eyes on the other one. */
async function back(S, a, to) {
  const from = a.at.clone(); S.sound('whoosh'); a.play('Dodge_Backward', { once: true, fade: 0.04 }); await tween(0.26, (t) => { a.at.lerpVectors(from, to, t); a.at.y += 1.6 * t * (1 - t); }, ease.linear); a.at.y = S.ground; S.sound('land'); S.fx.gale(a.at, { n: 6, size: 0.08, speed: 1.8 });
}

/** A blow lands. heavy 0..2: how much the whole picture feels it. */
function blow(S, v, { heavy = 0, colours, word, sound = 'hit', at = v.point(0.58) } = {}) {
  S.sound(sound); S.fx.hit(at, colours); v.play('hurt', { fade: 0.02 }); S.camera.punch(2 + heavy * 3.5); S.camera.shake(0.04 + heavy * 0.09); hold(0.035 + heavy * 0.05); if (heavy >= 1) { S.show.overlay.impact(heavy); S.show.wave(at, { facing: S.f.A, size: 1.5 + heavy, seconds: 0.3 }); }
  if (word) S.show.word(word, at.clone().addScaledVector(S.f.A, 0.4).add(V(rand(-0.3, 0.3), 0.55, 0)), { size: 0.8 + heavy * 0.35, colour: heavy ? '#ff3b2f' : '#ffcf2e' });
}

const ki = (a, kind) => KI[kind] ?? POWER[a.side];

// ---- how a victim goes ---------------------------------------------------------------------------------------------------
// Each gets (stage, victim, colours). When it ends the victim is out of sight.

const WAYS = {
  /** Turns into light and flies apart. */
  async burst(S, v, colours) {
    v.coat(LIGHT); S.sound('dissolve'); v.mixer.timeScale = 0.12; v.disc.visible = false; await tween(0.34, (t) => v.body.scale.set(1 - 0.25 * t, 1 + 0.25 * t, 1 - 0.25 * t), ease.in);
    v.group.visible = false; S.fx.burst(v.point(0.5), { n: 30, colours, speed: 7, size: 0.08 }); for (let i = 0; i < 5; i++) S.fx.rise(v.at, { n: 6, colours, spread: 0.45 }); S.show.wave(v.at.clone().setY(S.ground + 0.04), { colour: colours[1], size: 2 }); await wait(0.4);
  },

  /** Blown right off the island, until there is only a twinkle in the sky. */
  async horizon(S, v, colours) {
    const { D } = S.f, from = v.at.clone(), out = D.clone().multiplyScalar(17); v.play('tumble', { fade: 0.02 }); v.disc.visible = false; S.sound('blastoff'); S.show.lines(0.75, 0.05); S.shots.after(0.18); let next = 0;
    await tween(0.8, (t) => { v.at.copy(from).addScaledVector(out, t).setY(from.y + 6.5 * t); v.body.rotation.x = -t * 16; v.group.scale.setScalar(Math.max(0.05, 1 - 0.75 * t)); if (t > next) { next += 0.05; S.fx.puff(v.point(0.4), { n: 2, size: 0.16, speed: 0.4, life: 0.5, colours: ['#ffffff', colours[1]] }); } }, ease.linear);
    v.group.visible = false; S.show.lines(0, 0.2); S.sound('twinkle'); const star = v.at.clone(); S.fx.burst(star, { n: 8, speed: 5, size: 0.16, life: 0.35, colours: ['#ffffff'] }); S.show.wave(star, { facing: S.f.A, size: 1.3, seconds: 0.3 }); await wait(0.4);
  },

  /** Smashed into the ground, which cracks. */
  async crater(S, v, colours) {
    v.disc.visible = false; v.play('tumble', { fade: 0.02 }); v.body.rotation.x = -1.35; v.at.y = S.ground - 0.06; S.show.crack(v.at.clone().setY(S.ground), colours[1]); S.fx.rubble(v.at); S.fx.gale(v.at); S.sound('quake'); S.camera.shake(0.2); await wait(0.55); await WAYS.burst(S, v, colours);
  },

  /** Falls slowly, as if there were all the time in the world. */
  async fall(S, v, colours) { v.play('Death_A', { once: true, speed: 0.75, fade: 0.08 }); S.show.lines(0.3); await wait(0.6); S.sound('bodyfall'); S.fx.gale(v.at, { n: 10, size: 0.1, speed: 2 }); S.show.lines(0); await WAYS.burst(S, v, colours); },

  /** Burns to embers that the wind takes away. */
  async embers(S, v) {
    v.coat(SOOT); v.play('hurt'); v.disc.visible = false; S.sound('fire'); const stop = every((dt) => { if (Math.random() < dt * 40) S.fx.rise(v.at, { n: 2, colours: ['#ff7a1f', '#ffd94d', '#ff3b1f'], spread: 0.4, up: 3 }); }); await wait(0.6); stop();
    tween(0.4, (t) => v.body.scale.set(1 - 0.4 * t, 1 - 0.95 * t, 1 - 0.4 * t), ease.in); S.fx.puff(v.point(0.4), { n: 18, colours: ['#4a3f45', '#2b2428', '#ff8a3d'], size: 0.17, up: 1.6 }); await wait(0.4); v.group.visible = false; await wait(0.2);
  },

  /** Frozen solid, a moment of silence, and it shatters. */
  async frozen(S, v) {
    v.coat(ICE); v.mixer.timeScale = 0; v.disc.visible = false; S.sound('ice'); const spikes = crystals(S, v.at, 7, { colour: '#bdf4ff', high: v.height * 1.05, wide: 0.42 }); await wait(0.75);
    S.sound('shatter'); S.show.overlay.flash(0.5); hold(0.08); S.camera.shake(0.12); S.fx.rubble(v.point(0.5), { n: 30, colours: ['#dff6ff', '#9fdcff', '#ffffff'], size: 0.1, speed: 4 }); S.fx.burst(v.point(0.5), { n: 20, colours: ['#ffffff', '#8fe6ff'] }); spikes.end(); v.group.visible = false; await wait(0.45);
  },

  /** A gate of shadow opens and swallows the victim. */
  async abyss(S, v) {
    const at = v.at.clone().setY(S.ground + 0.03), hole = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b0614', polygonOffset: true, polygonOffsetFactor: -4 })), rim = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.12, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a86bff', polygonOffset: true, polygonOffsetFactor: -5 })); hole.position.copy(at); rim.position.copy(at); hole.renderOrder = rim.renderOrder = 1; S.scene.add(hole, rim); v.disc.visible = false; S.sound('portal'); S.show.word('menace', at.clone().add(V(0, 1.55, 0)), { colour: '#a86bff', seconds: 1.1 });
    const spin = every((dt) => { rim.rotation.y += dt * 5; if (Math.random() < dt * 30) S.fx.rise(at, { n: 2, colours: ['#a86bff', '#4a1b9e'], spread: 0.7, up: 3 }); }); tween(0.3, (t) => { hole.scale.setScalar(0.72 * t + 0.01); rim.scale.setScalar(0.72 * t + 0.01); }, ease.back); await wait(0.35); v.play('hurt'); const y = v.at.y;
    await tween(0.75, (t) => { v.at.y = y - (v.height + 0.4) * t; v.group.rotation.y += 0.12 * t; v.group.scale.setScalar(1 - 0.35 * t); }, ease.in); v.group.visible = false; await tween(0.22, (t) => { hole.scale.setScalar(0.72 * (1 - t) + 0.01); rim.scale.setScalar(0.72 * (1 - t) + 0.01); }); spin(); for (const m of [hole, rim]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
  },
};

/** Crystals or rocks breaking out of the ground around a point. Returns { end }. */
function crystals(S, at, n, { colour, high = 1, wide = 0.3, basic = true } = {}) {
  const group = new THREE.Group(), paint = basic ? new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.72 }) : toon({ vertexColors: false, color: colour }), g = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0); group.position.copy(at).setY(S.ground);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g, paint), a = i / n * 6.28 + rand(-0.2, 0.2), r = i ? wide * rand(0.7, 1.1) : 0; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(Math.sin(a) * 0.4 * (i ? 1 : 0), 0, -Math.cos(a) * 0.4 * (i ? 1 : 0)); m.userData.size = [wide * rand(0.35, 0.5), high * (i ? rand(0.55, 0.95) : 1.1)]; m.castShadow = !basic; group.add(m); }
  S.scene.add(group); tween(0.16, (t) => { for (const m of group.children) { const [w, h] = m.userData.size; m.scale.set(w, Math.max(0.01, h * t), w); } }, ease.out);
  return { group, end: () => { group.removeFromParent(); g.dispose(); paint.dispose(); }, sink: () => tween(0.4, (t) => { group.position.y = S.ground - high * 1.2 * t; }, ease.in).then(() => { group.removeFromParent(); g.dispose(); paint.dispose(); }) };
}

// ---- attacks ---------------------------------------------------------------------------------------------------------------
// Each gets (stage, attacker, victim, way, colours) and ends when the victim is gone.

const ATTACKS = {
  /** One cut: past the other one in a blink, a moment of silence, and only then it shows. */
  async cut(S, a, v, way, colours) {
    const { D, A } = S.f; await rush(S, a, v, 1.75); S.shots.side(0.25, 0.92); a.play('lunge', { fade: 0.08 }); S.sound('shing'); a.power(0.7, colours[1]); S.show.lines(0.45, 0.2); S.fx.gale(a.at, { n: 8, size: 0.08, speed: 1.6 }); await wait(0.34);
    S.sound('dash'); S.show.ghost(a, colours[1]); S.show.arc(v.point(0.5), D, { colour: colours[1], size: 1.15, lean: 0.5, seconds: 0.2 }); const to = v.at.clone().addScaledVector(D, 1.45); await a.dash(to, { seconds: 0.11, trail: () => S.show.ghost(a, colours[1]), turn: true }); a.play('lunge', { fade: 0.02 }); v.mixer.timeScale = 0.05; S.show.lines(0, 0.05); S.shots.side(0.3, 1, 0.5); S.fx.gale(a.at, { n: 8, size: 0.1, speed: 2.4 });
    await wait(0.36); S.sound('clang', { volume: 0.7 }); a.power(0); v.mixer.timeScale = 1; S.show.word('slash', v.point(0.9).addScaledVector(A, 0.5), { colour: '#ff3b2f', size: 1.05 }); S.show.cuts(v.point(0.55), 3, '#ffffff', 0.06); await wait(0.1); blow(S, v, { heavy: 1.2, colours, sound: 'slash_big' }); a.play('proud', { fade: 0.3 }); await way(S, v, colours);
  },

  /** A flurry of blows from all sides, up into the air and down again. */
  async flurry(S, a, v, way, colours) {
    const { D, A } = S.f; await rush(S, a, v, 0.62); S.shots.side(0.22, 0.88); S.show.lines(0.5, 0.2); const spots = [[-0.62, 0], [0.6, 0.12], [-0.5, 0.42], [0.55, -0.35], [-0.62, -0.1]];
    for (const [i, [d, s]] of spots.entries()) { const to = v.at.clone().addScaledVector(D, d).addScaledVector(A, s); if (i) await blink(S, a, to, { face: v.at }); a.play(i % 2 ? 'cross' : 'jab', { fade: 0.02 }); await wait(0.06); blow(S, v, { colours, word: i === 1 ? 'hit' : null }); v.at.addScaledVector(D, 0.02); await wait(0.07); }
    a.play('uppercut', { once: true, fade: 0.03 }); await wait(0.16); blow(S, v, { heavy: 1, colours, word: 'bam', sound: 'hit_big' }); v.play('tumble', { fade: 0.02 }); v.disc.visible = false; const from = v.at.clone(); S.camera.shot({ pos: S.f.at(v.at, -1.6, 4.0, 1.0), look: S.f.at(v.at, 0, 0, 2.2), lens: 40, seconds: 0.25 }); S.sound('whoosh');
    await tween(0.36, (t) => { v.at.y = from.y + 2.9 * t; v.body.rotation.x = -t * 7; }, ease.out); await blink(S, a, from.clone().addScaledVector(D, -0.35).setY(from.y + 3.35), { face: v.at, clip: 'hover' }); await wait(0.12); a.play('uppercut', { fade: 0.02 }); blow(S, v, { heavy: 0.6, colours, sound: 'hit_big' });
    const high = v.at.y; S.shots.side(0.14, 0.95); await tween(0.13, (t) => { v.at.y = high + (from.y - high) * t; v.body.rotation.x = -7 - t * 2; }, ease.in); v.body.rotation.x = 0; S.show.word('boom', from.clone().addScaledVector(A, 0.5).setY(S.ground + 1.3), { colour: '#ff3b2f', size: 1.2 }); S.show.overlay.impact(1); S.show.wave(from.clone().setY(S.ground + 0.05), { colour: colours[1], size: 3.2 }); S.show.lines(0, 0.2);
    const down = a.at.clone(), landed = tween(0.4, (t) => { a.at.lerpVectors(down, from.clone().addScaledVector(D, -0.95), t); }, ease.in).then(() => { S.sound('land'); S.fx.gale(a.at, { n: 6, size: 0.08, speed: 2 }); a.play('stance'); }); await Promise.all([landed, (way === WAYS.horizon ? WAYS.crater : way)(S, v, colours)]);
  },

  /** A knight's charge: the horse rears, and then there is no stopping it. */
  async charge(S, a, v, way, colours) {
    const { D } = S.f, far = a.at.distanceTo(v.at), start = v.at.clone().addScaledVector(D, -Math.max(2.3, far)); if (a.at.distanceTo(start) > 0.1) await a.walk(start, { speed: 6 }); await a.face(v.at, 0.08); v.face(a.at); S.shots.low(a, 0.2, 0.08); a.play('salute', { fade: 0.08 }); S.sound('neigh'); const aura = S.show.aura(a, colours, { wide: 2.2, high: 2.3 }); aura.grow(1, 0.35); a.power(0.8, colours[1]);
    await tween(0.55, (t) => { a.body.rotation.x = -0.62 * Math.sin(Math.PI * Math.min(1, t * 1.15)); if (a.steed) a.steed.air = 0.7 * Math.sin(Math.PI * t); }, ease.linear); a.body.rotation.x = 0; S.show.word('rumble', S.f.beside(a), { colour: colours[1], size: 0.62, seconds: 0.6 }); S.sound('gallop'); S.shots.side(0.2); S.show.lines(0.85, 0.1); a.play('lunge', { fade: 0.06 }); if (a.steed) { a.steed.pace = 1; a.steed.air = 0.35; }
    const from = a.at.clone(), to = v.at.clone().addScaledVector(D, -0.55); let next = 0; await tween(0.34, (t) => { a.at.lerpVectors(from, to, t); if (t > next) { next += 0.2; S.show.ghost(a, colours[1]); S.fx.gale(a.at, { n: 5, size: 0.12, speed: 2.4, colours: [colours[0], colours[1]] }); } }, ease.in);
    blow(S, v, { heavy: 2, colours, word: 'boom', sound: 'hit_big' }); S.show.wave(v.point(0.5), { facing: D, colour: colours[1], size: 2.4 }); const gone = way(S, v, colours); a.dash(v.at.clone().addScaledVector(D, 0.1).setY(S.ground), { seconds: 0.3 }); await wait(0.3); aura.end(0.4); a.power(0); S.show.lines(0, 0.3); await gone;
  },

  /** Power gathered between the hands and let go in one stream. */
  async beam(S, a, v, way, colours) {
    const { D } = S.f; await keep(S, a, v, 2.1); S.shots.low(a, 0.2); a.play('gather', { fade: 0.12 }); const aura = S.show.aura(a, colours); aura.grow(0.9, 0.6); a.power(0.8, colours[1]); S.sound('charge'); const palm = () => a.at.clone().addScaledVector(D, -0.14).addScaledVector(S.f.A, 0.12).setY(a.at.y + a.height * 0.42), orb = S.show.orb(palm(), colours, { size: 0.17, seconds: 0.8 }); S.show.word('menace', S.f.beside(a), { colour: colours[1], size: 0.62, seconds: 0.9, up: 0.2 }); v.play('guard'); await wait(0.72);
    S.shots.back(0.14); await wait(0.1); orb.end(); a.play('blast', { fade: 0.03 }); S.sound('beam'); S.show.lines(0.7, 0.05); S.show.overlay.flash(0.25); const mouth = a.at.clone().addScaledVector(D, 0.38).setY(a.at.y + a.height * 0.52); hold(0.05); wait(0.16).then(() => S.shots.side(0.25, 1.05));
    const gone = S.show.beam(mouth, D, colours, { wide: 0.3, seconds: 0.95, onReach: () => { v.play('guard', { fade: 0.03 }); blow(S, v, { colours, word: 'boom', sound: 'hit_big', heavy: 1 }); const from = v.at.clone(); v.play('guard'); tween(0.5, (t) => v.at.copy(from).addScaledVector(D, 0.5 * t)).then(() => { v.coat(LIGHT); }); } });
    await wait(0.72); const end = v.point(0.5); v.group.visible = way === WAYS.horizon; S.sound('explosion'); S.show.blast(end, colours, { size: 0.95 }); S.camera.shake(0.24); S.show.lines(0, 0.4); aura.end(0.3); a.power(0); if (way === WAYS.horizon) { v.coat(null); await way(S, v, colours); } await gone; await wait(0.15);
  },

  /** A rook fires both barrels. */
  async cannon(S, a, v, way, colours) {
    const { D, A } = S.f; await keep(S, a, v, 2.0); S.shots.low(a, 0.22, 0.06); a.play('charge', { fade: 0.15 }); a.power(0.7, colours[1]); S.sound('charge'); const muzzle = (s) => a.at.clone().addScaledVector(D, 0.42).addScaledVector(A, 0.33 * s).setY(a.at.y + a.height * 0.96), orbs = [1, -1].map((s) => S.show.orb(muzzle(s), colours, { size: 0.12, seconds: 0.6 })); const stop = every(() => orbs.forEach((o, i) => o.group.position.copy(muzzle(i ? -1 : 1)))); v.play('guard'); await wait(0.62);
    S.shots.side(0.16); for (const [i, s] of [1, -1].entries()) { orbs[i].end(); S.sound('cannon'); S.show.overlay.flash(0.3); S.camera.shake(0.12); const from = muzzle(s), aim = v.point(0.5), way1 = aim.clone().sub(from).normalize(); a.at.addScaledVector(D, -0.06); S.fx.puff(from, { n: 10, size: 0.2, speed: 2.4 }); S.show.beam(from, way1, colours, { far: from.distanceTo(aim), wide: 0.13, seconds: 0.2 }); await wait(0.07); S.fx.burst(aim, { n: 16, colours }); S.show.blast(aim.clone().addScaledVector(A, 0.2 * s), colours, { size: 0.5, seconds: 0.4 }); v.play('hurt', { fade: 0.02 }); hold(0.05); await wait(0.2); }
    stop(); blow(S, v, { heavy: 1.4, colours, word: 'boom', sound: 'explosion' }); S.show.blast(v.point(0.4), colours, { size: 1.1 }); a.power(0); await way(S, v, colours);
  },

  /** A leap out of the picture and down again like a falling star. */
  async meteor(S, a, v, way, colours) {
    const { D, A } = S.f; v.face(a.at); await a.face(v.at, 0.08); if (a.at.distanceTo(v.at) > 2.4) await rush(S, a, v, 2.1); a.play('charge', { fade: 0.08 }); S.shots.side(0.2); const aura = S.show.aura(a, colours, { high: 3.2 }); aura.grow(1, 0.25); a.power(0.9, colours[1]); S.sound('power'); await wait(0.3); S.sound('dash'); S.show.crack(a.at, colours[1], 1.1); S.fx.gale(a.at); const from = a.at.clone(), top = v.at.clone().addScaledVector(D, -1.5).setY(S.ground + 4.6); a.play('hover', { fade: 0.05 });
    S.camera.shot({ pos: S.f.at(v.at, -0.4, 3.1, 1.6), look: S.f.at(v.at, -1.35, 0, 5.05), lens: 40, seconds: 0.26 }); await tween(0.32, (t) => a.at.lerpVectors(from, top, t), ease.out); v.play('guard'); S.sound('shing'); S.show.word('menace', top.clone().addScaledVector(D, 1.35).add(V(0, 0.8, 0)), { colour: colours[1], size: 0.75, seconds: 0.7 }); await wait(0.42);
    a.play('fly', { fade: 0.04 }); S.sound('blastoff'); S.show.lines(1, 0.05, colours[0]); S.shots.side(0.16, 1.05); await wait(0.08); let next = 0; const aim = v.at.clone().addScaledVector(D, -0.25); await tween(0.17, (t) => { a.at.lerpVectors(top, aim, t); if (t > next) { next += 0.25; S.show.ghost(a, colours[1]); } }, ease.in);
    blow(S, v, { heavy: 2, colours, sound: 'explosion' }); S.show.word('boom', v.point(1.3).addScaledVector(A, 0.5), { colour: '#ff3b2f', size: 1.5, seconds: 0.9 }); S.show.blast(v.point(0.3), colours, { size: 1.5, seconds: 0.7 }); S.camera.shake(0.32); S.fx.rubble(v.at, { n: 22 }); a.at.y = S.ground; a.play('kneel', { fade: 0.03 }); S.show.lines(0, 0.4); aura.end(0.5); a.power(0); await (way === WAYS.horizon ? WAYS.crater : way)(S, v, colours);
  },

  /** A fist into the ground, and the ground comes up on the other side. */
  async quake(S, a, v, way, colours, stone = { colour: '#7d6a60', basic: false }) {
    const { D, A } = S.f; await keep(S, a, v, 2.0); S.shots.low(a, 0.2, 0.06); a.play('roar', { fade: 0.1 }); a.power(0.8, colours[1]); S.sound('power'); await wait(0.42); S.shots.side(0.2, 1.05); S.sound('whoosh'); const spot = a.at.clone(); a.play('Jump_Idle', { fade: 0.05 }); await tween(0.34, (t) => { a.at.y = spot.y + 4 * 1.0 * t * (1 - t); }, ease.linear); a.at.copy(spot); a.play('kneel', { fade: 0.03 }); S.sound('quake'); S.camera.shake(0.25); S.show.overlay.flash(0.3); S.show.crack(spot.clone().setY(S.ground), colours[1]); S.show.wave(spot.clone().setY(S.ground + 0.05), { colour: colours[1], size: 2.4 });
    const rows = [], far = v.at.distanceTo(spot), n = Math.max(2, Math.round(far / 0.42)); for (let i = 1; i < n; i++) { const at = spot.clone().addScaledVector(D, far * i / n); rows.push(crystals(S, at.addScaledVector(A, rand(-0.08, 0.08)), 4, { ...stone, high: 0.35 + 0.5 * i / n, wide: 0.24 })); S.fx.rubble(at, { n: 3, size: 0.06 }); S.sound('hit', { volume: 0.7 }); await wait(0.055); }
    rows.push(crystals(S, v.at, 6, { ...stone, high: 1.25, wide: 0.36 })); blow(S, v, { heavy: 1.5, colours, word: 'boom', sound: 'hit_big' }); S.fx.rubble(v.at); const gone = way(S, v, colours); a.power(0); a.play('stance', { fade: 0.3 }); await wait(0.6); rows.forEach((r) => r.sink()); await gone;
  },
  glacier: (S, a, v, way, colours) => ATTACKS.quake(S, a, v, way, colours, { colour: '#a5ecff', basic: true }),

  /** Three sweeps of a scythe, each a sickle of light that flies on. */
  async reap(S, a, v, way, colours) {
    const { D } = S.f; await keep(S, a, v, 1.7); S.shots.side(0.25, 0.95); a.power(0.8, colours[1]); const aura = S.show.aura(a, colours); aura.grow(0.7, 0.3);
    for (const [i, lean] of [0.7, -0.6, 0.05].entries()) { a.play('Melee_2H_Attack_Spinning', { fade: 0.05, speed: 2.4 }); S.sound('swing', { rate: 1 - i * 0.08 }); await wait(0.17); S.show.arc(a.point(0.55).addScaledVector(D, 0.4), D, { colour: colours[1], size: 0.75 + i * 0.25, lean, seconds: 0.3, fly: a.at.distanceTo(v.at) - 0.2 }); await wait(0.13); blow(S, v, { heavy: i === 2 ? 1.2 : 0, colours, sound: i === 2 ? 'slash_big' : 'slash', word: i === 2 ? 'slash' : null }); await wait(0.05); }
    a.power(0); aura.end(0.3); a.play('proud', { fade: 0.2 }); await way(S, v, colours);
  },

  /** A dragon's breath. */
  async inferno(S, a, v, way, colours) {
    const { D, A } = S.f; await keep(S, a, v, 1.95); S.shots.side(0.25, 0.95); a.play('puff', { once: true, speed: 0.9 }); S.sound('charge', { rate: 1.3 }); a.power(0.7, colours[1]); const mouth = () => a.at.clone().addScaledVector(D, 0.3).setY(a.at.y + a.height * 0.72); for (let i = 0; i < 8; i++) { S.fx.sparkle(mouth(), { n: 3, colours, speed: 0.8, up: 0.4, gravity: -1 }); await wait(0.055); }
    S.sound('beam'); S.show.lines(0.6, 0.1, colours[0]); S.show.word('rumble', v.point(1.5).addScaledVector(A, 0.3), { colour: colours[1], size: 0.8 }); const to = v.point(0.45), from = mouth(), d = to.clone().sub(from); v.play('guard'); let hit = false;
    S.show.flame(from, d.clone().normalize(), colours, { far: d.length() + 0.9, wide: 0.62, seconds: 1.0 }); await tween(0.8, (t) => { if (Math.random() < 0.6) S.fx.sparkle(from.clone().addScaledVector(d, Math.random()), { n: 1, colours: [colours[0], colours[1]], speed: 1.4, up: 1.5, gravity: -2, size: 0.06, life: 0.5 }); S.camera.shake(0.05); if (!hit && t > 0.3) { hit = true; blow(S, v, { heavy: 1, colours, sound: 'fire' }); } }, ease.linear);
    S.show.lines(0, 0.3); a.power(0); a.idle(); await way(S, v, colours);
  },

  /** A hail of small stars of power, and one big one. */
  async volley(S, a, v, way, colours) {
    const { D, A } = S.f; await keep(S, a, v, 2.1); S.shots.side(0.25); S.show.lines(0.4, 0.2); a.power(0.6, colours[1]); const shoot = async (size, late) => { const from = a.at.clone().addScaledVector(D, 0.3).addScaledVector(A, rand(-0.25, 0.25)).setY(a.at.y + a.height * rand(0.45, 0.85)), to = v.point(rand(0.35, 0.75)), orb = S.show.orb(from, colours, { size, seconds: 0.06 }); S.sound('shot', { rate: rand(0.9, 1.15) }); await tween(late, (t) => orb.group.position.lerpVectors(from, to, t), ease.linear); orb.end(); return to; };
    for (let i = 0; i < 5; i++) { a.play(i % 2 ? 'cross' : 'jab', { fade: 0.02 }); shoot(0.09, 0.17).then((at) => { S.fx.hit(at, colours); S.sound('hit', { volume: 0.6 }); v.play('hurt', { fade: 0.02 }); }); await wait(0.1); }
    a.play('salute', { fade: 0.05 }); S.sound('charge', { rate: 1.5 }); const big = S.show.orb(a.point(1.35), colours, { size: 0.32, seconds: 0.35 }); await wait(0.42); a.play('blast', { fade: 0.03 }); const from = big.group.position.clone(), to = v.point(0.45); S.sound('dash'); await tween(0.16, (t) => big.group.position.lerpVectors(from, to, t), ease.in); big.end(); S.show.blast(to, colours, { size: 1.0 }); blow(S, v, { heavy: 1.3, colours, word: 'boom', sound: 'explosion' }); S.show.lines(0, 0.3); a.power(0); await way(S, v, colours);
  },
};

/** Stays at a distance: comes closer when far away, jumps back when too close for a shot. */
async function keep(S, a, v, gap) {
  const far = a.at.distanceTo(v.at); v.face(a.at, 0.1); if (far > gap + 0.5) return rush(S, a, v, gap); if (far > gap - 0.3) return a.face(v.at, 0.08);
  await a.face(v.at, 0.06); return back(S, a, v.at.clone().addScaledVector(S.f.D, -gap));
}

// ---- jokes: the kind you find in the same stories ------------------------------------------------------------------------------

const JOKES = {
  /** Bored, one single tap - and the other one is a dot on the horizon. */
  async onepunch(S, a, v, colours) {
    await rush(S, a, v, 0.75, 'Walking_A'); S.shots.side(0.3, 0.85); v.play('Cheering'); S.sound('laugh'); a.play('proud'); await wait(0.9); a.play('jab', { once: true, fade: 0.05, speed: 0.6 }); await wait(0.16); hold(0.25); blow(S, v, { heavy: 2, colours, word: 'boom', sound: 'explosion' }); S.show.wave(v.point(0.5), { facing: S.f.D, size: 5, seconds: 0.5 }); S.show.wave(v.point(0.5), { facing: S.f.D, size: 3, seconds: 0.35 }); a.play('proud', { fade: 0.4 }); await WAYS.horizon(S, v, colours);
  },
  /** The attacker has already won and walks past; the other one only finds out a moment later. */
  async already(S, a, v, colours) {
    const { D } = S.f; await rush(S, a, v, 1.5); S.shots.side(0.3, 0.9); a.play('lunge'); S.sound('shing'); await wait(0.25); S.sound('dash'); await a.dash(v.at.clone().addScaledVector(D, 1.0), { seconds: 0.1, trail: () => S.show.ghost(a, colours[1]) }); a.play('proud', { fade: 0.2 }); v.play('no', { fade: 0.1 }); await wait(0.35); v.play('Cheering', { fade: 0.1 }); S.sound('laugh'); await wait(0.85); S.sound('clang'); v.mixer.timeScale = 0; v.squash(0.2, 0.9); await wait(0.3); v.mixer.timeScale = 1; S.show.cuts(v.point(0.5), 6, '#ffffff', 0.045); await wait(0.25); blow(S, v, { heavy: 1.5, colours, word: 'slash', sound: 'slash_big' }); await WAYS.horizon(S, v, colours);
  },
  /** One look is enough. */
  async stare(S, a, v, colours) {
    const { D } = S.f; await rush(S, a, v, 1.5); S.shots.face(a, 0.2); const aura = S.show.aura(a, ['#ffd9e0', '#ff2d4a', '#5a0a1e'], { high: 3.6, wide: 2.6 }); aura.grow(1, 0.5); a.power(1, '#ff2d4a'); a.play('proud'); S.sound('power', { rate: 0.7 }); S.show.word('menace', S.f.beside(a, 0.75), { colour: '#ff2d4a', size: 0.5, seconds: 1.0 }); await wait(0.85); S.shots.side(0.2); v.play('shiver', { fade: 0.05 }); await wait(0.5); v.play('panic', { fade: 0.05 }); S.sound('run'); v.turn(yawTo(V(), D), 0.08); v.disc.visible = false; const from = v.at.clone(); let next = 0;
    await tween(0.95, (t) => { v.at.copy(from).addScaledVector(D, 8.5 * t); v.at.y = from.y + 0.12 * Math.abs(Math.sin(t * 26)); if (t > next) { next += 0.07; S.fx.puff(v.at, { n: 3, size: 0.16, speed: 0.7 }); } if (t > 0.92) v.group.scale.setScalar((1 - t) / 0.08 + 0.01); }, ease.in); v.group.visible = false; S.sound('twinkle'); aura.end(0.3); a.power(0);
  },
};

// ---- before the fight -------------------------------------------------------------------------------------------------------------

/** The big entrance: the world falls away, a face crosses the picture, and power breaks loose. */
async function awaken(S, a, v, colours) {
  v.face(a.at, 0.12); a.face(v.at, 0.12); const end = S.show.void(v.at.clone().lerp(a.at, 0.4), colours); S.hideWorld(true); S.shots.low(a, 0.16); a.play('charge', { fade: 0.1 }); S.sound('charge'); const aura = S.show.aura(a, colours, { wide: 2.1, high: 2.9 }); aura.grow(0.45, 0.5); S.show.word('menace', S.f.beside(a), { colour: colours[1], size: 0.66, seconds: 1.0, up: 0.25 });
  const stop = every((dt) => { if (Math.random() < dt * 40) S.fx.rise(a.at, { n: 2, colours, spread: 0.9 }); if (Math.random() < dt * 8) S.fx.rubble(a.at, { n: 1, speed: 1.2, up: 2.4, gravity: 1.5, size: 0.05, life: 1 }); S.camera.shake(0.025); }); a.power(0.5, colours[1]); await wait(0.55); S.ui?.cutin(a, colours); S.sound('cutin'); await wait(0.85);
  S.shots.face(a, 0.05); a.play('roar', { fade: 0.04 }); a.power(1, colours[1]); S.sound('power'); S.show.overlay.flash(0.5); S.show.overlay.impact(0.9); S.show.wave(a.at.clone().setY(S.ground + 0.05), { colour: colours[0], size: 5, seconds: 0.6 }); S.show.wave(a.point(0.5), { facing: S.f.D, colour: colours[1], size: 3.4, seconds: 0.5 }); S.fx.gale(a.at, { n: 26, speed: 7 }); S.fx.burst(a.point(0.5), { n: 30, colours }); S.camera.shake(0.2); aura.grow(1.05, 0.15); await wait(0.6); stop(); aura.end(0.5); a.power(0); return end;
}

/** Blade against blade, twice, before anybody gives way. */
async function clash(S, a, v) {
  const { D, A } = S.f; await rush(S, a, v, 0.8, 'lunge'); S.shots.side(0.2, 0.85); for (let i = 0; i < 2; i++) { a.play(a.large ? 'cross' : pick(['Melee_1H_Attack_Slice_Diagonal', 'Melee_1H_Attack_Chop']), { once: true, fade: 0.04, speed: 2.6 }); v.play('guard', { fade: 0.04 }); await wait(0.17); S.sound('clang'); S.fx.burst(v.point(0.6).addScaledVector(D, -0.38), { n: 14, colours: ['#ffffff', '#ffe9a0', '#ffb43b'] }); S.camera.punch(3); S.camera.shake(0.06); hold(0.05); if (!i) S.show.word('clang', v.point(1.15).addScaledVector(A, 0.4), { colour: '#8fe6ff', size: 0.7, seconds: 0.5 }); await wait(0.14); }
  await back(S, a, v.at.clone().addScaledVector(D, -1.9));
}

const CLOSE = new Set(['cut', 'flurry', 'reap', 'meteor']);

/** Plays a capture. Afterwards the victim is out of sight and the attacker stands on `to`. grand: with the big entrance. */
export async function battle(S, a, v, to, { grand = false, joke = !grand && Math.random() < 0.12 ? pick(Object.keys(JOKES)) : null, attack, way } = {}) {
  S.ground = to.y; a.busy = v.busy = true; v.mood = a.mood = null; frame(S, a, v); a.sign.visible = v.sign.visible = false; const [own, power, ways] = a.village.fights[a.piece], colours = ki(a, power); a.disc.visible = false; v.play('stance'); let end = null;
  a.look(v.at); v.face(a.at, 0.1); if (joke) { S.shots.side(0.4); await JOKES[joke](S, a, v, colours); } else {
    attack ??= own; if (grand) end = await awaken(S, a, v, colours); else { S.shots.side(0.4); await wait(0.15); if (CLOSE.has(attack) && Math.random() < 0.35) await clash(S, a, v); }
    await ATTACKS[attack](S, a, v, WAYS[way ?? pick(ways)], colours);
  }
  a.power(0); a.body.rotation.set(0, 0, 0); S.show.lines(0, 0.15); if (end) { end(); S.hideWorld(false); } // and back to the board
  if (a.at.distanceTo(to) > 0.05) { if (a.piece === 'knight') await a.leap(to, { height: 0.5, seconds: 0.3 }); else await blink(S, a, to); S.sound('land'); S.fx.gale(to, { n: 8, size: 0.08, speed: 2 }); }
  a.at.copy(to); a.disc.visible = true; a.sign.visible = a.constructor.symbols; a.play('proud', { fade: 0.12 }); await a.turn(a.home); await wait(grand ? 0.35 : 0.1); a.busy = false; a.idle();
}

export const JOKE_NAMES = Object.keys(JOKES), WAY_NAMES = Object.keys(WAYS), ATTACK_NAMES = Object.keys(ATTACKS), KI_NAMES = Object.keys(KI);
