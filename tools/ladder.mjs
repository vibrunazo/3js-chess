// Headless self-play: checks that every strength beats the one below it, and that the
// weakest loses to a bot that plays at random but takes any free piece it sees.
//   node tools/ladder.mjs [games per pair]
import { Chess } from 'chess.js';
import { SKILLS, chooseMove } from '../src/engine/brain.js';

const GAMES = Number(process.argv[2] ?? 40);
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

const engine = (elo) => ({ name: String(elo), move: (g) => { const m = chooseMove(g.fen(), elo); return { from: m.from, to: m.to, promotion: 'q' }; } });
const randomBot = { name: 'random', move: (g) => { const m = g.moves({ verbose: true }); return m[Math.floor(Math.random() * m.length)]; } };
// takes the best capture that is not immediately losing material, else moves at random
const grabber = {
  name: 'random+grabs', move: (g) => {
    const all = g.moves({ verbose: true });
    const foe = g.turn() === 'w' ? 'b' : 'w';
    const caps = all.filter((m) => m.captured).map((m) => ({ m, gain: VALUE[m.captured] - (g.isAttacked(m.to, foe) ? VALUE[m.piece] : 0) }))
      .filter((c) => c.gain > 0).sort((a, b) => b.gain - a.gain);
    return caps.length ? caps[0].m : all[Math.floor(Math.random() * all.length)];
  },
};

function play(white, black) {
  const g = new Chess();
  let plies = 0;
  while (!g.isGameOver() && plies < 400) { g.move((g.turn() === 'w' ? white : black).move(g)); plies++; }
  if (g.isCheckmate()) return { s: g.turn() === 'w' ? 0 : 1, plies, end: 'mate' };
  // unfinished or drawn: call it by material, as the king gives up in the real game
  let mat = 0;
  for (const row of g.board()) for (const p of row) if (p) mat += (p.color === 'w' ? 1 : -1) * VALUE[p.type];
  return { s: 0.5, adj: mat > 4 ? 1 : mat < -4 ? 0 : 0.5, plies, end: g.isGameOver() ? 'draw' : 'long' };
}

function match(a, b) {
  let score = 0, adj = 0, plies = 0; const ends = {}; let worst = 0;
  for (let i = 0; i < GAMES; i++) {
    const t = performance.now();
    const r = i % 2 ? play(b, a) : play(a, b);
    worst = Math.max(worst, (performance.now() - t) / r.plies);
    const flip = (x) => (i % 2 ? 1 - x : x);
    score += flip(r.s); adj += flip(r.adj ?? r.s); plies += r.plies; ends[r.end] = (ends[r.end] ?? 0) + 1;
  }
  console.log(`${a.name.padStart(12)} v ${b.name.padEnd(12)} score ${(score / GAMES * 100).toFixed(0).padStart(3)}%  by material ${(adj / GAMES * 100).toFixed(0).padStart(3)}%  plies ${(plies / GAMES).toFixed(0)}  ${JSON.stringify(ends)}  ${worst.toFixed(0)} ms/move`);
  return adj / GAMES;
}

match(engine(SKILLS[0].elo), randomBot);
match(grabber, engine(SKILLS[0].elo));
match(grabber, engine(400));
let ok = true;
for (let i = 1; i < SKILLS.length; i++) ok = match(engine(SKILLS[i].elo), engine(SKILLS[i - 1].elo)) > 0.55 && ok;
console.log(ok ? 'ladder OK' : 'ladder BROKEN');
process.exitCode = ok ? 0 : 1;
