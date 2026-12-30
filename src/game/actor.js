// One chess piece: a fighter that stands on a square, dashes, strikes and is beaten.
import * as THREE from 'three';
import { character, headTop, prop, TEAM_COLOURS } from './assets.js';
import { SEAT, Steed } from './heroes/steed.js';
import { POWER, toon } from './toon.js';
import { village } from './villages.js';
import { ease, pick, rand, tween, wait } from './clock.js';

const SIZE = 0.52; // a KayKit character is about 2.3 m tall, a square is 1
const LARGE = { Idle_B: 'Idle_A', Skeletons_Idle: 'Idle_A', Skeletons_Walking: 'Walking_A', Walking_B: 'Walking_A', Walking_C: 'Walking_A', Running_B: 'Running_A', Cheering: 'Flexing', Skeletons_Taunt: 'Flexing', Hit_B: 'Hit_A', Death_B: 'Death_A', Melee_Unarmed_Attack_Kick: 'Melee_Unarmed_Kick' };
const base = new THREE.CylinderGeometry(0.36, 0.41, 0.06, 24), glint = new THREE.RingGeometry(0.31, 0.37, 24).rotateX(-Math.PI / 2);
const stones = Object.fromEntries(Object.entries(TEAM_COLOURS).map(([k, c]) => [k, [new THREE.MeshLambertMaterial({ color: new THREE.Color(c).multiplyScalar(0.35) }), new THREE.MeshBasicMaterial({ color: c })]]));
const SYMBOLS = { pawn: '♟', knight: '♞', bishop: '♝', rook: '♜', queen: '♛', king: '♚' };
const symbols = new Map();

export const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

function symbol(piece, side) {
  const key = piece + side;
  if (!symbols.has(key)) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    g.beginPath(); g.moveTo(48, 2); g.lineTo(94, 48); g.lineTo(48, 94); g.lineTo(2, 48); g.closePath(); g.fillStyle = TEAM_COLOURS[side]; g.fill(); g.lineWidth = 7; g.strokeStyle = '#130f1c'; g.stroke();
    g.fillStyle = '#fff'; g.font = '54px "Segoe UI Symbol","Apple Symbols","Noto Sans Symbols2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SYMBOLS[piece] + '\uFE0E', 48, 51);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    symbols.set(key, new THREE.SpriteMaterial({ map, depthTest: false }));
  }
  return symbols.get(key);
}

export class Actor {
  static symbols = false;

  static async make(villageId, piece, side) { return new Actor(villageId, piece, side, await character(villageId, piece, side)); }

  constructor(villageId, piece, side, { model, clips, large, body, line, shine }) {
    Object.assign(this, { village: village(villageId), piece, side, model, clips, large }); this.skins = [body]; this.lines = [line]; this.lights = shine ? [shine] : [];
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.body.add(model);
    model.scale.setScalar(SIZE * (large ? 0.62 : piece === 'pawn' ? 0.8 : 0.92));
    this.height = large ? 1.3 : piece === 'pawn' ? 1.0 : 1.3;
    if (piece === 'knight') this.#mount(villageId, side);
    this.disc = new THREE.Group(); this.disc.add(new THREE.Mesh(base, stones[side][0]), new THREE.Mesh(glint, stones[side][1])); this.disc.children[0].position.y = 0.03; this.disc.children[1].position.y = 0.064; this.disc.children[0].receiveShadow = true; this.group.add(this.disc); this.body.position.y = this.floor = 0.05;
    this.sign = new THREE.Sprite(symbol(piece, side)); this.sign.scale.setScalar(0.42); this.sign.position.y = this.height + 0.34; this.sign.visible = Actor.symbols; this.sign.renderOrder = 5; this.group.add(this.sign);
    this.home = side === 'w' ? Math.PI : 0; this.group.rotation.y = this.home;
    this.mixer = new THREE.AnimationMixer(model);
    this.fidgetIn = rand(4, 26); this.busy = false; this.mood = null;
    this.idle(0);
  }

