// What an island loses and gains when it is loaded: the winter village came with a gingerbread house, candy canes and
// presents, and gets a fortress of ice instead. The model files stay as they are.
import * as THREE from 'three';
import { ducking } from './scenery.js';
import { toon } from './toon.js';

const near = (x, z, r) => (p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
const SPOTS = { frost: [[0, -7.2, 1.45], [-6.1, -5.6, 0.75], [6.3, -7.0, 0.9], [7.2, -5.6, 1.5], [-6.7, -3.2, 1.0], [6.8, 5.4, 1.0]] };

/** The connected parts of a mesh: { at (middle), size, count, colour (of one corner) }, and the part of every corner. */
function parts(g, place) {
  const { color: C } = g.attributes, raw = g.attributes.position, P = new THREE.BufferAttribute(new Float32Array(raw.count * 3), 3), v = new THREE.Vector3(); for (let i = 0; i < raw.count; i++) P.setXYZ(i, ...v.fromBufferAttribute(raw, i).applyMatrix4(place));
  const up = [], seen = new Map(), id = new Int32Array(P.count), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`; if (!seen.has(k)) { seen.set(k, up.length); up.push(up.length); } id[i] = seen.get(k); }
  const x = g.index; for (let i = 0; i < x.count; i += 3) { const a = find(id[x.getX(i)]); up[find(id[x.getX(i + 1)])] = a; up[find(id[x.getX(i + 2)])] = a; }
  const all = new Map(), of = Array.from(id, (k, i) => { const r = find(k); let p = all.get(r); if (!p) all.set(r, p = { box: new THREE.Box3(), count: 0, colour: new THREE.Color(C.getX(i), C.getY(i), C.getZ(i)) }); p.count++; p.box.expandByPoint(new THREE.Vector3().fromBufferAttribute(P, i)); return p; });
  for (const p of all.values()) { p.at = p.box.getCenter(new THREE.Vector3()); p.size = p.box.getSize(new THREE.Vector3()); } return of;
}

/** Sweets and presents: small bright things around the back of the board. */
function sweet({ at, size, count, colour }) {
  const r = Math.hypot(at.x, at.z), { h, s } = colour.getHSL({}); return at.z < -2 && r > 5.8 && r < 8.2 && Math.max(size.x, size.y, size.z) < 1.1 && count >= 60 && !(h > 0.48 && h < 0.62 && s < 0.6);
}

function spires() {
  const group = new THREE.Group(), shape = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), ice = ['#8fd8f5', '#c9f1ff', '#4f9fdc'].map((color) => ducking(toon({ vertexColors: false, color, rim: '#ffffff', shine: 0.5 })));
  for (const [k, [x, z, r]] of SPOTS.frost.entries()) for (let i = 0, n = k ? 5 : 9; i < n; i++) {
    const m = new THREE.Mesh(shape, ice[(i + k) % 3]), a = i / (n - 1) * 6.28 + k, out = i ? r * 0.62 : 0, high = r * (i ? 1.0 + 0.55 * ((i * 7 + k) % 4) / 3 : k ? 2.0 : 2.9); m.position.set(x + Math.cos(a) * out, -0.05, z + Math.sin(a) * out); m.scale.set(r * (i ? 0.24 : 0.34), high, r * (i ? 0.24 : 0.34)); m.rotation.set(Math.sin(a) * 0.38 * (i ? 1 : 0), a, -Math.cos(a) * 0.38 * (i ? 1 : 0), 'XZY'); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  return group;
}

/** Changes a freshly loaded island for good. */
export function remakeLand(village, scene) {
  if (village !== 'frost') return scene; const spots = SPOTS.frost.map((s) => near(...s)); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return; o.geometry = o.geometry.clone(); const of = parts(o.geometry, o.matrixWorld), gone = new Map(), out = (p) => { if (!gone.has(p)) gone.set(p, p.size.x < 6 && (spots.some((s) => s(p.at)) || sweet(p))); return gone.get(p); };
    const x = o.geometry.index, keep = []; for (let i = 0; i < x.count; i += 3) if (!out(of[x.getX(i)])) keep.push(x.getX(i), x.getX(i + 1), x.getX(i + 2)); o.geometry.setIndex(keep);
  });
  scene.add(spires()); return scene;
}
