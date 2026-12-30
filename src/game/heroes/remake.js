// Turns the KayKit characters into fighters while they load: long legs, broad shoulders and smaller heads instead of a
// toddler's build, sharp eyes, and new gear from cast.js in place of the frying pans. The model files stay as they are.
import * as THREE from 'three';
import { inkNormals, TEAM_COLOURS } from '../toon.js';
import { CAST } from './cast.js';
import { Forge } from './forge.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// How a bone's own piece of the body is stretched, along the bone (y) and across it. `legs` is for the hips: whatever
// hangs below them (robes, tails) grows with the legs.
const BUILD = {
  medium: { legs: 2.05, joint: 0.11, reach: 0.38, upperleg: [1.06, 2.05], lowerleg: [1.04, 2.05], foot: [1.08, 1], toes: [1.08, 1], spine: [1.02, 1.16], chest: [1.14, 1.14], upperarm: [1.12, 1.16], lowerarm: [1.1, 1.14], wrist: [1.12, 1], hand: [1.14, 1.1], handslot: [1.12, 1.12], head: [0.7, 0.7] },
  large: { legs: 1.42, joint: 0.23, reach: 0.98, upperleg: [1.06, 1.42], lowerleg: [1.04, 1.42], foot: [1.05, 1], toes: [1.05, 1], spine: [1, 1], chest: [1.06, 1], upperarm: [1.1, 1.05], lowerarm: [1.1, 1.05], wrist: [1.1, 1], hand: [1.15, 1.1], handslot: [1.1, 1.1], head: [0.95, 0.95] },
};

/** The stretch of a bone as a function on points in its own space. */
function stretch(build, bone) {
  if (bone === 'hips') return (p) => { const t = build.joint - p.y; if (t > 0) p.y = build.joint - (t <= build.reach ? t * build.legs : build.reach * build.legs + (t - build.reach)); return p; };
  const s = build[bone] ?? build[bone.replace(/[lr]$/, '')]; if (!s) return (p) => p;
  return (p) => p.set(p.x * s[0], p.y * s[1], p.z * s[0]);
}

const isLarge = (root) => root.getObjectByName('upperarml').position.x > 0.5;
const raise = (build) => build.reach * (build.legs - 1);

/** Gives an animation file's skeleton the new build, and its clips with it. */
export function remakeRig(gltf) {
  const build = BUILD[isLarge(gltf.scene) ? 'large' : 'medium'], root = gltf.scene, hips = root.getObjectByName('hips').position.y, v = V();
  for (const clip of gltf.animations) for (const track of clip.tracks) {
    const [name, what] = track.name.split('.'); if (what !== 'position') continue; const a = track.values = Float32Array.from(track.values), parent = root.getObjectByName(name).parent, by = stretch(build, parent.name);
    for (let i = 0; i < a.length; i += 3) if (name === 'hips') a[i + 1] = hips + raise(build) + (a[i + 1] - hips) * build.legs; else by(v.fromArray(a, i)).toArray(a, i);
  }
  rebuild(root, build); return gltf;
}

function rebuild(root, build) {
  const bones = []; root.traverse((o) => { if (o.isBone || o.name === 'hips' || (o.parent && bones.includes(o.parent))) bones.push(o); });
  for (const b of bones) if (b.name === 'hips') b.position.y += raise(build); else if (bones.includes(b.parent)) stretch(build, b.parent.name)(b.position);
  root.updateMatrixWorld(true);
}

