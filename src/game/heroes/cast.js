// Who wears what. For every village and piece: which parts of the model file are left out (drop), repainted (tint) and
// which new ones are made (gear). A part is { at, size, bone, kind, dark, hue, light, n } in metres, see remake.js.
import { axe, cannons, cape, core, eyes, halo, headband, inHand, isBrow, isEye, pauldrons, scythe, spikes, staff, sword } from './parts.js';

const head = (p) => p.bone === 'head', high = (p, y) => head(p) && p.at[1] > y;
const pearl = (p) => p.bone === 'head' && p.at[1] > 2.25 && p.size[0] < 0.13 && p.size[1] < 0.13; // the round tips of a crown
const cheek = (p) => head(p) && Math.abs(p.at[1] - 1.46) < 0.06 && Math.abs(p.at[0]) > 0.2 && Math.abs(p.at[0]) < 0.36 && p.size[2] < 0.08;
const flag = (p) => p.at[1] > 3.3 && ((p.size[1] > 0.9 && p.size[0] < 0.14) || (p.kind === 'team' && p.size[2] < 0.08 && p.size[0] > 0.4) || (p.size[0] < 0.14 && p.size[1] < 0.14 && p.at[1] > 4.2));
const door = (p) => p.bone === 'spine' && p.at[2] > 0.84 && Math.abs(p.at[0]) < 0.25 && p.at[1] < 1.95 && p.at[1] > 1.4;
const toy = (p) => p.bone === 'hips' && (p.at[2] > 0.42 || (p.size[2] > 1.2 && p.size[0] < 0.12) || (p.at[2] < -0.5 && p.at[1] < 0.2)); // the stick horse
const any = (...tests) => (p) => tests.some((t) => t(p));
const crown = (f, colour = '#ffc52e', y = 2.36, radius = 0.4, n = 8) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a); f.spike([c * radius, y - 0.12, s * radius], [c * radius * 1.35, y + (i ? 0.24 : 0.42), s * radius * 1.35], 0.09, colour, 'head', { sides: 4 }); } };

// hair, from the front over the top to the back
const HERO = [[0, 0.75, 0.75, 0.42, 0.17, 0.2], [0.45, 0.8, 0.6, 0.45, 0.17, 0.18], [-0.45, 0.8, 0.6, 0.4, 0.17, 0.2], [0, 1, 0.1, 0.62, 0.21], [0.6, 1, 0, 0.6, 0.2], [-0.6, 1, 0, 0.55, 0.2], [0.3, 1, -0.6, 0.66, 0.21], [-0.35, 1, -0.6, 0.62, 0.21], [1, 0.45, -0.1, 0.5, 0.19], [-1, 0.45, -0.1, 0.5, 0.19], [0.8, 0.5, -0.8, 0.62, 0.21], [-0.8, 0.5, -0.8, 0.62, 0.21], [0, 0.5, -1, 0.72, 0.23], [0.5, -0.1, -1, 0.55, 0.2], [-0.5, -0.1, -1, 0.55, 0.2], [0, -0.35, -1, 0.5, 0.2], [1, -0.1, -0.4, 0.36, 0.16], [-1, -0.1, -0.4, 0.36, 0.16]];
const MANE = [[0, 1, 0.45, 0.5, 0.16], [0, 1, -0.05, 0.62, 0.17], [0, 0.8, -0.6, 0.62, 0.17], [0, 0.35, -1, 0.55, 0.16], [0, -0.15, -1, 0.42, 0.14]];
const cap = (f, colour, size = [0.5, 0.46, 0.49], at = [0, 1.72, -0.06]) => f.ball(at, size, colour, 'head', { detail: 2, shade: 0.7 });

// what a round body is narrowed to around these bones
const ATHLETE = { spine: 0.67, hips: 0.76 };

