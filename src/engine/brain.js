// The opponent's brain: p4wn does the looking ahead, this file makes it play like
// someone of a given strength. Even p4wn's shallowest search never leaves a piece
// hanging, which is far too strong for a beginner, so weaker opponents also play
// random moves, overlook captures and misjudge positions.
import {
  p4_fen2state, p4_parse, p4_prepare, p4_optimise_piece_list, p4_make_move, p4_unmake_move,
  p4_check_check, p4_stringify_point, P4_QUEEN, P4_WIN, P4_WIN_NOW, P4_MIN_SCORE,
} from '../vendor/p4wn.js';

// strength -> how it thinks. Values in between are interpolated (depth is stepped).
//   depth   plies p4wn looks ahead after the move
//   random  chance of a move picked with eyes closed
//   blind   chance of not noticing a capture, for each capture
//   noise   how badly it misjudges a position (a pawn is 20)
export const SKILLS = [
  { elo: 100, depth: 0, random: 0.85, blind: 0.80, noise: 60 },
  { elo: 250, depth: 0, random: 0.60, blind: 0.60, noise: 50 },
  { elo: 400, depth: 1, random: 0.45, blind: 0.45, noise: 42 },
  { elo: 550, depth: 1, random: 0.32, blind: 0.30, noise: 34 },
  { elo: 700, depth: 1, random: 0.20, blind: 0.18, noise: 26 },
  { elo: 850, depth: 1, random: 0.10, blind: 0.09, noise: 18 },
  { elo: 1000, depth: 2, random: 0.06, blind: 0.05, noise: 14 },
  { elo: 1150, depth: 2, random: 0.03, blind: 0.02, noise: 9 },
  { elo: 1300, depth: 2, random: 0.00, blind: 0.00, noise: 6 },
  { elo: 1450, depth: 3, random: 0.00, blind: 0.00, noise: 4 },
  { elo: 1600, depth: 4, random: 0.00, blind: 0.00, noise: 1.5 },
];

export function skillFor(elo) {
  const last = SKILLS.length - 1;
  if (elo <= SKILLS[0].elo) return { ...SKILLS[0] };
  if (elo >= SKILLS[last].elo) return { ...SKILLS[last] };
  const i = SKILLS.findIndex((s) => s.elo > elo) - 1;
  const a = SKILLS[i], b = SKILLS[i + 1], t = (elo - a.elo) / (b.elo - a.elo);
  const mix = (k) => a[k] + (b[k] - a[k]) * t;
  return { elo, depth: a.depth, random: mix('random'), blind: mix('blind'), noise: mix('noise') };
}

function gauss(rng) {
  return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

/** Every legal move of the side to move, scored by p4wn (higher is better for the mover). */
export function scoreMoves(fen, depth, window = Infinity) {
  const state = p4_fen2state(fen);
  p4_prepare(state);
  p4_optimise_piece_list(state);
  const colour = state.to_play;
  const inCheck = p4_check_check(state, colour);
  const out = [];
  let best = P4_MIN_SCORE;
  for (const [mscore, s, e] of p4_parse(state, colour, state.enpassant, 0)) {
    if (mscore > P4_WIN) continue; // would take a king: cannot happen in a legal position
    const captured = state.board[e] !== 0;
    const undo = p4_make_move(state, s, e, P4_QUEEN);
    const illegal = p4_check_check(state, colour);
    p4_unmake_move(state, undo);
    if (illegal) continue;
    let score = mscore;
    if (depth > 0) {
      // moves that are more than `window` worse than the best one only need a bound
      const alpha = Math.max(P4_MIN_SCORE, best - window);
      score = -state.treeclimber(state, depth - 1, 1 - colour, mscore, s, e, P4_MIN_SCORE, -alpha);
    }
    best = Math.max(best, score);
    out.push({ from: p4_stringify_point(s), to: p4_stringify_point(e), score, captured });
  }
  return { moves: out, inCheck };
}

/** The move an opponent of strength `elo` plays, as {from, to}; null if there is none. */
export function chooseMove(fen, elo, rng = Math.random) {
  const skill = skillFor(elo);
  const window = skill.noise * 4 + 1;
  const { moves } = scoreMoves(fen, skill.depth, window);
  if (!moves.length) return null;
  if (rng() < skill.random) return moves[Math.floor(rng() * moves.length)];
  let seen = moves.filter((m) => !m.captured || rng() >= skill.blind);
  if (!seen.length) seen = moves;
  let pick = null, top = -Infinity;
  for (const m of seen) {
    const value = m.score + gauss(rng) * skill.noise;
    if (value > top) { top = value; pick = m; }
  }
  return pick;
}

/** A sound move for the hint button. */
export function hintMove(fen) {
  const { moves } = scoreMoves(fen, 3, 1);
  return moves.reduce((a, b) => (a && a.score >= b.score ? a : b), null);
}

export { P4_WIN_NOW };
