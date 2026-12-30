// Asks the engine, which runs beside the game so that thinking never stops the animations.
// Answers null when the engine fails or takes too long: a game must never hang on it.
const PATIENCE = 8000;
let worker = null, next = 0;
const waiting = new Map();

const answer = (id, move) => { waiting.get(id)?.(move); waiting.delete(id); };
function restart() { worker?.terminate(); worker = null; for (const id of [...waiting.keys()]) answer(id, null); }

function start() {
  const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }) => answer(data.id, data.move);
  w.onerror = (e) => { console.warn('the chess engine failed:', e.message); restart(); };
  return w;
}

function ask(message) {
  worker ??= start();
  return new Promise((done) => {
    const id = next++, timer = setTimeout(restart, PATIENCE);
    waiting.set(id, (move) => { clearTimeout(timer); done(move); }); worker.postMessage({ id, ...message });
  });
}

export const askMove = (fen, elo) => ask({ kind: 'move', fen, elo });
export const askHint = (fen) => ask({ kind: 'hint', fen });
/** For the side missions (see worker.js): a move that works, the other side's reply, and whether the goal is out of reach. */
export const askCoach = (fen, goal, left) => ask({ kind: 'coach', fen, goal, left });
export const askReply = (fen, wit = 1) => ask({ kind: 'reply', fen, wit });
export const isLost = async (fen) => !!(await ask({ kind: 'look', fen }))?.lost;
