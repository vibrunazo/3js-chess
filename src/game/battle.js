// The battles. A capture is an approach, an attack and a way for the victim to go, all of them silly and nobody hurt:
// whoever is taken turns up a moment later on the bench beside the board.
//
// Everything here gets a stage: { board, fx, sound(name), camera, scene }.
import * as THREE from 'three';
import { yawTo } from './actor.js';
import { prop } from './assets.js';
import { ease, every, pick, rand, tween, wait } from './clock.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SOOT = new THREE.MeshStandardMaterial({ color: '#2a2526', roughness: 1 });
const ICE = new THREE.MeshStandardMaterial({ color: '#a9e4ff', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
const SNOW = new THREE.MeshStandardMaterial({ color: '#f6fbff', roughness: 1 });
const GHOST = new THREE.MeshStandardMaterial({ color: '#c9b8ff', transparent: true, opacity: 0.6 });

const PROJECTILES = {
  rock: { prop: 'rock', arc: 1.3, scale: 1, hit: 'thud', puff: ['#b8a894', '#8a8078'], clip: 'Throw', at: 0.45 },
  bone: { prop: 'bone', arc: 1.0, scale: 1, hit: 'bonk', puff: ['#fff', '#e8e0d0'], clip: 'Throw', at: 0.45 },
  snowball: { prop: 'snowball', arc: 0.9, scale: 0.8, hit: 'snow', puff: ['#ffffff', '#dff2ff'], clip: 'Throw', at: 0.45 },
  fireball: { prop: 'fireball', arc: 0.5, scale: 0.9, hit: 'boom', puff: ['#ff7a1f', '#ffd94d', '#5a4a48'], clip: 'Ranged_Magic_Shoot', at: 0.4, trail: ['#ff7a1f', '#ffd94d'] },
};
const SPELLS = {
  holy: { clip: 'Ranged_Magic_Raise', colours: ['#fff6c8', '#ffe95a', '#ffffff'], sound: 'magic' },
  spell: { clip: 'Ranged_Magic_Spellcasting', colours: ['#b48bff', '#7dffb0', '#ffffff'], sound: 'magic' },
  freeze: { clip: 'Ranged_Magic_Shoot', colours: ['#bfefff', '#ffffff', '#7cc8ff'], sound: 'ice' },
};

// ---- how a victim goes ---------------------------------------------------------------------------------------------
// Each gets (stage, victim, dir): dir is the way the blow went. When it ends the victim is out of sight.

const WAYS = {
  async fall(S, v) {
    S.sound('bodyfall'); await v.play(pick(['Death_A', 'Death_B']), { once: true, speed: 1.4 });
    await vanish(S, v);
  },

  async launch(S, v, dir) {
    S.sound('whistle_up'); S.sound('wahh'); v.play('panic'); v.disc.visible = false;
    const from = v.at.clone(), spin = rand(9, 14); S.camera.lift(from, 2.1, 0.6);
    await tween(1.05, (t) => { v.at.set(from.x + dir.x * 2.5 * t, from.y + 3.3 * t, from.z + dir.z * 2.5 * t); v.body.rotation.x = -spin * t; v.group.scale.setScalar(1 - 0.88 * t); }, ease.out);
    S.sound('twinkle'); S.fx.sparkle(v.at, { n: 12, size: 0.13, speed: 1.2, up: 0, gravity: 0 }); v.group.visible = false; await wait(0.4); S.camera.settle();
  },

  async spin(S, v, dir) {
    S.sound('whoosh'); v.play('dizzy'); const from = v.at.clone(), side = V(-dir.z, 0, dir.x);
    await tween(1.25, (t) => { v.at.copy(from).addScaledVector(side, 0.32 * Math.sin(t * 13)).addScaledVector(dir, 0.35 * t); v.group.rotation.y += 0.42 * (1.15 - t); }, ease.linear);
    S.sound('bodyfall'); await v.play('Death_A', { once: true, speed: 1.6 }); await vanish(S, v);
  },

  async pancake(S, v) {
    S.sound('splat'); v.play('dizzy', { fade: 0.02 });
    await tween(0.1, (t) => v.body.scale.set(1 + 0.75 * t, 1 - 0.93 * t, 1 + 0.75 * t), ease.out);
    await tween(0.75, (t) => { const w = Math.sin(t * 22) * (1 - t); v.body.scale.set(1.75 + 0.22 * w, 0.07 + 0.03 * Math.abs(w), 1.75 - 0.22 * w); }, ease.linear);
    S.sound('pop'); const from = v.at.clone(); v.disc.visible = false; S.camera.lift(from, 1.3, 0.8); // and off it flutters like a leaf
    await tween(1.1, (t) => { v.at.set(from.x + Math.sin(t * 9) * 0.5, from.y + 2.6 * t, from.z); v.body.rotation.z = Math.sin(t * 9) * 0.6; v.group.scale.setScalar(1 - 0.6 * t); }, ease.linear);
    v.group.visible = false; S.camera.settle();
  },

  async chicken(S, v, dir) {
    S.sound('poof'); S.fx.puff(v.point(0.4), { n: 22, size: 0.24, colours: ['#ffffff', '#fff3c0'] }); v.group.visible = false;
    const c = prop('chicken', 0.85); c.position.copy(v.at); c.rotation.y = yawTo(V(), V(-dir.x, 0, -dir.z)); S.scene.add(c);
    await wait(0.55); S.sound('chicken'); await tween(0.25, (t) => { c.position.y = v.at.y + 0.5 * Math.sin(Math.PI * t); });
    const from = c.position.clone(), away = V(from.x >= 0 ? 1 : -1, 0, 0), out = away.clone().multiplyScalar(6.2 - Math.abs(from.x)); c.rotation.y = yawTo(V(), away);
    await tween(1.1, (t) => { c.position.copy(from).addScaledVector(out, t); c.position.y = from.y + 0.22 * Math.abs(Math.sin(t * 24)) - 0.1 * t; c.rotation.z = 0.22 * Math.sin(t * 24); }, ease.linear);
    S.fx.puff(c.position, { n: 6, colours: ['#fff'] }); c.removeFromParent();
  },

  async burnt(S, v) {
    v.coat(SOOT); v.play('dizzy'); S.fx.puff(v.point(0.6), { n: 16, colours: ['#4a4345', '#6a6062', '#ff8a3d'], up: 1.2 });
    const stop = every((dt) => { if (Math.random() < dt * 14) S.fx.puff(v.point(1), { n: 1, colours: ['#5a5254', '#8a8082'], size: 0.12, up: 1.3, speed: 0.2, life: 1 }); });
    await wait(1.0); stop(); S.sound('poof'); // and falls to a small heap of ash
    await tween(0.3, (t) => v.body.scale.set(1 + 0.3 * t, 1 - 0.95 * t, 1 + 0.3 * t), ease.in);
    S.fx.puff(v.point(0.1), { n: 18, colours: ['#4a4345', '#2a2526'], size: 0.13 }); v.group.visible = false; await wait(0.25);
  },

  async frozen(S, v) {
    v.coat(ICE); v.mixer.timeScale = 0; S.sound('ice');
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.8, v.height * 1.02, 0.8), ICE.clone()); block.material.opacity = 0.45; block.position.copy(v.point(0.5)); S.scene.add(block);
    await tween(0.25, (t) => block.scale.setScalar(t), ease.back);
    await tween(0.7, (t) => { const j = 0.02 * Math.sin(t * 70) * t; block.position.x = v.at.x + j; }, ease.linear);
    S.sound('shatter'); S.fx.puff(v.point(0.5), { n: 34, colours: ['#dff6ff', '#9fdcff', '#ffffff'], size: 0.12, speed: 3.6, gravity: 6, grow: false, life: 0.9 });
    block.removeFromParent(); block.geometry.dispose(); v.group.visible = false; await wait(0.4);
  },

  async snowed(S, v) {
    S.sound('snow'); v.coat(SNOW); v.mixer.timeScale = 0; S.fx.puff(v.point(0.5), { n: 20, colours: ['#fff', '#e4f4ff'], size: 0.2 });
    await tween(0.35, (t) => v.body.scale.set(1 + 0.35 * t, 1 - 0.12 * t, 1 + 0.35 * t), ease.back); await wait(0.45);
    await tween(0.5, (t) => v.body.scale.set(1.35 + 0.5 * t, 0.88 * (1 - t) + 0.02, 1.35 + 0.5 * t), ease.in); // it melts
    v.group.visible = false;
  },

  async slide(S, v, dir) {
    S.sound('whoosh'); v.play('Lie_Idle', { fade: 0.08 }); const from = v.at.clone(), far = 7.4;
    const way = Math.abs(dir.x) > 0.3 ? V(Math.sign(dir.x), 0, dir.z * 0.6) : V(from.x >= 0 ? 0.8 : -0.8, 0, dir.z);
    await tween(1.15, (t) => { v.at.copy(from).addScaledVector(way, far * t); v.group.rotation.y += 0.3; if (t > 0.72) v.at.y = from.y - 7 * (t - 0.72) ** 1.4; }, ease.linear);
    S.sound('twinkle'); v.group.visible = false;
  },

  async runaway(S, v, dir) {
    S.sound('wahh'); v.play('panic'); await tween(0.4, (t) => { v.at.y += 0.02 * Math.cos(Math.PI * t); });
    const from = v.at.clone(), out = V(from.x >= 0 ? 7.6 - from.x : -7.6 - from.x, 0, dir.z * 0.8); v.turn(yawTo(V(), out), 0.1); v.disc.visible = false;
    await tween(1.35, (t) => { v.at.copy(from).addScaledVector(out, t); v.at.y = from.y + 0.12 * Math.abs(Math.sin(t * 22)); if (t > 0.94) v.group.scale.setScalar((1 - t) / 0.06 + 0.01); }, ease.linear);
    S.fx.puff(v.at); v.group.visible = false;
  },

  async tomb(S, v) {
    S.sound('gong'); v.play('dizzy'); const from = v.at.y; // hammered into the ground like a nail
    for (let i = 1; i <= 3; i++) { await tween(0.1, (t) => { v.at.y = from - v.height * 0.36 * (i - 1 + t); }, ease.out); S.fx.dust(v.at.clone().setY(from)); if (i < 3) { S.sound('bonk'); await wait(0.16); } }
    v.group.visible = false; const t = prop('tomb', 0.8); t.position.set(v.at.x, from, v.at.z); S.scene.add(t);
    S.sound('pop'); await tween(0.3, (k) => t.scale.setScalar(0.8 * Math.max(0.01, k)), ease.back); await wait(0.5); await tween(0.2, (k) => t.scale.setScalar(0.8 * (1.001 - k)));
    S.fx.puff(t.position); t.removeFromParent();
  },

  async balloon(S, v) {
    S.sound('magic'); v.coat(GHOST); v.play('dangle'); v.disc.visible = false; const from = v.at.clone();
    await tween(0.5, (t) => v.body.scale.set(1 + 0.45 * t, 1, 1 + 0.45 * t), ease.back);
    S.sound('whistle_up'); S.camera.lift(from, 2.0, 1.0); await tween(1.4, (t) => { v.at.set(from.x + 0.3 * Math.sin(t * 8), from.y + 3.0 * t, from.z); v.body.rotation.z = 0.25 * Math.sin(t * 8); }, ease.in);
    S.sound('pop'); S.fx.sparkle(v.point(0.5), { colours: ['#c9b8ff', '#fff'] }); v.group.visible = false; await wait(0.2); S.camera.settle();
  },
};

