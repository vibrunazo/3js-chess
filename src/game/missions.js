// The side missions: small lessons on the training arena, each with three rounds that get harder. They teach how to end
// a game and how to win a queen. The army is always at the bottom of the board; every round starts from one of a few
// positions, sometimes mirrored, so that it has to be understood and not remembered.
import { Chess } from 'chess.js';

// team     who fights, as pictured on the mission's card
// goal     'mate': catch the king. 'crown': bring the pawn to the far side. 'catch': win the queen
// rounds   from: positions (White moves first)
//          wit:  how often a lone king finds the best way to run (endings, see engine/endings.js)
//          left: how many moves there are (puzzles, see engine/tactics.js); without it there is no limit
//          cage: light up the squares where the king can still run
// Adding a mission: an entry here. `npm test` checks that every round can be won.
export const MISSIONS = [
  { id: 'ladder', team: ['rook', 'rook'], goal: 'mate', rounds: [
    { wit: 0, cage: true, from: ['4k3/R7/1R6/8/8/8/8/6K1', '3k4/7R/6R1/8/8/8/8/1K6', '7k/R7/8/8/8/8/1R6/4K3'] },
    { wit: 0.5, cage: true, from: ['8/8/3k4/R7/1R6/8/8/6K1', '8/4k3/7R/6R1/8/8/8/2K5', '8/8/8/4k3/R7/7R/8/3K4'] },
    { wit: 1, from: ['8/8/8/3k4/8/8/8/R3K2R', '8/8/8/4k3/8/8/8/R3K2R', '8/8/4k3/8/8/8/8/R3K2R'] }] },
  { id: 'strike', team: ['queen', 'rook'], goal: 'mate', rounds: [
    { left: 1, from: ['6k1/5ppp/8/8/8/8/5PPP/4R1K1', '1k6/ppp5/8/8/8/8/5PPP/3R2K1', '7k/6pp/8/8/2B5/8/5PPP/1Q4K1'] },
    { left: 1, from: ['6k1/5p1p/5P1Q/8/8/8/6PP/6K1', 'r5k1/5p1p/5PpQ/8/8/8/6PP/6K1', 'k7/pp6/8/1N6/8/8/5PPP/2R3K1', '6rk/6pp/8/6N1/8/8/5PPP/6K1'] },
    { left: 2, from: ['r2r2k1/5ppp/8/8/8/3R4/3Q1PPP/6K1', 'q1r3k1/5ppp/8/8/8/8/2Q2PPP/2R3K1', '5r1k/6pp/7N/8/2Q5/8/5PPP/6K1'] }] },
  { id: 'queen', team: ['queen', 'king'], goal: 'mate', rounds: [
    { wit: 0, cage: true, from: ['4k3/8/4K3/8/8/8/8/Q7', '7k/8/6K1/8/8/8/8/1Q6', 'k7/8/1K6/8/8/8/8/3Q4'] },
    { wit: 0.5, cage: true, from: ['4k3/8/8/4K3/8/8/8/1Q6', '7k/8/8/5K2/8/8/Q7/8', '8/3k4/8/4K3/8/8/8/Q7'] },
    { wit: 1, from: ['8/8/8/4k3/8/8/8/3QK3', '8/8/8/3k4/8/8/8/Q3K3', '8/8/3k4/8/8/8/8/4KQ2'] }] },
  { id: 'runner', team: ['pawn', 'king'], goal: 'crown', rounds: [
    { wit: 0, from: ['8/3P1k2/3K4/8/8/8/8/8', '8/1k6/3KP3/8/8/8/8/8', '6k1/8/3KP3/8/8/8/8/8'] },
    { wit: 0.6, from: ['4k3/8/4K3/4P3/8/8/8/8', '2k5/8/3K4/3P4/8/8/8/8', '4k3/8/3K4/8/4P3/8/8/8'] },
    { wit: 1, from: ['8/8/4k3/8/4K3/8/4P3/8', '8/4k3/8/8/4K3/8/4P3/8', '8/8/3k4/8/8/3K4/3P4/8'] }] },
  { id: 'rook', team: ['rook', 'king'], goal: 'mate', rounds: [
    { wit: 0, cage: true, from: ['4k3/8/4K3/8/8/8/8/R7', '7k/8/6K1/8/8/8/8/1R6', 'k7/8/1K6/8/8/8/8/6R1', '4k3/8/3K4/8/8/8/8/R7'] },
    { wit: 0.5, cage: true, from: ['5k2/R7/8/5K2/8/8/8/8', '2k5/7R/8/3K4/8/8/8/8', '4k3/7R/8/4K3/8/8/8/8'] },
    { wit: 1, cage: true, from: ['8/8/8/4k3/8/8/8/R3K3', '8/8/8/3k4/8/8/8/4K2R', '8/8/3k4/8/8/8/8/4K2R'] }] },
  { id: 'fork', team: ['knight'], goal: 'catch', rounds: [
    { left: 2, from: ['q3k3/8/8/3N4/8/7P/5PP1/6K1', '6k1/5ppp/8/3q1N2/8/7P/5PP1/6K1'] },
    { left: 2, from: ['r5k1/5ppp/8/3q1N2/8/7P/5PP1/6K1', '2k3q1/ppp5/6N1/b7/8/7P/5PP1/6K1', 'r3k2r/pp3ppp/8/1N1q4/8/7P/5PP1/6K1'] },
    { left: 2, from: ['2kr2q1/ppp5/8/3N4/8/7P/5PP1/6K1', '6k1/5ppp/6q1/3b1N2/8/7P/5PP1/6K1', '2k5/ppp5/2N1n3/3q4/8/7P/5PP1/6K1'] }] },
  { id: 'pierce', team: ['bishop', 'rook'], goal: 'catch', rounds: [
    { left: 2, from: ['4q3/8/8/4k3/8/7P/5PP1/R5K1', '6q1/8/8/3k4/8/8/2B2PPP/6K1'] },
    { left: 2, from: ['4k3/3q1ppp/8/8/P7/8/4BPPP/6K1', '4k3/pp3ppp/2q5/8/P7/8/4BPPP/6K1', 'r3k3/pp2qppp/8/8/8/5N2/5PPP/R5K1'] },
    { left: 2, from: ['1rkq4/ppp5/8/7B/8/7P/5PP1/6K1', '6kr/5ppp/1q6/8/8/7P/5PP1/2R3K1', '6k1/5ppp/8/1b3q2/8/7P/5PP1/R5K1'] }] },
  { id: 'bishops', team: ['bishop', 'bishop', 'king'], goal: 'mate', rounds: [
    { wit: 0, cage: true, from: ['7k/8/6K1/8/2B5/8/8/2B5', '7k/8/6K1/6B1/2B5/8/8/8', '7k/8/6K1/8/8/B7/B7/8'] },
    { wit: 0.5, cage: true, from: ['6k1/8/5K2/5BB1/8/8/8/8', '5k2/8/5K2/3BB3/8/8/8/8'] },
    { wit: 1, cage: true, from: ['8/8/8/4k3/8/8/8/2B1KB2', '8/8/4k3/8/8/8/8/2B1KB2'] }] },
];
/** The colour of the belt after so many finished missions, from the first day to the last mission. */
export const BELTS = ['#f6f1e4', '#ffd84a', '#ff8a2a', '#3fbf5a', '#2f7fe8', '#8a4fd8', '#8a5230', '#e8262f', '#2a2434'];
export const mission = (id) => MISSIONS.find((m) => m.id === id);

