// Animations the KayKit packs don't have, made here from a rig's own standing pose. A clip is a function of time (0..1)
// that says how far each bone is turned from that pose, in degrees around the body's axes:
//   x  forward (+) or back (-)      y  turn to its left (+)      z  tilt to its right (+)
// An arm hangs down: x -90 points it forward, z +90 lifts the left arm sideways and z -90 the right one.
import * as THREE from 'three';

const s = (t, n = 1, p = 0) => Math.sin(t * Math.PI * 2 * n + p);
const c = (t, n = 1, p = 0) => Math.cos(t * Math.PI * 2 * n + p);

const CLIPS = {
  // a knight galloping along on its stick horse
  ride: [0.5, (t) => ({ move: [0, 0.10 * Math.abs(s(t, 1)), 0], spine: [9 + 7 * s(t), 0, 0], head: [-7 * s(t), 0, 0], upperlegl: [38 * s(t), 0, 0], lowerlegl: [30 + 25 * c(t), 0, 0], upperlegr: [38 * s(t, 1, 2.4), 0, 0], lowerlegr: [30 + 25 * c(t, 1, 2.4), 0, 0] })],
  panic: [0.45, (t) => ({ move: [0, 0.09 * Math.abs(s(t)), 0], spine: [-4, 0, 6 * s(t)], head: [-8, 24 * s(t), 0], upperarml: [0, 0, 148 + 22 * s(t, 2)], upperarmr: [0, 0, -148 + 22 * s(t, 2)], upperlegl: [34 * s(t), 0, 0], lowerlegl: [28, 0, 0], upperlegr: [-34 * s(t), 0, 0], lowerlegr: [28, 0, 0] })],
  dance: [1.0, (t) => ({ move: [0.09 * s(t), 0.09 * Math.abs(s(t)), 0], hips: [0, 12 * s(t), 0], spine: [0, 0, -11 * s(t)], head: [0, 0, 12 * s(t)], upperarml: [0, 0, 112 + 38 * s(t)], upperarmr: [0, 0, -112 + 38 * s(t)], upperlegl: [-16 * Math.max(0, s(t)), 0, 0], lowerlegl: [34 * Math.max(0, s(t)), 0, 0], upperlegr: [-16 * Math.max(0, -s(t)), 0, 0], lowerlegr: [34 * Math.max(0, -s(t)), 0, 0] })],
  dance2: [0.9, (t) => ({ move: [0, 0.07 * Math.abs(s(t, 1)), 0], hips: [0, 28 * s(t), 0], spine: [8 * Math.abs(c(t)), -14 * s(t), 0], head: [10 * c(t, 2), 0, 0], upperarml: [-70 + 45 * s(t), 0, 18], upperarmr: [-70 - 45 * s(t), 0, -18], upperlegl: [12 * s(t), 0, 6], upperlegr: [-12 * s(t), 0, -6] })],
  dizzy: [1.3, (t) => ({ move: [0.04 * s(t), 0, 0.04 * c(t)], spine: [9 * c(t), 0, 10 * s(t)], head: [13 * c(t, 1, 0.7), 0, 14 * s(t, 1, 0.7)], upperarml: [0, 0, 14 + 8 * s(t)], upperarmr: [0, 0, -14 + 8 * s(t)] })],
  waddle: [0.56, (t) => ({ move: [0.03 * s(t), 0.03 * Math.abs(c(t)), 0], hips: [0, 10 * s(t), 11 * s(t)], head: [0, -8 * s(t), -9 * s(t)], upperarml: [0, 0, 32 + 14 * s(t, 2)], upperarmr: [0, 0, -32 + 14 * s(t, 2)], upperlegl: [24 * c(t), 0, 0], upperlegr: [-24 * c(t), 0, 0] })],
  shiver: [0.16, (t) => ({ move: [0.012 * s(t), -0.03, 0], spine: [8, 0, 1.6 * s(t)], head: [6, 5 * s(t), 0], upperarml: [-34, 0, -8 + 3 * s(t)], upperarmr: [-34, 0, 8 + 3 * s(t)], lowerarml: [-46, 0, 0], lowerarmr: [-46, 0, 0], upperlegl: [-6, 0, 0], lowerlegl: [12, 0, 0], upperlegr: [-6, 0, 0], lowerlegr: [12, 0, 0] })],
  sad: [2.2, (t) => ({ move: [0, -0.02, 0], spine: [13 + 2 * s(t), 0, 0], head: [24 + 3 * s(t), 7 * s(t, 1, 1), 0], upperarml: [-12, 0, -4], upperarmr: [-12, 0, 4] })],
  no: [0.8, (t) => ({ head: [4, 30 * s(t, 2) * Math.sin(Math.PI * t), 0], spine: [0, 6 * s(t, 2) * Math.sin(Math.PI * t), 0] })],
  dangle: [0.7, (t) => ({ spine: [5, 0, 5 * s(t)], head: [10, 12 * s(t), 0], upperarml: [0, 0, 62 + 24 * s(t, 2)], upperarmr: [0, 0, -62 + 24 * s(t, 2)], upperlegl: [30 * s(t), 0, 0], lowerlegl: [30, 0, 0], upperlegr: [-30 * s(t), 0, 0], lowerlegr: [30, 0, 0] })],
  ready: [0.7, (t) => ({ move: [0, 0.05 * Math.abs(s(t)), 0], spine: [-3, 0, 3 * s(t)], head: [-10, 0, 7 * s(t)], upperarml: [0, 0, 20 + 10 * s(t, 2)], upperarmr: [0, 0, -20 + 10 * s(t, 2)] })],
  laugh: [0.36, (t) => ({ move: [0, 0.025 * s(t), 0], spine: [-9 + 5 * s(t), 0, 0], head: [-14 + 7 * s(t), 0, 0], upperarml: [-34, 0, -14], lowerarml: [-58, 0, 0], upperarmr: [-34, 0, 14], lowerarmr: [-58, 0, 0] })],
  puff: [0.9, (t) => ({ spine: [-16 * Math.min(1, t * 2.4) + 34 * Math.max(0, Math.min(1, (t - 0.45) * 6)), 0, 0], head: [-14 * Math.min(1, t * 2.4) + 22 * Math.max(0, Math.min(1, (t - 0.45) * 6)), 0, 0], upperarml: [22, 0, 26], upperarmr: [22, 0, -26] })],
  stomp: [0.7, (t) => ({ move: [0, 0.10 * Math.sin(Math.PI * Math.min(1, t * 1.6)), 0], spine: [6, 0, 9 * Math.sin(Math.PI * t)], upperlegr: [-72 * Math.sin(Math.PI * Math.min(1, t * 1.6)), 0, 0], lowerlegr: [66 * Math.sin(Math.PI * Math.min(1, t * 1.6)), 0, 0], upperarml: [0, 0, 40], upperarmr: [0, 0, -40] })],
};