async function vanish(S, v) {
  await wait(0.18); S.sound('poof'); S.fx.puff(v.point(0.25), { n: 16 }); v.group.visible = false; await wait(0.12);
}

// ---- attacks -------------------------------------------------------------------------------------------------------
// Each ends with the blow landing, and returns while the attacker is still in the middle of its move.

async function strike(S, a, v, clip, dir) {
  await stepUp(S, a, v, 0.82); const length = a.length(clip), hit = length * (a.large ? 0.42 : 0.46);
  a.play(clip, { once: true }); await wait(hit * 0.6); S.sound('swing'); await wait(hit * 0.4);
  blow(S, v, pick(['slash', 'bonk'])); a.after = length - hit;
}

async function slam(S, a, v) {
  await stepUp(S, a, v, 0.95); const clip = 'Melee_2H_Slam', length = a.length(clip); a.play(clip, { once: true });
  await wait(length * 0.45); S.sound('thud'); S.camera.shake(0.16); S.fx.puff(v.point(0.05), { n: 20, colours: ['#e8dcc0', '#c9b896'], speed: 3, up: 0.2 }); blow(S, v, 'bonk'); a.after = length * 0.5;
}

async function joust(S, a, v, dir) {
  const back = a.at.clone().addScaledVector(dir, -0.1); a.face(v.at); a.play('ride', { speed: 1.5 }); S.sound('hoof');
  await tween(0.35, (t) => a.at.lerpVectors(back, back.clone().addScaledVector(dir, -0.35), t)); const from = a.at.clone(), to = v.at.clone().addScaledVector(dir, -0.5), n = Math.max(1, Math.round(from.distanceTo(to) / 1.1));
  let hops = 0; await tween(0.22 * n + 0.2, (t) => { a.at.lerpVectors(from, to, t); a.at.y = from.y + 0.45 * Math.abs(Math.sin(Math.PI * n * t)); if (t * n > hops) { hops++; S.sound('hoof'); S.fx.dust(a.at.clone().setY(from.y)); } }, ease.linear);
  a.at.y = from.y; S.camera.shake(0.1); blow(S, v, 'bonk'); a.after = 0;
}

