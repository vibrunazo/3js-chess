// The chess board: squares, markers, who stands where, and which square a finger points at.
import * as THREE from 'three';
import { Actor } from './actor.js';
import { PIECES } from './assets.js';
import { clock, ease, rand, tween, wait } from './clock.js';

export const TOP = 0.2; // height of the squares above the island
const FILES = 'abcdefgh';

export const spot = (square) => new THREE.Vector3(FILES.indexOf(square[0]) - 3.5, TOP, 4.5 - +square[1]);
const nameAt = (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? FILES[Math.floor(x + 4)] + (8 - Math.floor(z + 4)) : null);

const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
const paint = (colour, opacity) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

export class Board {
  constructor(scene, village) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    this.actors = new Map(); this.benched = { w: [], b: [] };
    const [light, dark] = village.tiles, tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.985, 0.16, 0.985), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 64);
    const at = new THREE.Matrix4(), colour = new THREE.Color();
    for (let i = 0; i < 64; i++) {
      const x = i % 8, z = i >> 3;
      tiles.setMatrixAt(i, at.makeTranslation(x - 3.5, TOP - 0.08, z - 3.5));
      colour.set((x + z) % 2 ? dark : light).offsetHSL(0, 0, rand(-0.012, 0.012)); tiles.setColorAt(i, colour);
    }
    tiles.receiveShadow = true; this.group.add(tiles);
    const wood = new THREE.MeshStandardMaterial({ color: village.frame, roughness: 0.9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.14, 8.1), wood); base.position.y = 0.09; this.group.add(base);
    for (const [x, z, w, d] of [[0, 4.2, 8.8, 0.4], [0, -4.2, 8.8, 0.4], [4.2, 0, 0.4, 8.8], [-4.2, 0, 0.4, 8.8]]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), wood); rim.position.set(x, 0.12, z); rim.castShadow = rim.receiveShadow = true; this.group.add(rim);
    }
    for (const x of [-4.2, 4.2]) for (const z of [-4.2, 4.2]) { const knob = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), wood); knob.position.set(x, 0.3, z); knob.castShadow = true; this.group.add(knob); }

    this.marks = new THREE.Group(); this.group.add(this.marks);
    this.shapes = {
      move: [flat(new THREE.CircleGeometry(0.2, 28)), paint('#38d07c', 0.95)],
      take: [flat(new THREE.RingGeometry(0.33, 0.48, 36)), paint('#ff4b3e', 0.95)],
      chosen: [flat(new THREE.PlaneGeometry(0.98, 0.98)), paint('#ffe34d', 0.75)],
      last: [flat(new THREE.PlaneGeometry(0.98, 0.98)), paint('#fff3a0', 0.4)],
      danger: [flat(new THREE.PlaneGeometry(0.98, 0.98)), paint('#ff3b30', 0.6)],
      hint: [flat(new THREE.RingGeometry(0.28, 0.48, 6)), paint('#46c8ff', 0.95)],
    };
  }

  mark(kind, square) {
    const [geometry, material] = this.shapes[kind], m = new THREE.Mesh(geometry, material);
    m.position.copy(spot(square)); m.position.y += kind === 'last' ? 0.004 : kind === 'move' || kind === 'take' ? 0.02 : 0.01;
    m.userData = { kind, square, born: clock.now }; m.renderOrder = 1; this.marks.add(m); return m;
  }

  unmark(...kinds) { for (const m of [...this.marks.children]) if (!kinds.length || kinds.includes(m.userData.kind)) m.removeFromParent(); }

  update(dt) {
    for (const m of this.marks.children) {
      const { kind, born } = m.userData, t = clock.now - born;
      if (kind === 'last' || kind === 'chosen') continue;
      m.scale.setScalar(kind === 'danger' ? 1 : Math.min(1, t * 6) * (1 + 0.1 * Math.sin(t * 5)));
    }
    this.shapes.danger[1].opacity = 0.45 + 0.25 * Math.sin(clock.now * 7);
    for (const a of this.actors.values()) a.update(dt);
    for (const list of Object.values(this.benched)) for (const a of list) a.update(dt);
  }

  get all() { return [...this.actors.values()]; }
  side(side) { return this.all.filter((a) => a.side === side); }
  king(side) { return this.all.find((a) => a.side === side && a.piece === 'king'); }

  put(actor, square) { this.actors.set(square, actor); actor.square = square; actor.at.copy(spot(square)); this.group.add(actor.group); }

  /** Moves a piece in the books only; its body is moved by whoever animates it. */
  reseat(from, to) { const a = this.actors.get(from); this.actors.delete(from); this.actors.set(to, a); a.square = to; return a; }

  /** Fills the board from a chess.js position. armies = { w: village id, b: village id }. */
  async setup(chess, armies, hats = []) {
    for (const a of [...this.all, ...this.benched.w, ...this.benched.b]) a.dispose();
    this.actors.clear(); this.benched = { w: [], b: [] }; this.unmark();
    const jobs = []; let pawns = 0;
    for (const row of chess.board()) for (const p of row) if (p) jobs.push(Actor.make(armies[p.color], PIECES[p.type], p.color).then((a) => {
      this.put(a, p.square);
      if (p.color === 'w' && a.piece === 'pawn' && hats.length) return a.wear(hats[pawns++ % hats.length]);
    }));
    for (const m of chess.history({ verbose: true })) if (m.captured) { const side = m.color === 'w' ? 'b' : 'w'; jobs.push(Actor.make(armies[side], PIECES[m.captured], side).then((a) => this.bench(a, true))); }
    await Promise.all(jobs);
  }

  /** A captured piece sits down beside the board, small and grumpy. */
  bench(actor, quiet = false) {
    const list = this.benched[actor.side], i = list.length; list.push(actor);
    actor.reset(); actor.square = null; actor.disc.visible = actor.sign.visible = false;
    const x = actor.side === 'b' ? 1 : -1, big = actor.side === 'b' ? -1 : 1; // the enemy's losses sit on the right, ours on the left
    actor.at.set(x * (4.85 + 0.55 * (i % 2) ), 0.02, big * (3.6 - Math.floor(i / 2) * 0.95 - 0.3 * (i % 2)) * -1 * x);
    actor.group.rotation.y = -x * Math.PI / 2 + 0.7 * x; actor.group.scale.setScalar(0.62); this.group.add(actor.group);
    actor.mood = actor.large ? 'sad' : 'Sit_Floor_Idle'; actor.idle(0);
    if (!quiet) tween(0.35, (t) => actor.group.scale.setScalar(0.62 * Math.max(0.01, t)), ease.back);
  }

  /** Everyone drops in from the sky, row by row. */
  async arrive(land) {
    await Promise.all(this.all.map(async (a) => {
      const at = a.at.clone(), row = Math.abs(a.at.z) < 3 ? 0 : 1, delay = (a.side === 'w' ? 0 : 0.75) + row * 0.35 + (a.at.x + 3.5) * 0.045;
      a.group.visible = false; await wait(delay); a.group.visible = true; a.play('dangle');
      await tween(0.42, (t) => { a.at.y = at.y + 5 * (1 - t); }, ease.in);
      a.at.copy(at); land?.(a); a.idle(); await a.squash(0.22, 0.6);
    }));
  }

  /** What a ray points at: { square: on the floor, actor: the character it hits first }. */
  aim(ray) {
    const floor = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), new THREE.Vector3());
    let actor = null, near = Infinity; const box = new THREE.Box3(), hit = new THREE.Vector3();
    for (const a of this.actors.values()) {
      box.min.set(a.at.x - 0.27, a.at.y, a.at.z - 0.27); box.max.set(a.at.x + 0.27, a.at.y + a.height, a.at.z + 0.27);
      if (ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < near) { near = hit.distanceTo(ray.origin); actor = a; }
    }
    return { square: floor && nameAt(floor.x, floor.z), floor, actor };
  }

  dispose() { this.group.removeFromParent(); }
}
