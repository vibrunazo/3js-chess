// Gear that several characters share: eyes, weapons, hair. Everything is drawn with the forge, see forge.js.
import { place } from './forge.js';

const INK = 'GLOW#17111f', WHITE = 'GLOW#ffffff';
const R = 'handslotr', L = 'handslotl';

/** Sharp eyes under a slanted lid. x, y, z: the middle of the left one; look: colour of the iris, or a glow without one. */
export function eyes(f, { x = 0.2, y = 1.62, z = 0.45, wide = 1, turn = 17, look = '#2a7bff', glow = null, brow = null, bone = 'head', lift = 0 } = {}) {
  return f.both((f) => {
    const at = (depth) => ({ at: [x, y, z + depth], turn: [0, turn, 0], size: [wide, wide, 1], flat: true, shade: 1 }), plate = (o, c, d) => f.plate(o, 0.006, c, bone, at(d));
    if (glow) { plate([[-0.13, -0.03], [0.14, 0.09], [0.1, -0.02], [-0.02, -0.07]], glow, 0.012); plate([[-0.06, -0.025], [0.09, 0.045], [0.05, -0.02]], WHITE, 0.018); } else {
      plate([[-0.115, -0.01], [0.115, 0.085], [0.13, 0.0], [0.07, -0.085], [-0.06, -0.085]], WHITE, 0.006);
      plate([[-0.045, 0.018], [0.05, 0.057], [0.065, 0.0], [0.045, -0.07], [0.0, -0.085], [-0.035, -0.06], [-0.055, -0.01]], `GLOW${look}`, 0.013); plate([[-0.015, 0.025], [0.03, 0.04], [0.035, -0.02], [0.01, -0.05], [-0.015, -0.02]], INK, 0.019); plate([[0.025, 0.03], [0.05, 0.03], [0.05, 0.005], [0.025, 0.005]], WHITE, 0.025);
    }
    plate([[-0.145, -0.005], [-0.12, 0.035], [0.12, 0.13], [0.185, 0.115], [0.125, 0.08], [-0.11, -0.02]], INK, 0.022);
    if (brow) f.plate([[-0.16, 0.05 + lift], [-0.14, 0.125 + lift], [0.17, 0.25 + lift], [0.21, 0.2 + lift], [0.13, 0.16 + lift]], 0.05, brow, bone, at(0.0));
  });
}

/** A part that stood where the eyes were, brows left out. For cast.js's `drop`. */
export const isEye = (p, x = 0.2, y = 1.62, high = 0.12) => p.bone === 'head' && p.at[2] > 0.3 && Math.abs(Math.abs(p.at[0]) - x) < 0.1 && Math.abs(p.at[1] - y) < high && p.size[0] < 0.3 && p.size[1] < 0.32;
export const isBrow = (p, y = 1.75) => p.bone === 'head' && p.at[2] > 0.25 && Math.abs(p.at[0]) > 0.12 && Math.abs(p.at[0]) < 0.32 && Math.abs(p.at[1] - y) < 0.05 && p.size[1] < 0.22;
export const inHand = (p) => p.bone === R || p.bone === L;

/** A long blade held in the right hand (or side: -1 the left), pointing away from the fist. */
export function sword(f, { long = 1.35, wide = 0.12, steel = '#dfe9f5', edge = 'GLOW#bff4ff', grip = '#2b2230', guard = '#f2b632', curve = 0, bone = R, x = bone === R ? -0.88 : 0.88 } = {}) {
  f.tube([[x, 1.05, -0.24], [x, 1.05, 0.14]], [0.045, 0.045], grip, bone); f.ball([x, 1.05, -0.26], 0.07, guard, bone, { detail: 0 }); f.box([x, 1.05, 0.15], [0.09, 0.36, 0.07], guard, bone);
  const n = 7, spine = [], front = []; for (let i = 0; i <= n; i++) { const t = i / n, bow = curve * t * t, w = wide * (t > 0.86 ? (1 - t) / 0.14 : 1); front.push([bow + w / 2, 0.16 + long * t]); spine.push([bow - w / 2, 0.16 + long * t]); }
  const turn = [90, 0, 90]; // the outline's y runs along the blade, its x up
  f.plate([...front, ...spine.reverse()], 0.055, steel, bone, { at: [x, 1.05, 0], turn, sharp: true, shade: 1 });
  if (edge) f.plate([...front.map(([a, b]) => [a + 0.012, b]), ...[...front].reverse().map(([a, b]) => [a - 0.022, b])], 0.03, edge, bone, { at: [x, 1.05, 0], turn, shade: 1 }); return f;
}

