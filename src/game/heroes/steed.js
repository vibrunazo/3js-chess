// What the knights ride: an armoured horse with a burning mane, in a version for every village. It has a skeleton of
// its own and moves by itself: pace 0 stands and paws the ground, 1 gallops, `air` stretches it for a leap.
import * as THREE from 'three';
import { ink, inkNormals, TEAM_COLOURS, toon } from '../toon.js';
import { Forge } from './forge.js';

const BONES = { body: [0, 1.0, 0], neck: [0, 1.18, 0.42], head: [0, 1.72, 0.72], tail: [0, 1.12, -0.62], legFL: [0.2, 0.86, 0.42], shinFL: [0.2, 0.46, 0.42], legFR: [-0.2, 0.86, 0.42], shinFR: [-0.2, 0.46, 0.42], legBL: [0.21, 0.88, -0.46], shinBL: [0.21, 0.48, -0.5], legBR: [-0.21, 0.88, -0.46], shinBR: [-0.21, 0.48, -0.5] };
const UNDER = { neck: 'body', head: 'neck', tail: 'body', legFL: 'body', legFR: 'body', legBL: 'body', legBR: 'body', shinFL: 'legFL', shinFR: 'legFR', shinBL: 'legBL', shinBR: 'legBR' };
/** Where the rider's hips go. */
export const SEAT = 1.3;

const COATS = {
  humans: { coat: '#f1f3f7', hoof: '#39405a', mane: 'GLOW#5fd0ff', eye: 'GLOW#5fd0ff', plate: '#c3cedb', trim: '#f2b632', horns: '#f2b632' },
  orcs: { coat: '#6b4a38', hoof: '#2f2620', mane: 'GLOW#ff8a2a', eye: 'GLOW#ffb400', plate: '#4b3b35', trim: '#e8dfc8', tusks: '#e8dfc8' },
  undead: { coat: '#4b3f66', hoof: '#241c36', mane: 'GLOW#7cffb2', eye: 'GLOW#7cffb2', plate: '#e0e2d9', trim: '#8f86a8', horns: '#e0e2d9' },
  frost: { coat: '#cfe6f2', hoof: '#4f7fa6', mane: 'GLOW#bdf4ff', eye: 'GLOW#58d3ff', plate: '#7fb6d6', trim: '#e8f6ff', horns: 'GLOW#bdf4ff' },
  dragons: { coat: '#8a2f28', hoof: '#2e2226', mane: 'GLOW#ff8a1c', eye: 'GLOW#ffd249', plate: '#4a3a40', trim: '#c88919', horns: '#ede5c9' },
};

function build(f, c) {
  f.ball([0, 1.02, 0.3], [0.33, 0.37, 0.4], c.coat, 'body', { detail: 2 }); f.ball([0, 1.02, -0.36], [0.34, 0.36, 0.4], c.coat, 'body', { detail: 2 }); f.ball([0, 1.0, 0], [0.31, 0.32, 0.5], c.coat, 'body', { detail: 2 });
  f.tube([[0, 1.05, 0.38], [0, 1.4, 0.6], [0, 1.78, 0.68]], [0.29, 0.23, 0.17], c.coat, 'neck', { sides: 8 }); // neck
  f.tube([[0, 1.84, 0.56], [0, 1.78, 0.86], [0, 1.58, 1.2], [0, 1.52, 1.28]], [0.17, 0.2, 0.14, 0.09], c.coat, 'head', { sides: 8, up: [0, 1, 0] });
  f.plate([[-0.13, 0], [0.13, 0], [0.09, 0.5], [0, 0.6], [-0.09, 0.5]], 0.07, c.plate, 'head', { at: [0, 1.6, 1.26], turn: [-52, 0, 0] }); f.plate([[-0.05, 0.02], [0.05, 0.02], [0.03, 0.44], [0, 0.52], [-0.03, 0.44]], 0.1, c.trim, 'head', { at: [0, 1.61, 1.26], turn: [-52, 0, 0] }); // face guard
  f.both((f) => {
    f.spike([0.1, 1.92, 0.62], [0.17, 2.2, 0.56], 0.07, c.coat, 'head'); f.plate([[-0.09, -0.02], [0.08, 0.05], [0.05, -0.04]], 0.02, c.eye, 'head', { at: [0.2, 1.8, 0.84], turn: [0, 78, 0] });
    if (c.tusks) f.spike([0.1, 1.5, 1.14], [0.26, 1.74, 1.34], 0.06, c.tusks, 'head'); if (c.horns) f.spike([0.12, 1.94, 0.72], [0.34, 2.24, 0.3], 0.08, c.horns, 'head', { bend: [0.12, 0, 0] });
    f.plate([[-0.32, 0.12], [0.3, 0.16], [0.34, -0.16], [0, -0.36], [-0.34, -0.12]], 0.05, 'TEAM', 'body', { at: [0.34, 1.0, 0.02], turn: [0, 90, 0] }); f.ball([0.29, 1.06, 0.44], [0.11, 0.24, 0.25], c.plate, 'body'); f.ball([0.29, 1.1, -0.46], [0.11, 0.25, 0.27], c.plate, 'body');
  });
  f.box([0, 1.36, 0], [0.36, 0.1, 0.5], 'TEAM#9a9a9a', 'body'); f.box([0, 1.45, -0.24], [0.34, 0.2, 0.08], c.trim, 'body');
  for (const [y, z, l] of [[1.98, 0.5, 0.36], [1.84, 0.42, 0.46], [1.66, 0.36, 0.5], [1.46, 0.28, 0.44]]) f.spike([0, y, z + 0.06], [0, y + l * 0.5, z - l], 0.13, c.mane, y > 1.8 ? 'head' : 'neck', { bend: [0, 0.08, 0], flat: 0.5, sides: 4 }); // mane
  for (const [x, l] of [[0, 0.5], [0.1, 0.36], [-0.1, 0.36]]) f.spike([x * 0.4, 1.18, -0.66], [x * 1.6, 0.95 + l * 0.12, -0.7 - l], 0.12, c.mane, 'tail', { bend: [0, 0.24, 0], flat: 0.6, sides: 4 });
  for (const [k, x, z, back] of [['FL', 0.2, 0.42, 0], ['FR', -0.2, 0.42, 0], ['BL', 0.21, -0.46, 1], ['BR', -0.21, -0.46, 1]]) { f.tube([[x, 0.98, z], [x, 0.46, z - 0.04 * back]], [0.16, 0.095], c.coat, `leg${k}`, { sides: 7 }); f.tube([[x, 0.5, z - 0.04 * back], [x, 0.14, z]], [0.095, 0.085], c.coat, `shin${k}`, { sides: 7 }); f.cone([x, 0, z + 0.02], 0.14, 0.1, 0.17, c.hoof, `shin${k}`); f.spike([x, 0.2, z - 0.06], [x, 0.3, z - 0.3], 0.07, c.mane, `shin${k}`, { sides: 4 }); }
}

