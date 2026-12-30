// One chess piece: a character that stands on a square, walks, acts and falls over.
import * as THREE from 'three';
import { character, headTop, prop, TEAM_COLOURS, paintMaterial } from './assets.js';
import { village } from './villages.js';
import { ease, pick, rand, tween, wait } from './clock.js';

const SIZE = 0.52; // a KayKit character is about 2.3 m tall, a square is 1
const LARGE = { Idle_B: 'Idle_A', Skeletons_Idle: 'Idle_A', Skeletons_Walking: 'Walking_A', Walking_B: 'Walking_A', Walking_C: 'Walking_A', Cheering: 'Flexing', Waving: 'Flexing', Push_Ups: 'Flexing', Skeletons_Taunt: 'Flexing', Hit_B: 'Hit_A', Death_B: 'Death_A', Melee_Unarmed_Attack_Kick: 'Melee_Unarmed_Kick', Sit_Floor_Idle: 'sad' };
const discGeometry = new THREE.CylinderGeometry(0.37, 0.39, 0.05, 28);
const discs = Object.fromEntries(Object.entries(TEAM_COLOURS).map(([k, c]) => [k, new THREE.MeshLambertMaterial({ color: c })]));
const SYMBOLS = { pawn: '♟', knight: '♞', bishop: '♝', rook: '♜', queen: '♛', king: '♚' };
const symbols = new Map();

export const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

function symbol(piece, side) {
  const key = piece + side;
  if (!symbols.has(key)) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fillStyle = TEAM_COLOURS[side]; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = '62px "Segoe UI Symbol","Apple Symbols","Noto Sans Symbols2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SYMBOLS[piece] + '\uFE0E', 48, 52);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    symbols.set(key, new THREE.SpriteMaterial({ map, depthTest: false }));
  }
  return symbols.get(key);
}

export class Actor {
  static symbols = false;

  static async make(villageId, piece, side) { return new Actor(villageId, piece, side, await character(villageId, piece, side)); }