async function shoot(S, a, v, kind) {
  const P = PROJECTILES[kind]; await near(S, a, v); a.play(P.clip, { once: true }); const length = a.length(P.clip); await wait(length * P.at);
  const ball = prop(P.prop, P.scale), from = a.point(0.7).lerp(v.point(0.7), 0.2), to = v.point(0.65); S.scene.add(ball); S.sound(kind === 'fireball' ? 'fire' : 'throw');
  await tween(0.24 + 0.09 * from.distanceTo(to), (t) => { ball.position.lerpVectors(from, to, t); ball.position.y += P.arc * 4 * t * (1 - t) * 0.5; ball.rotation.set(t * 11, t * 7, 0); if (P.trail) S.fx.sparkle(ball.position, { n: 2, colours: P.trail, speed: 0.4, up: 0, size: 0.08, life: 0.35 }); }, ease.linear);
  ball.removeFromParent(); S.fx.puff(to, { n: 14, colours: P.puff, size: 0.12, speed: 2.4 }); blow(S, v, P.hit); a.after = length * 0.3;
}

async function cast(S, a, v, kind) {
  const P = SPELLS[kind]; await near(S, a, v); a.play(P.clip, { once: true }); S.sound(P.sound); const length = a.length(P.clip);
  await tween(Math.min(1.0, length * 0.6), (t) => { const at = a.point(1.05 + 0.1 * Math.sin(t * 9)); if (Math.random() < 0.7) S.fx.sparkle(at, { n: 2, colours: P.colours, speed: 0.8, size: 0.07, gravity: -1 }); }, ease.linear);
  const from = a.point(0.9), to = v.point(0.6); await tween(0.22, (t) => S.fx.sparkle(from.clone().lerp(to, t), { n: 5, colours: P.colours, speed: 0.6, size: 0.09, life: 0.4 }), ease.linear);
  S.fx.sparkle(to, { n: 30, colours: P.colours, size: 0.09 }); a.after = 0.3;
}

