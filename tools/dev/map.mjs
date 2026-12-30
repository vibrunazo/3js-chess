// The map with real taps: flying to every open village, a closed one, a tap that slides, turning the phone, attacking, and
// the next village opening. Run: node tools/dev/play.mjs "" tools/dev/map.mjs 390 760
// MANY=1 adds four more villages instead, to see it scroll.
export default async function run({ page, shot, sleep, log }) {
  const check = (name, ok, more = '') => { log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1; }, here = () => page.evaluate(() => app.screen.here), size = page.viewportSize();
  const spot = (i) => page.evaluate((i) => { const m = app.screen, v = m.stops[i].at.clone(); v.y += 0.5; v.project(m.camera); return [(v.x + 1) / 2 * app.width, (1 - v.y) / 2 * app.height]; }, i), calm = () => page.waitForFunction(() => app.screen?.stops?.length && !app.screen.busy && app.screen.zoom < 0.01, null, { timeout: 20000 });
  await page.evaluate(() => localStorage.setItem('3js-chess', JSON.stringify({ version: 2, elo: 300, games: 5, stars: { humans: 3, orcs: 1, undead: 1 }, coins: 5 }))); await page.reload(); await page.waitForFunction(() => window.app?.screen);
  if (process.env.MANY) {
    await page.evaluate(async () => { const { VILLAGES } = await import('/src/game/villages.js'); VILLAGES.push(...['orcs', 'frost', 'undead', 'dragons', 'orcs', 'frost'].map((id) => ({ ...VILLAGES.find((v) => v.id === id) }))); await app.toMap(); }); await calm(); check('eleven villages scroll', await page.evaluate(() => app.screen.plan.scrolls));
    const { width: w, height: h } = size, up = h > w, seen = (i) => spot(i).then(([x, y]) => x > 0 && x < w && y > 0 && y < h), drag = async (d) => { await page.mouse.move(w / 2, h / 2); await page.mouse.down(); for (let k = 1; k <= 6; k++) await page.mouse.move(w / 2 - (up ? 0 : d * k / 6), h / 2 + (up ? d * k / 6 : 0)); await page.mouse.up(); await sleep(1.5); };
    const was = await here(); await drag(2000); await shot('map_end'); check('swiping goes to the last', await seen(10)); await drag(-2000); await shot('map_start'); check('and back to the first', await seen(0)); check('without flying anywhere', await here() === was); return;
  }
  await calm(); await sleep(0.3); await shot('map'); for (const i of [0, 2, 1, 3]) { await page.mouse.click(...await spot(i)); await sleep(0.2); await calm(); check(`flying to village ${i}`, await here() === i); }
  await page.mouse.click(...await spot(4)); await sleep(0.3); check('a closed village stays closed', await here() === 3);
  const [x, y] = await spot(0); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 25, y + 12, { steps: 3 }); await page.mouse.up(); await sleep(0.2); await calm(); check('a tap that slides still counts', await here() === 0);
  await page.setViewportSize({ width: size.height, height: size.width }); await sleep(0.6); await shot('map_turned'); check('everything is in the picture when the phone is turned', await page.evaluate(() => { const m = app.screen; return m.stops.every((s) => { const v = s.at.clone().project(m.camera); return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95; }) && m.me.at.distanceTo(m.stops[0].at) < 3; })); await page.setViewportSize(size); await sleep(0.4);
  const b = await page.locator('[data-b="swords"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForFunction(() => app.screen?.chess, null, { timeout: 20000 }); check('attacking', true);
  await page.evaluate(() => { app.toMap('undead', true); }); await page.waitForFunction(() => app.screen?.stops?.length && app.screen.zoom > 0.5 && app.screen.busy, null, { timeout: 20000 }); await shot('map_news'); await calm(); check('the next village opens and the king flies there', await here() === 3); await sleep(1); await shot('map_after');
}
