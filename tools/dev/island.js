// Dev page: the islands side by side. ?v=humans,orcs
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const q = new URLSearchParams(location.search), vs = (q.get('v') ?? 'humans').split(',');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fd0f0');
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 400);
scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f9c', 2.0)); const sun = new THREE.DirectionalLight('#fff2dd', 2.6); sun.position.set(6, 12, 8); scene.add(sun);
let i = 0; for (const v of vs) { const g = await new GLTFLoader().loadAsync(`/models/island_${v}.glb`); g.scene.traverse((o) => { if (o.isMesh && o.material.name === 'glow') o.material = new THREE.MeshBasicMaterial({ vertexColors: true }); }); g.scene.position.x = (i++ - (vs.length - 1) / 2) * 26; scene.add(g.scene); }
const d = +(q.get('d') ?? 44) * Math.max(1, vs.length * .62); cam.position.set(0, d * .62, d * .78); cam.lookAt(0, 0, 0); r.render(scene, cam); document.title = 'ready';
