// The map: every village on its own island in the evening sky, all of them in the picture at once (see atlas.js). The player's
// king flies from one to the next.
import * as THREE from 'three';
import { sound, tune } from '../audio.js';
import { isOpen, starsOf, store } from '../progress.js';
import { island, loadArmy, prop } from './assets.js';
import { Actor } from './actor.js';
import { Show } from './anime.js';
import { annex } from './annex.js';
import { LENS, plan, TILT } from './atlas.js';
import { clock, dropAll, ease, every, pick, rand, tween, wait } from './clock.js';
import { Fx } from './fx.js';
import { clouds, gradient, lights } from './sky.js';
import { ink, POWER } from './toon.js';
import { VILLAGES } from './villages.js';

const SMALL = 0.34, KING = 2.3, PAWN = 1.75, ME = 2.3; // how large the land and its people are
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OPEN = '#ffc52e', HERE = POWER.w[1];

/** The attack button in small: it hangs over every village that can be attacked. */
const badge = () => {
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'), burst = [[50, 0], [57, 27], [78, 6], [72, 32], [98, 26], [76, 46], [100, 60], [73, 60], [84, 88], [60, 70], [52, 100], [43, 71], [20, 92], [27, 62], [0, 64], [25, 47], [3, 24], [30, 32], [24, 5], [43, 27]];
  const star = (size, fill) => { g.beginPath(); for (const [x, y] of burst) g.lineTo(96 + (x - 50) / 50 * size, 96 + (y - 50) / 50 * size); g.closePath(); g.fillStyle = fill; g.fill(); }, hot = g.createRadialGradient(96, 96, 8, 96, 96, 84); [[0, '#fff2a8'], [0.4, '#ffc52e'], [0.72, '#f0402a'], [1, '#b5121d']].forEach(([at, k]) => hot.addColorStop(at, k)); star(95, '#130f1c'); star(82, hot);
  g.translate(96, 96); g.scale(1.95, 1.95); g.translate(-24, -24); g.lineCap = 'round'; for (const [d, colour, width] of [['M9 7l24 25M39 7L15 32M10 28l10 10M38 28L28 38M13 34l-6 7M35 34l6 7', '#130f1c', 10], ['M9 7l24 25M39 7L15 32', '#ffffff', 5.5], ['M10 28l10 10M38 28L28 38', '#ffcf3f', 5.5], ['M13 35l-5 5M35 35l5 5', '#c9793f', 5.5]]) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(new Path2D(d)); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false });
};

