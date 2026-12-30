// Everything that makes a fight look drawn: speed lines, negative frames, burning auras, beams, shock waves, cuts through
// the air, after-images, and big letters that crash into the picture (they are drawings here: nobody has to read them).
import * as THREE from 'three';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import { ease, every, pick, rand, tween, wait } from './clock.js';
import { POWER } from './toon.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (c) => new THREE.Color(c);
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 7.0) * 0.4; }`;
const LINES = `
float rays(vec2 p, float t, float count) { float a = atan(p.y, p.x) / 6.2831853 + 0.5, k = floor(a * count), n = hash(vec2(k, floor(t * 14.0))), w = abs(fract(a * count) - 0.5) * 2.0; return n * step(w, 0.35 + 0.6 * n); }`;

/** Lies over the finished picture: speed lines, a flash, and the negative frame of a heavy blow. */
export class Overlay {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.last = -9; this.lines = 0; this.white = 0; this.negative = 0; this.now = 0; this.real = 0;
    const quad = new THREE.PlaneGeometry(2, 2), full = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'; this.u = { t: { value: 0 }, lines: { value: 0 }, white: { value: 0 }, middle: { value: new THREE.Vector2(0, 0) }, aspect: { value: 1 }, colour: { value: C('#ffffff') } };
    this.quad = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: full, fragmentShader: `varying vec2 vUv; uniform float t, lines, white, aspect; uniform vec2 middle; uniform vec3 colour; ${NOISE} ${LINES}
      void main() { vec2 p = (vUv * 2.0 - 1.0 - middle) * vec2(aspect, 1.0); float r = length(p) / max(1.0, aspect), k = rays(p, t, 110.0), a = k * smoothstep(1.05 - lines * 0.75, 1.5 - lines * 0.5, r + k * 0.5) * lines; gl_FragColor = vec4(mix(colour, vec3(1.0), white), max(a * 0.9, white)); }` }));
    this.invert = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.ZeroFactor }));
    this.quad.frustumCulled = this.invert.frustumCulled = false; this.invert.renderOrder = 1; this.scene.add(this.quad, this.invert);
  }

  /** One heavy blow: the picture turns negative for a blink. Never twice within a second: no flicker. */
  impact(strong = 1) { if (calm || this.real - this.last < 1) return; this.last = this.real; this.negative = 0.075 * strong; }
  flash(much = 0.8) { if (calm || this.real - this.last < 0.12) return; this.white = Math.max(this.white, much); }

  render(renderer, dt, real) {
    this.now += dt; this.real += real; this.white *= Math.exp(-7 * dt); if (this.white < 0.01) this.white = 0; this.negative -= real;
    this.quad.visible = this.lines > 0.01 || this.white > 0; this.invert.visible = this.negative > 0; if (!this.quad.visible && !this.invert.visible) return;
    const s = renderer.domElement; this.u.t.value = this.now; this.u.lines.value = this.lines; this.u.white.value = this.white; this.u.aspect.value = s.width / s.height; const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(this.scene, this.camera); renderer.autoClear = auto;
  }
}

const billboard = `varying vec2 vUv; uniform vec2 size; void main() { vUv = uv; vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - o.xyz)), away = normalize(o.xyz - cameraPosition); vec4 w = o + vec4(side * position.x * size.x + vec3(0.0, 1.0, 0.0) * (position.y + 0.5) * size.y + away * BEHIND, 0.0); gl_Position = projectionMatrix * viewMatrix * w; }`;

/** Flames of power around somebody. grow(0..1) lets them rise; colours: [core, middle, edge]. */
export class Aura {
  constructor(scene, colours, { wide = 1.9, high = 2.5 } = {}) {
    const [a, b, c] = colours.map(C); this.group = new THREE.Group(); this.wide = wide; this.high = high; scene.add(this.group);
    const flames = (behind, front) => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: front ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: Math.random() * 9 }, power: { value: 0 }, a: { value: a }, b: { value: b }, c: { value: c }, size: { value: new THREE.Vector2(wide, high) } }, vertexShader: billboard.replace('BEHIND', behind.toFixed(2)), fragmentShader: `varying vec2 vUv; uniform float t, power; uniform vec3 a, b, c; ${NOISE}
      void main() { vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y); float n = fbm(vec2(p.x * 2.6 + 3.0, p.y * 2.4 - t * 3.4)), tongue = fbm(vec2(p.x * 5.0, p.y * 1.4 - t * 4.6)); float w = 0.62 * pow(max(0.0, 1.0 - p.y), 0.55) * smoothstep(-0.05, 0.12, p.y + 0.08), e = abs(p.x) + (n - 0.5) * 0.5 * (0.25 + p.y) + (tongue - 0.5) * 0.3 * p.y; e /= max(0.02, w * power);
      ${front ? 'float k = step(e, 1.0) * step(0.8, e); gl_FragColor = vec4(b, k * 0.55 * power);' : 'if (e > 1.0) discard; vec3 col = e > 0.84 ? c : e > 0.62 ? b : mix(a, b, 0.25); gl_FragColor = vec4(col, (e > 0.62 ? 0.95 : 0.55) * min(1.0, power * 1.5));'}
      #include <colorspace_fragment>
      }` }));
    this.layers = [flames(0.22, false), flames(-0.3, true)]; for (const l of this.layers) { l.frustumCulled = false; l.renderOrder = 2; this.group.add(l); } this.power = 0;
    this.stop = every((dt) => { for (const l of this.layers) { l.material.uniforms.t.value += dt; l.material.uniforms.power.value = this.power; l.material.uniforms.size.value.set(this.wide * (0.6 + 0.4 * this.power), this.high * (0.55 + 0.45 * this.power)); } if (this.follow) this.group.position.copy(this.follow.at); });
  }

  grow(to, seconds = 0.3) { const from = this.power; return tween(seconds, (t) => { this.power = from + (to - from) * t; }, ease.out); }
  async end(seconds = 0.25) { await this.grow(0, seconds); this.drop(); }
  drop() { this.stop(); this.group.removeFromParent(); for (const l of this.layers) { l.geometry.dispose(); l.material.dispose(); } }
}

// ---- letters ---------------------------------------------------------------------------------------------------------
// Sound words of manga as brush strokes in a box of 100 by 100. Points of a stroke; a stroke ends in a wedge.

const DOTS = [[[70, 4], [79, 22]], [[86, -2], [95, 16]]];
const GLYPHS = {
  do: [[[36, 4], [36, 96]], [[36, 38], [74, 62]], ...DOTS], n: [[[12, 20], [36, 38]], [[14, 90], [52, 74], [90, 24]]], go: [[[10, 26], [78, 26], [76, 84]], [[8, 84], [84, 84]], ...DOTS],
  ba: [[[32, 28], [26, 60], [6, 92]], [[58, 28], [74, 58], [94, 90]], ...DOTS], zu: [[[12, 26], [76, 26], [46, 64], [8, 94]], [[48, 62], [88, 94]], ...DOTS], tt: [[[16, 52], [26, 70]], [[40, 46], [48, 64]], [[78, 44], [70, 74], [42, 96]]],
  ga: [[[8, 34], [80, 34], [74, 84], [58, 92]], [[42, 8], [38, 52], [8, 94]], ...DOTS], ki: [[[14, 34], [86, 24]], [[8, 64], [92, 54]], [[42, 4], [58, 98]]], bang: [[[52, 2], [44, 66]], [[41, 86], [40, 95]]],
};
const WORDS = { boom: ['do', 'n', 'bang'], bam: ['ba', 'n', 'bang'], menace: ['go', 'go', 'go'], slash: ['zu', 'ba', 'tt'], hit: ['ga', 'tt'], clang: ['ki', 'n'], rumble: ['do', 'do', 'do'] };
const drawn = new Map();

/** Moves a sprite that would hang over the edge of the picture back in, and shrinks it if it is wider than that. */
function keepInside(_, __, cam) {
  const m = this.matrixWorld, p = SPOT.setFromMatrixPosition(m).applyMatrix4(cam.matrixWorldInverse), half = -p.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect * 0.96, own = this.scale.x / 2, k = Math.min(1, half / own); if (half <= 0) return;
  const room = half - own * k; p.x = THREE.MathUtils.clamp(p.x, -room, room); p.applyMatrix4(cam.matrixWorld); for (const i of [0, 1, 2, 4, 5, 6]) m.elements[i] *= k; m.setPosition(p);
}
const SPOT = new THREE.Vector3();

function letters(word, colour) {
  const key = word + colour; if (drawn.has(key)) return drawn.get(key);
  const list = WORDS[word], c = document.createElement('canvas'), H = 256; c.width = 210 * list.length + 90; c.height = H; const g = c.getContext('2d'); g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  const paint = (width, style) => { g.strokeStyle = g.fillStyle = style; list.forEach((name, i) => { g.save(); const s = 1.75 * (i ? 0.92 : 1.08); g.translate(40 + i * 205, 38 + (i % 2 ? 14 : 0)); g.transform(1, -0.1, -0.16, 1, 12, 8); g.scale(s, s); for (const stroke of GLYPHS[name]) { const [x, y] = stroke.at(-1), [u, v] = stroke.at(-2), l = Math.hypot(x - u, y - v), dx = (x - u) / l, dy = (y - v) / l; g.lineWidth = width; g.beginPath(); stroke.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(p[0], p[1]))); g.stroke(); g.beginPath(); g.moveTo(x - dy * width / 2, y + dx * width / 2); g.lineTo(x + dy * width / 2, y - dx * width / 2); g.lineTo(x + dx * width * 0.55, y + dy * width * 0.55); g.fill(); } g.restore(); }); };
  paint(38, '#130f1c'); paint(28, '#ffffff'); const fill = g.createLinearGradient(0, 0, 0, H); fill.addColorStop(0.15, '#ffffff'); fill.addColorStop(0.5, colour); fill.addColorStop(1, colour); paint(17, fill);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const made = { map, wide: c.width / H }; drawn.set(key, made); return made;
}

// ---- the stage ---------------------------------------------------------------------------------------------------------

const beamShader = (core) => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vP = m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: `varying vec2 vUv; varying vec3 vN, vP; uniform float t, life; uniform vec3 a, b; ${NOISE}
  void main() { float n = fbm(vec2(vUv.x * 9.0, vUv.y * 5.0 - t * 9.0)), rim = 1.0 - abs(dot(normalize(vN), normalize(vP))); ${core ? 'gl_FragColor = vec4(mix(vec3(1.0), a, step(0.72, rim + n * 0.2)), life);' : 'float k = step(0.42, n) * smoothstep(0.1, 0.5, 1.0 - rim); if (k * life < 0.05) discard; gl_FragColor = vec4(mix(b, a, step(0.62, n)), 0.8 * life);'}
  #include <colorspace_fragment>
  }` });

export class Show {
  constructor(scene, fx, camera, sound) {
    Object.assign(this, { scene, fx, camera, sound }); this.overlay = new Overlay(); this.things = new Set();
    this.lamp = new THREE.PointLight('#ffffff', 0, 9, 1.4); scene.add(this.lamp);
  }

  #add(mesh, order = 3) { mesh.renderOrder = order; mesh.frustumCulled = false; this.scene.add(mesh); this.things.add(mesh); return mesh; }
  #drop(mesh) { mesh.removeFromParent(); this.things.delete(mesh); mesh.geometry?.dispose(); mesh.material?.dispose?.(); }

  aura(actor, colours = POWER[actor.side], more) { const a = new Aura(this.scene, colours, { wide: 1.45 * (actor.large ? 1.35 : 1.15), high: actor.height * 1.75, ...more }); a.follow = actor; a.group.position.copy(actor.at); return a; }

  /** Light from a blow or a charge, falling on everything around. */
  glow(at, colour, much = 12, seconds = 0.5) { this.lamp.position.copy(at); this.lamp.color.set(colour); return tween(seconds, (t) => { this.lamp.intensity = much * (1 - t); }, ease.linear); }

  /** Big letters burst out of a point. */
  word(name, at, { colour = '#ffcf2e', size = 1, seconds = 0.75, lean = rand(-0.12, 0.12), up = 0 } = {}) {
    const { map, wide } = letters(name, colour), box = this.#add(new THREE.Group(), 12), s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, rotation: lean })), high = 0.62 * size; box.add(s); s.position.copy(at); s.onBeforeRender = keepInside; // in a group, because three.js draws groups in order
    tween(seconds, (t) => { const k = t < 0.16 ? 1.4 - 0.4 * (t / 0.16) : 1 + 0.05 * Math.sin(t * 60) * (1 - t); s.scale.set(high * wide * k, high * k, 1); s.material.opacity = t > 0.75 ? (1 - t) * 4 : 1; s.position.y = at.y + up * t; }, ease.linear).then(() => { this.#drop(box); s.material.dispose(); }); return s;
  }

  /** A ring racing outwards over the ground, or upright when `facing` gives its direction. */
  wave(at, { colour = '#ffffff', size = 3, seconds = 0.45, facing = null, thin = 0.16 } = {}) {
    const m = this.#add(new THREE.Mesh(new THREE.RingGeometry(1 - thin, 1, 48), new THREE.MeshBasicMaterial({ color: colour, transparent: true, side: THREE.DoubleSide, depthWrite: false }))); m.position.copy(at); if (facing) m.lookAt(at.clone().add(facing)); else m.rotation.x = -Math.PI / 2;
    return tween(seconds, (t) => { m.scale.setScalar(0.1 + size * t); m.material.opacity = 1 - t * t; }, ease.out).then(() => this.#drop(m));
  }

  /** A drawn explosion: a ball of light that swells, turns to flame at its edge and tears apart. */
  blast(at, colours, { size = 1.2, seconds = 0.6 } = {}) {
    const [a, b, c] = colours, ball = (k, late, seed) => {
      const m = this.#add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, seed: { value: seed }, a: { value: C(a) }, b: { value: C(b) }, c: { value: C(c) } }, vertexShader: `varying vec3 vP, vN, vV; uniform float t, seed; ${NOISE}
        void main() { vP = position; float bump = fbm(position.xy * 2.6 + position.z * 2.1 + seed + t * 1.5); vec3 p = position * (0.8 + bump * 0.5); vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(p, 1.0); vV = normalize(m.xyz); gl_Position = projectionMatrix * m; }`, fragmentShader: `varying vec3 vP, vN, vV; uniform float t, seed; uniform vec3 a, b, c; ${NOISE}
        void main() { float n = fbm(vP.xy * 3.4 + vP.z * 2.7 + seed - t * 2.0), core = abs(dot(normalize(vN), vV)) + (n - 0.5) * 0.6 - t * 0.75; if (n < (t - 0.45) * 1.7) discard; gl_FragColor = vec4(core > 0.55 ? vec3(1.0) : core > 0.3 ? a : core > -0.02 ? b : c, 1.0);
        #include <colorspace_fragment>
        }` })), 4); m.position.copy(at); m.scale.setScalar(0.01); return wait(late).then(() => tween(seconds, (t) => { m.material.uniforms.t.value = t; m.scale.setScalar(size * k * (0.25 + 0.75 * ease.out(Math.min(1, t * 2.2)) + 0.15 * t)); }, ease.linear)).then(() => this.#drop(m));
    };
    ball(1, 0, Math.random() * 9); const { x, z } = V(rand(-1, 1), 0, rand(-1, 1)).normalize().multiplyScalar(0.55 * size); at = at.clone(); ball(0.55, 0.08 * seconds, 3).then(() => {}); this.things.size && [...this.things].at(-1).position.add(V(x, 0.35 * size, z));
    this.fx.burst(at, { n: 26, colours, size: 0.09 * size, speed: 11 }); this.fx.puff(at, { n: 14, size: 0.3 * size, speed: 3.4, colours: ['#ffffff', a, b] }); this.glow(at, b, 8, seconds); this.wave(at.clone().setY(0.24), { colour: a, size: 3.2 * size, seconds: 0.5 }); return wait(seconds);
  }

  /** Cracks in the ground that glow and cool down. */
  crack(at, colour = '#ffcf6a', size = 1.7) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.lineCap = 'round'; const lines = Array.from({ length: 11 }, (_, i) => { let a = i / 11 * 6.28 + rand(-0.2, 0.2), x = 0, y = 0; const p = [[0, 0]]; for (let k = 0, n = 3 + (i % 3); k < n; k++) { a += rand(-0.5, 0.5); x += Math.cos(a) * rand(18, 32); y += Math.sin(a) * rand(18, 32); p.push([x, y]); } return p; });
    for (const [w, s] of [[11, '#1b1420'], [4, colour]]) { g.strokeStyle = s; for (const p of lines) for (let k = 1; k < p.length; k++) { g.lineWidth = w * (1.2 - k / p.length); g.beginPath(); g.moveTo(...p[k - 1]); g.lineTo(...p[k]); g.stroke(); } }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = this.#add(new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })), 1); m.position.copy(at); m.position.y += 0.015;
    tween(0.12, (t) => m.scale.setScalar(0.3 + 0.7 * t), ease.out); wait(1.8).then(() => tween(0.8, (t) => { m.material.opacity = 1 - t; })).then(() => { map.dispose(); this.#drop(m); });
  }

  /** A sickle of light drawn by a blade. dir: the way it flies; lean: how it is tilted. */
  arc(at, dir, { colour = '#8fe6ff', size = 1.1, lean = 0.4, seconds = 0.22, fly = 0.5, sweep = 3.6 } = {}) {
    const n = 26, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * sweep, w = 0.42 * Math.max(0, Math.sin(Math.PI * i / n)) ** 0.8; for (const r of [1, 1 - w]) { pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(i / n, r === 1 ? 1 : 0); } if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = this.#add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, colour: { value: C(colour) } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float k; uniform vec3 colour; void main() { float head = min(1.0, k * 1.8), tail = max(0.0, k * 1.8 - 0.8); if (vUv.x > head || vUv.x < tail) discard; gl_FragColor = vec4(mix(colour, vec3(1.0), smoothstep(0.35, 0.8, vUv.y)), 1.0); }' })), 6);
    m.position.copy(at); m.lookAt(at.clone().add(dir)); m.rotateZ(lean); const from = at.clone(); return tween(seconds, (t) => { m.material.uniforms.k.value = t; m.scale.setScalar(size * (0.75 + 0.25 * t)); m.position.copy(from).addScaledVector(dir, fly * t); }, ease.linear).then(() => this.#drop(m));
  }

  /** Thin white cuts right through somebody, one after the other. */
  async cuts(at, n = 5, colour = '#ffffff', gap = 0.05) {
    for (let i = 0; i < n; i++) {
      const m = this.#add(new THREE.Sprite(new THREE.SpriteMaterial({ color: colour, transparent: true, depthTest: false, rotation: (i % 2 ? -1 : 1) * rand(0.3, 1.1) })), 11); m.position.copy(at).add(V(rand(-0.1, 0.1), rand(-0.2, 0.2), 0));
      tween(0.32, (t) => m.scale.set(2.6 * Math.min(1, t * 6), 0.05 * (1 - t), 1), ease.linear).then(() => this.#drop(m)); this.sound('slash', { volume: 0.7, rate: 1 + i * 0.06 }); await wait(gap);
    }
  }

  /** Copies of somebody's pose that stay behind and fade. */
  ghost(actor, colour = POWER[actor.side][1], seconds = 0.3) {
    const paint = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.6, depthWrite: false }), group = new THREE.Group(); actor.group.updateMatrixWorld(true);
    for (const skin of actor.skins) { const root = skin.parent, copy = cloneRigged(root); copy.traverse((o) => { if (o.isSkinnedMesh) { if (o.geometry !== skin.geometry || o.material?.side === THREE.BackSide) o.visible = false; else o.material = paint; o.castShadow = false; } else if (o.isMesh) o.visible = false; }); root.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale); group.add(copy); }
    this.scene.add(group); this.things.add(group); tween(seconds, (t) => { paint.opacity = 0.6 * (1 - t); }, ease.linear).then(() => { group.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); group.removeFromParent(); this.things.delete(group); paint.dispose(); });
  }

  /** A ball of power that grows in somebody's hands and draws light towards itself. Returns { move, end }. */
  orb(at, colours, { size = 0.26, seconds = 0.8 } = {}) {
    const [a, b, c] = colours, group = this.#add(new THREE.Group(), 5), shells = [[c, 1.5, 0.35], [b, 1.15, 0.8], [a, 0.8, 1], ['#ffffff', 0.55, 1]].map(([colour, k, opacity], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(k, 2), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false })); m.renderOrder = 5 + i; group.add(m); return m; }); group.position.copy(at); let k = 0, t0 = 0;
    const stop = every((dt) => { t0 += dt; shells.forEach((m, i) => m.scale.setScalar(1 + 0.12 * Math.sin(t0 * 30 + i * 2))); if (Math.random() < dt * 60) { const d = V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); this.fx.streaks.add({ p: group.position.clone().addScaledVector(d, 1.1), v: d.multiplyScalar(-4.4), age: 0, life: 0.24, size: 0.05, gravity: 0, drag: 0, grow: false, colour: C(pick(colours)), spin: V() }); } group.scale.setScalar(Math.max(0.001, size * k)); });
    const ready = tween(seconds, (t) => { k = t; }, ease.out); return { group, ready, end: () => { stop(); for (const m of shells) { m.geometry.dispose(); m.material.dispose(); } this.#drop(group); } };
  }

  /** A stream of power from a point along dir, `far` long (a number, or a function when that changes). Resolves when it has faded. */
  async beam(from, dir, colours, { far = 9, wide = 0.34, seconds = 0.9, quick = 4, onReach } = {}) {
    const [a, b, c] = colours, group = this.#add(new THREE.Group(), 5), u = { t: { value: 0 }, life: { value: 1 } }, tube = (r, core, x, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 1, 18, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...beamShader(core), uniforms: { ...u, a: { value: C(x) }, b: { value: C(y) } } })); m.renderOrder = core ? 6 : 7; m.frustumCulled = false; group.add(m); return m; };
    const inner = tube(0.72, true, a, b), outer = tube(1, false, b, c), tip = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), new THREE.MeshBasicMaterial({ color: a })), mouth = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 2), tip.material); tip.renderOrder = mouth.renderOrder = 6; group.add(tip, mouth); group.position.copy(from); group.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    const stop = every((dt) => { u.t.value += dt; }); let reached = false; this.glow(from, b, 8, seconds + 0.3);
    await tween(seconds, (t) => { const reach = typeof far === 'function' ? far() : far, long = reach * Math.min(1, t * quick), fat = wide * (t < 0.8 ? 1 + 0.08 * Math.sin(t * 90) : (1 - t) / 0.2) + 0.001; for (const m of [inner, outer]) m.scale.set(fat, long, fat); tip.position.y = long; tip.scale.setScalar(fat); mouth.scale.setScalar(fat); if (!reached && long >= reach * 0.35) { reached = true; onReach?.(); } this.camera.shake(0.05); }, ease.linear);
    stop(); for (const m of [inner, outer, tip, mouth]) { m.geometry.dispose(); m.material.dispose(); } this.#drop(group);
  }

  /** A tongue of fire that widens as it goes. */
  async flame(from, dir, colours, { far = 2.4, wide = 0.6, seconds = 0.9 } = {}) {
    const [a, b, c] = colours, u = { t: { value: Math.random() * 9 }, k: { value: 0 }, gone: { value: 0 }, a: { value: C(a) }, b: { value: C(b) }, c: { value: C(c) } }, group = this.#add(new THREE.Group(), 5); group.position.copy(from); group.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    const layers = [1, 0.62].map((r, inner) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(wide * r, 0.05, far, 22, 12, true).translate(0, far / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `varying vec2 vUv; uniform float t; ${NOISE} void main() { vUv = uv; vec3 p = position; float w = fbm(vec2(uv.x * 6.2831853, uv.y * 3.0 - t * 5.0)); p.xz *= 0.6 + 0.8 * w; p.y *= 0.92 + 0.16 * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `varying vec2 vUv; uniform float t, k, gone; uniform vec3 a, b, c; ${NOISE}
      void main() { float x = abs(vUv.x * 2.0 - 1.0), n = fbm(vec2(x * 5.0, vUv.y * 4.0 - t * 7.0)), hot = 1.05 - vUv.y * 1.05 + (n - 0.5) * 1.3; if (vUv.y > k || vUv.y < gone || hot < 0.02) discard; gl_FragColor = vec4(${inner ? 'hot > 0.5 ? vec3(1.0) : a' : 'hot > 0.75 ? a : hot > 0.32 ? b : c'}, ${inner ? '0.9' : '0.95'});
      #include <colorspace_fragment>
      }` })); m.renderOrder = 5 + inner; m.frustumCulled = false; group.add(m); return m; });
    const stop = every((dt) => { u.t.value += dt; }); this.glow(from.clone().addScaledVector(dir, 0.6 * far), b, 9, seconds); await tween(seconds, (t) => { u.k.value = Math.min(1, t * 4); u.gone.value = Math.max(0, (t - 0.75) * 4); }, ease.linear); stop(); for (const m of layers) { m.geometry.dispose(); m.material.dispose(); } this.#drop(group);
  }

  /** The world falls away: only the fighters, the board and streaming light are left. Returns a function that ends it. */
  void(at, colours) {
    const [, b, c] = colours, u = { t: { value: 0 }, k: { value: 0 }, middle: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2(innerWidth, innerHeight) }, b: { value: C(b) }, c: { value: C(c).multiplyScalar(0.32) } }, m = this.#add(new THREE.Mesh(new THREE.SphereGeometry(15, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec4 vP; void main() { vP = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vP; }', fragmentShader: `varying vec4 vP; uniform float t, k; uniform vec2 middle, res; uniform vec3 b, c; ${NOISE} ${LINES}
      void main() { vec2 p = (vP.xy / vP.w - middle) * vec2(res.x / res.y, 1.0); float r = length(p), l = rays(p, t, 90.0) * smoothstep(0.1, 0.9, r), far = rays(p + 0.01, t * 0.6 + 3.0, 36.0) * smoothstep(0.2, 1.4, r); vec3 col = mix(c * 1.7, c * 0.45, smoothstep(0.0, 1.5, r)); col = mix(col, b * 0.75, far * 0.4); col = mix(col, mix(b, vec3(1.0), 0.6), step(0.55, l) * 0.8); gl_FragColor = vec4(col, k); 
      #include <colorspace_fragment>
      }` })), 0); m.position.copy(at); const middle = V(); // the light streams away from the fight
    const stop = every((dt) => { u.t.value += dt; middle.copy(at).setY(at.y + 0.6).project(this.camera.cam); u.middle.value.set(middle.x, middle.y); u.res.value.set(innerWidth, innerHeight); }); tween(0.18, (t) => { u.k.value = t; });
    return () => tween(0.25, (t) => { u.k.value = 1 - t; }).then(() => { stop(); this.#drop(m); });
  }

  /** Raises or lowers the speed lines at the edge of the picture. */
  lines(to, seconds = 0.12, colour = '#ffffff') { const from = this.overlay.lines; this.overlay.u.colour.value.set(colour); return tween(seconds, (t) => { this.overlay.lines = from + (to - from) * t; }); }

  close() { for (const m of [...this.things]) m.removeFromParent(); this.things.clear(); }
}
