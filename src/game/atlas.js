// Where the islands of the map lie. They zigzag up a phone that is held upright and across a wide screen, as large as they can be
// while all of them are in the picture. When there are so many that they would get tiny, the map scrolls instead.
import { MathUtils, Vector2, Vector3 } from 'three';

export const LENS = 22, TILT = 0.68; // degrees; radians the camera looks down
const RIM = 4.6, APART = 9.9, ANNEX = 2.6; // an island's radius, how far their middles are apart, the radius of the extra islet
const RIGHT = new Vector3(1, 0, 0), UP = new Vector3(0, Math.cos(TILT), -Math.sin(TILT)), AHEAD = new Vector3(0, -Math.sin(TILT), -Math.cos(TILT));

/** Points that have to be in the picture for an island to be in it: its edge, its front below, its roofs. */
const outline = (at, r) => [...Array.from({ length: 12 }, (_, i) => [r * Math.cos(i * Math.PI / 6), 0, r * Math.sin(i * Math.PI / 6)]), [0, -1.1, r * 0.8], ...(r === RIM ? [[-1.6, 2.9, -2], [1.6, 2.9, -2]] : [[0, 2.2, 0]])]
  .map(([x, y, z]) => new Vector3(at.x + x, at.y + y, at.z + z)).map((p) => [p.dot(RIGHT), p.dot(UP), p.dot(AHEAD)]);

/** One way to lay them: `side` is how far the zigzag swings, `loose` gives them more air along the way. */
function lay(n, upright, side, loose) {
  const step = Math.max(Math.sqrt(APART ** 2 - side ** 2), APART / 2) * loose, near = RIM + ANNEX + 0.3, places = Array.from({ length: n }, (_, i) => { const swing = (i % 2 ? 0.5 : -0.5) * side; return upright ? new Vector3(swing, i * 0.5, -i * step) : new Vector3(i * step, i * 0.12, swing); });
  // the islet lies in the pocket across from the first island
  const along = step - near, off = Math.max(side, Math.sqrt(Math.max(0, near ** 2 - along ** 2))) - side / 2;
  return { step, places, annex: upright ? new Vector3(off, 0, -along) : new Vector3(along, 0, off) };
}

/**
 * Lays out n islands for a window of width by height (pixels), of which `room` = { top, right, bottom, left } is covered by buttons.
 * places: the islands' middles; annex: the extra islet's. aim(point) is the camera's spot (in its own plane) that shows a point best,
 * place(spot) that spot in the world, close(point, share) a place nearer by, unit how many metres a pixel is.
 */
export function plan(n, width, height, room, least = Math.min(150, 0.42 * Math.min(width, height))) {
  const v = Math.tan(MathUtils.degToRad(LENS / 2)), h = v * width / height, r = h * (1 - 2 * room.right / width), l = -h * (1 - 2 * room.left / width), t = v * (1 - 2 * room.top / height), b = -v * (1 - 2 * room.bottom / height);
  let best = null;
  for (const upright of [true, false]) for (let side = 0; side <= APART; side += APART / 16) for (const loose of [1, 1.08, 1.16, 1.25, 1.35]) {
    const it = lay(n, upright, side, loose), points = [...it.places.flatMap((p) => outline(p, RIM)), ...outline(it.annex, ANNEX)]; let x0 = -1e9, x1 = 1e9, y0 = -1e9, y1 = 1e9;
    for (const [x, y, z] of points) { x0 = Math.max(x0, x - r * z); x1 = Math.min(x1, x - l * z); y0 = Math.max(y0, y - t * z); y1 = Math.min(y1, y - b * z); }
    // the camera may go forward until an edge touches: once for the width of the picture, once for its height
    const wide = (x1 - x0) / (r - l), high = (y1 - y0) / (t - b), middle = it.places.reduce((s, p) => s + p.dot(AHEAD), 0) / n, large = (z) => RIM * height / (v * (middle - z)), whole = large(Math.min(wide, high)), across = large(upright ? wide : high);
    const fits = whole >= least, score = fits ? 1e6 + whole * (1 + 0.12 * (loose - 1)) : Math.min(across, least) - it.step - (upright === height > width ? 0 : 1e4); // all of them and large, or else many of them
    if (!best || score > best.score) best = { ...it, score, x0, x1, y0, y1, middle, z: fits ? Math.min(wide, high) : middle - RIM * height / (v * Math.min(across, least)) };
  }
  const { places, annex, middle, z } = best, xs = [best.x0 + r * z, best.x1 + l * z], ys = [best.y0 + t * z, best.y1 + b * z], within = (a, [lo, hi]) => (lo <= hi ? (lo + hi) / 2 : MathUtils.clamp(a, hi, lo));
  const see = (p, from) => { const deep = p.dot(AHEAD) - from; return new Vector2(p.dot(RIGHT) - (l + r) / 2 * deep, p.dot(UP) - (t + b) / 2 * deep); }, spot = ({ x, y }, from) => new Vector3().addScaledVector(RIGHT, x).addScaledVector(UP, y).addScaledVector(AHEAD, from);
  const keep = (s) => new Vector2(within(s.x, xs), within(s.y, ys));
  return { places, annex, keep, scrolls: xs[0] > xs[1] + 0.01 || ys[0] > ys[1] + 0.01, unit: 2 * v * (middle - z) / height, aim: (p) => keep(see(p, z)), place: (s) => spot(s, z), close: (p, share) => { const from = p.dot(AHEAD) - (middle - z) * share; return spot(see(p, from), from); } };
}
