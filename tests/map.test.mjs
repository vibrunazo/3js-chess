// The layout of the map: on every screen all islands are in the picture, clear of the buttons and of each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { LENS, plan, TILT } from '../src/game/atlas.js';

const SCREENS = [[360, 640], [390, 760], [412, 850], [667, 375], [800, 360], [820, 1180], [1180, 820], [1280, 800], [1920, 1080]];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

for (const [w, h] of SCREENS) test(`the map on ${w} x ${h}`, () => {
  const room = h > w ? { top: 56, right: 6, bottom: 150, left: 6 } : { top: 6, right: 130, bottom: 6, left: 6 };
  for (const n of [5, 6, 8, 12]) {
    const p = plan(n, w, h, room), cam = new PerspectiveCamera(LENS, w / h, 1, 400); cam.rotation.x = -TILT;
    const spot = (at, x = 0, z = 0) => { const v = at.clone(); v.x += x; v.z += z; v.project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }, seen = (at, r) => [[r, 0], [-r, 0], [0, r], [0, -r]].every(([x, z]) => { const [a, b] = spot(at, x, z); return a > room.left - 1 && a < w - room.right + 1 && b > room.top - 1 && b < h - room.bottom + 1; });
    const look = (i) => { cam.position.copy(p.place(p.aim(p.places[i]))); cam.updateMatrixWorld(); };
    p.places.forEach((a, i) => { p.places.slice(i + 1).forEach((b) => assert.ok(flat(a, b) > 9.2, `${n}: islands touch`)); assert.ok(flat(a, p.annex) > 7.2, `${n}: no room for the islet`); });
    if (n === 5) assert.ok(!p.scrolls, 'five villages are all in the picture');
    look(0); assert.ok(seen(p.annex, 2.6), `${n}: the islet is hidden`); if (!p.scrolls) for (const a of p.places) assert.ok(seen(a, 4.6), `${n}: an island is cut off`);
    for (let i = 0; i < n; i++) { look(i); assert.ok(seen(p.places[i], 4.6), `${n}: island ${i} can't be reached`); }
    assert.ok(9.2 / p.unit > 0.33 * Math.min(w, h, 450), `${n}: islands are tiny`);
  }
});