export const CLIP_NAMES = Object.keys(CLIPS);

/** The extra clips for one rig: `gltf` is its animation file, posed here by its own Idle_A. */
export function extraClips(gltf) {
  const root = gltf.scene, idle = gltf.animations.find((a) => a.name === 'Idle_A');
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(idle).play(); mixer.setTime(0); root.updateMatrixWorld(true);
  const animated = new Set(idle.tracks.map((k) => k.name.split('.')[0])), bones = [];
  root.traverse((o) => { if (animated.has(o.name) || o.name === 'hips') bones.push(o); });
  const base = new Map(bones.map((b) => [b.name, { local: b.quaternion.clone(), parent: b.parent.getWorldQuaternion(new THREE.Quaternion()) }]));
  const hips = bones.find((b) => b.name === 'hips'), stand = hips.position.clone();
  const turn = new THREE.Quaternion(), euler = new THREE.Euler();
  const clips = Object.entries(CLIPS).map(([name, [length, pose]]) => {
    const n = 20, times = Array.from({ length: n + 1 }, (_, i) => (i / n) * length), poses = times.map((_, i) => pose(i / n));
    const tracks = [];
    for (const [bone, { local, parent }] of base) {
      if (bone === 'root') continue;
      const moves = poses.some((p) => p[bone]);
      const back = parent.clone().invert(), values = [];
      for (const p of moves ? poses : [poses[0]]) {
        const [x, y, z] = p[bone] ?? [0, 0, 0];
        turn.setFromEuler(euler.set(x * THREE.MathUtils.DEG2RAD, y * THREE.MathUtils.DEG2RAD, z * THREE.MathUtils.DEG2RAD, 'YXZ'));
        values.push(...back.clone().multiply(turn).multiply(parent).multiply(local).toArray());
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, moves ? times : [0], values));
    }
    tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, poses.flatMap((p) => { const [x, y, z] = p.move ?? [0, 0, 0]; return [stand.x + x, stand.y + y, stand.z + z]; })));
    return new THREE.AnimationClip(name, length, tracks);
  });
  mixer.stopAllAction(); mixer.uncacheRoot(root);
  return clips;
}