/** The pieces a model was made of: what hangs together, where it is, its colour and its bone. */
function pieces(count, position, triangles, colour, bone, kind) {
  const at = new Map(), id = new Int32Array(count), up = []; const find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < count; i++) { const k = `${kind[i]},${Math.round(position[i * 3] * 2000)},${Math.round(position[i * 3 + 1] * 2000)},${Math.round(position[i * 3 + 2] * 2000)}`; if (!at.has(k)) { at.set(k, up.length); up.push(up.length); } id[i] = at.get(k); }
  for (let i = 0; i < triangles.length; i += 3) { const a = find(id[triangles[i]]); up[find(id[triangles[i + 1]])] = a; up[find(id[triangles[i + 2]])] = a; }
  const all = new Map(), of = new Array(count);
  for (let i = 0; i < count; i++) {
    const r = find(id[i]); let p = all.get(r); if (!p) all.set(r, p = { n: 0, low: [9, 9, 9], high: [-9, -9, -9], sum: [0, 0, 0], bones: new Map(), kind: ['paint', 'team', 'glow'][kind[i]] }); of[i] = p; p.n++;
    for (let k = 0; k < 3; k++) { const x = position[i * 3 + k]; p.low[k] = Math.min(p.low[k], x); p.high[k] = Math.max(p.high[k], x); p.sum[k] += colour[i * 3 + k]; } p.bones.set(bone[i], (p.bones.get(bone[i]) ?? 0) + 1);
  }
  const hsl = {};
  for (const p of all.values()) { p.at = p.low.map((x, k) => (x + p.high[k]) / 2); p.size = p.low.map((x, k) => p.high[k] - x); p.bone = [...p.bones].sort((a, b) => b[1] - a[1])[0][0]; new THREE.Color(...p.sum.map((x) => x / p.n)).getHSL(hsl); p.dark = hsl.l < 0.2; p.hue = hsl.h; p.light = hsl.l; }
  return { all: [...all.values()], of };
}

