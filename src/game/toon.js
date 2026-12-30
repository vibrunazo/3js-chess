// The drawn look: light in three flat steps, a bright rim, and an ink line around every fighter.
import * as THREE from 'three';

export const TEAM_COLOURS = { w: '#1f8bff', b: '#ff3b2f' };
/** What a side's power glows like. */
export const POWER = { w: ['#e8fbff', '#4fc3ff', '#1560ff'], b: ['#fff0d8', '#ff7a2e', '#e01c1c'] };

const steps = new THREE.DataTexture(new Uint8Array([96, 96, 186, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;

/** Paint in flat steps of light. userData.rim (a colour) can be raised to make somebody burn with power. */
export function toon({ rim = '#ffffff', shine = 0.22, ...options } = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: THREE.DoubleSide, ...options }), uniforms = { uRim: { value: new THREE.Color(rim) }, uShine: { value: shine } };
  m.userData.rim = uniforms.uRim.value; m.userData.shine = uniforms.uShine;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 uRim; uniform float uShine;\nvoid main() {')
      .replace('#include <opaque_fragment>', 'float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));\noutgoingLight += uRim * uShine * smoothstep(0.62, 0.68, edge);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'toon'; return m;
}

/** The ink line: the same shape turned inside out and a little fatter, equally thick near and far. */
export const ink = new THREE.MeshBasicMaterial({ color: '#130f1c', side: THREE.BackSide });
ink.userData.width = { value: 0.0021 };
ink.onBeforeCompile = (shader) => {
  shader.uniforms.uWidth = ink.userData.width;
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec3 ink; uniform float uWidth;\nvoid main() {')
    .replace('#include <begin_vertex>', 'vec3 transformed = position + ink * uWidth * -(modelViewMatrix * vec4(position, 1.0)).z / length(modelViewMatrix[0].xyz);');
};

/** One direction per corner, shared by all faces that meet there, so that the ink line has no gaps. */
export function inkNormals(geometry) {
  const p = geometry.attributes.position, n = geometry.attributes.normal, sums = new Map(), out = new Float32Array(p.count * 3), keys = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const key = keys[i] = `${Math.round(p.getX(i) * 900)},${Math.round(p.getY(i) * 900)},${Math.round(p.getZ(i) * 900)}`, s = sums.get(key) ?? [0, 0, 0];
    s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sums.set(key, s);
  }
  for (let i = 0; i < p.count; i++) { const [x, y, z] = sums.get(keys[i]), l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
  geometry.setAttribute('ink', new THREE.BufferAttribute(out, 3)); return geometry;
}