const herd = new Map(), paint = toon(), glow = new THREE.MeshBasicMaterial({ vertexColors: true });

function shapes(village, side) {
  const key = village + side; if (herd.has(key)) return herd.get(key);
  const f = new Forge(); build(f, COATS[village] ?? COATS.humans); const names = Object.keys(BONES), team = new THREE.Color(TEAM_COLOURS[side]).toArray();
  const make = (bright) => {
    const ids = f.kind.map((k, i) => ((k === 2) === bright ? i : -1)).filter((i) => i >= 0), g = new THREE.BufferGeometry(), put = (name, size, from, Type = THREE.Float32BufferAttribute) => g.setAttribute(name, new Type(ids.flatMap((i) => Array.from({ length: size }, (_, j) => from(i, j))), size));
    put('position', 3, (i, j) => f.position[i * 3 + j]); put('normal', 3, (i, j) => f.normal[i * 3 + j]); put('color', 3, (i, j) => f.colour[i * 3 + j] * (f.kind[i] === 1 ? team[j] : 1)); put('skinIndex', 4, (i, j) => (j ? 0 : names.indexOf(f.bone[i])), THREE.Uint16BufferAttribute); put('skinWeight', 4, (i, j) => (j ? 0 : 1)); return inkNormals(g);
  };
  const made = { solid: make(false), bright: make(true) }; herd.set(key, made); return made;
}

export class Steed {
  constructor(village, side) {
    const { solid, bright } = shapes(village, side), names = Object.keys(BONES), bones = names.map((n) => Object.assign(new THREE.Bone(), { name: n })); this.bone = Object.fromEntries(bones.map((b) => [b.name, b]));
    for (const b of bones) { const p = UNDER[b.name], at = BONES[b.name], from = p ? BONES[p] : [0, 0, 0]; b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]); if (p) this.bone[p].add(b); }
    this.group = new THREE.Group(); this.group.add(this.bone.body); this.group.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones);
    this.parts = [[solid, paint], [solid, ink], [bright, glow]].map(([g, m]) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.castShadow = m === paint; o.bind(skeleton, new THREE.Matrix4()); this.group.add(o); return o; });
    [this.body, this.line, this.shine] = this.parts; this.pace = 0; this.air = 0; this.t = Math.random() * 9; this.rise = 0;
  }

  update(dt) {
    const { bone } = this, run = this.pace, air = this.air; this.t += dt * (1 + run * 2.4); const t = this.t * 4.6, s = (p) => Math.sin(t + p), idle = 1 - Math.max(run, air), paw = Math.max(0, Math.sin(this.t * 0.55) - 0.86) * 7 * idle;
    this.rise = run * 0.13 * Math.abs(s(0)) + idle * 0.012 * Math.sin(this.t * 2); bone.body.position.y = BONES.body[1] + this.rise; bone.body.rotation.x = run * 0.1 * s(0.6) - air * 0.32;
    bone.neck.rotation.x = run * (0.25 + 0.14 * s(1.4)) + air * 0.35 + idle * 0.04 * Math.sin(this.t * 1.7); bone.head.rotation.x = -run * 0.12 * s(1) + idle * (0.05 * Math.sin(this.t * 1.7 + 1) + paw * 0.3); bone.tail.rotation.set(run * 0.4 + air * 0.5 + 0.08 * Math.sin(this.t * 3), 0.22 * Math.sin(this.t * 2.2), 0);
    for (const [k, p, front] of [['FL', 0, 1], ['FR', 0.7, 1], ['BL', 2.9, 0], ['BR', 3.5, 0]]) { const swing = s(p), lift = Math.max(0, Math.cos(t + p)); bone[`leg${k}`].rotation.x = run * 0.85 * swing + air * (front ? -1.25 : 0.95) - (k === 'FR' ? paw : 0); bone[`shin${k}`].rotation.x = run * 1.1 * lift + air * (front ? 1.35 : 0.5) + (k === 'FR' ? paw * 1.4 : 0); }
  }
}
