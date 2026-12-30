// Nothing stands in front of a fight: trees, rocks and houses between the camera and what it looks at duck into the
// ground, and come up again when the camera has moved on. An island is one big mesh, so its corners know which thing
// they belong to, and the graphics card does the ducking.
import * as THREE from 'three';

/** What the camera sees: how much things duck (0 not at all .. 1), where it stands, and what it looks at. */
export const sight = { uDuck: { value: 0 }, uEye: { value: new THREE.Vector3() }, uAim: { value: new THREE.Vector3() } };

// how wide the free view is at the camera and at the fight, and how far in front of the fight it ends (metres)
export const NEAR = 1.0, FAR = 2.5, STOP = 0.8;
const f = (x) => x.toFixed(3);

/** Paint for things that duck. */
export function ducking(material) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey?.() ?? '';
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer); Object.assign(shader.uniforms, sight);
    shader.vertexShader = shader.vertexShader.replace('void main() {', `attribute vec4 spot; attribute float top; uniform float uDuck; uniform vec3 uEye, uAim; // spot: middle x, foot y, middle z, half its width
      float ducked() {
        if (uDuck <= 0.0 || spot.w <= 0.0) return 0.0; vec2 way = uAim.xz - uEye.xz, off = spot.xz - uEye.xz; float far = max(0.1, length(way)), along = dot(off, way) / far, t = clamp(along / far, 0.0, 1.0), room = mix(${f(NEAR)}, ${f(FAR)}, t);
        float beside = distance(spot.xz, uEye.xz + way * t) - spot.w - room, over = mix(uEye.y, uAim.y, t) - room * 0.8 - top, before = far - ${f(STOP)} - along;
        return uDuck * (1.0 - smoothstep(0.0, 0.5, beside)) * (1.0 - smoothstep(0.0, 0.4, over)) * smoothstep(-0.3, 0.3, before);
      }
      void main() {`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  float duck = ducked();')
      .replace('#include <project_vertex>', 'vec4 stands = modelMatrix * vec4(transformed, 1.0); stands.xyz = mix(stands.xyz, vec3(spot.x, spot.y - 0.3, spot.z), duck); vec4 mvPosition = viewMatrix * stands; gl_Position = projectionMatrix * mvPosition;');
  };
  material.customProgramCacheKey = () => `${key} ducking`; return material;
}

const BIG = 6, TOGETHER = 3.4; // wider than BIG is the ground itself; parts grow into one thing up to TOGETHER

/** Finds the things a piece of land is made of, and tells every corner of its meshes which one it belongs to. */
export function sortOut(land) {
  land.updateMatrixWorld(true); const v = new THREE.Vector3(), all = [], meshes = [], used = new Set();
  land.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return; if (used.has(o.geometry)) o.geometry = o.geometry.clone(); used.add(o.geometry); const g = o.geometry, p = g.attributes.position, up = [], seen = new Map(), id = new Int32Array(p.count), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, P = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); const k = `${Math.round(v.x * 500)},${Math.round(v.y * 500)},${Math.round(v.z * 500)}`; if (!seen.has(k)) { seen.set(k, up.length); up.push(up.length); } id[i] = seen.get(k); }
    const x = g.index, n = x ? x.count : p.count, at = (i) => id[x ? x.getX(i) : i]; for (let i = 0; i < n; i += 3) { const a = find(at(i)); up[find(at(i + 1))] = a; up[find(at(i + 2))] = a; }
    const mine = new Map(), of = Array.from(id, (k, i) => { const r = find(k); let b = mine.get(r); if (!b) { mine.set(r, b = { box: new THREE.Box3() }); all.push(b); } b.box.expandByPoint(v.fromArray(P, i * 3)); return b; }); meshes.push([g, of]);
  });
  // trunk and leaves, wall and roof: what stands on the same spot ducks together
  const wide = (b) => Math.max(b.max.x - b.min.x, b.max.z - b.min.z), things = []; for (const p of all.filter((p) => wide(p.box) < BIG).sort((a, b) => wide(b.box) - wide(a.box))) {
    const { box } = p, m = box.getCenter(new THREE.Vector3()); p.thing = things.find((t) => m.x > t.min.x - 0.05 && m.x < t.max.x + 0.05 && m.z > t.min.z - 0.05 && m.z < t.max.z + 0.05 && box.min.y < t.max.y + 0.1 && box.max.y > t.min.y - 0.1 && wide(t.clone().union(box)) < Math.max(TOGETHER, wide(t) + 0.01)); if (p.thing) p.thing.union(box); else things.push(p.thing = box.clone());
  }
  for (const [g, of] of meshes) {
    const spot = new Float32Array(of.length * 4), top = new Float32Array(of.length); of.forEach(({ thing: t }, i) => { if (!t) return; spot.set([(t.min.x + t.max.x) / 2, t.min.y, (t.min.z + t.max.z) / 2, wide(t) / 2], i * 4); top[i] = t.max.y; });
    g.setAttribute('spot', new THREE.BufferAttribute(spot, 4)); g.setAttribute('top', new THREE.BufferAttribute(top, 1));
  }
  return things;
}
