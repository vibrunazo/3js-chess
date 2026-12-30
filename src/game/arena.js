// The training arena, where the side missions are fought: a round stone stage that floats in the morning sky, with a red
// gate, a gong, drums, banners and straw men to practise on. Made of simple shapes here, without a model file.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ducking, sortOut } from './scenery.js';
import { toon } from './toon.js';

/** What a village has in villages.js, as far as a match needs it. */
export const ARENA = { id: 'arena', tiles: ['#f4e6c8', '#7f8fb8'], frame: '#5e2432', sky: ['#0d3a7a', '#3fb6d8', '#ffe9b8'], light: ['#ffffff', '#8f8a9c', '#fff0d2'], step: 'stone' };

const RED = '#b8302a', DARK = '#3a2430', STONE = '#8b94ac', PALE = '#aab2c6', ROCK = '#6f7088', GOLD = '#e8b23a', STRAW = '#e2b860', WOOD = '#8a5a3a', CLOTH = '#1f5fd0', HOT = '#ffd36a';

/** Shapes gathered into two meshes: painted things, and things that glow. */
class Heap {
  solid = []; bright = [];
  add(geometry, colour, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], glow = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), c = new THREE.Color(colour).toArray(), n = g.attributes.position.count; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    g.deleteAttribute('uv'); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); (glow ? this.bright : this.solid).push(g); return this;
  }
  build() {
    const group = new THREE.Group(), solid = new THREE.Mesh(mergeGeometries(this.solid), ducking(toon({ shine: 0.06 }))); solid.castShadow = solid.receiveShadow = true; group.add(solid);
    if (this.bright.length) group.add(new THREE.Mesh(mergeGeometries(this.bright), ducking(new THREE.MeshBasicMaterial({ vertexColors: true })))); sortOut(group); return group;
  }
}

const box = new THREE.BoxGeometry(1, 1, 1), pole = (top, bottom, around = 8) => new THREE.CylinderGeometry(top, bottom, 1, around), rock = new THREE.DodecahedronGeometry(1, 0), gem = new THREE.OctahedronGeometry(1, 0);
const ring = (inner, outer, around) => new THREE.RingGeometry(inner, outer, around, 1).rotateX(-Math.PI / 2);

/** The gate: two posts that lean towards each other, under a double beam that curves up at its ends. */
function gate(h, [x, y, z], turn = 0, k = 1) {
  const c = Math.cos(turn), s = Math.sin(turn), put = (g, colour, [u, v, w], size, lean = 0) => h.add(g, colour, { at: [x + (u * c + w * s) * k, y + v * k, z + (w * c - u * s) * k], turn: [0, turn, lean], size: size.map((q) => q * k) });
  for (const m of [-1, 1]) { put(pole(0.24, 0.3), RED, [m * 2.3, 1.9, 0], [1, 3.8, 1], m * 0.05); put(pole(0.36, 0.42), DARK, [m * 2.4, 0.2, 0], [1, 0.4, 1]); put(box, DARK, [m * 2.65, 4.12, 0], [1.5, 0.26, 0.7], m * 0.16); put(box, RED, [m * 2.35, 3.86, 0], [1.3, 0.26, 0.46], m * 0.1); }
  put(box, DARK, [0, 4.0, 0], [4.4, 0.26, 0.7]); put(box, RED, [0, 3.76, 0], [4.4, 0.28, 0.46]); put(box, RED, [0, 2.95, 0], [5.1, 0.28, 0.32]); put(box, GOLD, [0, 3.36, 0.06], [0.7, 0.56, 0.36]);
}

function lantern(h, [x, y, z], k = 1) { for (const [g, colour, up, size, glow] of [[pole(0.34, 0.42, 6), ROCK, 0.12, [1, 0.24, 1]], [pole(0.15, 0.2, 6), STONE, 0.6, [1, 0.75, 1]], [pole(0.36, 0.24, 6), STONE, 1.05, [1, 0.18, 1]], [pole(0.22, 0.22, 6), HOT, 1.31, [1, 0.36, 1], true], [pole(0.05, 0.5, 6), ROCK, 1.62, [1, 0.3, 1]]]) h.add(g, colour, { at: [x, y + up * k, z], size: size.map((q) => q * k), glow }); }

/** A straw man on a post, with arms of wood and a target on its belly. */
export function dummy(h, [x, y, z], turn = 0, k = 1) {
  const c = Math.cos(turn), s = Math.sin(turn), put = (g, colour, [u, v, w], size, tilt = [0, turn, 0]) => h.add(g, colour, { at: [x + (u * c + w * s) * k, y + v * k, z + (w * c - u * s) * k], turn: tilt, size: size.map((q) => q * k) });
  put(pole(0.09, 0.11, 6), WOOD, [0, 0.5, 0], [1, 1, 1]); put(pole(0.3, 0.36, 9), STRAW, [0, 1.05, 0], [1, 0.8, 1]); put(pole(0.24, 0.24, 9), STRAW, [0, 1.68, 0], [1, 0.36, 1]); put(box, WOOD, [0, 1.25, 0], [1.4, 0.12, 0.12]); for (const v of [0.8, 1.3]) put(pole(0.38, 0.38, 9), RED, [0, v, 0], [1, 0.08, 1]); put(pole(0.26, 0.26, 9), RED, [0, 1.62, 0], [1, 0.07, 1]);
}