/** Hair or fur in spikes. list: [direction x, y, z, length, thickness, bend] around the middle of the head. */
export function spikes(f, list, colour, { at = [0, 1.66, 0], from = 0.36, bone = 'head', bend = 0.12, sides = 5 } = {}) {
  for (const [x, y, z, long = 0.45, thick = 0.17, own = bend] of list) { const l = Math.hypot(x, y, z), d = [x / l, y / l, z / l], a = d.map((k, i) => at[i] + k * from), b = d.map((k, i) => at[i] + k * (from + long)); f.spike(a, b, thick, colour, bone, { bend: [0, own, 0], sides, flat: 0.8, shade: 0.7 }); }
  return f;
}

/** A band around the head with two loose ends flying behind. */
export function headband(f, { y = 1.79, radius = 0.475, colour = 'TEAM', plate = '#cfd8e4', deep = 1, bone = 'head' } = {}) {
  f.ring([0, y, 0], radius, 0.055, colour, bone, { turn: [90, 0, 0], squash: [1, deep, 1.15], around: 18, sides: 4, shade: 1 });
  if (plate) f.box([0, y, radius * deep + 0.045], [0.3, 0.13, 0.04], plate, bone, { shade: 0.9 });
  for (const s of [-1, 1]) f.tube([[0, y, -radius * deep], [s * 0.1, y + 0.03, -radius * deep - 0.24], [s * 0.2, y - 0.1, -radius * deep - 0.5], [s * 0.26, y - 0.05, -radius * deep - 0.78]], [0.08, 0.09, 0.08, 0.02], colour, bone, { sides: 4, flat: 0.3, shade: 1 }); return f;
}

/** A long cape with a torn hem, blown a little to one side. */
export function cape(f, { colour = 'TEAM#c8c8c8', top = 1.24, bottom = 0.1, wide = 0.42, flare = 0.3, back = 0.3, torn = 0.16, collar = null } = {}) {
  const rows = []; for (let i = 0; i < 7; i++) { const t = i / 6, row = []; for (let k = 0; k < 9; k++) { const s = k / 4 - 1, y = top + (bottom - top) * t - (i === 6 ? (k % 2 ? torn : 0) : 0); row.push([s * (wide + flare * t) + 0.05 * t * t, y, -back - 0.3 * t * t + 0.12 * s * s * (1 - 0.4 * t) + 0.05 * Math.cos(k * 2.4) * t]); } rows.push(row); }
  f.cloth(rows, colour, (y) => (y < 0.5 ? 'hips' : y < 0.85 ? 'spine' : 'chest'), { shade: 0.62 }); if (collar) for (const s of [-1, 1]) f.ball([s * 0.3, top - 0.02, 0.18], 0.075, collar, 'chest', { detail: 0 }); return f;
}

/** Pointed plates on the shoulders. */
export function pauldrons(f, { colour = '#c9d3df', rim = '#f2b632', x = 0.36, y = 1.24, size = 0.23, horn = null, bone = 'upperarml' } = {}) {
  return f.both((f) => { f.ball([x, y - 0.02, 0], [size, size * 0.72, size * 1.05], colour, bone, { turn: [0, 0, -14] }); f.plate([[-0.14, 0], [0.16, 0.02], [0.26, 0.2], [-0.02, 0.12]], size * 1.5, rim, bone, { at: [x - 0.02, y + 0.03, 0] }); if (horn) f.spike([x + 0.06, y + 0.06, 0], [x + 0.34, y + 0.42, 0], 0.075, horn, bone, { bend: [0.09, -0.05, 0] }); });
}

/** A turning circle of signs behind the back: who wears one works magic. */
export function halo(f, { colour = 'GLOW#ffe27a', y = 1.35, z = -0.42, radius = 0.62, points = 6, bone = 'chest' } = {}) {
  f.ring([0, y, z], radius, 0.022, colour, bone, { around: 30, sides: 4 }); f.ring([0, y, z], radius * 0.78, 0.014, colour, bone, { around: 30, sides: 4 });
  for (let i = 0; i < points; i++) { const a = i / points * Math.PI * 2 + Math.PI / 2, d = (r, o = 0) => [Math.cos(a + o) * r, y + Math.sin(a + o) * r, z]; f.spike(d(radius), d(radius * 1.3), 0.06, colour, bone, { sides: 4, flat: 0.4 }); f.tube([d(radius * 0.78), d(radius * 0.78, Math.PI * 2 / 3)], [0.013, 0.013], colour, bone, { sides: 4 }); } return f;
}

