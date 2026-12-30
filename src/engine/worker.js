import { chooseMove, hintMove } from './brain.js';
import { coachMove, movesLeft, runMove } from './endings.js';
import { wins } from './tactics.js';

const ANSWERS = {
  move: ({ fen, elo }) => chooseMove(fen, elo),
  hint: ({ fen }) => hintMove(fen),
  // side missions: a move that is certain to work, and the other side's reply (where the lone king runs, or the engine's best)
  coach: ({ fen, goal, left }) => coachMove(fen) ?? (left ? wins(fen, goal, left, true)[0] : null) ?? hintMove(fen),
  reply: ({ fen, wit }) => runMove(fen, wit) ?? chooseMove(fen, 1600),
  // can the goal still be reached? It also makes the engine work an ending out before it is needed
  look: ({ fen }) => ({ lost: movesLeft(fen) === null }),
};

self.onmessage = ({ data }) => {
  const move = ANSWERS[data.kind](data);
  self.postMessage({ id: data.id, move: move && { ...('lost' in move ? move : { from: move.from, to: move.to }) } });
};
