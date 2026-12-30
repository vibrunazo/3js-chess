// Short puzzles, looked through completely: can White reach the goal in so many moves, whatever Black does?
import { Chess } from 'chess.js';

/** Has White's move m, just played on the board c, reached the goal ('mate', 'catch' the queen, or 'crown' a pawn that then
 *  stands safely)? Mate is always good enough. */
export function reached(goal, c, m) {
  if (c.isCheckmate()) return true; if (goal === 'catch') return m.captured === 'q';
  return goal === 'crown' && !!m.promotion && !c.isStalemate() && !c.moves({ verbose: true }).some((r) => r.captured);
}

const move = (c, m) => c.move({ from: m.from, to: m.to, promotion: 'q' });
const unique = (c) => c.moves({ verbose: true }).filter((m) => !m.promotion || m.promotion === 'q').sort((a, b) => /[+#]/.test(b.san) - /[+#]/.test(a.san) || !!b.captured - !!a.captured);

/** All of White's moves that reach the goal within `left` moves by force. first = stop at the first one. */
export function wins(fen, goal, left, first = false) {
  const c = new Chess(fen), can = (n) => unique(c).some((m) => works(m, n));
  const works = (m, n) => {
    const done = move(c, m); let good = reached(goal, c, done);
    if (!good && n > 1 && !c.isGameOver()) good = unique(c).every((r) => { move(c, r); const ok = can(n - 1); c.undo(); return ok; });
    c.undo(); return good;
  };
  const out = []; for (const m of unique(c)) if (works(m, left)) { out.push({ from: m.from, to: m.to }); if (first) break; } return out;
}

/** The fewest moves that are enough, up to `most`; 0 if none are. */
export function fewest(fen, goal, most) { for (let n = 1; n <= most; n++) if (wins(fen, goal, n, true).length) return n; return 0; }