/** The same position seen in a mirror: a becomes h. (Nobody can castle in a mission.) */
export const mirrored = (rows) => rows.split('/').map((row) => [...row].reverse().join('')).join('/');

/** The start of a round, never the same one twice in a row if it can be helped. */
export function startOf(id, round, not = null, rng = Math.random) {
  const { from } = mission(id).rounds[round - 1], all = from.flatMap((f) => [f, mirrored(f)]).map((f) => `${f} w - - 0 1`), fresh = all.filter((f) => f !== not);
  return fresh[Math.floor(rng() * fresh.length)];
}

const FILES = 'abcdefgh';
/** Where the black king can still run: near = with its next move, far = later, as long as White stands still.
 *  Both empty is what every ending is about. */
export function cage(fen) {
  const c = new Chess(fen, { skipValidation: true }), king = c.findPiece({ type: 'k', color: 'b' })[0]; c.remove(king); // it can't hide in its own shadow
  const around = (s) => [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => (FILES[FILES.indexOf(s[0]) + x] ?? '') + (+s[1] + y))).filter((t) => t !== s && /^[a-h][1-8]$/.test(t) && !c.isAttacked(t, 'w') && c.get(t)?.color !== 'b');
  const near = around(king), seen = new Set([king, ...near]), far = []; for (const queue = [...near]; queue.length;) for (const t of around(queue.pop())) if (!seen.has(t)) { seen.add(t); far.push(t); queue.push(t); } return { near, far };
}
