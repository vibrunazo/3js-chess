// What stands on the small extra islet beside the first village: the training arena, the way into the side missions. The map
// keeps its place, the camera and the taps. While this is null there is no islet.
//
// { build(group, map)  puts the islet's land and whatever stands on it into a group whose origin is the middle of the ground;
//                      land up to 2.6 m around it and 2.2 m above it is always in the picture. May be async.
//   tap(app, map)      the islet was tapped
//   update(dt) }       every frame, if there is anything to move
import * as THREE from 'three';
import { sound } from '../audio.js';
import { beltOf, store } from '../progress.js';
import { Actor } from './actor.js';
import { islet } from './arena.js';
import { loadArmy } from './assets.js';
import { clock, wait } from './clock.js';
import { BELTS } from './missions.js';

let pupil = null, sign = null, next = 0;

/** The belt the player has earned hangs over the islet: villages have swords, this place has a belt. */
function belt() {
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.scale(4, 4); g.lineJoin = 'round';
  for (const [stroke, width] of [['#130f1c', 7], [null, 0]]) for (const d of ['M20 22L9 44l8 2 9-20zM28 22l9 22-8 2-7-20z', 'M2 13c14 4 30 4 44 0v9c-14 4-30 4-44 0z', 'M18 12h12v14H18z']) { const p = new Path2D(d); if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); } else { g.fillStyle = BELTS[beltOf()]; g.fill(p); g.strokeStyle = '#130f1c'; g.lineWidth = 1.6; g.stroke(p); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false })); s.renderOrder = 9; return s;
}

export const annex = {
  /** A pawn of the player's army practises on a straw man. */
  async build(group, map) {
    group.add(islet(2.5)); sign = belt(); sign.position.set(-1.45, 0.95, 1.4); group.add(sign);
    await loadArmy(store.army, ['pawn']); pupil = await Actor.make(store.army, 'pawn', 'w'); pupil.disc.visible = pupil.sign.visible = false; pupil.group.scale.setScalar(1.5); pupil.group.position.set(-0.3, 0.02, 0.45); pupil.home = pupil.group.rotation.y = 1.9; group.add(pupil.group); map.actors.push(pupil); next = clock.now + 1;
  },
  tap(app) { sound('gong', { volume: 0.7 }); pupil?.act('salute'); app.ui.missions(); },
  update(dt) {
    pupil.update(dt); sign.scale.setScalar(1.75 + 0.14 * Math.sin(clock.now * 2.6));
    if (clock.now > next) { next = clock.now + 2.2; const who = pupil; who.busy = true; who.play('Melee_1H_Attack_Slice_Diagonal', { once: true, fade: 0.1 }); wait(1).then(() => { if (!who.gone) { who.busy = false; who.idle(); } }); }
  },
};
