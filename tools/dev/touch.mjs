// Real touches: taps, a drag with a finger, a second finger that must not disturb it, and a drag the system interrupts.
// Run: TOUCH=1 node tools/dev/play.mjs "speed=4&village=humans" tools/dev/touch.mjs 820 1180
export default async function run({ page, shot, sleep, log }) {
  const cdp = await page.context().newCDPSession(page), touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  const at = (sq, high) => page.evaluate(([sq, high]) => { const m = app.screen, a = m.board.actors.get(sq), v = (high && a ? a.point(0.6) : m.camera.position.clone().set('abcdefgh'.indexOf(sq[0]) - 3.5, 0.2, 4.5 - +sq[1])).project(m.camera); return [(v.x + 1) / 2 * app.width, (1 - v.y) / 2 * app.height]; }, [sq, high]);
  const ready = () => page.waitForFunction(() => app.screen?.chess && app.screen.mine, null, { timeout: 15000 }), moves = () => page.evaluate(() => app.screen.chess.history()), check = (name, ok, more = '') => { log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1; };
  await ready(); await page.waitForFunction(() => { const p = app.screen.camera.position, was = window.was; window.was = p.clone(); return was && p.distanceTo(was) < 1e-3; }, null, { polling: 100 }); // the camera has come to rest
  await page.touchscreen.tap(...await at('e2', true)); await sleep(0.2); await page.touchscreen.tap(...await at('e4')); await sleep(0.2); await ready(); let m = await moves(); check('tap and tap', m[0] === 'e4' && m.length === 2, m.join(' '));
  let [a, b] = [await at('d2', true), await at('d4')]; await touch('touchStart', a); for (let i = 1; i <= 6; i++) { await touch('touchMove', [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6]); await sleep(0.03); } await touch('touchMove', b, [40, 700]); await shot('touch_drag'); await touch('touchEnd'); await sleep(0.2); await ready(); m = await moves(); check('dragging with a finger', m[2] === 'd4' || m.length === 4, m.join(' '));
  const n = m.length; [a, b] = [await at('g1', true), await at('f3')]; await touch('touchStart', a); await touch('touchMove', b); await sleep(0.1); await touch('touchCancel'); await sleep(0.4); m = await moves(); check('an interrupted drag plays nothing', m.length === n, m.join(' '));
  await page.touchscreen.tap(...await at('f3')); // it is still chosen
  await sleep(0.2); await ready(); m = await moves(); check('and the piece is still chosen', m.length === n + 2, m.join(' '));
  check('the page did not scroll or zoom', await page.evaluate(() => scrollY === 0 && (visualViewport?.scale ?? 1) === 1));
}