function banner(h, [x, z], colour) { h.add(pole(0.08, 0.1, 6), WOOD, { at: [x, 1.9, z], size: [1, 3.8, 1] }); h.add(box, WOOD, { at: [x + 0.42, 3.55, z], size: [0.95, 0.08, 0.08] }); h.add(box, colour, { at: [x + 0.45, 2.45, z], size: [0.8, 2.1, 0.05] }); h.add(box, GOLD, { at: [x + 0.45, 1.5, z], size: [0.8, 0.14, 0.07] }); h.add(gem, GOLD, { at: [x + 0.45, 2.7, z], size: [0.24, 0.34, 0.06] }); }

/** The rock under a stage, and stones that float around it. */
function under(h, r, stones) {
  h.add(pole(r, r * 0.86, 14), STONE, { at: [0, -0.35, 0], size: [1, 0.7, 1] }); h.add(pole(r * 0.86, r * 0.6, 9), ROCK, { at: [0, -1.5, 0], size: [1, 1.7, 1] }); h.add(pole(r * 0.6, r * 0.1, 7), '#6d5f72', { at: [0, -3.9 - r * 0.1, 0], turn: [0, 0.4, 0], size: [1, 3.2 + r * 0.2, 1] });
  for (const [a, d, y, k] of stones) { const at = [Math.cos(a) * d, y, Math.sin(a) * d]; h.add(rock, ROCK, { at, turn: [a, a * 2, 0], size: [k, k * 0.8, k] }); h.add(gem, '#7fe9ff', { at: [at[0], y + k * 1.1, at[2]], size: [k * 0.28, k * 0.55, k * 0.28], glow: true }); }
}

/** The stage of a mission; the board lies in its middle. */
export function arena() {
  const h = new Heap(); under(h, 9.8, [[0.2, 11.6, 0.4, 0.8], [1.1, 12.4, -1.2, 1.1], [2.2, 12, -0.3, 0.7], [3.0, 11.8, 0.6, 0.9], [3.9, 12.6, 1.2, 1.2], [5.4, 12.4, 0.9, 1.0]]);
  h.add(ring(0, 6.55, 40), PALE, { at: [0, 0.01, 0] }); h.add(ring(6.55, 6.95, 40), RED, { at: [0, 0.02, 0] }); h.add(ring(6.95, 9.1, 40), STONE, { at: [0, 0.01, 0] }); for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * Math.PI * 2; h.add(box, '#717a94', { at: [Math.cos(a) * 8.0, 0.012, Math.sin(a) * 8.0], turn: [0, -a, 0], size: [2.1, 0.03, 0.07] }); }
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2; if (Math.sin(a) < -0.9) continue; h.add(box, i % 2 ? RED : '#8f2622', { at: [Math.cos(a) * 9.4, 0.22, Math.sin(a) * 9.4], turn: [0, -a + Math.PI / 2, 0], size: [2.4, 0.44, 0.36] }); } // a low wall, open under the gate
  gate(h, [0, 0, -8.3]); for (const [x, z] of [[-6.1, -5.2], [6.1, -5.2], [-6.3, 5], [6.3, 5]]) lantern(h, [x, 0, z], 1.15);
  // the gong, and two drums across from it
  for (const x of [-7.75, -5.95]) h.add(box, WOOD, { at: [x, 1.1, -7.0], size: [0.18, 2.2, 0.18] }); h.add(box, WOOD, { at: [-6.85, 2.25, -7.0], size: [2.4, 0.2, 0.24] }); h.add(pole(0.78, 0.78, 20), GOLD, { at: [-6.85, 1.2, -7.0], turn: [Math.PI / 2 - 0.12, 0, 0], size: [1, 0.12, 1] }); h.add(pole(0.28, 0.28, 14), '#b9832a', { at: [-6.85, 1.2, -6.93], turn: [Math.PI / 2 - 0.12, 0, 0], size: [1, 0.14, 1] });
  for (const [x, z, k] of [[6.3, -7.2, 1], [7.7, -6.4, 0.72]]) { h.add(pole(0.7, 0.7, 14), RED, { at: [x, 0.95 * k, z], turn: [1.05, 0, -0.2], size: [k, 1.0 * k, k] }); h.add(pole(0.64, 0.64, 14), '#f6ecd4', { at: [x + 0.1 * k, 0.95 * k + 0.26 * k, z + 0.45 * k], turn: [1.05, 0, -0.2], size: [k, 0.08, k] }); h.add(box, WOOD, { at: [x, 0.22 * k, z], size: [1.2 * k, 0.44 * k, 0.8 * k] }); }
  banner(h, [-8.3, -3.4], CLOTH); banner(h, [7.3, -3.4], '#c9302a'); banner(h, [-8.5, 1.6], CLOTH); banner(h, [7.6, 1.6], '#c9302a'); dummy(h, [-7.3, 0, 3.6], 0.9); dummy(h, [7.2, 0, 3.7], -0.8); return h.build();
}

/** The same place in small, for the islet on the map: the gate behind a round stage. `r` is its radius. */
export function islet(r) {
  const h = new Heap(); under(h, r, [[0.1, r * 1.05, 0.3, 0.26], [2.6, r * 1.0, 0.5, 0.2]]); h.add(ring(0, r * 0.62, 28), PALE, { at: [0, 0.01, 0] }); h.add(ring(r * 0.62, r * 0.7, 28), RED, { at: [0, 0.02, 0] }); h.add(ring(r * 0.7, r * 0.96, 28), STONE, { at: [0, 0.01, 0] });
  gate(h, [0, 0, -r * 0.56], 0, 0.6); lantern(h, [-r * 0.78, 0, r * 0.12], 0.62); lantern(h, [r * 0.78, 0, r * 0.12], 0.62); dummy(h, [r * 0.34, 0, r * 0.02], -0.5, 0.92); return h.build();
}