/** A ring of light around an island: gold where one can go, blue where the player is. */
const halo = () => new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { colour: { value: new THREE.Color() }, much: { value: 0 }, bold: { value: 0 } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vP; uniform vec3 colour; uniform float much, bold;
  void main() { float r = length(vP), line = step(4.78, r) * step(r, 4.94 + 0.2 * bold), edge = bold * (step(4.66, r) * step(r, 5.26) - line), glow = r < 4.7 ? smoothstep(3.9, 4.7, r) : 1.0 - smoothstep(5.1, 7.0, r); gl_FragColor = vec4(edge > 0.0 ? vec3(0.006, 0.005, 0.012) : mix(colour, vec3(1.0), line * (0.1 + 0.2 * bold)), max(line + edge * 0.8, glow * 0.65) * much);
  #include <colorspace_fragment>
  }` }));

export class WorldMap {
  constructor(app) {
    this.app = app; this.scene = new THREE.Scene(); this.scene.background = gradient(['#1b1450', '#7a2a7e', '#ff8a4a', '#ffd98a']); this.camera = new THREE.PerspectiveCamera(LENS, 1, 1, 400); this.camera.rotation.x = -TILT;
    this.fx = new Fx(this.scene); this.jolt = 0; this.show = new Show(this.scene, this.fx, { cam: this.camera, shake: (much) => { this.jolt = Math.max(this.jolt, much); } }, sound); this.overlay = this.show.overlay; this.stops = []; this.actors = []; this.paths = []; this.busy = false;
    this.zoom = 1; this.dares = 2.5; // the picture starts close to the player and draws back; seconds until a king dares the player
    // through this long lens the ink lines would be twice as thick
    const thick = ink.userData.width, own = thick.value; this.scene.onBeforeRender = () => { thick.value = own * 0.5; }; this.scene.onAfterRender = () => { thick.value = own; };
  }

  async open(from = null) {
    this.lamp = lights(this.scene, ['#ffe9d8', '#6a5aa8', '#ffd2a0'], 13, [6, 14, 8]); const opened = VILLAGES.filter((v) => isOpen(v.id)).length, sign = badge();
    this.stops = await Promise.all(VILLAGES.map(async (v, i) => {
      const group = new THREE.Group(); this.scene.add(group); const land = await island(v.id); land.scale.setScalar(SMALL); group.add(land);
      const stop = { village: v, at: V(0, 0, 0), group, open: isOpen(v.id), stars: new THREE.Group(), halo: halo(), badge: new THREE.Sprite(sign) }; stop.stars.position.set(0.2, 0.3, 3.7); stop.stars.scale.setScalar(1.35); group.add(stop.stars); this.#hangStars(stop, starsOf(v.id)); stop.halo.position.y = -0.45; stop.badge.renderOrder = 9; stop.badge.position.set(-1.75, 1.15, 1.7); group.add(stop.halo, stop.badge);
      await loadArmy(v.id, ['king', 'pawn']); const people = await Promise.all([['king', 0.55, -0.7, KING], ['pawn', -1.75, -0.75, PAWN], ['pawn', 2.55, 0.55, PAWN]].map(async ([piece, x, z, size]) => {
        const a = await Actor.make(v.id, piece, 'b'); a.group.position.set(x, 0.02, z); a.group.scale.setScalar(size); a.home = -x * 0.16; a.group.rotation.y = a.home; a.disc.visible = a.sign.visible = false; group.add(a.group); this.actors.push(a); return a; }));
      stop.king = people[0]; stop.people = people;
      if (!stop.open) { this.#lock(stop); this.#shade(stop, true); }
      else if (starsOf(v.id) >= 3) stop.people.forEach((p) => p.setMood('kneel')); // nothing left to prove here
      else this.#boast(stop, starsOf(v.id));
      return stop;
    }));
    for (let i = 1; i < VILLAGES.length; i++) this.#path(i, i < opened);
    if (annex) { this.annex = new THREE.Group(); this.scene.add(this.annex); await annex.build(this.annex, this); }
    this.here = from ? VILLAGES.findIndex((v) => v.id === from) : opened - 1; this.resize(this.app.width, this.app.height);
    await this.dress(store.army);
  }

  /** Puts everything in its place for the size and shape of the window. */
  resize(w, h) {
    const c = this.camera, p = this.plan = plan(VILLAGES.length, w, h, this.app.ui.room()); c.aspect = w / h; c.updateProjectionMatrix();
    this.stops.forEach((s, i) => { s.at.copy(p.places[i]); s.group.position.copy(s.at); }); this.annex?.position.copy(p.annex); for (const path of this.paths) path.place(); if (this.me && !this.flying) this.me.at.copy(this.#footing(this.here));
    this.goal = p.aim(p.places[this.here]); this.view = this.goal.clone(); this.spot = p.places[this.here];
    // light, shadows and clouds for as much of the sky as the islands take up
    const box = new THREE.Box3().setFromPoints(p.places).expandByScalar(5.5), middle = box.getCenter(V(0, 0, 0)), size = box.getSize(V(0, 0, 0)), { sun } = this.lamp, reach = size.length() / 2; sun.target.position.copy(middle); sun.position.copy(middle).add(V(6, 14, 8).normalize().multiplyScalar(reach + 6)); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 2 * reach + 14 }); sun.shadow.camera.updateProjectionMatrix();
    const shape = `${size.x.toFixed()} ${size.z.toFixed()}`; if (this.shape === shape) return; this.shape = shape; if (this.drift) this.scene.remove(this.drift.group); this.drift = clouds(this.scene, 30, { x: size.x / 2 + 9, y: [-15, -7], z: [middle.z - size.z / 2 - 14, middle.z + size.z / 2 + 6], size: [1.6, 4.2], colour: '#ffb9a0' }); this.drift.group.position.x = middle.x;
  }

  /** A village that can still be beaten shows how strong its king is: the more stars it has lost, the higher its power burns. */
  #boast(stop, lost) { stop.king.setMood(lost ? 'charge' : 'proud'); if (!lost && stop.village.id === 'humans') return; const a = stop.aura = this.show.aura(stop.king, POWER.b, { wide: 3.4 + 0.6 * lost, high: 4.4 + 1.2 * lost }); stop.group.add(a.group); a.grow(0.55 + 0.2 * lost, 1); }

  /** Puts the player's king of the chosen army on the island where the player is. */
  async dress(army) {
    await loadArmy(army, ['king']); const me = await Actor.make(army, 'king', 'w'), old = this.me; me.disc.visible = me.sign.visible = false; me.group.scale.setScalar(ME);
    me.home = me.group.rotation.y = 0.12; me.at.copy(this.#footing(this.here)); this.scene.add(me.group); this.me = me; if (old) { old.dispose(); this.fx.puff(me.point(0.8), { n: 20, size: 0.25 }); this.show.wave(me.at.clone(), { colour: POWER.w[1], size: 3.6 }); this.fx.burst(me.point(0.6), { n: 24, colours: POWER.w }); sound('power', { volume: 0.7 }); me.act('roar'); }
  }

  #footing(i) { return this.plan.places[i].clone().add(V(-1.75, 0.02, 1.7)); }

  #hangStars(stop, n) { stop.stars.clear(); stop.stars.visible = stop.open; for (let k = 0; k < 3; k++) { const s = prop(k < n ? 'star' : 'star_empty', k === 1 ? 1.05 : 0.85); s.position.set((k - 1) * 0.95, k === 1 ? 0.12 : 0, 0); s.rotation.x = -0.45; stop.stars.add(s); } }

  #lock(stop) { stop.lock = prop('lock', 2.7); stop.lock.position.set(0.2, 2.6, 2.4); stop.group.add(stop.lock); stop.stars.visible = false; }

  /** A closed island lies in the dark. */
  #shade(stop, dark) {
    stop.group.traverse((o) => { if (!o.isMesh || !o.material.color || stop.lock?.getObjectById(o.id) || stop.stars.getObjectById(o.id)) return; o.userData.day ??= o.material; if (dark) { o.material = o.userData.day.clone(); o.material.color.multiplyScalar(0.42).lerp(new THREE.Color('#3b4a78'), 0.35); } else o.material = o.userData.day; });
  }

  /** The way to the next island: light that streams there, or cold stones when it is closed. */
  #path(i, open) {
    const n = 9, stones = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3), open ? new THREE.MeshBasicMaterial({ color: '#7fe9ff' }) : new THREE.MeshLambertMaterial({ color: '#8a80b8' }), n), it = new THREE.Object3D(); this.scene.add(stones); stones.frustumCulled = false; stones.renderOrder = 1;
    const place = (shift = 0.5) => { const a = this.plan.places[i - 1], b = this.plan.places[i]; for (let k = 0; k < n; k++) { const t = ((k + shift) / n) % 1; it.position.lerpVectors(a, b, 0.32 + 0.36 * t); it.position.y += 0.4 + 1.3 * Math.sin(Math.PI * t); it.rotation.set(0, open ? clock.now * 3 + k : k, 0.6); it.scale.set(1, open ? 1.5 : 1, 1).multiplyScalar(open ? Math.min(1, 5 * t, 5 * (1 - t)) : 0.8); it.updateMatrix(); stones.setMatrixAt(k, it.matrix); } stones.instanceMatrix.needsUpdate = true; };
    this.paths.push({ place }); if (open) every(() => place(clock.now * 1.3));
  }

  /** The map is on screen; `news` = the village that was just beaten for the first time. */
  async begin(news = null) {
    tune('map'); this.app.ui.map(this); this.resize(this.app.width, this.app.height); this.#ready(); const i = VILLAGES.findIndex((v) => v.id === news) + 1, stop = news && this.stops[i]; if (!stop) { await wait(0.35); return this.#draw(0, 1.1); }
    // the next island was already open when the map was made: close it again and let the player see it open
    this.busy = true; this.app.ui.play(false); stop.open = false; this.#lock(stop); stop.aura?.drop(); stop.king.setMood(null); this.#shade(stop, true); this.here = i - 1; this.spot = stop.at; this.zoom = 0; this.me.at.copy(this.#footing(i - 1)); this.view.copy(this.goal = this.plan.aim(this.stops[i - 1].at));
    await wait(0.8); this.goal = this.plan.aim(stop.at); await this.#draw(0.55, 0.7); sound('lock'); await tween(0.5, (t) => { stop.lock.rotation.z = 0.4 * Math.sin(t * 25) * (1 - t); });
    sound('star'); this.#shade(stop, false); const at = stop.lock.getWorldPosition(V(0, 0, 0)); this.show.blast(at, ['#fff3c4', '#ffc52e', '#f0402a'], { size: 2.2 }); this.show.word('boom', at.clone().add(V(0, 1.6, 0.5)), { size: 3.4, colour: '#ff3b2f' }); this.overlay.flash(0.5); this.jolt = 0.3; stop.lock.removeFromParent(); stop.lock = null; stop.open = stop.stars.visible = true; stop.people.forEach((p) => p.act('roar')); this.#boast(stop, 0);
    await wait(0.6); await this.#draw(0, 0.6); this.busy = false; await this.travel(i);
  }

  /** Moves the picture closer to this.spot (1) or back until all islands are in it (0). */
  #draw(to, seconds, curve = ease.smooth) { const from = this.zoom, me = this.drawing = {}; return tween(seconds, (t) => { if (this.drawing === me) this.zoom = from + (to - from) * t; }, curve); }

  /** The picture rushes at the village that is about to be attacked. */
  dive() { this.busy = true; this.spot = this.stops[this.here].at; this.show.lines(0.7, 0.3); this.#draw(1.15, 0.5, ease.in); }

  #ready() { const v = this.stops[this.here].village; this.app.ui.play(v.id); }

  /** Now and then a king on another island dares the player to come over. */
  #dare() {
    const s = pick(this.stops.filter((s, i) => s.open && i !== this.here && s.king.mood !== 'kneel')); if (!s) return;
    s.king.act('roar').then(() => s.king.idle()); this.show.wave(s.at.clone().add(V(0.55, 0.12, -0.7)), { colour: POWER.b[1], size: 4.2, seconds: 0.6 }); this.fx.burst(s.at.clone().add(V(0.55, 1.6, -0.7)), { n: 20, colours: POWER.b, size: 0.14, speed: 13 }); this.show.word('menace', s.at.clone().add(V(0.4, 4.3, -1)), { size: 2.1, colour: '#ff3b2f', seconds: 1.3, up: 0.5 }); s.dared = clock.now;
  }

  async travel(i) {
    if (this.busy) return; const stop = this.stops[i]; this.goal = this.plan.aim(stop.at); this.dares = 5;
    if (!stop.open && stop.lock) { sound('no'); this.me.act('no'); const l = stop.lock; tween(0.5, (t) => { l.rotation.z = 0.3 * Math.sin(t * 25) * (1 - t); }); return; }
    if (i === this.here) { stop.king.act('roar'); if (stop.village.id !== 'humans') sound('laugh'); return; }
    this.busy = this.flying = true; this.app.ui.play(false); const to = this.#footing(i), from = this.me.at.clone(), far = Math.min(3, Math.abs(i - this.here)); this.here = i;
    this.me.face(to, 0.12); this.me.play('charge', { fade: 0.08 }); const aura = this.show.aura(this.me, POWER.w, { wide: 3.6, high: 4.8 }); aura.grow(1, 0.2); sound('charge', { rate: 1.6, volume: 0.7 }); await wait(0.3);
    sound('blastoff'); this.fx.gale(from, { n: 14, size: 0.24, speed: 7 }); this.show.wave(from.clone(), { colour: POWER.w[1], size: 4 }); this.show.lines(0.6, 0.08); this.me.play('fly', { fade: 0.06 }); let next = 0;
    await tween(0.42 + 0.12 * far, (t) => { this.me.at.lerpVectors(from, to, t); this.me.at.y += (2.4 + 0.5 * far) * 4 * t * (1 - t); this.me.body.rotation.x = 0.35 - 0.9 * t; if (t > next) { next += 0.09 / far; this.show.ghost(this.me); } if (Math.random() < 0.8) this.fx.sparkle(this.me.point(0.4), { n: 2, colours: POWER.w, speed: 0.5, up: 0, gravity: 1, size: 0.14 }); }, ease.smooth);
    this.me.body.rotation.x = 0; this.me.at.copy(this.#footing(i)); this.flying = false; this.me.play('kneel', { fade: 0.03 }); sound('land'); sound('hit_big', { volume: 0.5 }); this.jolt = 0.2; this.show.lines(0, 0.25); this.fx.gale(to, { n: 18, size: 0.24, speed: 7 }); this.show.wave(to.clone().setY(to.y + 0.05), { colour: POWER.w[1], size: 4.5 }); aura.end(0.4);
    this.me.turn(this.me.home, 0.2); this.busy = false; this.#ready(); if (!stop.king.mood || stop.king.mood !== 'kneel') stop.king.act('roar'); await wait(0.4); if (!this.busy) this.me.idle();
  }

  update(dt) {
    const p = this.plan, c = this.camera; this.view.lerp(this.goal, 1 - Math.exp(-4.5 * dt)); c.position.copy(p.place(this.view)); if (this.zoom) c.position.lerp(p.close(this.spot, 0.42), this.zoom); this.jolt *= Math.exp(-6 * dt); const j = () => (Math.random() - 0.5) * this.jolt; c.position.add(V(j(), j(), j()));
    if (!this.busy && !this.zoom && (this.dares -= dt) < 0) { this.dares = rand(3.5, 5.5); this.#dare(); }
    for (const [k, s] of this.stops.entries()) {
      const here = k === this.here, beat = 0.5 + 0.5 * Math.sin(clock.now * 3.6 + k * 1.3), much = here ? 0.95 : s.open ? 0.55 + 0.45 * beat : 0, u = s.halo.material.uniforms; s.group.position.y = s.at.y + 0.12 * Math.sin(clock.now * 0.8 + k * 1.7); if (here && !this.flying && this.me) this.me.at.y = s.group.position.y + 0.02;
      u.much.value += (much - u.much.value) * Math.min(1, 8 * dt); u.colour.value.set(here ? HERE : OPEN); u.bold.value = here ? 1 : 0; s.badge.visible = s.open && !here; s.badge.scale.setScalar(2.5 + 0.35 * beat); if (s.lock) s.lock.position.y = 2.6 + 0.15 * Math.sin(clock.now * 2 + k); for (const a of s.people) a.update(dt);
    }
    if (this.annex) annex.update?.(dt); this.me?.update(dt); this.drift?.(dt); this.fx.update(dt);
  }

  close() { dropAll(); this.show.close(); for (const a of this.actors) a.dispose(); this.me?.dispose(); }

  // ---- touch and mouse: tap an island to go there; swipe to look around when there are more than the picture holds ----

  press(ray, x, y) { this.grab = { x, y, from: this.goal.clone(), moved: 0 }; }
  pull(ray, x, y) { const g = this.grab; if (!g) return; g.moved = Math.max(g.moved, Math.hypot(g.x - x, g.y - y)); if (this.plan.scrolls) this.goal = this.plan.keep(g.from.clone().add(new THREE.Vector2(g.x - x, y - g.y).multiplyScalar(this.plan.unit))); }
  cancel() { this.grab = null; }
  release(ray) {
    const g = this.grab; this.grab = null; if (!g || (g.moved > 12 && this.plan.scrolls)) return; // without scrolling, a clumsy tap that slides a little still counts
    let best = -1, near = 5.2; this.stops.forEach((s, i) => { const d = ray.distanceToPoint(s.at.clone().add(V(0, 0.9, 0))); if (d < near) { near = d; best = i; } });
    if (this.annex && !this.busy && ray.distanceToPoint(this.annex.position.clone().add(V(0, 0.6, 0))) < Math.min(3.2, near)) return annex.tap(this.app, this); if (best >= 0) this.travel(best);
  }
}
