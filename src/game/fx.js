// Puffs, sparks and confetti: two pools of tiny shapes, each drawn in one call.
import * as THREE from 'three';
import { rand, pick } from './clock.js';

const CONFETTI = ['#ff5fa2', '#ffd84d', '#4fc3e8', '#6fd66f', '#a77bea', '#ff8a3d'];

class Pool {
  constructor(scene, geometry, material, size) {
    this.mesh = new THREE.InstancedMesh(geometry, material, size);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color('#fff'));
    this.bits = []; this.size = size; scene.add(this.mesh);
  }

  add(bit) { if (this.bits.length >= this.size) this.bits.shift(); this.bits.push(bit); }

  update(dt, dummy) {
    let n = 0;
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bits) {
      if (b.age < 0) continue;
      b.v.y -= b.gravity * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.p.addScaledVector(b.v, dt);
      const t = b.age / b.life;
      dummy.position.copy(b.p); dummy.rotation.set(b.spin.x * b.age, b.spin.y * b.age, b.spin.z * b.age);
      dummy.scale.setScalar(b.size * (b.grow ? Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)) : 1 - t ** 4)); dummy.updateMatrix();
      this.mesh.setMatrixAt(n, dummy.matrix); this.mesh.setColorAt(n++, b.colour);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene) {
    this.puffs = new Pool(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), 260);
    this.sparks = new Pool(scene, new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), 260);
    this.paper = new Pool(scene, new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 400);
    this.dummy = new THREE.Object3D();
  }

  #emit(pool, at, { n = 10, colours = ['#fff'], size = 0.1, speed = 1, up = 0.5, life = 0.6, gravity = 0, drag = 2, spread = 0.1, spin = 4, grow = false, delay = 0 }) {
    for (let i = 0; i < n; i++) {
      const dir = new THREE.Vector3(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).normalize();
      pool.add({ p: at.clone().addScaledVector(dir, spread * Math.random()), v: dir.multiplyScalar(speed * rand(0.4, 1)).add(new THREE.Vector3(0, up * rand(0.5, 1), 0)), age: -delay * Math.random(), life: life * rand(0.6, 1), size: size * rand(0.6, 1.2), gravity, drag, grow, colour: new THREE.Color(pick(colours)), spin: new THREE.Vector3(rand(-spin, spin), rand(-spin, spin), rand(-spin, spin)) });
    }
  }

  puff(at, o = {}) { this.#emit(this.puffs, at, { n: 12, colours: ['#ffffff', '#f3ead8'], size: 0.15, speed: 1.5, up: 0.4, life: 0.7, drag: 3.5, grow: true, ...o }); }
  dust(at) { this.puff(at, { n: 4, size: 0.07, speed: 0.6, up: 0.2, life: 0.4, colours: ['#efe3cb'] }); }
  sparkle(at, o = {}) { this.#emit(this.sparks, at, { n: 18, colours: ['#ffe95a', '#ffffff', '#ffc23b'], size: 0.055, speed: 2.4, up: 1, life: 0.8, gravity: 2.5, drag: 1.5, spin: 8, ...o }); }
  hit(at, colours = ['#ffffff', '#ffe95a']) { this.sparkle(at, { n: 14, colours, size: 0.07, speed: 4, up: 0.4, life: 0.35, gravity: 0, drag: 4 }); }
  confetti(at, n = 120) { this.#emit(this.paper, at, { n, colours: CONFETTI, size: 0.07, speed: 5, up: 5, life: 3.2, gravity: 4.2, drag: 1.4, spread: 0.6, spin: 9, delay: 0.3 }); }

  update(dt) { for (const p of [this.puffs, this.sparks, this.paper]) p.update(dt, this.dummy); }
}
