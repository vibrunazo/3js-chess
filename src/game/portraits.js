// Little pictures of characters and props for the buttons, taken from the real models.
import * as THREE from 'three';
import { character, prop } from './assets.js';

const SIZE = 320; let studio = null; const taken = new Map();

function shoot(object, { look, far, turn = -0.45, dark = false, wide = 1, lens = 24, side = 0 }) {
  studio ??= (() => {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(SIZE, SIZE, false);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff2dd', 2.6); sun.position.set(2, 5, 6); scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 2.1), sun);
    return { r, scene, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 50) };
  })();
  const { r, scene, cam } = studio; if (cam.aspect !== wide || cam.fov !== lens) { cam.aspect = wide; cam.fov = lens; cam.updateProjectionMatrix(); r.setSize(SIZE * wide, SIZE, false); } object.rotation.y = turn; scene.add(object); cam.position.set(side, look + far * 0.1, far); cam.lookAt(0, look, 0);
  const shadow = new THREE.MeshBasicMaterial({ color: '#0f0b1a' }); if (dark) scene.overrideMaterial = shadow;
  r.render(scene, cam); scene.overrideMaterial = null; object.removeFromParent(); return r.domElement.toDataURL('image/png');
}

const once = (key, make) => { if (!taken.has(key)) taken.set(key, make()); return taken.get(key); };

/** Head and shoulders of a village's piece; dark = only its outline, for one not won yet. */
export const face = (village, piece = 'king', side = 'w', dark = false) => once(`${village}${piece}${side}${dark}`, async () => {
  const { model, clips, large } = await character(village, piece, side), mixer = new THREE.AnimationMixer(model), clip = clips.get('Idle_A'); mixer.clipAction(clip).play(); mixer.setTime(0.3);
  model.scale.setScalar(large ? 0.7 : 1); const g = new THREE.Group(); g.add(model); return shoot(g, { look: large ? 2.5 : 1.95, far: large ? 7.4 : 5.4, dark });
});

/** A wide close-up of the eyes, for the band that crosses the picture before a big attack. */
export const cut = (village, piece, side) => once(`cut${village}${piece}${side}`, async () => {
  const { model, clips, large } = await character(village, piece, side), mixer = new THREE.AnimationMixer(model); mixer.clipAction(clips.get('stance')).play(); mixer.setTime(0.1); model.scale.setScalar(large ? 0.7 : 1); const g = new THREE.Group(); g.add(model); g.updateMatrixWorld(true); const head = model.getObjectByName('head').getWorldPosition(new THREE.Vector3());
  return shoot(g, { look: head.y + 0.3, far: 2.9, wide: 2, lens: 22, turn: side === 'w' ? 0.12 : -0.12, side: head.x });
});

export const thing = (name, { dark = false, look = 0.25, far = 3.6, turn } = {}) => once(`${name}${dark}`, async () => shoot(prop(name), { look, far, turn, dark }));

/** A piece of gear, turned so that it shows best and filling the picture whatever its size. */
export const gearPicture = (name, dark, turn, tilt = 0) => once(`gear_${name}${dark}`, async () => {
  const g = new THREE.Group(), it = prop(`gear_${name}`), box = new THREE.Box3(), v = new THREE.Vector3(); g.add(it); it.rotation.x = tilt; g.rotation.y = turn; g.updateMatrixWorld(true);
  it.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); });
  const at = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()); it.position.sub(at.applyAxisAngle(new THREE.Vector3(0, 1, 0), -turn)); return shoot(g, { look: 0, far: Math.max(size.x, size.y, 0.4) * 2.75 + size.z / 2, turn, dark });
});
