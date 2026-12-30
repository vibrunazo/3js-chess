// The camera of a match: over the board, close by for a battle, shaking when something heavy lands.
import * as THREE from 'three';
import { ease, rand, tween } from './clock.js';
import { sight } from './scenery.js';

const PITCH = 0.98, LENS = 34; // radians above the horizon
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class MatchCamera {
  constructor() { this.cam = new THREE.PerspectiveCamera(LENS, 1, 0.1, 200); this.pos = V(0, 12, 9); this.look = V(0, 0, 0); this.jolt = 0; this.kick = 0; this.lens = LENS; this.roll = 0; this.home = { pos: this.pos.clone(), look: this.look.clone() }; this.away = false; this.keep = null; this.slip = 0; this.wide = 1; }

  /** Finds the nearest place from which the whole board fits the window. */
  resize(width, height, top = 0.86) {
    const c = this.cam; c.aspect = width / height; c.fov = LENS; c.updateProjectionMatrix(); const wide = c.aspect > 1.15, side = wide ? 5.5 : 4.5;
    const corners = [V(-side, 0, 4.45), V(side, 0, 4.45), V(-side + 0.3, 1.2, -4.2), V(side - 0.3, 1.2, -4.2)], p = V(0, 0, 0); let low = 6, high = 60;
    const place = (d) => { this.home.look.set(0, 0.1, wide ? 0.1 : 0); this.home.pos.set(0, Math.sin(PITCH) * d, Math.cos(PITCH) * d + this.home.look.z); c.position.copy(this.home.pos); c.lookAt(this.home.look); c.updateMatrixWorld(); };
    for (let i = 0; i < 24; i++) { const d = (low + high) / 2; place(d); const fits = corners.every((q) => { p.copy(q).project(c); return Math.abs(p.x) < 0.97 && p.y < top && p.y > -0.93; }); if (fits) high = d; else low = d; }
    c.fov = this.lens; c.updateProjectionMatrix(); place(high); if (!this.away) { this.pos.copy(this.home.pos); this.look.copy(this.home.look); }
  }

  go(pos, look, seconds = 0.6) {
    const id = this.take = (this.take ?? 0) + 1, p = this.pos.clone(), l = this.look.clone();
    return tween(seconds, (t) => { if (this.take !== id) return; this.pos.lerpVectors(p, pos, t); this.look.lerpVectors(l, look, t); }, ease.smooth);
  }

  back(seconds = 0.6) { this.away = false; this.keep = null; const { lens, roll } = this; tween(seconds, (t) => { this.lens = lens + (LENS - lens) * t; this.roll = roll * (1 - t); }); return this.go(this.home.pos.clone(), this.home.look.clone(), seconds); }

  /** On a tall phone the lens opens up, so that both fighters stay in the picture. Moving back instead would put rocks in front. */
  #fit(lens) { const wide = Math.max(1, 1.1 / this.cam.aspect); return Math.min(96, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lens / 2)) * wide))); }

  /** A shot like in a film: from pos (a point) at look, through a lens (degrees), leaning by roll. seconds 0 = a cut.
   *  drift moves it on slowly afterwards. keep: a function giving [point, radius] of everybody who has to stay in the
   *  picture; the camera moves along with them. The next shot takes over. */
  shot({ pos, look, lens = LENS, roll = 0, seconds = 0, drift = null, curve = ease.smooth, keep = null }) {
    this.away = true; this.keep = keep; if (!seconds) { this.slip = 0; this.wide = 1; } const id = this.take = (this.take ?? 0) + 1, far = pos.clone(), from = { p: this.pos.clone(), l: this.look.clone(), n: this.lens, r: this.roll };
    lens = this.#fit(lens);
    const slide = () => { if (drift) tween(4, (t) => { if (this.take !== id) return; this.pos.copy(far).addScaledVector(drift, t); }, ease.linear); };
    if (!seconds) { this.pos.copy(far); this.look.copy(look); this.lens = lens; this.roll = roll; slide(); return Promise.resolve(); }
    return tween(seconds, (t) => { if (this.take !== id) return; this.pos.lerpVectors(from.p, far, t); this.look.lerpVectors(from.l, look, t); this.lens = from.n + (lens - from.n) * t * t * t; this.roll = from.r + (roll - from.r) * t; }, curve).then(slide);
  }

  /** The picture jumps at whoever is hit. */
  punch(much = 5) { this.kick = Math.max(this.kick, much); }

  /** Beside a fight around `at`; the blow goes along `dir`. */
  duel(at, dir, seconds = 0.55) {
    this.away = true; const across = V(-dir.z, 0, dir.x); if (across.z < -0.3 || (Math.abs(across.z) <= 0.3 && across.x * at.x > 0)) across.negate();
    const far = Math.max(1, 1.05 / this.cam.aspect), look = at.clone().addScaledVector(dir, -0.75).add(V(0, 0.45, 0));
    this.close = { pos: null, look };
    return this.go(this.close.pos = look.clone().addScaledVector(across, 3.9 * far).add(V(0, 2.7 * far, 0.7 * far)), look, seconds);
  }

  shake(much) { this.jolt = Math.max(this.jolt, much); }

  /** Moves sideways (slip) and opens the lens (wide) as much as it takes to keep everybody in the picture. */
  #follow(dt, lens) {
    let slip = 0, wide = 1; const c = this.cam, all = this.keep?.() ?? []; if (all.length) {
      c.updateMatrixWorld(); const t = Math.tan(THREE.MathUtils.degToRad(lens / 2)) * c.aspect, p = V(0, 0, 0); let low = Infinity, high = -Infinity, deep = 0;
      for (const [at, r] of all) { p.copy(at).applyMatrix4(c.matrixWorldInverse); const z = Math.max(0.5, -p.z); low = Math.min(low, (p.x - r) / (z * t)); high = Math.max(high, (p.x + r) / (z * t)); deep += z / all.length; }
      const edge = 0.94; wide = Math.min(1.5, Math.max(1, (high - low) / (2 * edge))); const e = edge * wide; slip = (high - low >= 2 * edge ? (high + low) / 2 : low < -e ? low + e : high > e ? high - e : 0) * deep * t;
    }
    const k = 1 - Math.exp(-14 * dt); this.slip += (slip - this.slip) * k; this.wide += (wide - this.wide) * k; if (Math.abs(this.slip) > 0.001) c.translateX(this.slip);
  }

  update(dt) {
    this.jolt *= Math.exp(-7 * dt); this.kick *= Math.exp(-9 * dt); const j = this.jolt, lens = this.lens - this.kick;
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look); if (this.roll) this.cam.rotateZ(this.roll); this.#follow(dt, lens);
    const fov = this.wide > 1.001 ? Math.min(100, 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(lens / 2)) * this.wide))) : lens; if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    // what stands in the way ducks as long as the camera is away from its place over the board
    this.cam.getWorldDirection(sight.uAim.value).multiplyScalar(this.pos.distanceTo(this.look)).add(this.cam.position); sight.uEye.value.copy(this.cam.position); sight.uDuck.value += ((this.away ? 1 : 0) - sight.uDuck.value) * (1 - Math.exp(-12 * dt));
    if (j > 0.002) this.cam.position.add(V(rand(-j, j), rand(-j, j), rand(-j, j)));
  }
}
