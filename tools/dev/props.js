// Dev page: every prop in a grid; ?only=hat_ shows those whose names contain it, on a character's head with &on=humans_pawn
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#7fa8c4'); scene.add(new THREE.HemisphereLight('#fff', '#8a7f9c', 2)); const s = new THREE.DirectionalLight('#fff2dd', 2.6); s.position.set(4, 8, 6); scene.add(s);
const g = await new GLTFLoader().loadAsync('/models/props.glb');
const list = g.scene.children.filter((o) => o.name.includes(q.get('only') ?? '') && !o.name.endsWith('_glow'));
const cols = +(q.get('cols') ?? 9), rows = Math.ceil(list.length / cols), d = 1.5;
list.forEach((o, i) => { const h = new THREE.Group(); h.add(o); const gl = g.scene.getObjectByName(o.name + '_glow'); if (gl) { gl.material = new THREE.MeshBasicMaterial({ vertexColors: true }); h.add(gl); } h.position.set((i % cols - (cols - 1) / 2) * d, -(Math.floor(i / cols) - (rows - 1) / 2) * d - .2, 0); h.rotation.set(.25, -.45, 0); scene.add(h); });
const w = Math.max(cols * d / 2, rows * d / 2 * innerWidth / innerHeight), cam = new THREE.OrthographicCamera(-w, w, w * innerHeight / innerWidth, -w * innerHeight / innerWidth, .1, 50); cam.position.z = 10;
r.render(scene, cam); document.title = 'ready';