  constructor(villageId, piece, side, { model, clips, large }) {
    Object.assign(this, { village: village(villageId), piece, side, model, clips, large });
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.body.add(model);
    model.scale.setScalar(SIZE * (large ? 0.64 : piece === 'pawn' ? 0.86 : 1));
    this.height = large ? 1.25 : piece === 'pawn' ? 1.0 : 1.3;
    this.disc = new THREE.Mesh(discGeometry, discs[side]); this.disc.position.y = 0.025; this.disc.receiveShadow = true; this.group.add(this.disc);
    this.sign = new THREE.Sprite(symbol(piece, side)); this.sign.scale.setScalar(0.42); this.sign.position.y = this.height + 0.28; this.sign.visible = Actor.symbols; this.sign.renderOrder = 5; this.group.add(this.sign);
    this.home = side === 'w' ? Math.PI : 0; this.group.rotation.y = this.home;
    this.mixer = new THREE.AnimationMixer(model);
    this.fidgetIn = rand(4, 26); this.busy = false; this.mood = null;
    this.idle(0);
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

  /** Back to standing around, in the current mood ('shiver' when in danger, 'sad', 'dance'...). */
  idle(fade = 0.2) {
    const name = this.mood ?? pick(this.village.idle);
    this.play(name, { fade, speed: this.mood ? 1 : rand(0.85, 1.1) }); this.current.time = Math.random() * this.length(name); this.resting = true;
  }

  setMood(mood) { if (this.mood === mood) return; this.mood = mood; if (this.resting) this.idle(); }

  update(dt) {
    this.mixer.update(dt);
    if (this.propeller) this.propeller.rotation.y += dt * 9;
    if (this.resting && !this.mood && !this.busy && (this.fidgetIn -= dt) < 0) { this.fidgetIn = rand(14, 50); this.fidget(); }
  }

  fidget() {
    const what = pick(this.village.fidgets);
    if (what === 'burp') { this.onBurp?.(this); return this.act('puff'); }
    if (this.clip(what).duration < 1.2) { this.play(what); return wait(1.6).then(() => { if (!this.busy) this.idle(); }); }
    return this.act(what);
  }

  get at() { return this.group.position; }

  /** A point on the character, as a share of its height. */
  point(share = 0.5) { return this.at.clone().add(new THREE.Vector3(0, this.height * share, 0)); }

  turn(yaw, seconds = 0.18) {
    const from = this.group.rotation.y, by = Math.atan2(Math.sin(yaw - from), Math.cos(yaw - from));
    return Math.abs(by) < 0.02 ? Promise.resolve() : tween(seconds, (t) => { this.group.rotation.y = from + by * t; });
  }

  face(point, seconds) { return this.turn(yawTo(this.at, point), seconds); }

  /** Walks in a straight line; step(at) is called at every footfall. */
  async walk(to, { speed = 2.7, clip, step } = {}) {
    const from = this.at.clone(), length = from.distanceTo(to);
    if (length < 0.02) return;
    await this.face(to, 0.14);
    const seconds = Math.min(1.7, length / speed + 0.12), name = clip ?? (this.piece === 'knight' ? 'ride' : this.village.walk);
    this.play(name, { speed: Math.max(1, (length / seconds) / 2.1) });
    let steps = 0; const total = Math.max(2, Math.round(seconds / 0.26));
    await tween(seconds, (t) => { this.at.lerpVectors(from, to, t); if (t * total > steps) { steps++; step?.(this.at); } }, (t) => t < 0.15 ? t * t / 0.255 : t > 0.85 ? 1 - (1 - t) ** 2 / 0.255 : 0.0882 + (t - 0.15) * 1.1765);
  }

  /** Jumps in an arc and lands with a squash. */
  async leap(to, { height = 1, seconds = 0.5, clip, land } = {}) {
    const from = this.at.clone();
    this.face(to, 0.12); this.play(clip ?? (this.piece === 'knight' ? 'ride' : 'Jump_Idle'));
    this.squash(0.12, 0.8);
    await tween(seconds, (t) => { this.at.lerpVectors(from, to, t); this.at.y += 4 * height * t * (1 - t); }, ease.linear);
    land?.(this.at); await this.squash(0.18, 0.72);
  }

  /** Squeezes the body to `flat` of its height and lets it spring back. */
  squash(seconds = 0.2, flat = 0.7) {
    return tween(seconds, (t) => { const y = 1 - (1 - flat) * Math.sin(Math.PI * t); this.body.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y)); }, ease.linear).then(() => this.body.scale.set(1, 1, 1));
  }

  /** Paints the whole character with one material (soot, ice); null gives it its own colours back. */
  coat(material) {
    this.model.traverse((o) => { if (!o.isMesh) return; o.userData.own ??= o.material; o.material = material ?? o.userData.own; });
  }

  /** As if nothing had happened: for a piece that comes back or sits down on the bench. */
  reset() {
    this.coat(null); this.body.scale.set(1, 1, 1); this.body.rotation.set(0, 0, 0); this.body.position.set(0, 0, 0); this.group.scale.setScalar(1); this.group.rotation.set(0, this.home, 0);
    this.group.visible = true; this.disc.visible = true; this.sign.visible = Actor.symbols; this.mood = null; this.busy = false; this.mixer.timeScale = 1;
  }

  async wear(hat) {
    this.hat?.removeFromParent(); this.hat = this.propeller = null;
    if (!hat) return;
    const head = this.model.getObjectByName('head'), top = await headTop(this.village.id, this.piece);
    this.hat = prop(`hat_${hat}`); this.hat.position.y = top - 0.10; this.hat.rotation.x = -0.06;
    if (hat === 'propeller') { this.propeller = prop('propeller'); this.propeller.position.y = 0.42; this.hat.add(this.propeller); }
    head.add(this.hat);
  }

  dispose() { this.gone = true; this.mixer.stopAllAction(); this.group.removeFromParent(); }
}

export { paintMaterial };
