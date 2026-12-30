import { chooseMove, hintMove } from './brain.js';

self.onmessage = ({ data }) => {
  const move = data.kind === 'hint' ? hintMove(data.fen) : chooseMove(data.fen, data.elo);
  self.postMessage({ id: data.id, move: move && { from: move.from, to: move.to } });
};
