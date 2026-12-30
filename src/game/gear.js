// The prizes in the treasure chests: things a pawn wears on its head or on its back. Each is measured from the top of
// the head, 0.5 being about as wide as a skull; the back hangs at y -0.9.
import * as THREE from 'three';
import { Forge } from './heroes/forge.js';
import { inkNormals } from './toon.js';

const HOT = 'GLOW#ffd84a', turnAll = (n, f) => { for (let i = 0; i < n; i++) f(i / n * Math.PI * 2, i); };
const wing = (f, feathers, colour) => f.both((f) => { for (const [y, l, up] of feathers) f.spike([0.12, y, -0.62], [0.12 + l, y + up, -0.95], 0.13, colour, 'x', { sides: 4, flat: 0.35, bend: [0, 0.12, 0] }); });

const MAKE = {
  /** hair of golden fire */
  blaze(f) { for (const [x, y, z, l] of [[0, 1, 0.5, 0.75], [0.6, 1, 0.3, 0.8], [-0.6, 1, 0.3, 0.8], [0, 1, -0.2, 1.05], [0.7, 0.8, -0.5, 0.9], [-0.7, 0.8, -0.5, 0.9], [0, 0.6, -1, 0.95], [1, 0.3, 0, 0.6], [-1, 0.3, 0, 0.6]]) { const n = Math.hypot(x, y, z); f.spike([x / n * 0.3, y / n * 0.3 - 0.35, z / n * 0.3], [x / n * (0.35 + l), y / n * (0.35 + l) - 0.3, z / n * (0.35 + l)], 0.22, HOT, 'x', { bend: [0, 0.14, 0] }); } },
  /** two demon horns */
  horns(f) { f.both((f) => { f.spike([0.3, -0.12, 0.05], [0.62, 0.62, -0.1], 0.14, '#2b2030', 'x', { bend: [0.2, 0, 0] }); f.ring([0.33, -0.06, 0.05], 0.13, 0.04, '#d8a22a', 'x', { turn: [80, 0, -25], around: 10 }); }); },
  /** a samurai's helmet with a crescent */
  kabuto(f) { f.ball([0, -0.22, -0.03], [0.6, 0.46, 0.6], '#a01f2c', 'x', { detail: 2 }); f.ring([0, -0.26, 0], 0.59, 0.07, '#d8a22a', 'x', { turn: [90, 0, 0] }); f.both((f) => { f.spike([0.05, -0.05, 0.6], [0.62, 0.72, 0.5], 0.1, HOT, 'x', { bend: [0.22, -0.08, 0], flat: 0.4 }); f.plate([[0, 0], [0.24, 0.06], [0.2, -0.3], [0.02, -0.26]], 0.05, '#a01f2c', 'x', { at: [0.5, -0.3, 0.12], turn: [0, 60, 0] }); }); for (const y of [-0.36, -0.52]) f.ring([0, y, -0.1], 0.6, 0.06, '#7d1722', 'x', { turn: [90, 0, 180], arc: Math.PI, sides: 4 }); },
  /** wings of light */
  wings(f) { wing(f, [[-0.75, 1.25, 0.75], [-0.9, 1.2, 0.35], [-1.02, 1.0, 0.0], [-1.12, 0.7, -0.3]], 'GLOW#bff1ff'); },
  /** a demon's mask, worn at the side of the head */
  oni(f) { const at = [0.5, -0.32, 0.18], o = { turn: [0, 62, 0], at }; f.plate([[-0.26, 0.26], [0.26, 0.26], [0.3, -0.02], [0.14, -0.34], [-0.14, -0.34], [-0.3, -0.02]], 0.12, '#d8232f', 'x', o); for (const s of [-1, 1]) { f.plate([[0.04, 0.0], [0.2, 0.1], [0.18, 0.0]].map(([x, y]) => [x * s, y]), 0.15, HOT, 'x', o); f.plate([[0.06, -0.14], [0.13, -0.14], [0.1, -0.29]].map(([x, y]) => [x * s, y]), 0.16, '#fff6e0', 'x', o); } f.spike([0.5, -0.1, 0.3], [0.72, 0.34, 0.42], 0.08, '#f3e6c8', 'x'); f.spike([0.6, -0.1, 0.06], [0.9, 0.3, 0.0], 0.08, '#f3e6c8', 'x'); },
  /** a captain's hat with a skull and crossed bones */
  captain(f) { f.ball([0, -0.12, 0], [0.5, 0.36, 0.5], '#241c2c', 'x', { detail: 2 }); f.plate([[-0.86, 0.02], [-0.6, 0.34], [0, 0.56], [0.6, 0.34], [0.86, 0.02], [0.5, -0.16], [0, -0.22], [-0.5, -0.16]], 0.08, '#241c2c', 'x', { at: [0, 0, 0.42], turn: [-14, 0, 0] }); f.plate([[-0.86, 0.02], [-0.5, 0.26], [0, 0.42], [0.5, 0.26], [0.86, 0.02], [0.5, -0.16], [0, -0.22], [-0.5, -0.16]], 0.08, '#241c2c', 'x', { at: [0, 0, -0.42], turn: [14, 0, 0] }); f.tube([[-0.84, 0.06, 0.48], [-0.5, 0.33, 0.44], [0, 0.55, 0.38], [0.5, 0.33, 0.44], [0.84, 0.06, 0.48]], [0.04, 0.04, 0.04, 0.04, 0.04], '#e0aa2e', 'x'); f.ball([0, 0.16, 0.5], [0.13, 0.13, 0.07], '#f7f2e6', 'x'); f.box([0, 0.03, 0.5], [0.14, 0.09, 0.09], '#f7f2e6', 'x'); for (const s of [-1, 1]) { f.box([0, 0.06, 0.48], [0.5, 0.05, 0.05], '#f7f2e6', 'x', { turn: [0, 0, 35 * s] }); f.box([0.05 * s, 0.16, 0.57], [0.055, 0.06, 0.03], '#241c2c', 'x'); } },
  /** two crossed swords on the back */
  blades(f) { for (const s of [-1, 1]) { const o = { at: [0, -0.95, -0.6 - 0.05 * s], turn: [0, 0, 38 * s] }; f.plate([[-0.07, -0.85], [0.07, -0.85], [0.07, 0.5], [-0.07, 0.5]], 0.07, '#2b2230', 'x', o); f.plate([[-0.17, 0.5], [0.17, 0.5], [0.17, 0.57], [-0.17, 0.57]], 0.1, '#e0aa2e', 'x', o); f.plate([[-0.05, 0.57], [0.05, 0.57], [0.05, 0.95], [-0.05, 0.95]], 0.08, s > 0 ? '#c1272d' : '#1f6fd8', 'x', o); } },
  /** lightning around the head */
  bolt(f) { turnAll(3, (a) => { const p = (r, y, o) => [Math.cos(a + o) * r, y, Math.sin(a + o) * r]; f.tube([p(0.62, -0.5, 0), p(0.82, -0.2, 0.3), p(0.6, -0.1, 0.5), p(0.95, 0.35, 0.8)], [0.01, 0.07, 0.06, 0.005], 'GLOW#fff27a', 'x', { sides: 4 }); }); f.both((f) => f.plate([[0, 0], [0.18, 0.28], [0.08, 0.28], [0.34, 0.72], [0.12, 0.4], [0.24, 0.4]], 0.06, 'GLOW#fff27a', 'x', { at: [0.18, -0.1, 0] })); },
  /** a crown of ice */
  frost(f) { turnAll(7, (a, i) => f.spike([Math.cos(a) * 0.42, -0.22, Math.sin(a) * 0.42], [Math.cos(a) * 0.6, i % 2 ? 0.28 : 0.55, Math.sin(a) * 0.6], 0.13, 'GLOW#aef0ff', 'x', { sides: 4 })); f.ring([0, -0.24, 0], 0.46, 0.05, '#4f9fd0', 'x', { turn: [90, 0, 0] }); },
  /** a dragon's wings */
  dragon(f) { f.both((f) => { f.tube([[0.1, -0.95, -0.55], [0.75, -0.25, -0.8], [1.5, -0.42, -0.95]], [0.07, 0.07, 0.01], '#7a1420', 'x'); f.plate([[0.1, -0.95], [0.75, -0.25], [1.5, -0.42], [1.22, -0.72], [1.12, -1.12], [0.82, -0.98], [0.62, -1.34], [0.4, -1.08]], 0.04, '#d8232f', 'x', { at: [0, 0, -0.75], turn: [0, 6, 0] }); f.spike([0.75, -0.25, -0.8], [0.82, 0.05, -0.8], 0.06, '#f3e6c8', 'x'); }); },
  /** a ring of light above the head */
  halo(f) { f.ring([0, 0.42, 0], 0.5, 0.055, HOT, 'x', { turn: [78, 0, 0], around: 28 }); turnAll(8, (a) => f.spike([Math.cos(a) * 0.52, 0.42 + Math.sin(a) * 0.1, Math.sin(a) * 0.52], [Math.cos(a) * 0.78, 0.42 + Math.sin(a) * 0.14, Math.sin(a) * 0.78], 0.05, HOT, 'x', { sides: 4 })); },
  /** a fox's mask, worn at the side */
  fox(f) { const o = { at: [-0.5, -0.3, 0.2], turn: [0, -62, 0] }; f.plate([[-0.3, 0.14], [-0.32, 0.5], [-0.1, 0.24], [0.1, 0.24], [0.32, 0.5], [0.3, 0.14], [0.2, -0.12], [0, -0.36], [-0.2, -0.12]], 0.1, '#fbf6ee', 'x', o); for (const s of [-1, 1]) { f.plate([[0.06, 0.02], [0.22, 0.12], [0.18, 0.0]].map(([x, y]) => [x * s, y]), 0.13, '#d8232f', 'x', o); f.plate([[0.2, 0.22], [0.28, 0.4], [0.17, 0.27]].map(([x, y]) => [x * s, y]), 0.12, '#d8232f', 'x', o); } f.plate([[-0.05, -0.26], [0.05, -0.26], [0, -0.35]], 0.14, '#241c2c', 'x', o); },
  /** a tall comb of spikes in violet fire */
  comet(f) { for (const [z, y, l] of [[0.36, -0.12, 0.45], [0.16, 0.0, 0.72], [-0.1, 0.0, 0.85], [-0.36, -0.1, 0.8], [-0.52, -0.34, 0.62]]) f.spike([0, y, z], [0, y + l, z - l * 0.45], 0.17, 'GLOW#c77dff', 'x', { flat: 0.6 }); },
  /** a cape of night with a high collar */
  cloak(f) { const rows = []; for (let i = 0; i < 6; i++) { const t = i / 5; rows.push(Array.from({ length: 9 }, (_, k) => { const s = k / 4 - 1; return [s * (0.42 + 0.42 * t), -0.72 - 1.35 * t + (i === 5 && k % 2 ? 0.16 : 0), -0.5 - 0.34 * t + 0.12 * s * s]; })); } f.cloth(rows, '#2b1f4a', 'x', { shade: 0.6 }); f.both((f) => f.plate([[0, 0], [0.34, 0.34], [0.38, -0.1], [0.2, -0.2]], 0.05, '#c1272d', 'x', { at: [0.18, -0.66, -0.36], turn: [0, 30, 0] })); },
  /** a skull for a helmet */
  skull(f) { f.ball([0, -0.16, -0.04], [0.56, 0.48, 0.58], '#efe8d6', 'x', { detail: 2 }); f.box([0, -0.3, 0.42], [0.62, 0.2, 0.22], '#efe8d6', 'x'); f.both((f) => { f.ball([0.22, -0.14, 0.48], [0.13, 0.12, 0.08], '#17111f', 'x'); f.ball([0.22, -0.14, 0.54], [0.05, 0.05, 0.03], 'GLOW#ff3b2f', 'x'); f.spike([0.44, 0.0, 0], [0.98, 0.42, 0.1], 0.13, '#cfc4a8', 'x', { bend: [0.05, -0.16, 0] }); }); for (const x of [-0.18, -0.06, 0.06, 0.18]) f.box([x, -0.44, 0.48], [0.08, 0.12, 0.08], '#efe8d6', 'x'); },
  /** a small moon and stars that circle the head */
  orbit(f) { f.ring([0, -0.1, 0], 0.8, 0.02, 'GLOW#8fe6ff', 'x', { turn: [72, 14, 0], around: 32, sides: 4 }); f.ring([0, -0.1, 0], 0.72, 0.02, 'GLOW#ff7ad0', 'x', { turn: [104, -18, 0], around: 32, sides: 4 }); for (const [x, y, z, r, c] of [[0.78, 0.05, 0.2, 0.13, 'GLOW#8fe6ff'], [-0.62, 0.05, 0.4, 0.1, 'GLOW#ff7ad0'], [-0.1, -0.2, -0.78, 0.12, HOT]]) f.ball([x, y, z], r, c, 'x'); },
  /** the crown of a beaten king, for whoever gave checkmate; no chest has one */
  crown(f) { f.ring([0, -0.16, 0], 0.4, 0.075, '#ffc52e', 'x', { turn: [90, 0, 0], around: 20 }); turnAll(8, (a, i) => { const c = Math.cos(a + Math.PI / 2), s = Math.sin(a + Math.PI / 2); f.spike([c * 0.4, -0.12, s * 0.4], [c * 0.53, i ? 0.28 : 0.48, s * 0.53], 0.115, '#ffc52e', 'x', { sides: 4 }); f.ball([c * 0.46, -0.15, s * 0.46], 0.055, i % 2 ? 'GLOW#ff3b5c' : 'GLOW#58d3ff', 'x', { detail: 0 }); }); },
};
export const GEAR = Object.keys(MAKE).filter((name) => name !== 'crown');
/** What hangs on the back rather than on the head, for its picture. */
export const ON_BACK = new Set(['wings', 'blades', 'dragon', 'cloak']);

const made = new Map();
/** One piece of gear as an object of its own. */
export function gear(name, paint, ink, glow) {
  if (!made.has(name)) {
    const f = new Forge(); MAKE[name](f); const part = (bright) => { const ids = f.kind.map((k, i) => ((k === 2) === bright ? i : -1)).filter((i) => i >= 0); if (!ids.length) return null; const g = new THREE.BufferGeometry(); for (const [n, from] of [['position', f.position], ['normal', f.normal], ['color', f.colour]]) g.setAttribute(n, new THREE.Float32BufferAttribute(ids.flatMap((i) => from.slice(i * 3, i * 3 + 3)), 3)); return inkNormals(g); };
    made.set(name, [part(false), part(true)]);
  }
  const [solid, bright] = made.get(name), group = new THREE.Group(); if (solid) { const m = new THREE.Mesh(solid, paint); m.castShadow = true; group.add(m, new THREE.Mesh(solid, ink)); } if (bright) group.add(new THREE.Mesh(bright, glow)); return group;
}