/** A staff with a burning crystal between two horns. */
export function staff(f, { wood = '#4a3140', crystal = 'GLOW#7fe9ff', horn = '#f2b632', long = 1.2, x = -0.88 } = {}) {
  f.tube([[x, 1.05, -0.95], [x, 1.05, 0], [x, 1.05, long]], [0.035, 0.05, 0.055], wood, R); f.ball([x, 1.05, long + 0.3], [0.12, 0.12, 0.23], crystal, R, { detail: 0 });
  for (const s of [-1, 1]) f.spike([x, 1.05 + s * 0.04, long - 0.02], [x, 1.05 + s * 0.12, long + 0.52], 0.06, horn, R, { bend: [0, s * 0.16, 0] }); f.ring([x, 1.05, long - 0.02], 0.075, 0.03, horn, R); return f;
}

/** A scythe: the blade hangs forward from the end of the pole. */
export function scythe(f, { wood = '#352a4d', steel = '#cfd6e6', edge = 'GLOW#7cffb2', size = 1, x = -0.88 } = {}) {
  f.tube([[x, 1.05, -0.85], [x, 1.05, 1.0]], [0.04, 0.045], wood, R); const o = [[0, 0], [0.32, 0.12], [0.62, 0.05], [0.88, -0.2], [0.6, -0.06], [0.3, -0.03], [0, -0.14]], at = { at: [x, 1.05, 0.98], turn: [90, 0, 90], size: [size, size, 1] };
  f.plate(o, 0.06, steel, R, { ...at, sharp: true, shade: 1 }); f.plate([[0.02, -0.15], [0.3, -0.045], [0.6, -0.075], [0.9, -0.22], [0.6, -0.1], [0.3, -0.075]], 0.035, edge, R, { ...at, shade: 1 }); f.ball([x, 1.05, 1.0], 0.08, steel, R, { detail: 0 }); return f;
}

/** A battle axe or hammer head. */
export function axe(f, { wood = '#5a3a2c', steel = '#c3ccd8', edge = 'GLOW#ffd27a', long = 1.0, size = 1, twin = true, x = -0.88 } = {}) {
  f.tube([[x, 1.05, -0.45], [x, 1.05, long + 0.12]], [0.045, 0.055], wood, R); const o = [[0.05, -0.1], [0.3, -0.26], [0.42, 0], [0.3, 0.26], [0.05, 0.1]];
  for (const s of twin ? [1, -1] : [1]) { const at = { at: [x, 1.05, long - 0.06], turn: [90, 0, s > 0 ? 90 : -90], size: [size, size, 1] }; f.plate(o, 0.09, steel, R, { ...at, sharp: true, shade: 1 }); f.plate([[0.29, -0.27], [0.42, -0.01], [0.42, 0.01], [0.29, 0.27], [0.37, 0]], 0.05, edge, R, { ...at, shade: 1 }); }
  f.spike([x, 1.05, long + 0.05], [x, 1.05, long + 0.36], 0.07, steel, R); return f;
}

/** A pair of cannons on the shoulders of a rook. */
export function cannons(f, { steel = '#5a6573', rim = '#f2b632', mouth = 'GLOW#ffb347' } = {}) {
  return f.both((f) => { const x = 1.02, y = 3.42; f.box([x, y - 0.18, -0.05], [0.5, 0.34, 0.62], steel, 'chest', { taper: 0.8 }); f.cone([x, y + 0.1, -0.55], 0.25, 0.21, 1.3, steel, 'chest', { turn: [90, 0, 0], sides: 10 }); f.ring([x, y + 0.1, 0.72], 0.22, 0.06, rim, 'chest', { around: 10 }); f.ring([x, y + 0.1, 0.1], 0.235, 0.045, rim, 'chest', { around: 10 }); f.cone([x, y + 0.1, 0.735], 0.16, 0.16, 0.02, mouth, 'chest', { turn: [90, 0, 0], sides: 10 }); });
}

/** A burning core in the belly of a rook, where its door was. */
export function core(f, { rim = '#f2b632', heart = 'GLOW#6fe3ff', y = 1.85, z = 0.93 } = {}) {
  f.ring([0, y, z], 0.36, 0.085, rim, 'spine', { around: 12 }); f.ball([0, y, z - 0.02], [0.29, 0.29, 0.12], heart, 'spine'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; f.box([Math.cos(a) * 0.4, y + Math.sin(a) * 0.4, z + 0.03], [0.12, 0.12, 0.12], rim, 'spine', { turn: [0, 0, i * 60] }); } return f;
}

export { L, R };