/** Rebuilds one character. Returns what character() in assets.js clones: { scene, large, geometry: {w, b}, shine }. */
export function remake(gltf, village, piece) {
  const root = gltf.scene; root.updateMatrixWorld(true); const large = isLarge(root), build = BUILD[large ? 'large' : 'medium'], cast = CAST[village]?.[piece] ?? {}, meshes = [];
  root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  const bones = meshes[0].skeleton.bones, names = bones.map((b) => b.name), index = new Map(names.map((n, i) => [n, i])), v = V(), n = V(), q = V();
  // everything as it stands at rest, in metres
  const pos = [], nor = [], col = [], kind = [], tri = [], who = [], how = [], main = [];
  for (const m of meshes) {
    const g = m.geometry, base = pos.length / 3, A = g.attributes, k = m.material.name === 'team' ? 1 : m.material.name === 'glow' ? 2 : 0, own = m.skeleton.bones.map((b) => index.get(b.name)), turn = m.skeleton.bones.map((b, i) => new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i])));
    for (let i = 0; i < A.position.count; i++) {
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); col.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); kind.push(k); let best = 0; const w = [], b = [];
      for (let j = 0; j < 4; j++) { b.push(own[A.skinIndex.getComponent(i, j)]); w.push(A.skinWeight.getComponent(i, j)); if (w[j] > w[best]) best = j; } const all = w[0] + w[1] + w[2] + w[3] || 1; who.push(b); how.push(w.map((x) => x / all)); main.push(names[b[best]]);
      n.fromBufferAttribute(A.normal, i).applyMatrix3(turn[A.skinIndex.getComponent(i, best)]).normalize(); nor.push(n.x, n.y, n.z);
    }
    for (let i = 0; i < g.index.count; i++) tri.push(base + g.index.getX(i));
  }
  const parts = pieces(kind.length, pos, tri, col, main, kind), gone = new Set(cast.drop ? parts.all.filter(cast.drop) : []);
  if (cast.tint) for (let i = 0; i < kind.length; i++) { const p = parts.of[i]; if (gone.has(p)) continue; const c = new THREE.Color(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); cast.tint(c, p); [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]] = [c.r, c.g, c.b]; }
  const forge = new Forge(); cast.gear?.(forge);
  // the old parts that stay, corner by corner, then the new ones
  const out = { position: [], normal: [], colour: [], kind: [], who: [], how: [] };
  for (const i of tri) { if (gone.has(parts.of[i])) continue; out.position.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); out.normal.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); out.colour.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); out.kind.push(kind[i]); out.who.push(who[i]); out.how.push(how[i]); }
  const old = out.kind.length; for (const k of ['position', 'normal', 'colour', 'kind']) for (const x of forge[k]) out[k].push(x);
  for (const b of forge.bone) { const i = index.get(b); if (i === undefined) throw new Error(`${village} ${piece}: no bone ${b}`); out.who.push([i, 0, 0, 0]); out.how.push([1, 0, 0, 0]); }
  // the new build: every bone takes its share of the body along
  const before = bones.map((b) => b.matrixWorld.clone().invert()), shape = names.map((b) => stretch(build, b)); rebuild(root, build);
  const after = bones.map((b) => b.matrixWorld.clone()), count = out.kind.length, P = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { v.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = out.how[i][j]; if (!w) continue; const b = out.who[i][j], thin = i < old ? cast.slim?.[names[b]] ?? 1 : 1; q.fromArray(out.position, i * 3).applyMatrix4(before[b]); q.x *= thin; q.z *= thin; shape[b](q).applyMatrix4(after[b]); v.addScaledVector(q, w); } v.toArray(P, i * 3); }
  const skeleton = new THREE.Skeleton(bones, after.map((m) => m.clone().invert())), pick = (test) => out.kind.map((k, i) => (test(k) ? i : -1)).filter((i) => i >= 0);
  const build3 = (ids, colour) => {
    const g = new THREE.BufferGeometry(), take = (from, size, Type = Float32Array) => { const a = new Type(ids.length * size); ids.forEach((i, k) => { for (let j = 0; j < size; j++) a[k * size + j] = from(i, j); }); return new THREE.BufferAttribute(a, size); };
    g.setAttribute('position', take((i, j) => P[i * 3 + j], 3)); g.setAttribute('normal', take((i, j) => out.normal[i * 3 + j], 3)); g.setAttribute('color', take(colour, 3)); g.setAttribute('skinIndex', take((i, j) => out.who[i][j], 4, Uint16Array)); g.setAttribute('skinWeight', take((i, j) => out.how[i][j], 4)); return g;
  };
  const solid = pick((k) => k !== 2), bright = pick((k) => k === 2), geometry = {};
  for (const side of ['w', 'b']) { const t = new THREE.Color(TEAM_COLOURS[side]).toArray(); geometry[side] = weld(build3(solid, (i, j) => out.colour[i * 3 + j] * (out.kind[i] === 1 ? t[j] : 1))); }
  const shine = bright.length ? weld(build3(bright, (i, j) => out.colour[i * 3 + j]), false) : null;
  for (const m of meshes) m.removeFromParent();
  return { scene: root, large, geometry, shine, skeleton };
}

/** Shares equal corners again, so that the graphics chip works each one out once. */
function weld(g, line = true) {
  if (line) inkNormals(g); const names = Object.keys(g.attributes), n = g.attributes.position.count, seen = new Map(), keep = [], index = new Uint32Array(n);
  for (let i = 0; i < n; i++) { let key = ''; for (const a of ['position', 'normal', 'color']) { const t = g.attributes[a].array; key += `${Math.round(t[i * 3] * 1500)},${Math.round(t[i * 3 + 1] * 1500)},${Math.round(t[i * 3 + 2] * 1500)};`; } let k = seen.get(key); if (k === undefined) { seen.set(key, k = keep.length); keep.push(i); } index[i] = k; }
  const out = new THREE.BufferGeometry(); for (const a of names) { const { array, itemSize: s } = g.attributes[a], t = new array.constructor(keep.length * s); keep.forEach((i, k) => { for (let j = 0; j < s; j++) t[k * s + j] = array[i * s + j]; }); out.setAttribute(a, new THREE.BufferAttribute(t, s)); }
  out.setIndex(new THREE.BufferAttribute(keep.length < 65536 ? Uint16Array.from(index) : index, 1)); return out;
}
