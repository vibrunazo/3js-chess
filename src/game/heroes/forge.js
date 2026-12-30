// Makes new parts: blades, spikes of hair, horns, capes. Every part hangs on one bone and is measured in the
// characters' own space: metres, y up, facing +z, arms stretched out sideways, the right hand at x = -0.88.
//
// A colour is '#rrggbb', 'TEAM' (the owner's colour, also 'TEAM#rrggbb' times a shade) or 'GLOW#rrggbb' (shines by itself).
import * as THREE from 'three';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

export class Forge {
  constructor() { this.position = []; this.normal = []; this.colour = []; this.kind = []; this.bone = []; }

  get size() { return this.bone.length; }

  /** Adds any geometry. shade: how dark the bottom is painted, as on the KayKit parts. */
  add(geometry, colour, bone, { matrix, flat = true, shade = 0.78 } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry; if (matrix) g.applyMatrix4(matrix); if (flat) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(), kind = colour.startsWith('TEAM') ? 1 : colour.startsWith('GLOW') ? 2 : 0; g.computeBoundingBox();
    const base = new THREE.Color(kind ? colour.slice(4) || '#ffffff' : colour), low = g.boundingBox.min.y, high = Math.max(1e-4, g.boundingBox.max.y - low);
    for (let i = 0; i < p.count; i++) {
      this.position.push(p.getX(i), p.getY(i), p.getZ(i)); this.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      c.copy(base); if (kind !== 2) c.multiplyScalar(shade + (1.06 - shade) * (p.getY(i) - low) / high); this.colour.push(c.r, c.g, c.b); this.kind.push(kind); this.bone.push(bone);
    }
    return this;
  }

