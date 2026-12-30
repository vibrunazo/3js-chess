// Big things to look at in a fight: storms, thunderbolts, domes, magic signs, holes in the world, waves, a dragon of light.
// Each stands in the scene at once and returns { group, end() } or a promise that ends with it.
import * as THREE from 'three';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import { ease, every, rand, tween, wait } from '../clock.js';
import { ink, toon } from '../toon.js';
import { TAU, UP, V } from './stage.js';
import { thing } from './things.js';

const paint = (colour, opacity = 1, more) => new THREE.MeshBasicMaterial({ color: colour, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, ...more });

/** Puts meshes into the scene for as long as they are needed. Geometry and paint made for them alone go with them. */
export function put(S, at, ...parts) {
  const group = new THREE.Group(); group.add(...parts); group.position.copy(at); S.scene.add(group); S.show.things.add(group); let gone = false;
  return { group, end() { if (gone) return; gone = true; group.removeFromParent(); S.show.things.delete(group); for (const p of parts) if (p.isMesh || p.isLineSegments) { p.geometry.dispose(); p.material.dispose(); } } };
}

/** A thing from things.js, `size` metres big. */
export function place(S, name, colours, at, size = 0.5) { const o = put(S, at, typeof name === 'string' ? thing(name, colours) : name); o.group.scale.setScalar(size); return o; }

/** Throws something from one point to another, spinning. */
export async function throwThing(S, o, to, { seconds = 0.2, high = 0, spin = 14, axis = 'x', curve = ease.linear, trail } = {}) {
  const from = o.group.position.clone(); let next = 0;
  await tween(seconds, (t) => { o.group.position.lerpVectors(from, to, t); o.group.position.y += 4 * high * t * (1 - t); if (spin) o.group.rotation[axis] = spin * t; if (trail && t > next) { next += 0.12; S.fx.sparkle(o.group.position, { n: 2, colours: trail, speed: 0.5, up: 0, gravity: 0, size: 0.07, life: 0.3 }); } }, curve);
}

/** Somebody's double in the pose of this moment; stands wherever it is put. `own`: in full colour, else a shape of one
 *  colour, or in the `paint` that is given, with its ink line. pose() makes it do what the actor is doing now. */
export function double(S, actor, { colour = '#ffffff', opacity = 0.75, own = false, paint: given = null } = {}) {
  const m = given ?? paint(colour, opacity, { depthWrite: false, side: THREE.FrontSide }), group = new THREE.Group(), home = actor.group.matrixWorld.clone().invert(), bones = []; actor.group.updateMatrixWorld(true); home.copy(actor.group.matrixWorld).invert();
  for (const skin of actor.skins) { const root = skin.parent, copy = cloneRigged(root), theirs = [], mine = []; root.traverse((o) => theirs.push(o)); copy.traverse((o) => mine.push(o)); theirs.forEach((o, i) => { if (i && !o.isMesh) bones.push([o, mine[i]]); }); copy.traverse((o) => { if (o.isSkinnedMesh) { if (o.material === ink) o.visible = own || !!given; else if (!own) { if (o.geometry !== skin.geometry) o.visible = false; else o.material = m; } } else if (o.isMesh) o.visible = false; }); new THREE.Matrix4().multiplyMatrices(home, root.matrixWorld).decompose(copy.position, copy.quaternion, copy.scale); group.add(copy); }
  const o = put(S, actor.at, group); o.group.rotation.y = actor.group.rotation.y; o.paint = m; const { end } = o; return { ...o, look: (at) => { o.group.rotation.y = Math.atan2(at.x - o.group.position.x, at.z - o.group.position.z); }, pose() { for (const [from, to] of bones) { to.position.copy(from.position); to.quaternion.copy(from.quaternion); to.scale.copy(from.scale); } }, end() { end(); group.traverse((x) => { if (x.isSkinnedMesh) x.skeleton.dispose(); }); m.dispose(); } };
}

