// The side missions: that every round can be won from every start, whatever the other side does, and that what the
// game shows and says on the way is true.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { coachMove, movesLeft, runMove } from '../src/engine/endings.js';
import { fewest, reached, wins } from '../src/engine/tactics.js';
import { cage, MISSIONS, mirrored, startOf } from '../src/game/missions.js';

const starts = (r) => r.from.flatMap((f) => [f, mirrored(f)]).map((f) => `${f} w - - 0 1`);
const each = (visit) => { for (const m of MISSIONS) m.rounds.forEach((r, i) => { for (const fen of starts(r)) visit(m, r, i + 1, fen); }); };

test('every start is a legal position in which nobody has won yet', () => {
  for (const m of MISSIONS) assert.equal(m.rounds.length, 3, m.id);
  each((m, r, n, fen) => { const c = new Chess(fen), king = c.findPiece({ type: 'k', color: 'b' })[0]; assert.ok(!c.isAttacked(king, 'w'), `${m.id} ${n}: ${fen}`); assert.ok(!c.isCheck() && !c.isGameOver(), fen); if (m.goal === 'catch') assert.equal(c.findPiece({ type: 'q', color: 'b' }).length, 1, fen); });
});

test('the coach wins every ending in as many moves as promised, against the best defence', () => {
  each((m, r, n, fen) => {
    if (r.left) return; const c = new Chess(fen); let left = movesLeft(fen); assert.ok(left > 0, `${m.id} ${n} can be won: ${fen}`);
    for (;;) {
      const done = c.move({ ...coachMove(c.fen()), promotion: 'q' }); left--; if (reached(m.goal, c, done)) break;
      assert.ok(left > 0 && !c.isStalemate() && !c.isInsufficientMaterial(), `${m.id} ${n}: ${c.fen()}`); c.move(runMove(c.fen(), 1)); assert.equal(movesLeft(c.fen()), left, c.fen());
    }
    assert.equal(left, 0, `${m.id} ${n}: ${fen}`);
  });
});

test('the rounds of an ending get longer', () => {
  for (const m of MISSIONS) if (!m.rounds[0].left) { const long = m.rounds.map((r) => starts(r).map(movesLeft)); assert.ok(Math.max(...long[0]) <= 3, `${m.id}: ${long[0]}`); for (const i of [0, 1]) assert.ok(Math.max(...long[i]) < Math.max(...long[i + 1]) && Math.min(...long[i]) <= Math.min(...long[i + 1]), `${m.id}: ${long.map((l) => l.join(' ')).join(' | ')}`); }
});

test('every puzzle can be solved in exactly the moves it gives', () => {
  each((m, r, n, fen) => { if (r.left) assert.equal(fewest(fen, m.goal, r.left), r.left, `${m.id} ${n}: ${fen}`); });
});

test('a puzzle about winning the queen has one way in, and it is the piece on the card that finds it', () => {
  const names = { n: 'knight', b: 'bishop', r: 'rook' };
  each((m, r, n, fen) => { if (m.goal !== 'catch') return; const all = wins(fen, m.goal, r.left); assert.equal(all.length, 1, `${m.id} ${n}: ${fen}`); assert.ok(m.team.includes(names[new Chess(fen).get(all[0].from).type]), fen); });
});

test('the endings agree with the rules of chess on what a king can do, and with the books on how long it takes', () => {
  const place = (men) => { const rows = Array.from({ length: 8 }, () => Array(8).fill('')); for (const [c, s] of men) rows[7 - (s >> 3)][s & 7] = c; return rows.map((row) => row.map((c) => c || '1').join('').replace(/1+/g, (x) => x.length)).join('/'); };
  const most = { q: 10, r: 16, rr: 8, bb: 19 }, king = 'K';
  for (const [kind, limit] of Object.entries(most)) for (let i = 0; i < 150; i++) {
    const all = [...Array(64).keys()].sort(() => Math.random() - 0.5), men = [...kind.toUpperCase()].map((c, k) => [c, all[k]]), rows = place([...men, [king, kind === 'rr' ? 6 : all[3]], ['k', all[4]]]); if ((kind === 'rr' && all.slice(0, 5).includes(6)) || !rows.includes('K') || !rows.includes('k')) continue;
    let c; try { c = new Chess(`${rows} b - - 0 1`); } catch { continue; } if (c.isAttacked(c.findPiece({ type: 'k', color: 'w' })[0], 'b')) continue;
    const legal = c.moves({ verbose: true }).map((m) => m.to).sort(), run = runMove(c.fen(), 0); if (run) assert.ok(legal.includes(run.to), c.fen()); else if (movesLeft(c.fen()) !== undefined) assert.equal(legal.length, 0, c.fen());
    const left = movesLeft(c.fen()); if (left) assert.ok(left <= limit, `${c.fen()}: ${left}`);
  }
});

test('a pawn only counts as crowned when it stands safely', () => {
  const after = (fen, from, to) => { const c = new Chess(fen), m = c.move({ from, to, promotion: 'q' }); return reached('crown', c, m); };
  assert.ok(after('8/3P1k2/3K4/8/8/8/8/8 w - - 0 1', 'd7', 'd8')); assert.ok(!after('8/3P1k2/8/8/8/3K4/8/8 w - - 0 1', 'd3', 'd4')); assert.ok(!after('8/3Pk3/8/8/8/3K4/8/8 w - - 0 1', 'd7', 'd8'), 'the king takes it'); assert.ok(!after('8/5P1k/8/6K1/8/8/8/8 w - - 0 1', 'g5', 'f6'));
});

test('a mission starts from its own positions, and not twice in a row from the same one', () => {
  for (const m of MISSIONS) for (const n of [1, 2, 3]) { let last = null; for (let i = 0; i < 12; i++) { const fen = startOf(m.id, n, last); assert.notEqual(fen, last); assert.ok(starts(m.rounds[n - 1]).includes(fen)); last = fen; } }
});

test('the squares that light up are the ones the king can go to', () => {
  each((m, r, n, fen) => { const { near, far } = cage(fen), c = new Chess(fen.replace(' w ', ' b ')); assert.deepEqual([...near].sort(), c.moves({ verbose: true }).filter((x) => x.piece === 'k').map((x) => x.to).sort(), fen); assert.ok(far.every((s) => !near.includes(s) && !c.isAttacked(s, 'w'))); });
  const ladder = cage('4k3/R7/8/8/8/8/8/1R4K1 b - - 0 1'); assert.deepEqual([ladder.near.sort(), ladder.far.sort()], [['d8', 'f8'], ['c8', 'g8', 'h8']]);
});