  /** A knight sits on its horse: the horse moves by itself, the rider's legs stay in the saddle. */
  #mount(villageId, side) {
    const size = SIZE * 0.84, rider = 0.86; this.steed = new Steed(villageId, side); this.steed.group.scale.setScalar(size); this.body.add(this.steed.group); this.model.scale.setScalar(size * rider); this.height = 1.32;
    this.skins.push(this.steed.body); this.lines.push(this.steed.line); this.lights.push(this.steed.shine);
    const seat = this.clips.get('saddle'); this.legs = ['upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'hips'].map((n) => { const [turn, at] = ['quaternion', 'position'].map((w) => seat.tracks.find((t) => t.name === `${n}.${w}`)); return { bone: this.model.getObjectByName(n), turn: n === 'hips' ? null : new THREE.Quaternion().fromArray(turn.values), at: at ? new THREE.Vector3().fromArray(at.values) : null }; });
    this.saddle = () => SEAT * size - this.legs[4].at.y * size * rider + this.steed.rise * size;
  }

  clip(name) { return this.clips.get(name) ?? this.clips.get(LARGE[name]) ?? this.clips.get('Idle_A'); }

  /** Starts an animation; resolves after one round of it. */
  play(name, { once = false, fade = 0.16, speed = 1 } = {}) {
    const clip = this.clip(name), action = this.mixer.clipAction(clip), before = this.current;
    this.resting = false;
    if (before === action && !once && action.isRunning()) return wait(clip.duration / speed);
    action.reset(); action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); action.clampWhenFinished = true; action.timeScale = speed; action.play();
    if (before && before !== action) before.crossFadeTo(action, fade, false);
    this.current = action;
    return wait(clip.duration / speed);
  }

  async act(name, o) { await this.play(name, { once: true, ...o }); this.idle(); }

  length(name) { return this.clip(name).duration; }

  /** Back to standing around, in the current mood ('guard' when in danger, 'kneel'...). */
  idle(fade = 0.2) {
    const name = this.mood ?? pick(this.village.idle);
    this.play(name, { fade, speed: this.mood ? 1 : rand(0.85, 1.1) }); this.current.time = Math.random() * this.length(name); this.resting = true; if (this.steed) this.steed.pace = this.steed.air = 0;
  }

  setMood(mood) { if (this.mood === mood) return; this.mood = mood; if (this.resting) this.idle(); }

  update(dt) {
    this.mixer.update(dt);
    if (this.steed) { this.steed.update(dt * this.mixer.timeScale); for (const { bone, turn, at } of this.legs) { if (turn) bone.quaternion.copy(turn); if (at) bone.position.copy(at); } this.model.position.y = this.saddle(); }
    if (this.resting && !this.mood && !this.busy && (this.fidgetIn -= dt) < 0) { this.fidgetIn = rand(14, 50); this.fidget(); }
  }

  fidget() {
    const what = pick(this.village.fidgets); if (what === 'burp') { this.onBurp?.(this); return this.act('puff'); }
    if (this.clip(what).duration < 1.2 && !/^Melee/.test(what)) { this.play(what); return wait(1.6).then(() => { if (!this.busy) this.idle(); }); }
    return this.act(what);
  }

  get at() { return this.group.position; }

  /** A point on the character, as a share of its height. */
  point(share = 0.5) { return this.at.clone().add(new THREE.Vector3(0, this.height * share, 0)); }

  turn(yaw, seconds = 0.14) {
    const from = this.group.rotation.y, by = Math.atan2(Math.sin(yaw - from), Math.cos(yaw - from)), mine = this.turning = {}; // a newer turn wins
    return Math.abs(by) < 0.02 ? Promise.resolve() : tween(seconds, (t) => { if (this.turning === mine) this.group.rotation.y = from + by * t; });
  }

  /** Faces a point at once. */
  look(point) { this.turning = null; this.group.rotation.y = yawTo(this.at, point); }

  face(point, seconds) { return this.turn(yawTo(this.at, point), seconds); }

  /** Walks in a straight line; step(at) is called at every footfall. */
  async walk(to, { speed = 2.7, clip, step } = {}) {
    const from = this.at.clone(), length = from.distanceTo(to);
    if (length < 0.02) return;
    await this.face(to, 0.14); if (this.steed) this.steed.pace = 1;
    const seconds = Math.min(1.7, length / speed + 0.12), name = clip ?? this.village.walk;
    this.play(name, { speed: Math.max(1, (length / seconds) / 2.1) });
    let steps = 0; const total = Math.max(2, Math.round(seconds / 0.26));
    await tween(seconds, (t) => { this.at.lerpVectors(from, to, t); if (t * total > steps) { steps++; step?.(this.at); } }, (t) => t < 0.15 ? t * t / 0.255 : t > 0.85 ? 1 - (1 - t) ** 2 / 0.255 : 0.0882 + (t - 0.15) * 1.1765);
  }

  /** Shoots across the ground too fast to follow; trail(at) is called along the way. */
  async dash(to, { seconds = 0.2, clip = 'fly', trail, turn = true } = {}) {
    const from = this.at.clone(); if (from.distanceTo(to) < 0.02) return; if (turn) this.look(to); if (this.steed) this.steed.pace = this.steed.air = 1; this.play(this.steed ? 'lunge' : clip, { fade: 0.05 }); let next = 0;
    await tween(seconds, (t) => { this.at.lerpVectors(from, to, t); if (t >= next) { next += 0.25; trail?.(this.at); } }, (t) => 1 - (1 - t) ** 3); if (this.steed) this.steed.pace = this.steed.air = 0;
  }

  /** Jumps in an arc and lands with weight. */
  async leap(to, { height = 1, seconds = 0.5, clip, land } = {}) {
    const from = this.at.clone(); this.face(to, 0.1); this.play(clip ?? 'Jump_Idle'); if (this.steed) this.steed.pace = 0; this.squash(0.1, 0.86);
    await tween(seconds, (t) => { this.at.lerpVectors(from, to, t); this.at.y += 4 * height * t * (1 - t); if (this.steed) this.steed.air = Math.sin(Math.PI * Math.min(1, t * 1.15)); }, ease.linear); if (this.steed) this.steed.air = 0;
    land?.(this.at); await this.squash(0.16, 0.84);
  }

  /** Squeezes the body to `flat` of its height and lets it spring back. */
  squash(seconds = 0.2, flat = 0.8) {
    return tween(seconds, (t) => { const y = 1 - (1 - flat) * Math.sin(Math.PI * t); this.body.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y)); }, ease.linear).then(() => this.body.scale.set(1, 1, 1));
  }

  /** Paints the whole character with one material (ice, light, shadow); null gives it its own colours back. */
  coat(material) {
    for (const o of this.skins) { o.userData.own ??= o.material; o.material = material ?? o.userData.own; } for (const o of this.lights) o.visible = !material; for (const o of this.lines) o.visible = !material?.userData.bare;
  }

  /** Burns with power (0 none .. 1 all of it): the edges of the body light up. */
  power(much, colour = POWER[this.side][1]) {
    if (!much) { if (this.burning) { this.burning = null; this.coat(null); } return; }
    if (!this.burning) { this.burning = toon({ rim: colour, shine: 0 }); this.coat(this.burning); for (const o of this.lights) o.visible = true; } this.burning.userData.shine.value = much * 1.5; this.burning.userData.rim.set(colour);
  }

  /** As if nothing had happened: for a piece that comes back or sits down on the bench. */
  reset() {
    this.power(0); this.coat(null); this.body.scale.set(1, 1, 1); this.body.rotation.set(0, 0, 0); this.body.position.set(0, this.floor, 0); this.group.scale.setScalar(1); this.turning = null; this.group.rotation.set(0, this.home, 0);
    this.group.visible = true; this.disc.visible = true; this.sign.visible = Actor.symbols; this.mood = null; this.busy = false; this.mixer.timeScale = 1; if (this.steed) this.steed.pace = this.steed.air = 0;
  }

  /** Puts a prize on (see gear.js); null takes it off. */
  async wear(gear) {
    this.gear?.removeFromParent(); this.gear = null; this.wears = gear; if (!gear) return;
    const head = this.model.getObjectByName('head'), top = await headTop(this.village.id, this.piece); this.gear = prop(`gear_${gear}`); this.gear.scale.setScalar(0.82); this.gear.position.y = top - 0.12 + (gear === 'crown' && /king|queen/.test(this.piece) ? 0.4 : 0); head.add(this.gear); // a second crown goes on top of the first
  }

  dispose() { this.gone = true; this.mixer.stopAllAction(); this.group.removeFromParent(); }
}