async function breathe(S, a, v) {
  await near(S, a, v, 1.9); a.play('puff', { once: true }); S.sound('puff'); await wait(0.42); S.sound('fire');
  const from = a.point(0.72), to = v.point(0.5); from.lerp(to, 0.22);
  v.play('panic'); await tween(0.6, () => { for (let i = 0; i < 3; i++) { const dir = to.clone().sub(from).multiplyScalar(2.6); S.fx.puffs.add({ p: from.clone(), v: dir.add(V(rand(-0.6, 0.6), rand(-0.3, 0.7), rand(-0.6, 0.6))), age: 0, life: rand(0.35, 0.55), size: rand(0.08, 0.2), gravity: -1, drag: 1, grow: true, colour: new THREE.Color(pick(['#ff5a1f', '#ff9a2e', '#ffd94d'])), spin: V(4, 4, 4) }); } }, ease.linear);
  a.after = 0.1;
}

async function gust(S, a, v, dir) {
  await near(S, a, v, 1.7); a.play('Melee_1H_Attack_Slice_Horizontal', { once: true }); await wait(0.35); S.sound('whoosh');
  const from = a.point(0.6); await tween(0.35, () => S.fx.puffs.add({ p: from.clone().add(V(rand(-0.3, 0.3), rand(-0.3, 0.4), rand(-0.3, 0.3))), v: dir.clone().multiplyScalar(6), age: 0, life: 0.45, size: 0.09, gravity: 0, drag: 1.2, grow: true, colour: new THREE.Color('#ffffff'), spin: V() }), ease.linear);
  blow(S, v, 'whoosh'); a.after = 0.3;
}