  box(at, size, colour, bone, { turn = [0, 0, 0], taper = 1, ...more } = {}) {
    const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * taper); p.setZ(i, p.getZ(i) * taper); }
    return this.add(g, colour, bone, { matrix: place(at, turn, size), ...more });
  }

  ball(at, size, colour, bone, { turn = [0, 0, 0], detail = 1, ...more } = {}) { return this.add(new THREE.IcosahedronGeometry(1, detail), colour, bone, { matrix: place(at, turn, Array.isArray(size) ? size : [size, size, size]), ...more }); }

  ring(at, radius, thick, colour, bone, { turn = [0, 0, 0], sides = 5, around = 20, squash = [1, 1, 1], arc = Math.PI * 2, ...more } = {}) { return this.add(new THREE.TorusGeometry(radius, thick, sides, around, arc), colour, bone, { matrix: place(at, turn, squash), ...more }); }

  cone(at, low, high, tall, colour, bone, { turn = [0, 0, 0], sides = 8, squash = [1, 1, 1], ...more } = {}) { return this.add(new THREE.CylinderGeometry(high, low, tall, sides).translate(0, tall / 2, 0), colour, bone, { matrix: place(at, turn, squash), ...more }); }

  /** A tube through points; radii one per point, 0 for a tip. flat < 1 squeezes it into a ribbon. */
  tube(points, radii, colour, bone, { sides = 6, flat: thin = 1, up = [0, 0, 1], twist = 0, ...more } = {}) {
    const pts = points.map(V), rows = [], hint = V(up); const at = [], idx = [];
    pts.forEach((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), side = t.clone().cross(hint); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const over = side.clone().cross(t).normalize(), row = [];
      for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2 + twist; row.push(at.length / 3); const q = p.clone().addScaledVector(side, Math.cos(a) * radii[i]).addScaledVector(over, Math.sin(a) * radii[i] * thin); at.push(q.x, q.y, q.z); } rows.push(row);
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < sides; k++) { const a = rows[i][k], b = rows[i][(k + 1) % sides], c = rows[i + 1][(k + 1) % sides], d = rows[i + 1][k]; idx.push(a, c, b, a, d, c); }
    for (const [row, turn] of [[rows[0], 1], [rows.at(-1), 0]]) for (let k = 1; k + 1 < sides; k++) turn ? idx.push(row[0], row[k], row[k + 1]) : idx.push(row[0], row[k + 1], row[k]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); return this.add(g, colour, bone, more);
  }

  /** A curved spike: hair, horns, claws. bend bows it towards a direction. */
  spike(from, to, thick, colour, bone, { bend = [0, 0, 0], sides = 5, flat = 0.75, ...more } = {}) {
    const a = V(from), b = V(to), m = V(bend), pts = [0, 0.35, 0.7, 1].map((t) => a.clone().lerp(b, t).addScaledVector(m, 4 * t * (1 - t)));
    return this.tube(pts, [thick, thick * 0.86, thick * 0.45, 0.004], colour, bone, { sides, flat, ...more });
  }

  /** A flat outline [x, y] made `thick` deep, its middle ridge sharpened to the edge when sharp. */
  plate(outline, thick, colour, bone, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], sharp = false, ...more } = {}) {
    if (!sharp) { const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); return this.add(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2), colour, bone, { matrix: place(at, turn, size), ...more }); }
    const n = outline.length, mid = outline.map(([x, y]) => [x * 0.35, y]), pos = []; // a blade: two slopes that meet in the edge
    for (const z of [thick / 2, -thick / 2]) for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [[...outline[i], 0], [...outline[j], 0], [...mid[j], z], [...mid[i], z]], tri = z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of tri) pos.push(...q[k]); }
    for (const z of [thick / 2, -thick / 2]) for (const t of THREE.ShapeUtils.triangulateShape(mid.map(([x, y]) => new THREE.Vector2(x, y)), [])) for (const k of z > 0 ? t : [...t].reverse()) pos.push(...mid[k], z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return this.add(g, colour, bone, { matrix: place(at, turn, size), ...more });
  }

  /** Cloth: rows of points, seen from both sides. bone may be a function of the height. */
  cloth(rows, colour, bone, { thick = 0.03, ...more } = {}) {
    const pos = [], w = rows[0].length, push = (...q) => q.forEach((v) => pos.push(v.x, v.y, v.z)), back = V([0, 0, -thick]), grid = rows.map((r) => r.map(V)), rear = grid.map((r) => r.map((v) => v.clone().add(back)));
    for (let i = 0; i + 1 < grid.length; i++) for (let k = 0; k + 1 < w; k++) { const q = (g) => [g[i][k], g[i][k + 1], g[i + 1][k + 1], g[i + 1][k]], [a, b, c, d] = q(grid), [e, f, g, h] = q(rear); push(a, c, b, a, d, c, e, f, g, e, g, h); }
    const rim = [...grid[0].map((v, k) => [v, rear[0][k]]), ...grid.slice(1).map((r, i) => [r[w - 1], rear[i + 1][w - 1]]), ...grid.at(-1).map((v, k) => [v, rear.at(-1)[k]]).reverse().slice(1), ...grid.map((r, i) => [r[0], rear[i][0]]).reverse().slice(1)];
    for (let i = 0; i + 1 < rim.length; i++) { const [a, b] = rim[i], [c, d] = rim[i + 1]; push(a, c, d, a, d, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const first = this.size; this.add(g, colour, typeof bone === 'string' ? bone : 'chest', more);
    if (typeof bone === 'function') for (let i = first; i < this.size; i++) this.bone[i] = bone(this.position[i * 3 + 1]); return this;
  }

  /** Runs make twice: as it is and mirrored to the other side (bones .l and .r change places). */
  both(make) {
    make(this); const other = new Forge(); make(other); const swap = (b) => b.replace(/([.]?)([lr])$/, (all, dot, s) => (/(arm|leg|hand|slot|wrist|foot|toes|lower|upper)/.test(b) ? dot + (s === 'l' ? 'r' : 'l') : all));
    for (let i = 0; i < other.size; i += 3) for (const k of [i, i + 2, i + 1]) { this.position.push(-other.position[k * 3], other.position[k * 3 + 1], other.position[k * 3 + 2]); this.normal.push(-other.normal[k * 3], other.normal[k * 3 + 1], other.normal[k * 3 + 2]); this.colour.push(...other.colour.slice(k * 3, k * 3 + 3)); this.kind.push(other.kind[k]); this.bone.push(swap(other.bone[k])); }
    return this;
  }
}

const rad = THREE.MathUtils.DEG2RAD;
/** at, turned by degrees around x, y, z, and scaled. */
export function place(at, turn = [0, 0, 0], size = [1, 1, 1]) { return new THREE.Matrix4().compose(V(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(turn[0] * rad, turn[1] * rad, turn[2] * rad, 'YXZ')), V(size)); }
