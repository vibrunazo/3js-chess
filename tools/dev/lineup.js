// Dev page: a village's six characters side by side, as the game shows them. ?v=humans,orcs&clip=Idle_A&t=0.3&turn=-25&side=w&p=pawn,king
import * as THREE from 'three';
import { loadBasics } from '/src/game/assets.js';
import { Actor } from '/src/game/actor.js';

const q = new URLSearchParams(location.search);
const pieces = (q.get('p') ?? 'pawn,knight,bishop,rook,queen,king').split(',');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#5d6f8f');
const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, .1, 100);
const span = pieces.length * 2.1;
cam.position.set(0, +(q.get('h') ?? 3.6), span / 2 / Math.tan(THREE.MathUtils.degToRad(14)) / (innerWidth / innerHeight) * 1.05); cam.lookAt(0, +(q.get('y') ?? 1.35), 0);
scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 2.0));
const sun = new THREE.DirectionalLight('#fff2dd', 2.6); sun.position.set(4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#7f8f6f' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
await loadBasics(); let i = 0;
for (const v of (q.get('v') ?? 'humans').split(',')) for (const p of pieces) {
  const a = await Actor.make(v, p, q.get('side') ?? 'w'); a.disc.visible = false; a.play(q.get('clip') ?? 'Idle_A', { fade: 0 }); a.mixer.setTime(a.length(q.get('clip') ?? 'Idle_A') * +(q.get('t') ?? .3)); a.update(1e-3);
  a.at.set((i % pieces.length - (pieces.length - 1) / 2) * 2.1, 0, -Math.floor(i / pieces.length) * 3); a.group.rotation.y = THREE.MathUtils.degToRad(+(q.get('turn') ?? -20)); a.group.scale.setScalar(1.9);
  scene.add(a.group); i++;
}
r.render(scene, cam); document.title = 'ready';
