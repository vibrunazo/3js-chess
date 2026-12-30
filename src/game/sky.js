// Sky, sun and drifting clouds, shared by the matches and the map.
import * as THREE from 'three';
import { prop } from './assets.js';
import { rand } from './clock.js';

/** A sky of two or more colours, from the top down. */
export function gradient(colours) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256);
  colours.forEach((k, i) => f.addColorStop(i / (colours.length - 1), k)); g.fillStyle = f; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function lights(scene, [above, below, sunny], span = 9, at = [5, 12, 6]) {
  const sky = new THREE.HemisphereLight(above, below, 1.9), sun = new THREE.DirectionalLight(sunny, 2.5); sun.position.set(...at); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 60 });
  scene.add(sky, sun, sun.target); return { sky, sun };
}

/** Clouds drifting past in a box; returns their update function. */
export function clouds(scene, n, { x, y, z, size = [1, 2.4], colour = null }) {
  let paint; const group = new THREE.Group(); scene.add(group); const all = Array.from({ length: n }, () => { const c = prop('cloud', rand(...size)); if (colour) c.traverse((o) => { if (o.isMesh) { paint ??= Object.assign(o.material.clone(), { userData: o.material.userData }); paint.color.set(colour); o.material = paint; } }); c.position.set(rand(-x, x), rand(...y), rand(...z)); c.traverse((o) => { o.castShadow = false; }); c.userData.speed = rand(0.12, 0.4); group.add(c); return c; });
  const drift = (dt) => { for (const c of all) { c.position.x += c.userData.speed * dt; if (c.position.x > x) c.position.x = -x; } }; drift.group = group; return drift;
}