/** Crystals or rocks breaking out of the ground around a point. */
export function crystals(S, at, n, { colour, high = 1, wide = 0.3, basic = true } = {}) {
  const group = new THREE.Group(), coat = basic ? paint(colour, 0.72) : toon({ vertexColors: false, color: colour }), g = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0); group.position.copy(at).setY(S.ground);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g, coat), a = i / n * TAU + rand(-0.2, 0.2), r = i ? wide * rand(0.7, 1.1) : 0; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(Math.sin(a) * 0.4 * (i ? 1 : 0), 0, -Math.cos(a) * 0.4 * (i ? 1 : 0)); m.userData.size = [wide * rand(0.35, 0.5), high * (i ? rand(0.55, 0.95) : 1.1)]; m.castShadow = !basic; group.add(m); }
  S.scene.add(group); S.show.things.add(group); tween(0.16, (t) => { for (const m of group.children) { const [w, h] = m.userData.size; m.scale.set(w, Math.max(0.01, h * t), w); } }, ease.out);
  const end = () => { group.removeFromParent(); S.show.things.delete(group); g.dispose(); coat.dispose(); }; return { group, end, sink: () => tween(0.4, (t) => { group.position.y = S.ground - high * 1.2 * t; }, ease.in).then(end) };
}

/** Thunder: a crooked line of light between two points. */
export async function bolt(S, from, to, colours, { wide = 0.05, seconds = 0.26 } = {}) {
  S.show.overlay.flash(0.35); S.show.glow(to, colours[1], 10, seconds + 0.1); S.fx.burst(to, { n: 14, colours });
  for (let k = 0; k < 3; k++) {
    const n = 8, points = Array.from({ length: n + 1 }, (_, i) => from.clone().lerp(to, i / n).add(i && i < n ? V(rand(-0.22, 0.22), rand(-0.1, 0.1), rand(-0.22, 0.22)) : V())), core = paint('#ffffff'), edge = paint(colours[1], 0.6, { depthWrite: false }), group = new THREE.Group();
    points.slice(1).forEach((p, i) => { const long = p.distanceTo(points[i]); for (const [m, w] of [[core, wide], [edge, wide * 2.6]]) { const b = new THREE.Mesh(STICK, m); b.position.copy(points[i]); b.quaternion.setFromUnitVectors(UP, p.clone().sub(points[i]).normalize()); b.scale.set(w, long * 1.04, w); group.add(b); } }); const o = put(S, V(), group); await wait(seconds / 3); o.end(); core.dispose(); edge.dispose();
  }
}
const STICK = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);

/** A line of light between two points that can be moved: { move(from, to), end }. */
export function rope(S, colour, wide = 0.025) { const m = new THREE.Mesh(STICK.clone(), paint(colour)), o = put(S, V(), m); m.renderOrder = 4; m.scale.setScalar(0.001); return { ...o, move(from, to) { m.position.copy(from); m.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize()); m.scale.set(wide, from.distanceTo(to), wide); } }; }

/** A dome of light. hit() makes it flare. */
export function dome(S, at, radius, colours) {
  const g = new THREE.IcosahedronGeometry(1, 1), skin = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), paint(colours[1], 0.24, { depthWrite: false })), web = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: colours[0], transparent: true, opacity: 0.9 })); g.dispose(); skin.renderOrder = web.renderOrder = 4;
  const o = put(S, at, skin, web); tween(0.2, (t) => o.group.scale.setScalar(radius * t + 0.01), ease.back); return { ...o, hit() { tween(0.2, (t) => { skin.material.opacity = 0.7 - 0.46 * t; }); }, async open(to = 0) { await tween(0.18, (t) => { o.group.scale.setScalar(radius * (1 + (to || 0.5) * t)); skin.material.opacity = 0.5 * (1 - t); web.material.opacity = 1 - t; }); o.end(); } };
}

/** A magic sign on the ground: two rings with a star between them, turning. facing: stands upright instead. */
export function sign(S, at, colours, { size = 0.9, points = 6, facing = null, dark = false } = {}) {
  const m = (g, c, o = 1) => { const x = new THREE.Mesh(g, paint(c, o, { polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false })); x.renderOrder = 1; return x; }, bars = [], step = points % 2 ? Math.floor(points / 2) : points / 2 - 1;
  for (let i = 0; i < points; i++) { const a = i / points * TAU, b = (i + step) / points * TAU, p = [Math.cos(a) * 0.84, Math.sin(a) * 0.84], q = [Math.cos(b) * 0.84, Math.sin(b) * 0.84], long = Math.hypot(q[0] - p[0], q[1] - p[1]); bars.push(m(new THREE.PlaneGeometry(long, 0.035).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), colours[0])); }
  const o = put(S, at, ...(dark ? [m(new THREE.CircleGeometry(1, 36), '#0b0614', 0.99)] : []), m(new THREE.RingGeometry(0.93, 1, 40), colours[1]), m(new THREE.RingGeometry(0.8, 0.84, 40), colours[1]), ...bars); if (facing) o.group.lookAt(at.clone().add(facing)); else o.group.rotation.x = -Math.PI / 2; o.group.scale.setScalar(0.01);
  const stop = every((dt) => o.group.rotateZ(dt * 2.6)); tween(0.25, (t) => o.group.scale.setScalar(size * t + 0.01), ease.back); return { ...o, async close(seconds = 0.2) { await tween(seconds, (t) => o.group.scale.setScalar(size * (1 - t) + 0.001)); stop(); o.end(); } };
}

