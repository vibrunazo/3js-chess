// Smoke, sparks, streaks and rubble: pools of tiny shapes, each drawn in one call.
import * as THREE from 'three';
import { rand, pick } from './clock.js';
import { toon } from './toon.js';

class Pool {
  constructor(scene, geometry, material, size, along = false) {
    this.mesh = new THREE.InstancedMesh(geometry, material, size);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color('#fff')); this.along = along;
    this.bits = []; this.size = size; scene.add(this.mesh);
  }

  add(bit) { if (this.bits.length >= this.size) this.bits.shift(); this.bits.push(bit); }

  update(dt, dummy) {
    let n = 0;
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      if (b.age < 0) continue;
      b.v.y -= b.gravity * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.p.addScaledVector(b.v, dt);
      if (b.floor !== undefined && b.p.y < b.floor) { b.p.y = b.floor; b.v.y *= -0.4; b.v.x *= 0.6; b.v.z *= 0.6; }
      const t = b.age / b.life, size = b.size * (b.grow ? Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)) : 1 - t ** 3); dummy.position.copy(b.p);
      if (this.along) { dummy.rotation.set(0, 0, 0); dummy.lookAt(b.p.x + b.v.x, b.p.y + b.v.y + 1e-4, b.p.z + b.v.z); dummy.scale.set(size * 0.3, size * 0.3, Math.max(size, size * b.v.length() * 0.9)); } else { dummy.rotation.set(b.spin.x * b.age, b.spin.y * b.age, b.spin.z * b.age); dummy.scale.setScalar(size); } dummy.updateMatrix();
      this.mesh.setMatrixAt(n, dummy.matrix); this.mesh.setColorAt(n++, b.colour);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene) {
    this.puffs = new Pool(scene, new THREE.IcosahedronGeometry(1, 2), toon({ vertexColors: false, shine: 0, emissive: '#3a3640' }), 260);
    this.sparks = new Pool(scene, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), 260);
    this.streaks = new Pool(scene, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), 200, true);
    this.stones = new Pool(scene, new THREE.DodecahedronGeometry(1, 0), toon({ vertexColors: false, shine: 0 }), 120); this.stones.mesh.castShadow = true;
    this.dummy = new THREE.Object3D();
  }

  #emit(pool, at, { n = 10, colours = ['#fff'], size = 0.1, speed = 1, up = 0.5, life = 0.6, gravity = 0, drag = 2, spread = 0.1, spin = 4, grow = false, delay = 0, flat = false, floor }) {
    for (let i = 0; i < n; i++) {
      const dir = new THREE.Vector3(rand(-1, 1), flat ? 0 : rand(-0.6, 1), rand(-1, 1)).normalize();
      pool.add({ p: at.clone().addScaledVector(dir, spread * Math.random()), v: dir.multiplyScalar(speed * rand(0.4, 1)).add(new THREE.Vector3(0, up * rand(0.5, 1), 0)), age: -delay * Math.random(), life: life * rand(0.6, 1), size: size * rand(0.6, 1.2), gravity, drag, grow, floor, colour: new THREE.Color(pick(colours)), spin: new THREE.Vector3(rand(-spin, spin), rand(-spin, spin), rand(-spin, spin)) });
    }
  }

  puff(at, o = {}) { this.#emit(this.puffs, at, { n: 12, colours: ['#ffffff', '#e8e2ee'], size: 0.15, speed: 1.5, up: 0.4, life: 0.7, drag: 3.5, grow: true, ...o }); }
  dust(at) { this.puff(at, { n: 4, size: 0.07, speed: 0.6, up: 0.2, life: 0.4, colours: ['#efe3cb'] }); }
  /** Dust thrown outwards along the ground. */
  gale(at, o = {}) { this.puff(at, { n: 22, size: 0.16, speed: 5, up: 0.3, life: 0.6, drag: 4, flat: true, spread: 0.3, colours: ['#efe6d8', '#d8ccc0'], ...o }); }
  sparkle(at, o = {}) { this.#emit(this.sparks, at, { n: 18, colours: ['#ffe95a', '#ffffff', '#ffc23b'], size: 0.055, speed: 2.4, up: 1, life: 0.8, gravity: 2.5, drag: 1.5, spin: 8, ...o }); }
  /** Lines of light flying apart. */
  burst(at, o = {}) { this.#emit(this.streaks, at, { n: 22, colours: ['#ffffff', '#fff2b0', '#ffc23b'], size: 0.07, speed: 9, up: 0, life: 0.32, drag: 5, ...o }); }
  /** Light rising from the ground around a point. */
  rise(at, o = {}) { this.#emit(this.streaks, at, { n: 3, colours: ['#ffffff'], size: 0.045, speed: 0.2, up: 5, life: 0.5, drag: 0.4, spread: 0.7, flat: true, ...o }); }
  rubble(at, o = {}) { this.#emit(this.stones, at, { n: 14, colours: ['#8c8078', '#6b605c', '#b0a294'], size: 0.09, speed: 3, up: 4.2, life: 1.3, gravity: 11, drag: 0.4, spin: 9, floor: at.y + 0.04, ...o }); }
  hit(at, colours) { this.burst(at, { n: 12, ...(colours && { colours }) }); this.sparkle(at, { n: 5, size: 0.08, speed: 3, up: 0.4, life: 0.3, gravity: 0, drag: 4, ...(colours && { colours }) }); }

  update(dt) { for (const p of [this.puffs, this.sparks, this.streaks, this.stones]) p.update(dt, this.dummy); }
}
