// The map: every village on its own island in the evening sky. The player's king flies from one to the next.
import * as THREE from 'three';
import { sound, tune } from '../audio.js';
import { isOpen, starsOf, store } from '../progress.js';
import { island, loadArmy, prop } from './assets.js';
import { Actor } from './actor.js';
import { Show } from './anime.js';
import { clock, dropAll, ease, every, tween, wait } from './clock.js';
import { Fx } from './fx.js';
import { clouds, gradient, lights } from './sky.js';
import { POWER } from './toon.js';
import { VILLAGES } from './villages.js';

const SMALL = 0.34, STEP = 10.5;
const placeOf = (i) => new THREE.Vector3(i * STEP, i * 0.7, i % 2 ? -3.4 : 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class WorldMap {
  constructor(app) {
    this.app = app; this.scene = new THREE.Scene(); this.scene.background = gradient(['#1b1450', '#7a2a7e', '#ff8a4a', '#ffd98a']); this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.fx = new Fx(this.scene); this.jolt = 0; this.show = new Show(this.scene, this.fx, { cam: this.camera, shake: (much) => { this.jolt = Math.max(this.jolt, much); } }, sound); this.overlay = this.show.overlay; this.stops = []; this.actors = []; this.x = 0; this.goal = 0; this.busy = false;
  }

  async open(from = null) {
    this.lamp = lights(this.scene, ['#ffe9d8', '#6a5aa8', '#ffd2a0'], 13, [6, 14, 8]);
    this.drift = clouds(this.scene, 26, { x: 60, y: [-10, -3.5], z: [-22, 8], size: [1.4, 3.4], colour: '#ffb9a0' }); const opened = VILLAGES.filter((v) => isOpen(v.id)).length;
    this.stops = await Promise.all(VILLAGES.map(async (v, i) => {
      const at = placeOf(i), group = new THREE.Group(); group.position.copy(at); this.scene.add(group); const land = await island(v.id); land.scale.setScalar(SMALL); group.add(land);
      const stop = { village: v, at, group, open: isOpen(v.id), stars: new THREE.Group() }; stop.stars.position.set(0, 0.35, 3.5); group.add(stop.stars); this.#hangStars(stop, starsOf(v.id));
      await loadArmy(v.id, ['king', 'pawn']); const people = await Promise.all([['king', 0, -0.4, 1.5], ['pawn', -1.05, 0.35, 1.2], ['pawn', 1.05, 0.35, 1.2]].map(async ([piece, x, z, size]) => {
        const a = await Actor.make(v.id, piece, 'b'); a.group.position.set(x, 0.02, z); a.group.scale.setScalar(size); a.home = -x * 0.35; a.group.rotation.y = a.home; a.disc.visible = a.sign.visible = false; group.add(a.group); this.actors.push(a); return a; }));
      stop.king = people[0]; stop.people = people;
      if (!stop.open) { stop.lock = prop('lock', 1.5); stop.lock.position.set(0, 2.2, 1.8); group.add(stop.lock); this.#shade(stop, true); }
      else if (starsOf(v.id) >= 3) stop.people.forEach((p) => p.setMood('kneel')); // nothing left to prove here
      else this.#boast(stop, starsOf(v.id));
      return stop;
    }));
    for (let i = 1; i < VILLAGES.length; i++) this.#path(i, i < opened);
    const start = from ? VILLAGES.findIndex((v) => v.id === from) : opened - 1; this.here = start; this.x = this.goal = placeOf(start).x;
    await this.dress(store.army);
  }

  /** A village that can still be beaten shows how strong its king is: the more stars it has lost, the higher its power burns. */
  #boast(stop, lost) { stop.king.setMood(lost ? 'charge' : 'proud'); if (!lost && stop.village.id === 'humans') return; const a = stop.aura = this.show.aura(stop.king, POWER.b, { wide: 2.2 + 0.4 * lost, high: 2.9 + 0.8 * lost }); stop.group.add(a.group); a.grow(0.55 + 0.2 * lost, 1); }

  /** Puts the player's king of the chosen army on the island where the player is. */
  async dress(army) {
    await loadArmy(army, ['king']); const me = await Actor.make(army, 'king', 'w'), old = this.me; me.disc.visible = me.sign.visible = false; me.group.scale.setScalar(1.5);
    me.home = 0.5; me.group.rotation.y = 0.5; me.at.copy(this.#footing(this.here)); this.scene.add(me.group); this.me = me; if (old) { old.dispose(); this.fx.puff(me.point(0.8), { n: 20, size: 0.25 }); this.show.wave(me.at.clone(), { colour: POWER.w[1], size: 2.4 }); this.fx.burst(me.point(0.6), { n: 24, colours: POWER.w }); sound('power', { volume: 0.7 }); me.act('roar'); }
  }

  #footing(i) { return placeOf(i).add(V(-1.7, 0.02, 2.0)); }

  #hangStars(stop, n) { stop.stars.clear(); for (let k = 0; k < 3; k++) { const s = prop(k < n ? 'star' : 'star_empty', k === 1 ? 1.05 : 0.85); s.position.set((k - 1) * 0.95, k === 1 ? 0.12 : 0, 0); s.rotation.x = -0.45; stop.stars.add(s); } }

  /** A closed island lies in the dark. */
  #shade(stop, dark) {
    stop.group.traverse((o) => { if (!o.isMesh || !o.material.color || stop.lock?.getObjectById(o.id) || stop.stars.getObjectById(o.id)) return; o.userData.day ??= o.material; if (dark) { o.material = o.userData.day.clone(); o.material.color.multiplyScalar(0.42).lerp(new THREE.Color('#3b4a78'), 0.35); } else o.material = o.userData.day; });
  }

  /** The way to the next island: light that streams there, or cold stones when it is closed. */
  #path(i, open) {
    const a = placeOf(i - 1), b = placeOf(i), n = 11, stones = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17), open ? new THREE.MeshBasicMaterial({ color: '#7fe9ff' }) : new THREE.MeshLambertMaterial({ color: '#4a4470' }), n), it = new THREE.Object3D(); this.scene.add(stones); stones.frustumCulled = false;
    const place = (shift) => { for (let k = 0; k < n; k++) { const t = ((k + shift) / n) % 1; it.position.lerpVectors(a, b, 0.33 + 0.34 * t); it.position.y += 0.3 + 0.8 * Math.sin(Math.PI * t); it.rotation.set(0, open ? clock.now * 3 + k : k, 0.6); it.scale.set(1, open ? 1.5 : 1, 1).multiplyScalar(open ? Math.min(1, 5 * t, 5 * (1 - t)) : 0.9); it.updateMatrix(); stones.setMatrixAt(k, it.matrix); } stones.instanceMatrix.needsUpdate = true; };
    if (open) every(() => place(clock.now * 1.6)); else place(0.5);
  }

  /** The map is on screen; `news` = the village that was just beaten for the first time. */
  async begin(news = null) {
    tune('map'); this.app.ui.map(this); this.#ready(); if (!news) return;
    const i = VILLAGES.findIndex((v) => v.id === news) + 1, stop = this.stops[i]; if (!stop) return;
    // the next island was already open when the map was made: close it again and let the player see it open
    this.busy = true; this.app.ui.play(false); stop.lock = prop('lock', 1.5); stop.lock.position.set(0, 2.2, 1.8); stop.group.add(stop.lock); stop.aura?.drop(); stop.king.setMood(null); this.#shade(stop, true); this.here = i - 1; this.x = placeOf(i - 1).x; this.goal = this.x; this.me.at.copy(this.#footing(i - 1));
    await wait(0.7); this.goal = placeOf(i).x; await wait(1.0); sound('lock'); await tween(0.5, (t) => { stop.lock.rotation.z = 0.4 * Math.sin(t * 25) * (1 - t); });
    sound('star'); this.#shade(stop, false); const at = stop.lock.getWorldPosition(V(0, 0, 0)); this.show.blast(at, ['#fff3c4', '#ffc52e', '#f0402a'], { size: 1.5 }); this.show.word('boom', at.clone().add(V(0, 1.2, 0.5)), { size: 2.2, colour: '#ff3b2f' }); this.overlay.flash(0.5); this.jolt = 0.3; stop.lock.removeFromParent(); stop.lock = null; stop.people.forEach((p) => p.act('roar')); this.#boast(stop, 0);
    await wait(0.5); this.busy = false; await this.travel(i);
  }

  #ready() { const v = this.stops[this.here].village; this.app.ui.play(v.id); }

  async travel(i) {
    if (this.busy) return; const stop = this.stops[i]; this.goal = placeOf(i).x;
    if (!stop.open && stop.lock) { sound('no'); this.me.act('no'); const l = stop.lock; tween(0.5, (t) => { l.rotation.z = 0.3 * Math.sin(t * 25) * (1 - t); }); return; }
    if (i === this.here) { stop.king.act('roar'); if (stop.village.id !== 'humans') sound('laugh'); return; }
    this.busy = true; this.app.ui.play(false); const to = this.#footing(i), from = this.me.at.clone(), far = Math.abs(i - this.here); this.here = i;
    this.me.face(to, 0.12); this.me.play('charge', { fade: 0.08 }); const aura = this.show.aura(this.me, POWER.w, { wide: 2.4, high: 3.2 }); aura.grow(1, 0.2); sound('charge', { rate: 1.6, volume: 0.7 }); await wait(0.3);
    sound('blastoff'); this.fx.gale(from, { n: 14, size: 0.16, speed: 5 }); this.show.wave(from.clone(), { colour: POWER.w[1], size: 2.6 }); this.show.lines(0.6, 0.08); this.me.play('fly', { fade: 0.06 }); let next = 0;
    await tween(0.42 + 0.12 * far, (t) => { this.me.at.lerpVectors(from, to, t); this.me.at.y += (1.7 + 0.3 * far) * 4 * t * (1 - t); this.me.body.rotation.x = 0.35 - 0.9 * t; if (t > next) { next += 0.09 / far; this.show.ghost(this.me); } if (Math.random() < 0.8) this.fx.sparkle(this.me.point(0.4), { n: 2, colours: POWER.w, speed: 0.5, up: 0, gravity: 1, size: 0.09 }); }, ease.smooth);
    this.me.body.rotation.x = 0; this.me.at.copy(to); this.me.play('kneel', { fade: 0.03 }); sound('land'); sound('hit_big', { volume: 0.5 }); this.jolt = 0.16; this.show.lines(0, 0.25); this.fx.gale(to, { n: 18, size: 0.16, speed: 5 }); this.show.wave(to.clone().setY(to.y + 0.05), { colour: POWER.w[1], size: 3 }); aura.end(0.4);
    this.me.turn(this.me.home, 0.2); this.busy = false; this.#ready(); if (!stop.king.mood || stop.king.mood !== 'kneel') stop.king.act('roar'); await wait(0.4); if (!this.busy) this.me.idle();
  }

  resize(w, h) { const c = this.camera; c.aspect = w / h; this.far = w > h ? 14.2 : Math.min(27, 10.5 / c.aspect); c.updateProjectionMatrix(); }

  update(dt) {
    this.x += (this.goal - this.x) * (1 - Math.exp(-4.5 * dt)); const f = this.x / STEP, i = Math.max(0, Math.min(VILLAGES.length - 1.001, f)), a = placeOf(Math.floor(i)), b = placeOf(Math.floor(i) + 1), look = a.lerp(b, i % 1); look.x = this.x;
    this.camera.position.set(look.x, look.y + this.far * 0.66, look.z + this.far * 0.84); this.jolt *= Math.exp(-6 * dt); const j = () => (Math.random() - 0.5) * this.jolt; this.camera.position.add(V(j(), j(), j())); this.camera.lookAt(look.x, look.y - 0.1, look.z + 1.2);
    this.lamp.sun.target.position.copy(look); this.lamp.sun.position.copy(look).add(V(6, 14, 8));
    for (const [k, s] of this.stops.entries()) { s.group.position.y = s.at.y + 0.12 * Math.sin(clock.now * 0.8 + k * 1.7); s.lock && (s.lock.position.y = 2.2 + 0.12 * Math.sin(clock.now * 2)); if (Math.abs(s.at.x - this.x) < STEP * 1.6) for (const p of s.people) p.update(dt); }
    this.me?.update(dt); this.drift?.(dt); this.fx.update(dt);
  }

  close() { dropAll(); this.show.close(); for (const a of this.actors) a.dispose(); this.me?.dispose(); }

  // ---- touch and mouse: swipe to look around, tap an island to go there ----

  press(ray, x) { this.grab = { x, from: this.goal, moved: 0 }; }
  pull(ray, x) { if (!this.grab) return; const by = (this.grab.x - x) / this.app.width * this.far * 1.15 * Math.max(0.6, this.camera.aspect * 0.62); this.grab.moved = Math.max(this.grab.moved, Math.abs(this.grab.x - x)); if (this.grab.moved > 8) this.goal = THREE.MathUtils.clamp(this.grab.from + by, 0, (VILLAGES.length - 1) * STEP); }
  cancel() { this.grab = null; this.goal = Math.round(this.goal / STEP) * STEP; }
  release(ray) {
    const g = this.grab; this.grab = null; if (!g) return; if (g.moved > 8) { this.goal = Math.round(this.goal / STEP) * STEP; return; }
    let best = -1, near = 4.6; this.stops.forEach((s, i) => { const d = ray.distanceToPoint(s.at.clone().add(V(0, 0.8, 0))); if (d < near) { near = d; best = i; } }); if (best >= 0) this.travel(best);
  }
}
