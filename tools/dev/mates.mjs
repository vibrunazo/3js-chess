// Checkmate by every kind of piece, in a real match: lays out a position with mate in one, taps the move, and draws the end
// of the game as a strip. Stepped by hand, so the pictures are the same on every machine.
//   node tools/dev/play.mjs "village=orcs" tools/dev/mates.mjs 480 300
// ONLY=pawn,rook,castling...  EVERY=0.3  COLS=8  NAME=<file>  KEEP=0 without pictures  MISSION=ladder|strike|queen|rook...: the
// last move of a round of that mission instead ("mission=rook" as the query)
const CASES = {
  pawn: ['7k/8/6PK/8/2B5/8/8/8', 'g6g7', 'pawn'], knight: ['6rk/6pp/8/4N3/8/8/8/4K3', 'e5f7', 'knight'], bishop: ['7k/7p/7K/8/2B5/8/8/2B5', 'c1b2', 'bishop'], rook: ['4k3/R7/4K3/8/8/8/8/8', 'a7a8', 'rook'], queen: ['4k3/8/4K3/8/8/8/Q7/8', 'a2a8', 'queen'], king: ['7k/8/7K/8/2B5/8/8/7R', 'h6g6', 'king'],
  castling: ['5k2/8/8/8/8/8/4Q1R1/4K2R', 'e1g1', 'rook'], taking: ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR', 'h5f7', 'queen'], crowning: ['4k3/P7/4K3/8/8/8/8/8', 'a7a8', 'queen'], losing: ['7k/7P/6PP/8/8/2P5/p5PP/7K', 'c3c4', 'queen', 'b'],
};
export default async function run({ page, log }) {
  const { ONLY, EVERY = 0.3, COLS = 8, NAME = 'mates', KEEP, MISSION } = process.env, ready = () => page.waitForFunction(() => app.screen?.chess && !app.changing && app.screen.mine, null, { timeout: 50000 }); await ready(); await page.evaluate(() => { window.rows = []; });
  for (const name of ONLY?.split(',') ?? (MISSION ? [MISSION] : Object.keys(CASES))) {
    const [rows, move, piece, side = 'w'] = CASES[name] ?? [];
    if (rows) await page.evaluate(async (fen) => { const m = app.screen; m.busy = true; m.chess.load(fen); await m.board.setup(m.chess, m.armies); m.busy = false; }, `${rows} w ${name === 'castling' ? 'K' : '-'} - 0 1`);
    const r = await page.evaluate(async ([name, move, piece, side, every, width, height]) => {
      const m = app.screen, turn = new MessageChannel(), waiting = [], shots = [], bad = []; turn.port1.onmessage = () => waiting.shift()(); let t = 0; app.paused = true; app.clock.base = app.clock.hurry = 1;
      const breathe = () => new Promise((r) => { waiting.push(r); turn.port2.postMessage(0); }), picture = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; const g = c.getContext('2d'); g.drawImage(app.renderer.domElement, 0, 0, width, height); g.font = '11px sans-serif'; g.fillStyle = '#fff'; g.fillText(t.toFixed(1), 4, 12); shots.push(c); };
      const step = async (draw = false) => { app.step(1 / 30, draw); if (draw) picture(); else { m.overlay.white *= Math.exp(-7 / 30); m.overlay.negative -= 1 / 30; } for (let i = 0; i < 6; i++) await breathe(); }, until = async (what) => { for (let i = 0; i < 3000 && !what(); i++) { await step(); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 10)); } }; // the engine needs real time to think
      for (let i = 0; i < 40; i++) await step(); let n = 0; do { m.move(move ? { from: move.slice(0, 2), to: move.slice(2) } : await m.drill.coach(m.chess)); await until(() => m.over || m.mine); } while (!move && !m.over && ++n < 40);
      const king = m.board.king(side === 'w' ? 'b' : 'w'), { passed, result } = app.ui; if (!m.chess.isCheckmate()) bad.push(`no mate: ${m.chess.fen()}`); let done = false, next = 0; app.ui.passed = app.ui.result = () => { done = true; };
      while (!done && t < 25) { const draw = every > 0 && t >= next; await step(draw); if (draw) next = t + every; t += 1 / 30; if (Math.round(t * 30) % 15 === 0) await new Promise((r) => setTimeout(r, 5)); }
      const hero = m.board.all.find((x) => x.wears === 'crown'); if (!done) bad.push('never ends'); if (!hero) bad.push('nobody has the crown'); else if ((piece && hero.piece !== piece) || hero.side !== side || !hero.group.visible) bad.push(`${hero.side} ${hero.piece} took the king`); if (Math.abs(king.at.x) < 4.7) bad.push('the king is not on the bench'); if (m.board.side(king.side).length !== m.board.side(king.side).filter((x) => !x.group.visible).length) bad.push('somebody is still standing');
      Object.assign(app.ui, { passed, result }); app.paused = false; m.over = false; const { san } = m.chess.history({ verbose: true }).at(-1); if (every > 0) rows.push({ name: `${name} (${san})  ${t.toFixed(1)} s`, shots }); return { t, bad, san, hero: hero && `${hero.side} ${hero.village.id} ${hero.piece}` };
    }, [name, move, piece, side, KEEP === '0' ? 0 : +EVERY, page.viewportSize().width, page.viewportSize().height]);
    log(r.bad.length ? 'FAIL' : 'ok  ', name, r.san, r.hero, `${r.t.toFixed(1)} s`, r.bad.join('; ')); if (r.bad.length) process.exitCode = 1;
  }
  if (KEEP !== '0') { const url = await page.evaluate((cols) => { const w = rows[0].shots[0].width, h = rows[0].shots[0].height, lines = rows.map((r) => Math.ceil(r.shots.length / cols)), c = document.createElement('canvas'); c.width = w * cols; c.height = h * lines.reduce((a, b) => a + b) + 16 * rows.length; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); let y = 0; rows.forEach((r, k) => { g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText(r.name, 4, y + 12); y += 16; r.shots.forEach((s, i) => g.drawImage(s, i % cols * w, y + Math.floor(i / cols) * h)); y += h * lines[k]; }); return c.toDataURL('image/jpeg', 0.82); }, +COLS); (await import('node:fs')).writeFileSync(`.scratch/${NAME}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
}
