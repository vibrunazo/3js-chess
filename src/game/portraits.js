// Little pictures of characters and props for the buttons, taken from the real models.
import * as THREE from 'three';
import { character, prop } from './assets.js';

const SIZE = 256; let studio = null; const taken = new Map();

function shoot(object, { look, far, turn = -0.45, dark = false }) {
  studio ??= (() => {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(SIZE, SIZE, false);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff2dd', 2.6); sun.position.set(2, 5, 6); scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 2.1), sun);
    return { r, scene, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 50) };
  })();
  const { r, scene, cam } = studio; object.rotation.y = turn; scene.add(object); cam.position.set(0, look + far * 0.16, far); cam.lookAt(0, look, 0);
  const shadow = new THREE.MeshBasicMaterial({ color: '#27304f' }); if (dark) scene.overrideMaterial = shadow;
  r.render(scene, cam); scene.overrideMaterial = null; object.removeFromParent(); return r.domElement.toDataURL('image/png');
}

const once = (key, make) => { if (!taken.has(key)) taken.set(key, make()); return taken.get(key); };

/** Head and shoulders of a village's piece; dark = only its outline, for one not won yet. */
export const face = (village, piece = 'king', side = 'w', dark = false) => once(`${village}${piece}${side}${dark}`, async () => {
  const { model, clips, large } = await character(village, piece, side), mixer = new THREE.AnimationMixer(model), clip = clips.get('Idle_A'); mixer.clipAction(clip).play(); mixer.setTime(0.3);
  model.scale.setScalar(large ? 0.7 : 1); const g = new THREE.Group(); g.add(model); return shoot(g, { look: 1.78, far: 5.9, dark });
});

export const thing = (name, { dark = false, look = 0.25, far = 3.6, turn } = {}) => once(`${name}${dark}`, async () => shoot(prop(name), { look, far, turn, dark }));
