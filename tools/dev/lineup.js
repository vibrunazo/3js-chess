// Dev page: a village's six characters side by side. ?v=humans&clip=Idle_A&t=0.3&turn=-25
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const q = new URLSearchParams(location.search);
const pieces = (q.get('p') ?? 'pawn,knight,bishop,rook,queen,king').split(',');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#9cc3d6');
const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, .1, 100);
const span = pieces.length * 2.1;
cam.position.set(0, +(q.get('h') ?? 3.6), span / 2 / Math.tan(THREE.MathUtils.degToRad(14)) / (innerWidth / innerHeight) * 1.05); cam.lookAt(0, 1.35, 0);
scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 2.0));
const sun = new THREE.DirectionalLight('#fff2dd', 2.6); sun.position.set(4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#b9d08b' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const load = (u) => new GLTFLoader().loadAsync(u);
const rigs = { rig_medium: await load('/models/rig_medium.glb'), rig_large: await load('/models/rig_large.glb') };
let i = 0;
for (const v of (q.get('v') ?? 'humans').split(',')) for (const p of pieces) {
  const g = await load(`/models/${v}_${p}.glb`);
  const big = !!g.scene.getObjectByName('upperarml') && g.scene.getObjectByName('upperarml').position.x > .5;
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material.name === 'team') o.material.color.set(q.get('team') ?? '#2f7fe0'); if (o.material.name === 'glow') { o.material.emissive = new THREE.Color('#fff'); o.material = new THREE.MeshBasicMaterial({ vertexColors: true }); } } });
  const rig = big ? rigs.rig_large : rigs.rig_medium;
  const mixer = new THREE.AnimationMixer(g.scene);
  const clip = rig.animations.find((a) => a.name === (q.get('clip') ?? 'Idle_A')) ?? rig.animations.find((a) => a.name === 'Idle_A');
  mixer.clipAction(clip).play(); mixer.setTime(clip.duration * +(q.get('t') ?? .3));
  g.scene.position.x = (i % pieces.length - (pieces.length - 1) / 2) * 2.1; g.scene.position.z = -Math.floor(i / pieces.length) * 3;
  g.scene.rotation.y = THREE.MathUtils.degToRad(+(q.get('turn') ?? -20)); g.scene.scale.setScalar(big ? .62 : p === 'pawn' ? .85 : 1);
  scene.add(g.scene); i++;
}
r.render(scene, cam); document.title = 'ready';