async function boo(S, a, v) {
  await stepUp(S, a, v, 0.95); await wait(0.15); a.play('Skeletons_Taunt', { once: true }); a.squash(0.35, 1.35); S.sound('laugh'); S.fx.sparkle(a.point(1), { n: 16, colours: ['#7dffb0', '#b48bff'] }); await wait(0.45);
  v.squash(0.3, 1.3); a.after = 0.4;
}

// ---- jokes ---------------------------------------------------------------------------------------------------------

const JOKES = {
  /** An anvil drops on the victim's head before the attacker gets there. */
  async anvil(S, a, v) {
    a.face(v.at); v.face(a.at); a.act('Waving'); await wait(0.45); S.sound('whistle_down');
    const w = prop('anvil', 0.95), to = v.point(0.9), shadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0 }));
    shadow.position.copy(v.at); shadow.position.y += 0.06; S.scene.add(w, shadow); v.play('Idle_B');
    await tween(0.95, (t) => { w.position.set(to.x, to.y + 6.5 * (1 - t * t), to.z); shadow.material.opacity = 0.35 * t; }, ease.linear);
    S.sound('gong'); S.camera.shake(0.22); S.fx.hit(to); shadow.removeFromParent(); const down = tween(0.1, (t) => { w.position.y = to.y - (v.height * 0.85) * t; }, ease.out);
    const gone = WAYS.pancake(S, v); await down; await wait(0.7); await tween(0.2, (t) => w.scale.setScalar(0.95 * (1.001 - t))); S.fx.puff(w.position); w.removeFromParent(); a.act('laugh'); S.sound('laugh'); await gone;
  },

  /** The victim slips on a banana and is gone before the fight starts. */
  async banana(S, a, v, dir) {
    v.face(a.at); a.face(v.at); const b = prop('banana', 0.8), from = a.point(0.7), to = v.at.clone().addScaledVector(dir, -0.45); S.scene.add(b); a.play('Throw', { once: true }); await wait(0.4); S.sound('throw');
    await tween(0.45, (t) => { b.position.lerpVectors(from, to, t); b.position.y += 1.6 * t * (1 - t); b.rotation.y = t * 9; }, ease.linear); S.sound('pop'); await wait(0.25);
    v.play('Walking_A'); const start = v.at.clone(); await tween(0.4, (t) => v.at.lerpVectors(start, to, t)); S.sound('boing'); b.removeFromParent(); await WAYS.launch(S, v, dir);
  },

  /** It turns out both of them are scared; one of them more. */
  async scare(S, a, v, dir) {
    await stepUp(S, a, v, 0.95); a.act('ready'); v.play('shiver'); await wait(0.6); a.squash(0.3, 1.4); S.sound('laugh'); await wait(0.25); await WAYS.runaway(S, v, dir);
  },

  /** A jump right onto the victim's head. */
  async stomp(S, a, v) {
    v.face(a.at); await a.face(v.at); S.sound('boing'); const from = a.at.clone(), top = v.point(0.8); a.play('Jump_Idle'); await a.squash(0.14, 0.7);
    await tween(0.6, (t) => { a.at.lerpVectors(from, top, t); a.at.y += 4 * 1.5 * t * (1 - t); }, ease.linear); S.camera.shake(0.12);
    const gone = WAYS.pancake(S, v), floor = v.at.clone(), high = a.at.y; tween(0.1, (t) => { a.at.y = high + (floor.y - high) * t; }).then(() => a.act('laugh')); await gone;
  },
};

