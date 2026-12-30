import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { scoreMoves, chooseMove, hintMove } from '../src/engine/brain.js';

const same = (fen) => {
  const mine = [...new Set(scoreMoves(fen, 0).moves.map((m) => m.from + m.to))].sort();
  const theirs = [...new Set(new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to))].sort();
  assert.deepEqual(mine, theirs, fen);
};

test('p4wn and the referee agree on every legal move in random games', () => {
  for (let n = 0; n < 60; n++) {
    const g = new Chess();
    for (let i = 0; i < 120 && !g.isGameOver(); i++) {
      same(g.fen());
      const all = g.moves();
      g.move(all[Math.floor(Math.random() * all.length)]);
    }
  }
});

test('castling, en passant and promotion positions', () => {
  same('r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 4 8');
  same('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  same('8/P6k/8/8/8/8/7K/8 w - - 0 1');
});

test('every strength always returns a legal move', () => {
  for (const elo of [100, 400, 850, 1300]) {
    const g = new Chess();
    for (let i = 0; i < 40 && !g.isGameOver(); i++) {
      const m = chooseMove(g.fen(), elo);
      g.move({ from: m.from, to: m.to, promotion: 'q' }); // throws if illegal
    }
  }
});

test('the hint finds a mate in one and a free queen', () => {
  const m = hintMove('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
  assert.equal(m.from + m.to, 'a1a8');
  const q = hintMove('rnb1kbnr/pppp1ppp/8/4p1q1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3');
  assert.equal(q.from + q.to, 'c1g5');
});
