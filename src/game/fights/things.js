// What fighters throw, drop and call up: made with the forge, about a metre big, pointing along +z or standing on y 0.
// thing(name, colours) returns a new copy; arm(actor) is the weapon that actor carries.
import * as THREE from 'three';
import { paintMaterial } from '../assets.js';
import { CAST } from '../heroes/cast.js';
import { Forge } from '../heroes/forge.js';
import { ink, inkNormals, TEAM_COLOURS } from '../toon.js';

const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), G = (c) => `GLOW${c}`;

// c: [core, middle, edge] of the power they belong to
const MAKE = {
  fist(f, c) { f.box([0, 0, -0.05], [0.84, 0.74, 0.6], c[1], 'x'); for (let i = 0; i < 4; i++) f.box([-0.31 + i * 0.207, 0.05, 0.36], [0.19, 0.54, 0.36], c[1], 'x', { taper: 0.92 }); f.box([-0.12, -0.32, 0.36], [0.56, 0.2, 0.3], c[0], 'x', { turn: [0, 0, 8] }); f.cone([0, 0, -0.3], 0.3, 0.42, 0.5, c[2], 'x', { turn: [-90, 0, 0], sides: 10 }); f.ring([0, 0, -0.42], 0.36, 0.08, c[0], 'x', { around: 14 }); },
  palm(f, c) { f.box([0, 0, 0], [0.9, 0.9, 0.24], c[1], 'x'); for (let i = 0; i < 4; i++) f.box([-0.33 + i * 0.22, 0.78, 0.02], [0.19, 0.74 - 0.14 * Math.abs(i - 1.5), 0.2], c[1], 'x', { taper: 0.85 }); f.box([0.6, 0.12, 0.04], [0.2, 0.6, 0.2], c[1], 'x', { turn: [0, 0, -40] }); f.cone([0, -0.4, 0], 0.32, 0.3, -0.5, c[2], 'x'); },
  claw(f, c) { f.tube([[0, -0.6, 0], [0, 0.1, 0]], [0.34, 0.42], c[2], 'x', { sides: 8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); f.tube([[x * 0.3, 0, z * 0.3], [x * 0.95, 0.55, z * 0.95], [x * 0.85, 1.25, z * 0.85], [x * 0.35, 1.75, z * 0.35]], [0.17, 0.15, 0.12, 0.01], c[1], 'x', { sides: 6 }); f.ball([x * 0.95, 0.55, z * 0.95], 0.18, c[0], 'x', { detail: 0 }); } },
  skull(f, c) { f.ball([0, 0.08, 0], [0.42, 0.4, 0.44], '#efe8d6', 'x', { detail: 2 }); f.box([0, -0.26, 0.16], [0.42, 0.24, 0.32], '#efe8d6', 'x'); f.both((f) => { f.ball([0.17, 0.02, 0.37], [0.12, 0.12, 0.08], '#17111f', 'x'); f.ball([0.17, 0.02, 0.43], [0.06, 0.06, 0.04], G(c[1]), 'x'); }); for (const x of [-0.12, 0, 0.12]) f.box([x, -0.36, 0.33], [0.07, 0.1, 0.04], '#17111f', 'x'); },
  bone(f) { f.tube([[0, -0.6, 0], [0, 0, 0], [0, 0.6, 0]], [0.13, 0.1, 0.13], '#efe8d6', 'x'); for (const y of [-0.66, 0.66]) for (const x of [-0.12, 0.12]) f.ball([x, y, 0], 0.17, '#efe8d6', 'x'); },
  rock(f, c) { f.ball([0, 0, 0], [0.62, 0.54, 0.58], c[3] ?? '#8a7d74', 'x', { detail: 1, shade: 0.55 }); f.ball([0.3, 0.2, 0.2], [0.36, 0.32, 0.36], c[3] ?? '#9b8d82', 'x', { detail: 0 }); f.ball([-0.32, -0.14, 0.18], [0.34, 0.3, 0.32], c[3] ?? '#7a6e66', 'x', { detail: 0 }); },
  magma(f, c) { MAKE.rock(f, [0, 0, 0, '#3a2a30']); for (const [x, y, z, l] of [[0.1, 0.35, 0.42, 0.5], [-0.35, 0.1, 0.42, 0.4], [0.4, -0.2, 0.36, 0.4], [-0.1, -0.35, 0.44, 0.44]]) f.spike([x - l / 2, y, z], [x + l / 2, y + 0.12, z + 0.06], 0.07, G(c[1]), 'x', { bend: [0, 0.1, 0.1] }); },
  snowball(f) { f.ball([0, 0, 0], 0.55, '#f7fcff', 'x', { detail: 2, shade: 0.72 }); f.ball([0.25, 0.22, 0.24], 0.27, '#ffffff', 'x'); f.ball([-0.3, -0.05, 0.28], 0.24, '#eaf6fc', 'x'); },
  block(f, c) { f.box([0, 0.6, 0], [1.2, 1.2, 1.2], '#a8e4ff', 'x', { shade: 0.62, taper: 0.94 }); f.plate([[-0.4, 0], [-0.25, 0], [0.3, 0.7], [0.15, 0.7]], 1.23, G(c[0]), 'x', { at: [0, 0.28, 0] }); },
  bomb(f) { f.ball([0, 0, 0], 0.5, '#2a2733', 'x', { detail: 2 }); f.cone([0, 0.42, 0], 0.16, 0.16, 0.16, '#6b6678', 'x'); f.tube([[0, 0.56, 0], [0.06, 0.74, 0], [0.2, 0.84, 0]], [0.035, 0.035, 0.03], '#e8dfc8', 'x'); f.ball([0.22, 0.86, 0], 0.09, 'GLOW#ffd84a', 'x', { detail: 0 }); f.ball([-0.2, 0.2, 0.36], [0.1, 0.13, 0.05], 'GLOW#ffffff', 'x'); },
  anvil(f) { f.box([0, 0.13, 0], [1.0, 0.26, 0.72], '#3b4250', 'x'); f.box([0, 0.42, 0], [0.5, 0.36, 0.42], '#4a5262', 'x'); f.box([0, 0.78, 0], [1.2, 0.38, 0.62], '#59637a', 'x'); f.spike([0.55, 0.82, 0], [1.15, 0.9, 0], 0.2, '#59637a', 'x'); },
  grave(f) { f.plate([[-0.5, 0], [0.5, 0], [0.5, 0.95], [0.36, 1.25], [0, 1.4], [-0.36, 1.25], [-0.5, 0.95]], 0.32, '#8f8a9c', 'x', { shade: 0.6 }); f.box([0, 0.86, 0.17], [0.13, 0.62, 0.05], '#514b60', 'x'); f.box([0, 0.98, 0.17], [0.42, 0.13, 0.05], '#514b60', 'x'); f.box([0, 0.06, 0], [1.2, 0.14, 0.5], '#6f6a7c', 'x'); },
  hammer(f, c) { f.tube([[0, 0, 0], [0, 1.5, 0]], [0.09, 0.1], '#7a4f33', 'x'); f.box([0, 1.7, 0], [0.75, 0.62, 1.15], c[1], 'x'); for (const z of [-0.5, 0.5]) f.box([0, 1.7, z], [0.84, 0.72, 0.16], c[0], 'x'); },
  spear(f, c) { f.tube([[0, 0.3, 0], [0, 2.1, 0]], [0.05, 0.05], '#7a4f33', 'x'); f.plate([[0, -0.25], [0.17, 0.2], [0.05, 0.42], [-0.05, 0.42], [-0.17, 0.2]], 0.1, G(c[0]), 'x', { sharp: true }); f.ring([0, 0.44, 0], 0.09, 0.04, c[1], 'x', { turn: [90, 0, 0] }); },
  icicle(f, c) { f.spike([0, 1.5, 0], [0, -0.3, 0], 0.26, G(c[1]), 'x', { flat: 1, sides: 6 }); f.spike([0.05, 1.45, 0.1], [0.02, 0.2, 0.16], 0.12, G(c[0]), 'x', { flat: 1 }); },
  shield(f, c) { f.plate([[-0.5, 0.5], [0, 0.64], [0.5, 0.5], [0.46, -0.1], [0, -0.7], [-0.46, -0.1]], 0.12, c[1], 'x'); f.plate([[-0.09, 0.45], [0.09, 0.45], [0.09, -0.46], [-0.09, -0.46]], 0.18, c[0], 'x'); f.plate([[-0.38, 0.22], [0.38, 0.22], [0.38, 0.05], [-0.38, 0.05]], 0.18, c[0], 'x'); },
  fish(f) { f.ball([0, 0, 0.1], [0.24, 0.36, 0.72], '#4aa3c9', 'x', { detail: 2, shade: 0.6 }); f.plate([[0, 0], [0.42, 0.4], [0.3, 0], [0.42, -0.4]], 0.08, '#2f7ea6', 'x', { at: [0, 0, -0.52], turn: [0, 90, 0] }); f.plate([[-0.3, 0], [0.25, 0], [-0.1, 0.32]], 0.06, '#2f7ea6', 'x', { at: [0, 0.3, 0.1], turn: [0, -90, 0] }); f.both((f) => { f.ball([0.2, 0.1, 0.52], 0.1, '#ffffff', 'x'); f.ball([0.27, 0.1, 0.56], 0.05, '#17111f', 'x'); }); f.ring([0, -0.08, 0.78], 0.09, 0.04, '#e8a08a', 'x'); },
  wall(f, c) { const stone = c[3]; f.box([0, 0.62, 0], [2.0, 1.24, 0.34], stone, 'x', { shade: 0.6 }); f.box([0, 1.3, 0], [2.12, 0.16, 0.44], stone, 'x'); for (const x of [-0.84, -0.28, 0.28, 0.84]) f.box([x, 1.52, 0], [0.34, 0.32, 0.42], stone, 'x', { shade: 0.75 }); for (const z of [-0.175, 0.175]) { for (const [i, y] of [0.31, 0.62, 0.93].entries()) { f.box([0, y, z], [2.0, 0.03, 0.03], '#241c2a', 'x'); for (let x = -0.75 + (i % 2) * 0.25; x < 0.95; x += 0.5) f.box([x, y - 0.155, z], [0.03, 0.29, 0.03], '#241c2a', 'x'); } f.plate([[0, -0.2], [0.16, 0], [0, 0.2], [-0.16, 0]], 0.05, G(c[1]), 'x', { at: [0, 1.1, z] }); } },
  dragon(f, c) { f.box([0, 0.08, 0.05], [0.7, 0.5, 0.7], G(c[1]), 'x', { taper: 0.8 }); f.box([0, 0.06, 0.62], [0.46, 0.26, 0.6], G(c[1]), 'x', { taper: 0.8 }); f.box([0, -0.2, 0.5], [0.4, 0.12, 0.72], G(c[2]), 'x', { turn: [14, 0, 0] }); f.both((f) => { f.spike([0.24, 0.3, -0.1], [0.62, 0.86, -0.75], 0.13, G(c[0]), 'x', { bend: [0.1, 0, 0] }); f.plate([[-0.14, 0], [0.12, 0.1], [0.08, -0.03]], 0.04, 'GLOW#ffffff', 'x', { at: [0.33, 0.16, 0.3], turn: [0, 70, 0] }); f.spike([0.16, -0.02, 0.84], [0.17, -0.24, 0.88], 0.05, 'GLOW#ffffff', 'x'); f.spike([0.3, -0.05, -0.2], [0.72, 0.0, -0.8], 0.12, G(c[2]), 'x'); }); },
};
export const THINGS = Object.keys(MAKE);

