// Squares behind a piece: their marks show through it, and a tap or a drag still reaches them.
//   node tools/dev/play.mjs "speed=4" tools/dev/hidden.mjs 844 390     (a phone on its side; 390 760 is one held upright)
// ONLY=mission or ONLY=match tries one half.
export default async function run({ page, shot, sleep, log }) {
  const check = (name, ok, more = '') => { log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1; };
  /** The place on the screen of a square, `back` squares behind its middle and `up` above the floor. */
  const at = (sq, { up = 0, back = 0, right = 0 } = {}) => page.evaluate(([sq, up, back, right]) => { const m = app.screen, v = m.camera.position.clone().set('abcdefgh'.indexOf(sq[0]) - 3.5 + right, 0.2 + up, 4.5 - +sq[1] - back).project(m.camera); return [(v.x + 1) / 2 * app.width, (1 - v.y) / 2 * app.height]; }, [sq, up, back, right]);
  const tap = async (...where) => { await page.mouse.click(...await at(...where)); await sleep(0.1); }, calm = () => sleep(0.45), chosen = () => page.evaluate(() => app.screen.chosen?.square ?? null);
  const played = () => page.evaluate(() => { const m = app.screen.chess.history({ verbose: true })[0]; return m ? m.from + m.to : null; });
  const still = () => page.evaluate(async () => { const c = app.screen.camera, last = c.position.clone(); for (let calm = 0; calm < 3;) { await new Promise(requestAnimationFrame); calm = c.position.distanceTo(last) < 1e-3 ? calm + 1 : 0; last.copy(c.position); } });
  const lay = async (rows, match = false) => {
    const fen = `${rows} w - - 0 1`; if (match) await page.evaluate(async (fen) => { await app.attack('orcs', 1); const m = app.screen; m.chess.load(fen); await m.board.setup(m.chess, m.armies); }, fen); else await page.evaluate((fen) => { app.train('rook', 1, fen); }, fen);
    await page.waitForFunction((fen) => app.screen?.chess?.fen() === fen && !app.changing && app.screen.mine, fen, { timeout: 60000, polling: 50 }); await still();
  };
  const tries = async (name, rows, from, steps, want, { match = false, picture = null } = {}) => { await lay(rows, match); await tap(from); await calm(); if (picture) await shot(picture); for (const s of steps) await tap(...s); const now = await played() ?? `(${await chosen()})`; check(name, now === want, `${now}, should be ${want}`); };

  if (process.env.ONLY !== 'match') await mission(); if (process.env.ONLY !== 'mission') await match();

  async function mission() {
    const corner = '4k3/R7/4K3/8/8/8/8/8';
    await tries('the square behind a rook on the far side', corner, 'a7', [['a8']], 'a7a8', { picture: 'hidden_rook' });
    await tries('its left edge', corner, 'a7', [['a8', { right: -0.45 }]], 'a7a8');
    await tries("the rook's head, over the frame of the board", corner, 'a7', [['a8', { back: 0.75 }]], 'a7a8');
    await tries("the rook's foot lets it go", corner, 'a7', [['a7']], '(null)');
    await tries('a mark in plain sight', corner, 'a7', [['a4']], 'a7a4');
    await lay(corner); const head = await at('a7', { up: 0.9 }); await page.mouse.dblclick(...head, { delay: 20 }); await sleep(0.2); check('a double tap only chooses', await chosen() === 'a7' && !await played(), await chosen());
    await calm(); { const [x, y] = await at('a7', { up: 0.4 }), to = await at('a8'); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 20, y + 10); await page.mouse.move(...to, { steps: 4 }); await sleep(0.1); await shot('hidden_drag'); await page.mouse.up(); await sleep(0.1); check('dragging a piece that was chosen before', await played() === 'a7a8', await played()); }
  }

  async function match() {
    const crowd = '3rk3/3p4/8/8/3p4/2QP4/3P4/4K3'; // a queen on c3 beside pieces that hide each other
    await tries('an enemy that can be taken is taken, by its face', crowd, 'c3', [['d4', { up: 0.75 }]], 'c3d4', { match: true, picture: 'hidden_crowd' });
    await tries('the square behind a rook on the near side', '4k3/8/8/8/8/3P4/8/3KR3', 'e1', [['e2']], 'e1e2', { match: true });
    const own = '4k3/8/8/8/4N3/8/8/R3K3'; await tries('an own piece is chosen, by its middle', own, 'a1', [['e4', { up: 0.4 }]], '(e4)', { match: true });
    const row = '4k3/8/8/R7/3P4/8/8/4K3'; await tries('a mark that shows through another own piece', row, 'a5', [['d5']], 'a5d5', { match: true, picture: 'hidden_row' });
    await tries('and that piece itself', row, 'a5', [['d4', { up: 0.3 }]], '(d4)', { match: true });
    await tries('an enemy hidden behind the chosen piece', 'r3k3/R7/8/8/8/8/8/4K3', 'a7', [['a8']], 'a7a8', { match: true, picture: 'hidden_foe' });
    await tries('a mark behind an enemy that is out of reach', '4k3/8/8/R7/3p4/8/8/4K3', 'a5', [['d5']], 'a5d5', { match: true });
  }
}