async function stepUp(S, a, v, gap) {
  const dir = v.at.clone().sub(a.at).setY(0), far = dir.length(); dir.normalize(); v.face(a.at);
  const to = v.at.clone().addScaledVector(dir, -gap); if (far > gap + 0.05) await a.walk(to, { speed: 3.4, step: S.step }); else await a.face(v.at);
}

/** Comes close enough for a shot, but not closer than needed. */
async function near(S, a, v, reach = 2.3) {
  const far = a.at.distanceTo(v.at); if (far > reach) await stepUp(S, a, v, reach); else { v.face(a.at); await a.face(v.at); }
}

function blow(S, v, sound) { S.sound(sound); S.fx.hit(v.point(0.6)); v.play('Hit_A', { once: true, fade: 0.05 }); }

const ATTACKS = { slam, joust, holy: cast, spell: cast, freeze: cast, rock: shoot, bone: shoot, snowball: shoot, fireball: shoot, fire: breathe, gust, boo };

/** Plays a capture. Afterwards the victim is out of sight and the attacker stands on `to`. */
export async function battle(S, a, v, to, joke = Math.random() < 0.22 ? pick(Object.keys(JOKES)) : null) {
  const dir = v.at.clone().sub(a.at).setY(0).normalize();
  a.busy = v.busy = true; v.mood = null; a.mood = null; v.play(pick(['Idle_B', 'Hit_B', 'Idle_A']));
  if (joke) await JOKES[joke](S, a, v, dir);
  else {
    const [attack, ways] = a.village.fights[a.piece], way = WAYS[pick(ways)];
    if (ATTACKS[attack]) await ATTACKS[attack](S, a, v, attack === 'joust' || attack === 'gust' ? dir : attack); else await strike(S, a, v, attack, dir);
    const gone = way(S, v, dir); if (a.after) await wait(a.after); a.idle(); await gone;
  }
  if (a.at.distanceTo(to) > 0.05) { if (a.piece === 'knight') { S.sound('boing'); await a.leap(to, { height: 0.35, seconds: 0.35 }); } else await a.walk(to, { step: S.step }); }
  a.at.copy(to); await a.turn(a.home); a.busy = false; a.idle();
}

export const JOKE_NAMES = Object.keys(JOKES), WAY_NAMES = Object.keys(WAYS), ATTACK_NAMES = Object.keys(ATTACKS);
