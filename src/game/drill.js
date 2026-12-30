// One round of a side mission: where it starts, who the enemy is, when it is won or lost, and what lights up on the board.
// The match (match.js) plays it; this file only knows the rules of the lesson.
import { askCoach, askReply, isLost } from '../engine/client.js';
import { reached } from '../engine/tactics.js';
import { isOpen, nextRound } from '../progress.js';
import { PIECES } from './assets.js';
import { cage, mission, startOf } from './missions.js';
import { VILLAGES } from './villages.js';

const last = new Map(); // the start of every round when it was played before
const PATIENCE = 3; // moves a pawn that can't get through any more may still try

export class Drill {
  /** fen: start from here again, instead of from another of the round's positions. */
  constructor(id, round = nextRound(id), fen = null) {
    const m = mission(id), rules = m.rounds[round - 1], key = id + round; Object.assign(this, { id, round, goal: m.goal, team: m.team, wit: rules.wit, most: rules.left ?? 0, lit: !!rules.cage }); this.known = last.has(key);
    this.fen = fen ?? startOf(id, round, last.get(key)); last.set(key, this.fen); this.foe = VILLAGES.filter((v) => isOpen(v.id)).at(-1).id; this.stray = 0; // the enemy is whoever comes next on the map
    if (!this.most) isLost(this.fen); // the engine works the ending out while the fighters arrive
  }

  /** The characters a side needs: [names of its pieces]. */
  cast(side) { const letters = [...this.fen.split(' ')[0]].filter((c) => /[a-z]/i.test(c) && (c === c.toUpperCase()) === (side === 'w')), all = new Set(letters.map((c) => PIECES[c.toLowerCase()])); if (this.goal === 'crown' && side === 'w') all.add('queen'); return [...all]; }

  /** How many moves are left; Infinity when nobody counts. */
  left(c) { return this.most ? this.most - Math.ceil(c.history().length / 2) : Infinity; }

  /** Has the last move ended the round? 'won', 'lost' or null. */
  judge(c) {
    const m = c.history({ verbose: true }).at(-1); if (!m) return null; if (m.color === 'w' && reached(this.goal, c, m)) return 'won';
    return c.isCheckmate() || c.isStalemate() || c.isInsufficientMaterial() || (m.color === 'w' && this.left(c) <= 0) || this.stray >= PATIENCE ? 'lost' : null;
  }

  async reply(c) { const move = await askReply(c.fen(), this.wit), next = c.fen(); if (this.goal === 'crown' && move) { c.move({ ...move, promotion: 'q' }); const after = c.fen(); c.undo(); this.stray = await isLost(after) ? this.stray + 1 : 0; } return next === c.fen() ? move : null; }

  /** A move that is certain to work. Asking for it also shows where the king can run. */
  coach(c) { this.lit ||= this.goal === 'mate' && !this.most; return askCoach(c.fen(), this.goal, this.left(c)); }

  /** Takes moves back until the goal is in reach again. A puzzle starts over. */
  async rewind(c) { do { c.undo(); if (c.turn() === 'b') c.undo(); } while (c.history().length && (this.most || await isLost(c.fen()))); this.stray = 0; }

  /** Whom or what it is about: the enemy king or queen, or the square where the pawn becomes a queen. */
  target(c) { if (this.goal !== 'crown') return c.findPiece({ type: this.goal === 'mate' ? 'k' : 'q', color: 'b' })[0]; const pawn = c.findPiece({ type: 'p', color: 'w' })[0]; return pawn && `${pawn[0]}8`; }

  /** Lights up the squares that matter. */
  light(c, board) {
    board.unmark('flee', 'later', 'aim', 'gate'); const at = this.target(c); if (at) board.mark(this.goal === 'crown' ? 'gate' : 'aim', at);
    if (this.lit) { const { near, far } = cage(c.fen()); for (const s of near) board.mark('flee', s); for (const s of far) board.mark('later', s); }
  }
}