const made = new Map();
/** Paint, team colours and what glows by itself, as meshes of the drawn look. */
function build(key, side, draw) {
  if (!made.has(key)) {
    const f = new Forge(), team = new THREE.Color(TEAM_COLOURS[side ?? 'w']); draw(f); for (let i = 0; i < f.size; i++) if (f.kind[i] === 1) { f.colour[i * 3] *= team.r; f.colour[i * 3 + 1] *= team.g; f.colour[i * 3 + 2] *= team.b; }
    made.set(key, [false, true].map((bright) => { const ids = f.kind.flatMap((k, i) => ((k === 2) === bright ? [i] : [])); if (!ids.length) return null; const g = new THREE.BufferGeometry(); for (const [n, from] of [['position', f.position], ['normal', f.normal], ['color', f.colour]]) g.setAttribute(n, new THREE.Float32BufferAttribute(ids.flatMap((i) => from.slice(i * 3, i * 3 + 3)), 3)); return inkNormals(g); }));
  }
  const [solid, bright] = made.get(key), group = new THREE.Group(); if (solid) { const m = new THREE.Mesh(solid, paintMaterial); m.castShadow = true; group.add(m, new THREE.Mesh(solid, ink)); } if (bright) group.add(new THREE.Mesh(bright, glow)); return group;
}

export const thing = (name, colours) => build(name + colours, null, (f) => MAKE[name](f, colours));

/** Somebody's own weapon, blade along +z, held at 0. Who carries none gets what its village throws. */
const BARE = { humans: 'bomb', orcs: 'rock', undead: 'skull', frost: 'snowball', dragons: 'magma' };
export function arm(actor, colours) {
  const id = actor.village.id, all = new Forge(); CAST[id][actor.piece].gear(all); const mine = all.bone.flatMap((b, i) => (b === 'handslotr' ? [i] : [])); if (!mine.length) { const t = thing(BARE[id], colours), g = new THREE.Group(); t.scale.setScalar(0.8); g.add(t); return g; }
  return build(`arm ${id} ${actor.piece} ${actor.side}`, actor.side, (f) => { for (const i of mine) { f.position.push(all.position[i * 3] + 0.88, all.position[i * 3 + 1] - 1.05, all.position[i * 3 + 2]); f.normal.push(...all.normal.slice(i * 3, i * 3 + 3)); f.colour.push(...all.colour.slice(i * 3, i * 3 + 3)); f.kind.push(all.kind[i]); f.bone.push('x'); } });
}
