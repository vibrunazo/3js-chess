// Loads the models once and hands out copies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import { extraClips } from './clips.js';
import { gear } from './gear.js';
import { remake, remakeRig } from './heroes/remake.js';
import { remakeLand } from './lands.js';
import { ducking, sortOut } from './scenery.js';
import { ink, TEAM_COLOURS, toon } from './toon.js';

export const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const fetchModel = async (name) => {
  const file = `${import.meta.env.BASE_URL}models/${name}`; if (!MODELS_AS_TEXT) return loader.loadAsync(`${file}.glb`);
  const { glb } = await (await fetch(`${file}.json`)).json(); // see vite.config.js
  return loader.parseAsync(Uint8Array.from(atob(glb), (c) => c.charCodeAt(0)).buffer, '');
};
const load = (name) => { if (!cache.has(name)) cache.set(name, fetchModel(name)); return cache.get(name); };

const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const paint = toon(), land = toon({ shine: 0.08 });
const ground = { team: ducking(toon({ color: TEAM_COLOURS.w, shine: 0.08 })), glow: ducking(glow.clone()), paint: ducking(toon({ shine: 0.08 })) }; // an island's: see scenery.js

const rigs = {}, heads = new Map();
let props;

/** What every screen needs: the animations and the small things. */
export async function loadBasics() {
  const [medium, large, small] = await Promise.all(['rig_medium', 'rig_large', 'props'].map(load));
  for (const [key, g] of [['medium', remakeRig(medium)], ['large', remakeRig(large)]]) {
    const clips = new Map([...g.animations, ...extraClips(g)].map((a) => [a.name, a]));
    rigs[key] = clips;
  }
  props = small.scene;
  props.updateMatrixWorld(true);
}

export const loadArmy = (village, pieces = Object.values(PIECES)) => Promise.all(pieces.map((p) => load(`${village}_${p}`)));
const lands = new Map();
export const loadIsland = (village) => { if (!lands.has(village)) lands.set(village, load(`island_${village}`).then((g) => { const scene = remakeLand(village, g.scene); sortOut(scene); return scene; })); return lands.get(village); };

const cast = new Map();
/** A character with its new build and gear, made once (see heroes/). */
const hero = (village, piece) => {
  const key = `${village}_${piece}`; if (!cast.has(key)) cast.set(key, load(key).then((gltf) => remake(gltf, village, piece)));
  return cast.get(key);
};

/** A village's piece in a side's colours: { model, clips, large, body, line, shine }. Its files must be loaded. */
export async function character(village, piece, side) {
  const { scene, large, geometry, shine, skeleton } = await hero(village, piece), source = new THREE.Group(), add = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.bind(skeleton, new THREE.Matrix4()); source.add(o); return o; };
  source.add(scene); add(geometry[side], paint).castShadow = true; add(geometry[side], ink); if (shine) add(shine, glow);
  const model = cloneRigged(source); source.remove(scene); const [body, line, bright = null] = model.children.filter((o) => o.isSkinnedMesh);
  for (const o of [line, bright]) if (o) o.skeleton = body.skeleton; // one set of bones for all three
  return { model, clips: large ? rigs.large : rigs.medium, large, body, line, shine: bright };
}

/** How high above its head bone a character's own headgear ends: where a captain's gear sits. */
export async function headTop(village, piece) {
  const key = `${village}_${piece}`;
  if (heads.has(key)) return heads.get(key);
  const { geometry: { w: g }, skeleton } = await hero(village, piece), joint = skeleton.bones.findIndex((b) => b.name === 'head'), base = new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[joint].clone().invert()), p = g.attributes.position;
  let top = 0; for (let i = 0; i < p.count; i++) if (g.attributes.skinIndex.getX(i) === joint && Math.hypot(p.getX(i) - base.x, p.getZ(i) - base.z) < 0.24) top = Math.max(top, p.getY(i) - base.y);
  heads.set(key, top);
  return top;
}

export async function island(village) {
  const model = (await loadIsland(village)).clone();
  model.traverse((o) => { if (o.isMesh) { if (!o.material.isMeshToonMaterial) o.material = ground[o.material.name] ?? ground.paint; o.castShadow = o.receiveShadow = true; } });
  return model;
}

/** One of the small props (see tools/blender/props.py), with its glowing part if it has one. */
export function prop(name, scale = 1) {
  if (name.startsWith('gear_')) { const made = gear(name.slice(5), paint, ink, glow); made.scale.setScalar(scale); return made; }
  const group = new THREE.Group();
  for (const n of [name, `${name}_glow`]) {
    const o = props.getObjectByName(n); if (!o) continue;
    const copy = o.clone(); copy.traverse((m) => { if (m.isMesh) { m.material = n === name ? land : glow; m.castShadow = n === name; } });
    group.add(copy);
  }
  if (!group.children.length) throw new Error(`no prop called ${name}`);
  group.scale.setScalar(scale);
  return group;
}

export { paint as paintMaterial, TEAM_COLOURS };
