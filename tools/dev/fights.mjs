// Pictures of fights, a strip for each, without waiting for them to play: the game is paused and stepped by hand.
//   PAIRS="humans_pawn>orcs_rook,undead_queen>humans_knight" node tools/dev/play.mjs "village=orcs" tools/dev/fights.mjs 480 300
// PAIRS=all plays every pair without pictures and reports how long they take. EVERY=<seconds between pictures>,
// SINCE=, UNTIL=<seconds to picture>, COLS=<pictures in a row>, FROM=d4 TO=d5, SIDE=b (black strikes), GRAND=1, NAME=<file>, OPTS=<json for battle()>,
// TRY=trick=lock+shield+slip plays these parts one after the other, with the pairs in turn (or move=, end=, answer=).
export default async function run({ page, log }) {
  const { PAIRS = 'humans_pawn>orcs_pawn', EVERY = 0.25, COLS = 8, FROM = 'd4', TO = 'd5', SIDE = 'w', GRAND, NAME = 'fight', OPTS = '{}', KEEP, SINCE = 0, UNTIL = 99, TRY } = process.env;
  await page.waitForFunction(() => app.screen?.chess && app.screen.mine, null, { timeout: 50000 });
  await page.evaluate(async () => {
    const { VILLAGES } = await import('/src/game/villages.js'), assets = await import('/src/game/assets.js'), { Actor } = await import('/src/game/actor.js'), { battle } = await import('/src/game/battle.js'), { spot } = await import('/src/game/board.js'), { clock } = await import('/src/game/clock.js');
    await Promise.all(VILLAGES.map((v) => assets.loadArmy(v.id))); app.paused = true; const m = app.screen, turn = new MessageChannel(), waiting = []; turn.port1.onmessage = () => waiting.shift()(); const breathe = () => new Promise((r) => { waiting.push(r); turn.port2.postMessage(0); });
    for (const a of m.board.all) { a.dispose(); } m.board.actors.clear(); m.board.unmark(); m.others = []; m.busy = true; const cast = new Map();
    const get = async (key, side) => { const k = `${key}_${side}`; if (!cast.has(k)) cast.set(k, await Actor.make(...key.split('_'), side)); return cast.get(k); };
    window.fight = async (pair, { every, from, to, side, opts, width, height, since, until, warm = 0.3 }) => {
      const [x, y] = pair.split('>'), a = await get(x, side), v = await get(y, side === 'w' ? 'b' : 'w'), shots = []; m.board.beaten.clear(); for (const o of m.board.all) o.group.removeFromParent(); m.board.actors.clear();
      a.reset(); v.reset(); m.board.put(a, from); m.board.put(v, to); m.board.group.add(a.group, v.group); let t = 0, next = 0, done = false, error = null; const picture = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; const g = c.getContext('2d'); g.drawImage(app.renderer.domElement, 0, 0, width, height); g.font = '11px sans-serif'; g.fillStyle = '#000'; g.fillText(t.toFixed(1), 5, 13); g.fillStyle = '#fff'; g.fillText(t.toFixed(1), 4, 12); shots.push(c); }; clock.hurry = clock.base = 1; app.ui.duel(true);
      const step = async (draw) => { app.step(1 / 30, draw); if (draw) picture(); if (!draw) { const o = m.overlay; o.white *= Math.exp(-7 / 30); o.negative -= 1 / 30; } for (let i = 0; i < 6; i++) await breathe(); };
      for (let i = 0; i < warm * 30; i++) await step(false); battle(m.stage, a, v, spot(to), opts).then(() => { done = true; }, (e) => { error = e.stack; });
      while (!done && !error && t < 20) { const draw = every > 0 && t >= next && t >= since && t <= until; await step(draw); if (draw) next = Math.max(next + every, t); t += 1 / 30; }
      const bad = []; if (!done) bad.push(error ?? 'never ends'); if (v.group.visible) bad.push('the victim is still there'); if (a.at.distanceTo(spot(to)) > 0.01) bad.push('the attacker is not on the square'); if (!a.group.visible) bad.push('the attacker is out of sight'); if (Math.abs(a.group.scale.x - 1) + Math.abs(a.body.scale.x - 1) + Math.abs(a.body.scale.y - 1) + Math.abs(a.body.rotation.x) + Math.abs(a.body.rotation.y) + Math.abs(a.body.rotation.z) + Math.abs(a.body.position.x) + Math.abs(a.body.position.z) > 0.01) bad.push('the attacker is bent'); if (a.mixer.timeScale !== 1) bad.push('the attacker is frozen'); if (a.skins.some((s) => s.userData.own && s.material !== s.userData.own)) bad.push('the attacker is painted');
      window.lastV = v; m.view.back(0); for (let i = 0; i < 80; i++) await step(false); const left = m.show.things.size, extra = m.scene.children.length; if (left) bad.push(`${left} things left`); return { t, bad, shots, extra };
    };
    window.sheet = (rows, cols) => { const w = rows[0].shots[0].width, h = rows[0].shots[0].height, lines = rows.map((r) => Math.ceil(r.shots.length / cols)), c = document.createElement('canvas'); c.width = w * cols; c.height = (h + 0) * lines.reduce((a, b) => a + b) + 16 * rows.length; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); let y = 0; rows.forEach((r, k) => { g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText(r.name, 4, y + 12); y += 16; r.shots.forEach((s, i) => g.drawImage(s, (i % cols) * w, y + Math.floor(i / cols) * h)); y += h * lines[k]; }); return c.toDataURL('image/jpeg', 0.82); };
  });
  const size = page.viewportSize(), o = { every: +EVERY, from: FROM, to: TO, side: SIDE, opts: { ...(GRAND && { grand: true }), ...JSON.parse(OPTS) }, width: size.width, height: size.height, since: +SINCE, until: +UNTIL };
  const names = await page.evaluate(async () => (await import('/src/game/villages.js')).VILLAGES.map((v) => v.id)), roles = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  const some = (key) => { const [v, p] = key.split('_'); return names.filter((x) => v === '*' || x === v).flatMap((x) => roles.filter((y) => p === '*' || y === p).map((y) => `${x}_${y}`)); };
  const all = (PAIRS === 'all' ? '*_*>*_*' : PAIRS).split(',').flatMap((p) => { const [a, v] = p.split('>'); return some(a).flatMap((x) => some(v).filter((y) => !y.endsWith('king')).map((y) => `${x}>${y}`)); });
  const [part, list] = (TRY ?? '').split('='), plan = list ? list.split('+').map((x, i) => [all[i % all.length], { [part]: x }]) : all.map((p) => [p, {}]);
  if (PAIRS === 'all' || KEEP === '0') o.every = 0; const times = [], extras = []; await page.evaluate(() => { window.rows = []; });
  for (const [p, extra] of plan) {
    const name = `${p} ${Object.values(extra)}`, r = await page.evaluate(async ([p, o, name]) => { const r = await fight(p, o); if (o.every) rows.push({ name: `${name}  ${r.t.toFixed(1)} s`, shots: r.shots }); return { t: r.t, bad: r.bad, extra: r.extra }; }, [p, { ...o, opts: { ...o.opts, ...extra } }, name]);
    times.push([r.t, name]); extras.push(r.extra); if (r.bad.length) log('BAD', name, r.bad.join('; ')); else if (o.every) log(name, r.t.toFixed(2));
  }
  times.sort((a, b) => a[0] - b[0]); const ts = times.map((x) => x[0]); log(`${ts.length} fights: ${ts[0].toFixed(1)} to ${ts.at(-1).toFixed(1)} s, middle ${ts[ts.length >> 1].toFixed(1)} s, mean ${(ts.reduce((a, b) => a + b) / ts.length).toFixed(1)} s; longest ${times.slice(-5).map(([t, p]) => `${p} ${t.toFixed(1)}`).join(', ')}; scene grew from ${extras[0]} to ${extras.at(-1)}`);
  if (o.every) { const url = await page.evaluate((cols) => sheet(rows, cols), +COLS); (await import('node:fs')).writeFileSync(`.scratch/${NAME}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
}