export const CAST = {
  humans: {
    pawn: {
      drop: any(inHand, (p) => head(p) && p.hue > 0.05 && p.hue < 0.09 && p.size[0] > 0.45 && p.size[1] > 0.42 && p.at[1] > 1.6 && p.n > 200, (p) => high(p, 2.1), (p) => high(p, 1.9) && p.size[0] > 1, (p) => head(p) && p.size[0] < 0.06, isEye, isBrow, (p) => head(p) && p.at[1] < 1.48 && p.at[0] > 0.42),
      gear(f) { cap(f, '#ff7a1c'); spikes(f, HERO, '#ff7a1c'); headband(f, { y: 1.83 }); eyes(f, { look: '#1f7bff', brow: '#b8480c' }); sword(f, { curve: 0.1, wide: 0.11, guard: '#2b2230' }); f.tube([[0.34, 1.32, -0.3], [-0.3, 0.62, -0.42]], [0.05, 0.04], '#241c30', 'chest'); },
    },
    knight: {
      drop: any(inHand, toy, isEye, isBrow, (p) => p.kind === 'team' && high(p, 2.3)),
      gear(f) { f.box([0, 1.6, 0.4], [0.66, 0.34, 0.16], '#2a2f3d', 'head', { shade: 0.8 }); eyes(f, { glow: 'GLOW#58d3ff', z: 0.5, y: 1.63, x: 0.17, turn: 8 }); spikes(f, MANE.map(([x, y, z, l, t]) => [x, y, z, l * 1.1, t]), 'TEAM', { from: 0.6, at: [0, 1.72, -0.02] }); pauldrons(f, { horn: '#f2b632' }); cape(f, { bottom: 0.4 }); axe(f, { long: 1.75, size: 0.62, wood: '#39405a', edge: 'GLOW#8fe6ff' }); },
    },
    bishop: {
      drop: any(inHand, isEye, isBrow, (p) => high(p, 2.7)),
      gear(f) { eyes(f, { glow: 'GLOW#ffe27a', brow: '#f4efe4' }); staff(f, { crystal: 'GLOW#ffe27a' }); halo(f); for (const s of [-1, 1]) f.spike([s * 0.36, 2.1, 0], [s * 0.72, 2.72, -0.1], 0.11, '#f2b632', 'head', { bend: [s * 0.1, 0, 0] }); f.spike([0, 2.6, 0], [0, 3.12, -0.06], 0.1, '#f2b632', 'head'); },
    },
    rook: {
      drop: any(flag, door, (p) => isEye(p, 0.15, 3.5), (p) => isBrow(p, 3.61)),
      gear(f) { eyes(f, { y: 3.51, x: 0.16, z: 0.65, wide: 0.86, look: '#1f7bff', brow: '#7d3f1c' }); core(f); cannons(f); },
    },
    queen: {
      drop: any(inHand, isEye, isBrow, pearl, cheek),
      gear(f) { eyes(f, { look: '#23b57a', brow: '#8e2a18', wide: 1.06 }); spikes(f, [[1, 0.25, -0.5, 0.42, 0.18], [-1, 0.25, -0.5, 0.42, 0.18], [0.6, -0.5, -1, 0.62, 0.2, -0.1], [-0.6, -0.5, -1, 0.62, 0.2, -0.1], [0, -0.45, -1, 0.75, 0.22, -0.1], [0.9, -0.5, -0.3, 0.5, 0.17, -0.1], [-0.9, -0.5, -0.3, 0.5, 0.17, -0.1]], '#cf3a22', { from: 0.4 }); crown(f, '#ffc52e', 2.28, 0.37); sword(f, { long: 1.45, wide: 0.08, steel: '#ffe9f3', edge: 'GLOW#ff7ad0' }); pauldrons(f, { size: 0.17, x: 0.3, y: 1.2 }); cape(f, { bottom: 0.3, wide: 0.3, flare: 0.36, colour: 'TEAM#9a9a9a', back: 0.34 }); },
    },
    king: {
      slim: ATHLETE,
      drop: any(inHand, isEye, isBrow, pearl, (p) => p.bone === 'spine' && Math.abs(p.at[0] + 0.25) < 0.05 && p.at[2] > 0.2, (p) => head(p) && p.at[1] > 2.55),
      gear(f) { eyes(f, { look: '#1f7bff', brow: '#fbf5e8' }); spikes(f, [[1, 0.35, -0.3, 0.3, 0.16], [-1, 0.35, -0.3, 0.3, 0.16], [0.8, 0, -0.8, 0.42, 0.18], [-0.8, 0, -0.8, 0.42, 0.18], [0, 0.2, -1, 0.5, 0.2], [0.5, -0.4, -1, 0.5, 0.18, 0], [-0.5, -0.4, -1, 0.5, 0.18, 0], [0, -0.5, -1, 0.55, 0.2, 0]], '#f3ecdf', { from: 0.38 }); crown(f); sword(f, { long: 1.75, wide: 0.27, guard: '#f2b632', edge: 'GLOW#ffe27a' }); pauldrons(f, { size: 0.27, x: 0.4, horn: '#f2b632' }); cape(f, { wide: 0.5, flare: 0.42, back: 0.44 }); },
    },
  },
  orcs: {
    pawn: {
      drop: any(inHand, isEye, (p) => high(p, 2.2)),
      gear(f) { eyes(f, { look: '#ff5a1a', brow: '#5e7a22', y: 1.64 }); spikes(f, MANE, '#3a2318', { from: 0.42, at: [0, 1.76, 0] }); f.both((f) => sword(f, { long: 0.72, wide: 0.13, curve: 0.16, bone: 'handslotl', steel: '#c9cfd8', edge: 'GLOW#ffd27a', guard: '#7a4526' })); },
    },
    knight: {
      drop: any(inHand, toy, isEye, isBrow, (p) => p.dark && high(p, 2.0)),
      gear(f) { eyes(f, { look: '#ffb400', brow: '#2f2620' }); spikes(f, MANE.map(([x, y, z, l, t]) => [x, y, z, l * 1.3, t]), '#2a1c18', { from: 0.4, at: [0, 1.8, 0] }); axe(f, { long: 1.35, size: 0.95 }); pauldrons(f, { colour: '#5b4a42', rim: '#e8dfc8', horn: '#e8dfc8' }); },
    },
    bishop: {
      drop: any(isEye, isBrow, (p) => p.kind === 'team' && high(p, 2.8)),
      gear(f) { eyes(f, { glow: 'GLOW#ff9a2a', brow: '#2f2620' }); halo(f, { colour: 'GLOW#ff8a2a', points: 5 }); f.spike([0, 2.55, 0.1], [0, 3.2, 0.2], 0.12, '#e7e0c9', 'head', { bend: [0, 0, -0.12] }); },
    },
    rook: {
      drop: any(flag, door, (p) => isEye(p, 0.15, 3.51), (p) => isBrow(p, 3.61)),
      gear(f) { eyes(f, { y: 3.52, x: 0.16, z: 0.65, wide: 0.86, look: '#ffb400', brow: '#2f2722' }); core(f, { rim: '#e8dfc8', heart: 'GLOW#ff8a2a' }); f.both((f) => { for (const [a, b] of [[0.2, 0.55], [0, 0.68], [-0.25, 0.5]]) f.spike([1.05, 3.1, a], [1.05 + b, 3.1 + b * 0.85, a * 1.6], 0.17, '#e8dfc8', 'chest', { bend: [0.12, -0.05, 0] }); }); },
    },
    queen: {
      drop: any(inHand, isEye, isBrow, pearl),
      gear(f) { eyes(f, { look: '#ffb400', brow: '#2b1822', wide: 1.06 }); spikes(f, [[1, 0.2, -0.5, 0.5, 0.18], [-1, 0.2, -0.5, 0.5, 0.18], [0.5, -0.5, -1, 0.65, 0.2, -0.1], [-0.5, -0.5, -1, 0.65, 0.2, -0.1], [0, -0.45, -1, 0.8, 0.22, -0.1]], '#3b2130', { from: 0.4 }); scythe(f, { wood: '#5a3a2c', edge: 'GLOW#ff8a2a', size: 0.9 }); pauldrons(f, { size: 0.17, x: 0.3, y: 1.2, colour: '#5b4a42', rim: '#e8dfc8', horn: '#e8dfc8' }); },
    },
    king: {
      slim: ATHLETE,
      drop: any(inHand, isEye, isBrow, pearl, (p) => head(p) && p.at[1] > 2.55),
      gear(f) { eyes(f, { look: '#ffb400', brow: '#241c18' }); crown(f, '#ffc52e', 2.32, 0.42); axe(f, { long: 1.45, size: 1.45, edge: 'GLOW#ff8a2a' }); pauldrons(f, { size: 0.28, x: 0.42, colour: '#5b4a42', rim: '#e8dfc8', horn: '#e8dfc8' }); cape(f, { wide: 0.5, flare: 0.4, back: 0.42, colour: 'TEAM#8a8a8a' }); },
    },
  },
  undead: {
    pawn: {
      drop: any(inHand, (p) => p.kind === 'glow' && head(p) && p.at[1] > 1.7),
      tint(c, p) { if (head(p) && p.kind === 'paint' && p.size[0] > 1) c.multiplyScalar(0.78); },
      gear(f) { eyes(f, { glow: 'GLOW#7cffb2', x: 0.22, y: 1.78, z: 0.6, wide: 1.5, turn: 20 }); scythe(f); cape(f, { colour: '#3a2f52', bottom: 0.25, wide: 0.34 }); },
    },
    knight: {
      drop: any(inHand, toy, isEye),
      tint(c, p) { if (high(p, 1.85) && p.hue > 0.02 && p.hue < 0.12 && p.size[0] > 1) c.setHSL(0.72, 0.18, c.getHSL({}).l * 0.8); },
      gear(f) { eyes(f, { glow: 'GLOW#7cffb2', x: 0.18, y: 1.65, z: 0.42 }); sword(f, { long: 1.75, wide: 0.17, steel: '#8f86a8', edge: 'GLOW#7cffb2', guard: '#4b3f66' }); pauldrons(f, { colour: '#4b3f66', rim: '#cfd1c6', horn: '#e6e8de' }); cape(f, { colour: 'TEAM#9a9a9a', bottom: 0.35 }); },
    },
    bishop: {
      drop: any(isEye, cheek, (p) => head(p) && p.at[1] < 1.6 && p.at[2] > 0.35, (p) => p.kind === 'glow' && high(p, 2.7), inHand, (p) => head(p) && p.at[2] > 0.4 && p.at[1] < 1.9),
      tint(c, p) { if (p.kind === 'paint' && p.light > 0.6 && p.hue > 0.6) c.multiply({ r: 0.36, g: 0.3, b: 0.52 }); },
      gear(f) { f.ball([0, 1.62, 0.2], [0.36, 0.34, 0.31], '#1a1426', 'head', { detail: 2 }); eyes(f, { glow: 'GLOW#b48bff', y: 1.64, x: 0.17, z: 0.5 }); scythe(f, { edge: 'GLOW#b48bff', size: 1.1 }); halo(f, { colour: 'GLOW#b48bff', points: 7 }); f.spike([0, 2.6, 0], [0, 3.05, -0.12], 0.1, '#c1bbdd', 'head'); },
    },
    rook: {
      drop: any(flag, door, (p) => p.kind === 'glow' && head(p), (p) => p.kind === 'glow' && p.bone === 'spine'),
      gear(f) { eyes(f, { glow: 'GLOW#7cffb2', y: 3.52, x: 0.17, z: 0.66, wide: 0.95 }); core(f, { rim: '#cfd1c6', heart: 'GLOW#7cffb2' }); cannons(f, { steel: '#4b435f', rim: '#cfd1c6', mouth: 'GLOW#7cffb2' }); },
    },
    queen: {
      drop: any(inHand, isEye, isBrow, cheek, pearl),
      gear(f) { eyes(f, { look: '#e01c4a', brow: '#221a33', wide: 1.06 }); crown(f, '#8983a2', 2.28, 0.37); sword(f, { long: 1.5, wide: 0.1, steel: '#3a3050', edge: 'GLOW#ff3b6b', guard: '#8983a2' }); spikes(f, [[0.6, -0.5, -1, 0.6, 0.2, -0.1], [-0.6, -0.5, -1, 0.6, 0.2, -0.1], [0, -0.45, -1, 0.75, 0.22, -0.1]], '#2b233f', { from: 0.4 }); },
    },
    king: {
      slim: ATHLETE,
      drop: any(inHand, isEye, pearl, (p) => head(p) && p.at[1] > 2.6),
      gear(f) { eyes(f, { glow: 'GLOW#7cffb2', x: 0.18, y: 1.65, z: 0.42 }); crown(f, '#d9b04a', 2.38); sword(f, { long: 1.8, wide: 0.26, steel: '#5d5378', edge: 'GLOW#7cffb2', guard: '#d9b04a' }); pauldrons(f, { size: 0.26, x: 0.4, colour: '#4b3f66', rim: '#d9b04a', horn: '#e6e8de' }); },
    },
  },
  frost: {
    pawn: {
      drop: any(inHand, (p) => isEye(p, 0.19, 1.76), (p) => high(p, 1.98)),
      gear(f) { headband(f, { y: 2.0, radius: 0.45, plate: '#bfeaff' }); eyes(f, { look: '#1fb4e8', y: 1.72, x: 0.2, z: 0.53, turn: 20, wide: 1.05 }); spikes(f, MANE.slice(0, 3), '#2d394b', { from: 0.4, at: [0, 1.78, 0] }); f.both((f) => sword(f, { long: 0.8, wide: 0.12, bone: 'handslotl', steel: '#cdefff', edge: 'GLOW#bdf4ff', guard: '#4f7fa6' })); },
    },
    knight: {
      drop: any(inHand, toy, isEye, isBrow),
      gear(f) { eyes(f, { look: '#1fb4e8', x: 0.19, y: 1.62, z: 0.51, brow: '#2e2a33' }); staff(f, { wood: '#39506a', crystal: 'GLOW#bdf4ff', horn: '#e8f6ff', long: 1.45 }); pauldrons(f, { colour: '#d9ecf5', rim: '#8bcde3', horn: '#bdf4ff' }); },
    },
    bishop: {
      drop: any(inHand, (p) => isEye(p, 0.17, 1.74), (p) => head(p) && p.size[0] < 0.07 && p.at[1] < 1.5, (p) => high(p, 2.7)),
      gear(f) { eyes(f, { glow: 'GLOW#58d3ff', x: 0.18, y: 1.72, z: 0.47 }); staff(f, { wood: '#39506a', crystal: 'GLOW#bdf4ff', horn: '#e8f6ff' }); halo(f, { colour: 'GLOW#9fe9ff', points: 6, y: 1.3 }); for (const [x, h] of [[-0.2, 0.4], [0, 0.62], [0.2, 0.4]]) f.spike([x, 2.5, 0], [x * 1.7, 2.62 + h, 0], 0.1, 'GLOW#bdf4ff', 'head', { sides: 4 }); f.tube([[-0.22, 1.4, 0.42], [0, 1.46, 0.47], [0.22, 1.4, 0.42]], [0.02, 0.03, 0.02], '#22262a', 'head'); },
    },
    rook: {
      drop: any(flag, door, (p) => isEye(p, 0.14, 3.56), (p) => isBrow(p, 3.71)),
      gear(f) { eyes(f, { glow: 'GLOW#bdf4ff', y: 3.57, x: 0.16, z: 0.74, wide: 0.9, turn: 12, brow: '#e8f0f4' }); f.both((f) => { for (const [a, b] of [[0.25, 0.6], [0, 0.85], [-0.28, 0.6]]) f.spike([1.05, 3.0, a], [1.05 + b * 0.7, 3.05 + b, a * 1.7], 0.18, 'GLOW#bdf4ff', 'chest', { sides: 4 }); }); core(f, { rim: '#e8f6ff', heart: 'GLOW#58d3ff' }); },
    },
    queen: {
      drop: any(inHand, isEye, isBrow, cheek),
      gear(f) { eyes(f, { look: '#1fb4e8', brow: '#dfe6ea', wide: 1.06 }); staff(f, { wood: '#c8e8f5', crystal: 'GLOW#bdf4ff', horn: '#8bcde3', long: 1.1 }); spikes(f, [[0.6, -0.5, -1, 0.7, 0.2, -0.1], [-0.6, -0.5, -1, 0.7, 0.2, -0.1], [0, -0.45, -1, 0.85, 0.22, -0.1]], '#dfe6ea', { from: 0.4 }); f.both((f) => { for (const [y, l] of [[1.35, 0.95], [1.15, 0.8], [0.98, 0.55]]) f.spike([0.12, y, -0.3], [0.12 + l, y + l * 0.62, -0.5], 0.11, 'GLOW#bdf4ff', 'chest', { sides: 4, flat: 0.4 }); }); },
    },
    king: {
      slim: ATHLETE,
      drop: any(inHand, (p) => isEye(p, 0.2, 1.83), (p) => isBrow(p, 1.99), pearl, (p) => head(p) && p.at[1] > 2.55, (p) => head(p) && p.n === 24),
      gear(f) { eyes(f, { look: '#1fb4e8', y: 1.82, x: 0.21, z: 0.5, brow: '#4a3830' }); crown(f, '#ffc52e', 2.36, 0.38); axe(f, { long: 1.5, size: 1.35, steel: '#cdefff', edge: 'GLOW#58d3ff', wood: '#39506a' }); pauldrons(f, { size: 0.27, x: 0.4, colour: '#d9ecf5', rim: '#8bcde3', horn: '#bdf4ff' }); },
    },
  },
  dragons: {
    pawn: {
      drop: any(inHand, (p) => isEye(p, 0.23, 1.79, 0.14), (p) => high(p, 1.95) && p.size[0] > 1, (p) => p.kind === 'team' && head(p)),
      gear(f) { eyes(f, { look: '#ff8a1c', y: 1.8, x: 0.24, z: 0.45, wide: 1.25, brow: '#1f5f52' }); f.both((f) => f.spike([0.24, 2.05, -0.05], [0.42, 2.62, -0.32], 0.12, '#e9dfc4', 'head', { bend: [0.06, 0, -0.12] })); sword(f, { long: 1.1, wide: 0.18, curve: 0.14, steel: '#5b4650', edge: 'GLOW#ff8a1c', guard: '#c88919' }); },
    },
    knight: {
      drop: any(inHand, toy, (p) => isEye(p, 0.23, 1.85, 0.14), (p) => isBrow(p, 2.03)),
      gear(f) { eyes(f, { look: '#ffb400', y: 1.8, x: 0.24, z: 0.47, wide: 1.2 }); axe(f, { long: 1.6, size: 0.9, steel: '#6b5560', edge: 'GLOW#ff8a1c', wood: '#3a2a30' }); pauldrons(f, { colour: '#9ba8b0', horn: '#ede5c9' }); },
    },
    bishop: {
      drop: any(inHand, (p) => isEye(p, 0.23, 1.85, 0.14), (p) => isBrow(p, 2.03), (p) => high(p, 2.75)),
      gear(f) { eyes(f, { glow: 'GLOW#ffd249', y: 1.83, x: 0.24, z: 0.48, wide: 1.2, brow: '#4a2560' }); staff(f, { wood: '#41383d', crystal: 'GLOW#ff8a1c', horn: '#c88919' }); halo(f, { colour: 'GLOW#ff8a1c', points: 8 }); f.both((f) => f.spike([0.36, 2.12, 0], [0.8, 2.78, -0.12], 0.12, '#ede5c9', 'head', { bend: [0.12, 0, 0] })); },
    },
    rook: {
      drop: any(flag, (p) => isEye(p, 0.23, 3.79, 0.14), (p) => isBrow(p, 3.96)),
      gear(f) { eyes(f, { glow: 'GLOW#ffd249', y: 3.77, x: 0.24, z: 0.6, wide: 1.15, brow: '#7e1a10' }); cannons(f, { steel: '#3a2f35', rim: '#c88919', mouth: 'GLOW#ff8a1c' }); },
    },
    queen: {
      drop: any(inHand, (p) => isEye(p, 0.23, 1.85, 0.14), (p) => head(p) && p.n === 24, pearl, (p) => p.bone === 'chest' && p.hue > 0.09 && p.hue < 0.15 && p.at[2] > 0.1),
      gear(f) { eyes(f, { look: '#ff2d8a', y: 1.83, x: 0.24, z: 0.48, wide: 1.2, brow: '#4a2560' }); crown(f, '#ffc52e', 2.32, 0.37); scythe(f, { wood: '#41383d', edge: 'GLOW#ff8a1c', steel: '#6b5560' }); },
    },
    king: {
      slim: ATHLETE,
      drop: any(inHand, (p) => isEye(p, 0.23, 1.85, 0.14), (p) => isBrow(p, 2.02), pearl, (p) => head(p) && p.at[1] > 2.65),
      gear(f) { eyes(f, { look: '#ffb400', y: 1.82, x: 0.24, z: 0.48, wide: 1.25, brow: '#7e1a10' }); crown(f, '#ffc52e', 2.4, 0.34); sword(f, { long: 1.8, wide: 0.32, steel: '#5b4650', edge: 'GLOW#ff8a1c', guard: '#c88919' }); pauldrons(f, { size: 0.28, x: 0.42, colour: '#4a3a40', rim: '#c88919', horn: '#ede5c9' }); },
    },
  },
};
