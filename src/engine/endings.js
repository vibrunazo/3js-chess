// Endings against a lone king, solved completely: for every position with a queen, a rook, two rooks, two bishops or a
// pawn it knows whether the king can still be caught, and how many moves that takes. It works backwards from every
// position that is already won. The side missions use it to show a move that is certain to work, and to let the king
// run as well (or as badly) as it should.
//
// Squares are numbers from 0 (a1) to 63 (h8). A value is 1 + the half moves until the goal; 0 means: not won.
const STEPS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] }; STEPS.q = STEPS.k = [...STEPS.r, ...STEPS.b];
const at = (file, rank) => (file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : -1);
const name = (s) => 'abcdefgh'[s & 7] + ((s >> 3) + 1);

/** For every square, the lines a piece can go along on an empty board. */
const lines = (type) => Array.from({ length: 64 }, (_, s) => STEPS[type].map(([x, y]) => { const line = []; for (let i = 1, n = type === 'k' ? 1 : 7; i <= n; i++) { const to = at((s & 7) + x * i, (s >> 3) + y * i); if (to < 0) break; line.push(to); } return line; }).filter((l) => l.length));
const LINES = { q: lines('q'), r: lines('r'), b: lines('b') }, NEAR = lines('k').map((l) => l.flat());
const TOUCH = new Uint8Array(4096); NEAR.forEach((all, s) => all.forEach((t) => { TOUCH[s * 64 + t] = 1; }));
/** SEES[type][from * 64 + to]: 1 if they stand on one line. BETWEEN[from * 4096 + to * 64 + x]: 1 if x stands in the way. */
const SEES = {}, BETWEEN = new Uint8Array(64 ** 3);
for (const type of 'qrb') { SEES[type] = new Uint8Array(4096); LINES[type].forEach((all, s) => all.forEach((line) => line.forEach((t, i) => { SEES[type][s * 64 + t] = 1; for (let k = 0; k < i; k++) BETWEEN[s * 4096 + t * 64 + line[k]] = 1; }))); }
SEES.p = new Uint8Array(4096); for (let s = 0; s < 56; s++) for (const x of [-1, 1]) { const t = at((s & 7) + x, (s >> 3) + 1); if (t >= 0) SEES.p[s * 64 + t] = 1; }

const NONE = 64; // the place of a second piece that isn't there
// A board without pawns can be turned and mirrored in eight ways. Only positions with the black king in one corner
// triangle (10 squares) are kept, which makes the work for two bishops six times shorter.
const TURN = Array.from({ length: 8 }, (_, n) => Uint8Array.from({ length: 65 }, (_, s) => { if (s === NONE) return NONE; let x = s & 7, y = s >> 3; if (n & 1) x = 7 - x; if (n & 2) y = 7 - y; return n & 4 ? x * 8 + y : y * 8 + x; }));
const CORNER = [0, 1, 2, 3, 9, 10, 11, 18, 19, 27], SPOT = Int8Array.from({ length: 64 }, (_, s) => CORNER.indexOf(s)), WAY = Uint8Array.from({ length: 64 }, (_, s) => TURN.findIndex((t) => SPOT[t[s]] >= 0));
const side = (s) => (s === NONE ? 0 : (s & 7) - (s >> 3)); // which side of the long diagonal
class Ending {
  /** kind: 'q', 'r', 'p', 'rr' or 'bb'. With two rooks the white king keeps still (its square is `still`): the rooks do it alone. */
  constructor(kind, still = null) {
    this.types = [...kind]; this.still = still; this.two = kind.length === 2; this.turns = still === null && kind !== 'p'; const size = (still === null ? 64 : 1) * 64 * (this.two ? 64 : 1) * (this.turns ? 10 : 64);
    this.white = new Uint8Array(size); this.black = new Uint8Array(size); this.#solve();
  }

