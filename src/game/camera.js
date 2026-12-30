// The camera of a match: over the board, close by for a battle, shaking when something heavy lands.
import * as THREE from 'three';
import { ease, rand, tween } from './clock.js';

const PITCH = 0.98; // radians above the horizon
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class MatchCamera {
  constructor() { this.cam = new THREE.PerspectiveCamera(34, 1, 0.1, 200); this.pos = V(0, 12, 9); this.look = V(0, 0, 0); this.jolt = 0; this.home = { pos: this.pos.clone(), look: this.look.clone() }; this.away = false; }

  /** Finds the nearest place from which the whole board fits the window. */
  resize(width, height, top = 0.86) {
    const c = this.cam; c.aspect = width / height; c.updateProjectionMatrix(); const wide = c.aspect > 1.15, side = wide ? 5.5 : 4.5;
    const corners = [V(-side, 0, 4.45), V(side, 0, 4.45), V(-side + 0.3, 1.2, -4.2), V(side - 0.3, 1.2, -4.2)], p = V(0, 0, 0); let low = 6, high = 60;
    const place = (d) => { this.home.look.set(0, 0.1, wide ? 0.1 : 0); this.home.pos.set(0, Math.sin(PITCH) * d, Math.cos(PITCH) * d + this.home.look.z); c.position.copy(this.home.pos); c.lookAt(this.home.look); c.updateMatrixWorld(); };
    for (let i = 0; i < 24; i++) { const d = (low + high) / 2; place(d); const fits = corners.every((q) => { p.copy(q).project(c); return Math.abs(p.x) < 0.97 && p.y < top && p.y > -0.93; }); if (fits) high = d; else low = d; }
    place(high); if (!this.away) { this.pos.copy(this.home.pos); this.look.copy(this.home.look); }
  }

  go(pos, look, seconds = 0.6) {
    const p = this.pos.clone(), l = this.look.clone();
    return tween(seconds, (t) => { this.pos.lerpVectors(p, pos, t); this.look.lerpVectors(l, look, t); }, ease.smooth);
  }

  back(seconds = 0.6) { this.away = false; return this.go(this.home.pos.clone(), this.home.look.clone(), seconds); }

  /** Beside a fight around `at`; the blow goes along `dir`. */
  duel(at, dir, seconds = 0.55) {
    this.away = true; const across = V(-dir.z, 0, dir.x); if (across.z < -0.3 || (Math.abs(across.z) <= 0.3 && across.x * at.x > 0)) across.negate();
    const far = Math.max(1, 1.05 / this.cam.aspect), look = at.clone().addScaledVector(dir, -0.75).add(V(0, 0.45, 0));
    this.close = { pos: null, look };
    return this.go(this.close.pos = look.clone().addScaledVector(across, 3.9 * far).add(V(0, 2.7 * far, 0.7 * far)), look, seconds);
  }

  /** Looks up after someone who leaves through the air. */
  lift(at, up = 3, seconds = 0.5) { if (this.away) this.go(this.pos.clone().add(V(0, up * 0.15, 0)), V(at.x, at.y + up, at.z), seconds); }

  /** Back down to the fight. */
  settle(seconds = 0.35) { if (this.away && this.close) this.go(this.close.pos.clone(), this.close.look.clone(), seconds); }

  shake(much) { this.jolt = Math.max(this.jolt, much); }

  update(dt) {
    this.jolt *= Math.exp(-7 * dt); const j = this.jolt;
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look);
    if (j > 0.002) this.cam.position.add(V(rand(-j, j), rand(-j, j), rand(-j, j)));
  }
}
