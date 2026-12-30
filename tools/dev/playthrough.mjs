// A whole visit, through the real buttons and squares: attack a village from the map, win with the engine's hints,
// open a chest, see the next island open, change the army, start the next game.
//   node tools/dev/play.mjs "speed=10" tools/dev/playthrough.mjs
// GIVE=humans:3,orcs:1 starts with those stars; LOSE=1 plays the weakest moves instead.
export default async function run({ page, shot, sleep, log }) {
  const give = process.env.GIVE, lose = !!process.env.LOSE, tag = process.env.TAG ?? 'p', press = async (what) => { const b = await page.locator(what).last().boundingBox({ timeout: 5000 }); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }, click = (b) => press(`[data-b="${b}"]`); // by place, like a finger: the buttons bounce
  if (give) { await page.evaluate((g) => { const s = Object.fromEntries(g.split(',').map((x) => x.split(':')).map(([k, v]) => [k, +v])); localStorage.setItem('3js-chess', JSON.stringify({ version: 2, elo: 300, games: 5, stars: s, coins: 90 })); }, give); await page.reload(); await page.waitForFunction(() => window.app?.screen); }
  await sleep(1); await shot(`${tag}_map`); await click('swords'); await page.waitForFunction(() => app.screen?.chess && app.screen.mine, null, { timeout: 15000 });
  const state = () => page.evaluate(() => ({ over: app.screen.over, mine: app.screen.mine, fen: app.screen.chess.fen(), n: app.screen.chess.history().length }));
  // who stands where on the screen must be what the rules say
  const wrong = () => page.evaluate(() => { const { chess, board } = app.screen, names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }, bad = []; let n = 0; for (const row of chess.board()) for (const p of row) if (p) { n++; const a = board.actors.get(p.square); if (!a || a.piece !== names[p.type] || a.side !== p.color || a.square !== p.square || !a.group.visible || Math.abs(a.at.x - ('abcdefgh'.indexOf(p.square[0]) - 3.5)) + Math.abs(a.at.z - (4.5 - +p.square[1])) > 0.02 || Math.abs(a.at.y - 0.2) > 0.02) bad.push(p.square); } if (n !== board.actors.size) bad.push(`${board.actors.size} actors for ${n} pieces`); if (32 - n !== board.benched.w.length + board.benched.b.length) bad.push('bench'); return bad.join(' '); });
  const spot = (sq) => page.evaluate((sq) => { const m = app.screen, v = m.camera.position.clone().set('abcdefgh'.indexOf(sq[0]) - 3.5, 0.2, 4.5 - +sq[1]).project(m.camera); return [(v.x + 1) / 2 * app.width, (1 - v.y) / 2 * app.height]; }, sq);
  const tap = async (sq) => { const [x, y] = await spot(sq); await page.mouse.click(x, y); };
  let stuck = 0, last = -1, taps = 0;
  for (let i = 0; i < 1500; i++) {
    const s = await state(); if (s.over) break; if (!s.mine) { await sleep(0.05); if (++stuck > 260) { log('STUCK', s.fen); await shot(`${tag}_stuck`); process.exitCode = 1; throw new Error('nothing moves any more'); } continue; }
    stuck = 0; const bad = await wrong(); if (bad) throw new Error(`board and rules differ at ${bad}: ${s.fen}`); if (s.n === last) { if (++taps > 4) throw new Error(`a move is refused: ${s.fen}`); } else taps = 0; last = s.n;
    const move = await page.evaluate(async ([fen, lose]) => { if (!lose) return (await import('/src/engine/client.js')).askHint(fen); const { scoreMoves } = await import('/src/engine/brain.js'); return scoreMoves(fen, 1).moves.sort((a, b) => a.score - b.score)[0]; }, [s.fen, lose]);
    { const [x, y] = await page.evaluate((sq) => { const m = app.screen, v = m.board.actors.get(sq).point(0.75).project(m.camera); return [(v.x + 1) / 2 * app.width, (1 - v.y) / 2 * app.height]; }, move.from); await page.mouse.click(x, y); await sleep(0.32); } if (i === 6) await shot(`${tag}_choice`); await tap(move.to); if (s.n === 12) { await sleep(0.25); await shot(`${tag}_middle`); }
  }
  const end = await state(); log('over after', end.n, 'half moves', end.fen); await sleep(0.4); await shot(`${tag}_end`); await page.locator('.row.go.show').waitFor({ timeout: 15000 }); await shot(`${tag}_result`);
  log(JSON.stringify(await page.evaluate(() => { const { elo, games, wins, losses, stars, coins, gear, match } = chessProgress(); return { elo, games, wins, losses, stars, coins, gear, match }; })));
  if (lose) { await click('home'); await page.waitForFunction(() => app.screen?.stops?.length); return; }
  if (await page.locator('.result .chest.ready').count()) { await press('.result .chest'); await sleep(0.35); await shot(`${tag}_prize`); await sleep(0.4); }
  const next = await page.locator('.result [data-b="next"]').count(); if (next) await click('next'); await sleep(0.3); await page.waitForFunction(() => app.screen?.stops?.length || app.screen?.chess, null, { timeout: 15000 }); await sleep(0.25); await shot(`${tag}_open`); await sleep(1.6); await shot(`${tag}_open2`);
  if (await page.locator('[data-b="army"]').count()) { await click('army'); await sleep(0.7); await shot(`${tag}_armies`); await press('.army:not(.closed)'); await sleep(0.7); await click('chest'); await sleep(0.8); await shot(`${tag}_gear`); await press('.sheet [data-b="check"]'); await sleep(0.2); await shot(`${tag}_dressed`); await click('swords'); await page.waitForFunction(() => app.screen?.chess && app.screen.mine, null, { timeout: 15000 }); await sleep(0.3); await shot(`${tag}_second`); log('second game:', JSON.stringify(await page.evaluate(() => app.screen.armies))); }
}