/** A whirlwind in stripes. group can be moved. */
export function tornado(S, at, colours, { high = 2.6, wide = 0.9 } = {}) {
  const u = { t: { value: 0 }, k: { value: 0 }, a: { value: new THREE.Color(colours[0]) }, b: { value: new THREE.Color(colours[1]) }, c: { value: new THREE.Color(colours[2]) } }, layer = (r, low, n, more) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(wide * r, wide * low, high, 28, 14, true).translate(0, high / 2, 0), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...u, n: { value: n }, more: { value: more } }, vertexShader: 'varying vec2 vUv; uniform float t, k; void main() { vUv = uv; vec3 p = position; p.xz *= k; p.x += 0.12 * sin(t * 9.0 + p.y * 2.6) * p.y; p.z += 0.12 * cos(t * 8.0 + p.y * 2.2) * p.y; p.y *= k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: `varying vec2 vUv; uniform float t, n, more; uniform vec3 a, b, c; void main() { float s = fract(vUv.x * n + vUv.y * 3.2 * more + t * 3.4), e = 0.32 + 0.16 * sin(vUv.y * 11.0 + t * 7.0); if (s > e) discard; gl_FragColor = vec4(s < e * 0.3 ? a : s < e * 0.75 ? b : c, 0.92);
    #include <colorspace_fragment>
    }` })); m.renderOrder = 4; m.frustumCulled = false; return m; };
  const o = put(S, at, layer(1, 0.22, 3, 1), layer(0.72, 0.14, 2, 1.3)); const stop = every((dt) => { u.t.value += dt; if (Math.random() < dt * 30) S.fx.puff(o.group.position, { n: 1, size: 0.13, speed: 2, flat: true, colours: [colours[0], '#ffffff'] }); }); tween(0.25, (t) => { u.k.value = t; }, ease.out);
  return { ...o, async close(seconds = 0.25) { await tween(seconds, (t) => { u.k.value = 1 + 0.6 * t; for (const m of o.group.children) m.material.uniforms.a.value.lerp(new THREE.Color('#ffffff'), t); o.group.scale.setScalar(Math.max(0.01, 1 - t)); }, ease.in); stop(); o.end(); } };
}

/** A hole in the world that draws everything in. size(k) */
export function hole(S, at, colours) {
  const black = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), paint('#08040f')), rim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.07, 6, 40), paint(colours[1])), far = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.035, 6, 40), paint(colours[0])); rim.rotation.x = 1.25; far.rotation.x = 1.4; far.rotation.y = 0.3; const o = put(S, at, black, rim, far); o.group.scale.setScalar(0.01);
  const stop = every((dt) => { rim.rotation.z += dt * 6; far.rotation.z -= dt * 5; rim.rotation.y += dt * 1.4; for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const d = V(rand(-1, 1), rand(-0.9, 0.6), rand(-1, 1)).normalize(); S.fx.streaks.add({ p: o.group.position.clone().addScaledVector(d, 2.2), v: d.multiplyScalar(-7), age: 0, life: 0.3, size: 0.06, gravity: 0, drag: 0, grow: false, colour: new THREE.Color(colours[i]), spin: V() }); } });
  return { ...o, size: (to, seconds = 0.3) => { const from = o.group.scale.x; return tween(seconds, (t) => o.group.scale.setScalar(Math.max(0.005, from + (to - from) * t)), ease.back); }, async close() { const from = o.group.scale.x; await tween(0.16, (t) => o.group.scale.setScalar(from * (1 - t) + 0.004), ease.in); stop(); o.end(); } };
}

/** A breaking wave as wide as the fight, rolling along the way of the blow. at(k): 0 far in front .. 1 past the victim. */
export function tide(S, colours, { high = 1.7, wide = 2.6 } = {}) {
  const curl = (k, far) => { const s = new THREE.Shape(); s.moveTo(-1.5 * k, -0.2); s.quadraticCurveTo(-0.35 * k, 0.1, 0.05 * k, high * 0.72 * k); s.quadraticCurveTo(0.3 * k, high * 1.08 * k, 0.86 * k, high * 0.72 * k); s.quadraticCurveTo(0.42 * k, high * 0.86 * k, 0.36 * k, high * 0.4 * k); s.quadraticCurveTo(0.36 * k, 0.05, 0.75 * k, -0.2); return new THREE.ExtrudeGeometry(s, { depth: far, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -far / 2); };
  const o = put(S, S.home, new THREE.Mesh(curl(1, wide), paint(colours[1], 0.92)), new THREE.Mesh(curl(0.8, wide * 1.02), paint(colours[2], 0.95)), new THREE.Mesh(curl(1.05, 0.1).translate(0, 0, wide / 2), paint(colours[0])), new THREE.Mesh(curl(1.05, 0.1).translate(0, 0, -wide / 2), paint(colours[0]))); o.group.rotation.y = Math.atan2(-S.f.D.z, S.f.D.x);
  const stop = every(() => { if (o.group.visible) S.fx.puff(o.group.position.clone().addScaledVector(S.f.D, 0.7 * o.group.scale.y).addScaledVector(S.f.A, rand(-wide / 2, wide / 2)).setY(S.ground + high * 0.78 * o.group.scale.y), { n: 1, size: 0.15, speed: 0.9, life: 0.45, colours: ['#ffffff', colours[0]] }); });
  return { ...o, end() { stop(); o.end(); } };
}

/** A dragon of light that follows a path: path(k) gives a point for k = 0..1. */
export async function serpent(S, colours, path, { seconds = 1, size = 0.5, long = 0.32, onReach, reach = 0.8 } = {}) {
  const n = 20, head = thing('dragon', colours), group = new THREE.Group(), coats = [paint(colours[1]), paint(colours[0]), paint(colours[2])], ball = new THREE.IcosahedronGeometry(1, 1), fin = new THREE.ConeGeometry(0.5, 1.5, 4), body = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(ball, coats[i % 3 ? 0 : 1]); if (i % 2) { const f = new THREE.Mesh(fin, coats[2]); f.position.y = 1.1; m.add(f); } group.add(m); return m; }); head.scale.setScalar(size); group.add(head); const o = put(S, V(), group); let hit = false;
  await tween(seconds, (t) => { const k = t * (1 + long), p = path(Math.min(1, k)), ahead = path(Math.min(1, k + 0.015)); head.visible = k <= 1; head.position.copy(p); if (ahead.distanceTo(p) > 1e-4) head.lookAt(ahead); body.forEach((m, i) => { const b = k - long * (i + 1) / n; m.visible = b > 0 && b < 1; if (!m.visible) return; m.position.copy(path(b)); m.scale.setScalar(size * 0.36 * (1 - 0.8 * i / n)); }); if (Math.random() < 0.7) S.fx.sparkle(p, { n: 1, colours, speed: 0.8, up: 0, gravity: 0, size: 0.07, life: 0.4 }); if (!hit && k >= reach) { hit = true; onReach?.(); } }, ease.linear);
  o.end(); ball.dispose(); fin.dispose(); for (const c of coats) c.dispose();
}

/** Two long strokes through somebody, as if the picture itself were cut. */
export async function stroke(S, at, angle, { colour = '#ffffff', long = 3.4, wide = 0.09, seconds = 0.4 } = {}) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ color: colour, transparent: true, depthTest: false, rotation: angle })); m.renderOrder = 11; const o = put(S, at, m); await tween(seconds, (t) => m.scale.set(long * Math.min(1, t * 5), wide * (1 - t * t), 1), ease.linear); m.material.dispose(); o.end(); }

/** Little stars that circle somebody's head. */
export function stars(S, who) { const g = new THREE.OctahedronGeometry(0.075), m = paint('#ffd84a'), list = [0, 1, 2, 3].map(() => new THREE.Mesh(g, m)), group = new THREE.Group(); group.add(...list); const o = put(S, V(), group); let t = 0; const stop = every((dt) => { t += dt * 7; group.position.copy(who.at).setY(who.at.y + who.height * 0.66); list.forEach((x, i) => { x.position.set(Math.cos(t + i * 1.57) * 0.34, 0.05 * Math.sin(t * 2 + i), Math.sin(t + i * 1.57) * 0.34); x.rotation.y = t; }); }); return { end() { stop(); o.end(); g.dispose(); m.dispose(); } }; }