  #key(k, a, b, e) {
    if (!this.turns) return (((this.still === null ? k : 0) * 64 + a) * (this.two ? 64 : 1) + (this.two ? b : 0)) * 64 + e;
    const way = WAY[e]; let t = TURN[way]; if (this.two && (way & 1) !== (way >> 1 & 1)) [a, b] = [b, a]; // mirrored once: light and dark squares have changed places
    if (!side(t[e]) && (side(t[k]) || side(t[a]) || side(t[b])) > 0) t = TURN[way ^ 4]; // a king on the diagonal can be seen from two sides
    return ((t[k] * 64 + t[a]) * (this.two ? 64 : 1) + (this.two ? t[b] : 0)) * 10 + SPOT[t[e]];
  }

  /** Does piece `type` on `from` look at `to`, with x and y possibly in the way? */
  #hits(type, from, to, x, y) { return SEES[type][from * 64 + to] && (type === 'p' || !(BETWEEN[from * 4096 + to * 64 + x] || (y < NONE && BETWEEN[from * 4096 + to * 64 + y]))); }

  /** Is square s attacked, when the black king has left its place? A piece that stands on s doesn't count: it is being taken. */
  #attacked(s, k, a, b) { return TOUCH[k * 64 + s] || (a !== s && this.#hits(this.types[0], a, s, k, b)) || (b < NONE && b !== s && this.#hits(this.types[1], b, s, k, a)); }

  #legal(k, a, b, e) { return k !== a && k !== e && a !== e && k !== b && a !== b && b !== e && !TOUCH[k * 64 + e]; }

  /** The black king's moves with their values; taking a piece saves it, and has the value 0. */
  moves(k, a, b, e) { const out = []; for (const to of NEAR[e]) if (to !== k && !this.#attacked(to, k, a, b)) out.push({ to, value: to === a || to === b ? 0 : this.white[this.#key(k, a, b, to)] }); return out; }

  /** 1 + the half moves until the king is lost, once all its moves are known to lose; 0 if one doesn't, or there is none. */
  #lost(k, a, b, e) {
    let any = false; for (const to of NEAR[e]) { if (to === k || this.#attacked(to, k, a, b)) continue; if (to === a || to === b || !this.white[this.#key(k, a, b, to)]) return false; any = true; } return any;
  }

  /** The pawn can become a queen now that is neither taken nor leaves the king without a move. */
  #crowns(k, a, e) {
    if (a >> 3 !== 6 || a + 8 === k || a + 8 === e) return false; const q = a + 8; if (TOUCH[q * 64 + e] && !TOUCH[q * 64 + k]) return false;
    const seen = (s) => TOUCH[k * 64 + s] || (s !== q && this.#hits('q', q, s, k, NONE)); return seen(e) || NEAR[e].some((s) => s !== k && !seen(s));
  }

  #solve() {
    const { types, two, white, black, still } = this, kings = still === null ? Array.from({ length: 64 }, (_, i) => i) : [still], pawn = types[0] === 'p'; let lost = [], won = [];
    const light = (s) => ((s & 7) + (s >> 3)) % 2; // of two bishops the first stands on light squares, the second on dark ones
    const firsts = [...Array(64).keys()].filter((s) => (pawn ? s > 7 && s < 56 : types[0] !== 'b' || light(s))), seconds = two ? [...Array(64).keys()].filter((s) => types[0] !== 'b' || !light(s)) : [NONE];
    for (const k of kings) for (const a of firsts) for (const b of seconds) for (const e of this.turns ? CORNER : NEAR.keys()) {
      if (!this.#legal(k, a, b, e)) continue; const i = this.#key(k, a, b, e); if (black[i]) continue; // a twin across the diagonal
      if (pawn) { if (!this.#attacked(e, k, a, b) && this.#crowns(k, a, e)) { white[i] = 2; won.push(k, a, b, e); } } else if (this.#attacked(e, k, a, b) && !NEAR[e].some((s) => s !== k && !this.#attacked(s, k, a, b))) { black[i] = 1; lost.push(k, a, b, e); }
    }
    for (let value = 2; lost.length || won.length; value += 2) {
      // white to move: every position from which one move leads to a lost one
      const reach = (k, a, b, e) => { const i = this.#key(k, a, b, e); if (white[i] || !this.#legal(k, a, b, e) || this.#attacked(e, k, a, b)) return; white[i] = value; won.push(k, a, b, e); };
      for (let i = 0; i < lost.length; i += 4) {
        const k = lost[i], a = lost[i + 1], b = lost[i + 2], e = lost[i + 3]; if (still === null) for (const s of NEAR[k]) reach(s, a, b, e);
        if (pawn) { if (a > 15) { const s = a - 8; reach(k, s, b, e); if (a >> 3 === 3 && s !== k && s !== e) reach(k, s - 8, b, e); } continue; }
        for (const line of LINES[types[0]][a]) for (const s of line) { if (s === k || s === b || s === e) break; reach(k, s, b, e); }
        if (two) for (const line of LINES[types[1]][b]) for (const s of line) { if (s === k || s === a || s === e) break; reach(k, a, s, e); }
      }
      lost = []; // black to move: every position in which all moves lead to a won one
      for (let i = 0; i < won.length; i += 4) { const k = won[i], a = won[i + 1], b = won[i + 2]; for (const e of NEAR[won[i + 3]]) { const j = this.#key(k, a, b, e); if (black[j] || !this.#legal(k, a, b, e) || !this.#lost(k, a, b, e)) continue; black[j] = value + 1; lost.push(k, a, b, e); } }
      won = [];
    }
  }

  /** White's best moves as [{ from, to, value }]: all that are equally quick. */
  best(k, a, b, e) {
    const all = [], add = (from, to, i) => { const value = this.black[i]; if (value) all.push({ from, to, value }); }; if (this.types[0] === 'p' && this.#crowns(k, a, e)) return [{ from: a, to: a + 8, value: 1 }];
    if (this.still === null) for (const s of NEAR[k]) if (this.#legal(s, a, b, e)) add(k, s, this.#key(s, a, b, e));
    if (this.types[0] === 'p') { const s = a + 8; if (s < 56 && s !== k && s !== e) { add(a, s, this.#key(k, s, b, e)); if (a >> 3 === 1 && s + 8 !== k && s + 8 !== e) add(a, s + 8, this.#key(k, s + 8, b, e)); } } else {
      for (const line of LINES[this.types[0]][a]) for (const s of line) { if (s === k || s === b || s === e) break; add(a, s, this.#key(k, s, b, e)); }
      if (this.two) for (const line of LINES[this.types[1]][b]) for (const s of line) { if (s === k || s === a || s === e) break; add(b, s, this.#key(k, a, s, e)); }
    }
    const least = Math.min(...all.map((m) => m.value)); return all.filter((m) => m.value === least);
  }
}

const solved = new Map();
/** Reads a position; null unless it is one of the endings above. */
function open(fen) {
  const [rows, turn] = fen.split(' '), men = []; rows.split('/').forEach((row, y) => { let x = 0; for (const c of row) if (/\d/.test(c)) x += +c; else men.push([c, at(x++, 7 - y)]); });
  const mine = men.filter(([c]) => /[QRBNP]/.test(c)), k = men.find(([c]) => c === 'K')?.[1], e = men.find(([c]) => c === 'k')?.[1]; if (men.length !== mine.length + 2) return null;
  const kind = mine.map(([c]) => c.toLowerCase()).join(''); if (!['q', 'r', 'p', 'rr', 'bb'].includes(kind)) return null; if (kind === 'bb') { mine.sort(([, a], [, b]) => ((b & 7) + (b >> 3)) % 2 - ((a & 7) + (a >> 3)) % 2); if (((mine[1][1] & 7) + (mine[1][1] >> 3)) % 2 || !(((mine[0][1] & 7) + (mine[0][1] >> 3)) % 2)) return null; }
  const key = kind === 'rr' ? kind + k : kind; if (!solved.has(key)) solved.set(key, new Ending(kind, kind === 'rr' ? k : null)); return { table: solved.get(key), turn, k, a: mine[0][1], b: mine[1]?.[1] ?? NONE, e };
}

const moves = (value) => Math.ceil((value - 1) / 2);

/** How many moves White needs from here, whoever's turn it is; null if it can't be forced, undefined if this file doesn't know. */
export function movesLeft(fen) {
  const p = open(fen); if (!p) return undefined; const { table, turn, k, a, b, e } = p;
  if (turn === 'w') { const [m] = table.best(k, a, b, e); return m ? moves(m.value + 1) : null; } const all = table.moves(k, a, b, e); if (!all.length || all.some((m) => !m.value)) return null; return moves(Math.max(...all.map((m) => m.value)));
}

/** The quickest way to win, as { from, to }; null if there is none. */
export function coachMove(fen, rng = Math.random) { const p = open(fen); if (!p) return null; const all = p.table.best(p.k, p.a, p.b, p.e), m = all[Math.floor(rng() * all.length)]; return m ? { from: name(m.from), to: name(m.to) } : null; }

/** Where the lone king runs. It always takes what it can take; otherwise it finds the longest way with chance `wit`. */
export function runMove(fen, wit = 1, rng = Math.random) {
  const p = open(fen); if (!p) return null; const all = p.table.moves(p.k, p.a, p.b, p.e); if (!all.length) return null; const free = all.filter((m) => m.to === p.a || m.to === p.b), top = Math.max(...all.map((m) => m.value)), good = free.length ? free : all.some((m) => !m.value) ? all.filter((m) => !m.value) : all.filter((m) => m.value === top);
  const from = free.length || rng() < wit ? good : all, m = from[Math.floor(rng() * from.length)]; return { from: name(p.e), to: name(m.to) };
}
