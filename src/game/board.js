// The chess board: squares, markers, who stands where, and which square a finger points at.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Actor } from './actor.js';
import { PIECES } from './assets.js';
import { POWER, toon } from './toon.js';
import { clock, ease, rand, tween, wait } from './clock.js';

export const TOP = 0.2; // height of the squares above the island
const FILES = 'abcdefgh';

export const spot = (square) => new THREE.Vector3(FILES.indexOf(square[0]) - 3.5, TOP, 4.5 - +square[1]);
const RIM = 0.5; // a finger on the frame means the square beside it
const nameAt = (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? FILES[Math.floor(x + 4)] + (8 - Math.floor(z + 4)) : null);

const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
const paint = (colour, opacity) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
/** Paint that only shows where something stands in front of it. */
const through = (colour, opacity) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, depthFunc: THREE.GreaterDepth });

export class Board {
  constructor(scene, village) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group);
    this.actors = new Map(); this.benched = { w: [], b: [] };
    const [light, dark] = village.tiles, tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.985, 0.16, 0.985), toon({ vertexColors: false, shine: 0 }), 64);
    const at = new THREE.Matrix4(), colour = new THREE.Color();
    for (let i = 0; i < 64; i++) {
      const x = i % 8, z = i >> 3;
      tiles.setMatrixAt(i, at.makeTranslation(x - 3.5, TOP - 0.08, z - 3.5));
      colour.set((x + z) % 2 ? dark : light).offsetHSL(0, 0, rand(-0.012, 0.012)); tiles.setColorAt(i, colour);
    }
    tiles.receiveShadow = true; this.group.add(tiles);
    const wood = toon({ vertexColors: false, color: new THREE.Color(village.frame).multiplyScalar(0.7), shine: 0.1 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.14, 8.1), wood); base.position.y = 0.09; this.group.add(base);
    for (const [x, z, w, d] of [[0, 4.2, 8.8, 0.4], [0, -4.2, 8.8, 0.4], [4.2, 0, 0.4, 8.8], [-4.2, 0, 0.4, 8.8]]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), wood); rim.position.set(x, 0.12, z); rim.castShadow = rim.receiveShadow = true; this.group.add(rim);
    }
    for (const x of [-4.2, 4.2]) for (const z of [-4.2, 4.2]) { // a burning crystal on every corner, in the colour of the army on that side
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 6), wood), gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: POWER[z > 0 ? 'w' : 'b'][1] })); foot.position.set(x, 0.2, z); foot.castShadow = true; gem.position.set(x, 0.72, z); this.group.add(foot, gem); (this.gems ??= []).push(gem);
    }

    this.marks = new THREE.Group(); this.group.add(this.marks);
    const ring = (r, w, n = 4) => flat(new THREE.RingGeometry(r - w, r, n, 1, Math.PI / 4)), join = (...all) => mergeGeometries(all.map((g) => g.toNonIndexed()));
    this.shapes = {
      move: [join(ring(0.3, 0.07), flat(new THREE.CircleGeometry(0.12, 4))), paint('#58d3ff', 0.95)],
      take: [join(ring(0.66, 0.13), ...[0, 1, 2, 3].map((i) => flat(new THREE.CircleGeometry(0.13, 3)).translate(0, 0, 0.36).rotateY(i * Math.PI / 2))), paint('#ff2d2d', 0.95)],
      chosen: [join(flat(new THREE.PlaneGeometry(0.98, 0.98)).scale(0.72, 1, 0.72), ring(0.69, 0.08)), paint('#4fc3ff', 0.75)],
      last: [flat(new THREE.PlaneGeometry(0.98, 0.98)), paint('#ffe27a', 0.34)],
      danger: [flat(new THREE.PlaneGeometry(0.98, 0.98)), paint('#ff2d2d', 0.6)],
      hint: [join(ring(0.68, 0.12), ring(0.42, 0.06)), paint('#ffd84a', 0.95)],
      // side missions: where a king can run at once and later, whom it is about, and where a pawn becomes a queen
      flee: [flat(new THREE.PlaneGeometry(0.94, 0.94)), paint('#ff2d2d', 0.5)],
      later: [flat(new THREE.PlaneGeometry(0.94, 0.94)), paint('#ff5a2d', 0.2)],
      aim: [join(ring(0.7, 0.07), ...[0, 1, 2, 3].map((i) => flat(new THREE.CircleGeometry(0.11, 3)).translate(0, 0, 0.44).rotateY(i * Math.PI / 2))), paint('#ff2d2d', 0.95)],
      gate: [join(ring(0.7, 0.1), ring(0.5, 0.05), ring(0.34, 0.05)), paint('#ffd84a', 0.95)],
    };
    // the same marks seen through whoever stands in front of them, on an ink edge: [edge, its paint, the mark's paint]
    const edge = through('#130f1c', 0.8); this.ghosts = { move: [join(ring(0.36, 0.19), flat(new THREE.CircleGeometry(0.18, 4))), edge, through('#58d3ff', 1)], take: [ring(0.72, 0.25), edge, through('#ff2d2d', 1)], hint: [join(ring(0.72, 0.2), ring(0.46, 0.14)), edge, through('#ffd84a', 1)] };
  }

  mark(kind, square) {
    const [geometry, material] = this.shapes[kind], m = new THREE.Mesh(geometry, material);
    m.position.copy(spot(square)); m.position.y += kind === 'last' ? 0.004 : kind === 'flee' || kind === 'later' ? 0.007 : kind === 'move' || kind === 'take' ? 0.02 : 0.01;
    m.userData = { kind, square, born: clock.now }; m.renderOrder = 1; this.marks.add(m);
    if (this.ghosts[kind] && this.actors.has(square[0] + (square[1] - 1))) { const [edge, ink, colour] = this.ghosts[kind]; [[edge, ink], [geometry, colour]].forEach(([g, paint], i) => { const ghost = new THREE.Mesh(g, paint); ghost.renderOrder = 2 + i; m.add(ghost); }); } // the piece on the square before it hides it
    return m;
  }

  unmark(...kinds) { for (const m of [...this.marks.children]) if (!kinds.length || kinds.includes(m.userData.kind)) m.removeFromParent(); }

  update(dt) {
    for (const m of this.marks.children) {
      const { kind, born } = m.userData, t = clock.now - born;
      if (kind === 'last' || kind === 'chosen' || m.userData.still) continue; if (kind === 'flee' || kind === 'later') { m.scale.setScalar(Math.min(1, 0.4 + t * 5)); continue; }
      m.scale.setScalar(kind === 'danger' ? 1 : (1 + 0.5 * Math.max(0, 1 - t * 6)) * (1 + 0.05 * Math.sin(t * 6))); if (kind === 'move') m.rotation.y = t * 1.2;
    }
    this.gems.forEach((g, i) => { g.rotation.y += dt * 0.9; g.position.y = 0.74 + 0.05 * Math.sin(clock.now * 1.6 + i); });
    this.shapes.danger[1].opacity = 0.45 + 0.25 * Math.sin(clock.now * 7);
    for (const a of this.actors.values()) a.update(dt);
    for (const a of this.beaten) a.update(dt);
    for (const list of Object.values(this.benched)) for (const a of list) a.update(dt);
  }

  /** Whoever is being taken stands on no square any more, but still has a scene to play. */
  beaten = new Set();

  get all() { return [...this.actors.values()]; }
  side(side) { return this.all.filter((a) => a.side === side); }
  king(side) { return this.all.find((a) => a.side === side && a.piece === 'king'); }

  put(actor, square) { this.actors.set(square, actor); actor.square = square; actor.at.copy(spot(square)); this.group.add(actor.group); }

  /** Moves a piece in the books only; its body is moved by whoever animates it. */
  reseat(from, to) { const a = this.actors.get(from); this.actors.delete(from); this.actors.set(to, a); a.square = to; return a; }

  /** Fills the board from a chess.js position. armies = { w: village id, b: village id }. */
  async setup(chess, armies, gear = []) {
    for (const a of [...this.all, ...this.benched.w, ...this.benched.b]) a.dispose();
    this.actors.clear(); this.benched = { w: [], b: [] }; this.unmark();
    const jobs = []; let pawns = 0;
    for (const row of chess.board()) for (const p of row) if (p) jobs.push(Actor.make(armies[p.color], PIECES[p.type], p.color).then((a) => {
      this.put(a, p.square);
      if (p.color === 'w' && a.piece === 'pawn' && gear.length) return a.wear(gear[pawns++ % gear.length]);
    }));
    for (const m of chess.history({ verbose: true })) if (m.captured) { const side = m.color === 'w' ? 'b' : 'w'; jobs.push(Actor.make(armies[side], PIECES[m.captured], side).then((a) => this.bench(a, true))); }
    await Promise.all(jobs);
  }

  /** A beaten piece kneels beside the board. */
  bench(actor, quiet = false) {
    const list = this.benched[actor.side], i = list.length; list.push(actor);
    actor.reset(); actor.square = null; actor.disc.visible = actor.sign.visible = false;
    const x = actor.side === 'b' ? 1 : -1, big = actor.side === 'b' ? -1 : 1; // the enemy's losses sit on the right, ours on the left
    actor.at.set(x * (4.85 + 0.55 * (i % 2) ), 0.02, big * (3.6 - Math.floor(i / 2) * 0.95 - 0.3 * (i % 2)) * -1 * x);
    actor.group.rotation.y = -x * Math.PI / 2 + 0.7 * x; actor.group.scale.setScalar(0.62); this.group.add(actor.group);
    actor.mood = 'kneel'; actor.idle(0);
    if (!quiet) tween(0.35, (t) => actor.group.scale.setScalar(0.62 * Math.max(0.01, t)), ease.back);
  }

  /** Everyone comes down in a bolt of light, row by row. */
  async arrive(fx, land) {
    await Promise.all(this.all.map(async (a) => {
      const at = a.at.clone(), row = Math.abs(a.at.z) < 3 ? 0 : 1, colours = POWER[a.side], delay = (a.side === 'w' ? 0 : 0.7) + row * 0.32 + (a.at.x + 3.5) * 0.045;
      a.group.visible = false; await wait(delay); a.group.visible = true; a.play('fly', { fade: 0 });
      await tween(0.24, (t) => { a.at.y = at.y + 6 * (1 - t); if (Math.random() < 0.5) fx.rise(a.at, { n: 1, colours, spread: 0.2 }); }, ease.in);
      a.at.copy(at); land?.(a); a.play('kneel', { fade: 0.02 }); await wait(0.32); a.idle(0.25);
    }));
  }

  /** Arrows of light run from one square to another, three times. leap: in an arc, the way a knight goes. */
  stream(from, to, leap = false) {
    const a = spot(from), b = spot(to), n = Math.max(3, Math.round(a.distanceTo(b) * 2.4)), g = flat(new THREE.ShapeGeometry(new THREE.Shape([[0, 0.2], [0.17, -0.02], [0.17, -0.16], [0, 0.05], [-0.17, -0.16], [-0.17, -0.02]].map(([x, y]) => new THREE.Vector2(x, y))))), way = Math.atan2(a.x - b.x, a.z - b.z), arrows = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.order = 'YXZ'; m.renderOrder = 4; this.marks.add(m); m.userData = { kind: 'hint', born: clock.now, still: true }; return m; });
    tween(2.6, (t) => arrows.forEach((m, i) => { const k = (i / n + t * 2.2) % 1; m.position.lerpVectors(a, b, k); m.position.y += 0.06 + (leap ? 3.2 * k * (1 - k) : 0); m.rotation.set(leap ? Math.atan2(3.2 * (1 - 2 * k), a.distanceTo(b)) : 0, way, 0); m.material.opacity = Math.min(1, 5 * k, 5 * (1 - k)) * Math.min(1, (1 - t) * 6); m.scale.setScalar(1.1); }), ease.linear).then(() => arrows.forEach((m) => m.removeFromParent()));
  }

  /** What a ray points at: { square: on the floor, floor: the point there, actors: the characters it goes through, nearest first, actor: the nearest }. */
  aim(ray) {
    const floor = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), new THREE.Vector3()), box = new THREE.Box3(), hit = new THREE.Vector3(), hits = [];
    for (const a of this.actors.values()) {
      box.min.set(a.at.x - 0.27, a.at.y, a.at.z - 0.27); box.max.set(a.at.x + 0.27, a.at.y + a.height, a.at.z + 0.27);
      if (ray.intersectBox(box, hit)) hits.push([hit.distanceTo(ray.origin), a]);
    }
    const actors = hits.sort((p, q) => p[0] - q[0]).map(([, a]) => a); return { square: floor && nameAt(floor.x, floor.z), floor, actors, actor: actors[0] ?? null };
  }

  /** Which of the squares in `goals` (a Set) somebody means who has chosen a piece and points there; null for none of them.
   *  Characters are taller than a square is deep, so they often stand in front of one. The chosen piece, and an enemy that
   *  is out of reach, let the finger through. One that could be meant itself only does so on the mark that shows through it.
   *  dropping: the piece is dragged there, so nobody means another one of their own. */
  goal({ floor, actors }, chosen, goals, dropping = false) {
    if (!floor) return null; const inside = (v) => (Math.abs(v) < 4 + RIM ? THREE.MathUtils.clamp(v, -3.99, 3.99) : v), square = nameAt(inside(floor.x), inside(floor.z));
    const rival = actors.find((a) => a !== chosen && (a.side === chosen.side ? !dropping : goals.has(a.square)));
    if (goals.has(square) && (!rival || rival.square === square || floor.distanceTo(spot(square)) < 0.36)) return square;
    return rival && goals.has(rival.square) ? rival.square : null;
  }

  dispose() { this.group.removeFromParent(); }
}
