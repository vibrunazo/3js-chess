// Loads the models once and hands out copies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import { extraClips } from './clips.js';

export const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const TEAM_COLOURS = { w: '#2f7fe0', b: '#e0413a' };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const fetchModel = async (name) => {
  const file = `${import.meta.env.BASE_URL}models/${name}`; if (!MODELS_AS_TEXT) return loader.loadAsync(`${file}.glb`);
  const { glb } = await (await fetch(`${file}.json`)).json(); // see vite.config.js
  return loader.parseAsync(Uint8Array.from(atob(glb), (c) => c.charCodeAt(0)).buffer, '');
};
const load = (name) => { if (!cache.has(name)) cache.set(name, fetchModel(name)); return cache.get(name); };

const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const team = {};
for (const side of ['w', 'b']) team[side] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, color: TEAM_COLOURS[side] });
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
const material = (name, side) => (name === 'team' ? team[side] : name === 'glow' ? glow : paint);

const rigs = {}, heads = new Map();
let props;

/** What every screen needs: the animations and the small things. */
export async function loadBasics() {
  const [medium, large, small] = await Promise.all(['rig_medium', 'rig_large', 'props'].map(load));
  for (const [key, g] of [['medium', medium], ['large', large]]) {
    const clips = new Map([...g.animations, ...extraClips(g)].map((a) => [a.name, a]));
    rigs[key] = clips;
  }
  props = small.scene;
  props.updateMatrixWorld(true);
}

export const loadArmy = (village, pieces = Object.values(PIECES)) => Promise.all(pieces.map((p) => load(`${village}_${p}`)));
export const loadIsland = (village) => load(`island_${village}`);

/** A village's piece in a side's colours: { model, clips, large }. Its files must be loaded. */
export async function character(village, piece, side) {
  const gltf = await load(`${village}_${piece}`);
  const model = cloneRigged(gltf.scene);
  model.traverse((o) => { if (o.isMesh) { o.material = material(o.material.name, side); o.castShadow = o.material !== glow; o.frustumCulled = false; } });
  const large = model.getObjectByName('upperarml').position.x > 0.5;
  return { model, clips: large ? rigs.large : rigs.medium, large };
}

/** How high above its head bone a character's own headgear ends: where a prize hat sits. */
export async function headTop(village, piece) {
  const key = `${village}_${piece}`;
  if (heads.has(key)) return heads.get(key);
  const { scene } = await load(key); scene.updateMatrixWorld(true);
  const head = scene.getObjectByName('head'), base = head.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3();
  let top = 0;
  scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const joint = o.skeleton.bones.indexOf(head), at = o.geometry.attributes;
    for (let i = 0; i < at.position.count; i++) {
      if (at.skinIndex.getX(i) !== joint || at.skinWeight.getX(i) < 0.5) continue;
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).sub(base);
      if (Math.hypot(v.x, v.z) < 0.24) top = Math.max(top, v.y);
    }
  });
  heads.set(key, top);
  return top;
}

export async function island(village) {
  const model = (await loadIsland(village)).scene.clone();
  model.traverse((o) => { if (o.isMesh) { o.material = material(o.material.name, 'w'); o.castShadow = o.receiveShadow = true; } });
  return model;
}

/** One of the small props (see tools/blender/props.py), with its glowing part if it has one. */
export function prop(name, scale = 1) {
  const group = new THREE.Group();
  for (const n of [name, `${name}_glow`]) {
    const o = props.getObjectByName(n); if (!o) continue;
    const copy = o.clone(); copy.traverse((m) => { if (m.isMesh) { m.material = n === name ? paint : glow; m.castShadow = n === name; } });
    group.add(copy);
  }
  if (!group.children.length) throw new Error(`no prop called ${name}`);
  group.scale.setScalar(scale);
  return group;
}

export const HATS = ['party', 'propeller', 'banana', 'chef', 'duck', 'pirate', 'top', 'poop', 'flower', 'pot', 'unicorn', 'cactus', 'pizza', 'boot', 'cheese', 'ufo'];
export { paint as paintMaterial };
