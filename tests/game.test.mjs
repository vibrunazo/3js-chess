// The rules around the chess: which village opens when, the hidden rating, chests, and that every village's data
// names things that exist. Runs the game's own modules through Vite, without a browser.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';

const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
globalThis.self ??= globalThis;
const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const progress = await vite.ssrLoadModule('/src/progress.js'), { VILLAGES } = await vite.ssrLoadModule('/src/game/villages.js');
const { ATTACK_NAMES, KI_NAMES, WAY_NAMES } = await vite.ssrLoadModule('/src/game/battle.js'), { PIECES } = await vite.ssrLoadModule('/src/game/assets.js'), { GEAR } = await vite.ssrLoadModule('/src/game/gear.js'), { CAST } = await vite.ssrLoadModule('/src/game/heroes/cast.js');
const { store } = progress;

test('villages open one after the other, and beaten ones lend their army', () => {
  progress.forget();
  assert.deepEqual(VILLAGES.map((v) => progress.isOpen(v.id)), [true, ...VILLAGES.slice(1).map(() => false)]);
  assert.deepEqual(progress.armies(), ['humans']);
  store.stars.humans = 1; store.stars.orcs = 1;
  assert.deepEqual(VILLAGES.map((v) => progress.isOpen(v.id)).slice(0, 4), [true, true, true, false]);
  assert.deepEqual(progress.armies(), ['humans', 'orcs']);
});

test('opponents grow from village to village and from star to star, and ease off after losses', () => {
  progress.forget();
  const levels = VILLAGES.flatMap((v) => v.levels.slice(0, 2)); assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
  for (const v of VILLAGES) assert.ok(v.levels[0] < v.levels[1] && v.levels[1] < v.levels[2], v.id);
  const fresh = progress.opponentElo('orcs'); store.losses = 2; assert.ok(progress.opponentElo('orcs') < fresh);
  store.losses = 0; store.stars.orcs = 3; store.elo = 700; assert.ok(progress.opponentElo('orcs') > 700, 'a village without stars left keeps up with the player');
});

test('the hidden rating rises with a win and falls with a loss', () => {
  progress.forget(); const start = store.elo;
  assert.ok(progress.rate(200, 1) > 0); const up = store.elo; assert.ok(up > start); assert.equal(store.wins, 1);
  assert.ok(progress.rate(200, 0) < 0); assert.ok(store.elo < up); assert.equal(store.losses, 1);
  for (let i = 0; i < 60; i++) progress.rate(100, 0); assert.equal(store.elo, 100, 'it never falls below the floor');
  assert.equal(JSON.parse(kept.get('3js-chess')).elo, 100, 'and it is saved');
});

test('chests cost coins and never give the same gear twice', () => {
  progress.forget(); assert.equal(progress.openChest(), null); store.coins = 5000; const got = [];
  for (let gear; (gear = progress.openChest());) got.push(gear);
  assert.equal(new Set(got).size, GEAR.length); assert.equal(got.length, GEAR.length);
  const left = store.coins; assert.equal(progress.openChest(), null); assert.equal(store.coins, left); assert.ok(!progress.canOpenChest());
  store.off.push(got[0]); assert.ok(!progress.wornGear().includes(got[0]));
});

test('hats won in the first version become gear', async () => {
  const before = kept.get('3js-chess'); kept.set('3js-chess', JSON.stringify({ version: 1, elo: 321, stars: { humans: 2 }, coins: 7, hats: ['party', 'duck', 'ufo'], off: ['duck'] }));
  const { store: moved } = await vite.ssrLoadModule('/src/progress.js?again'); kept.set('3js-chess', before);
  assert.deepEqual(moved.gear, [GEAR[0], GEAR[4], GEAR[15]]); assert.deepEqual(moved.off, [GEAR[4]]); assert.equal(moved.elo, 321); assert.equal(moved.stars.humans, 2); assert.ok(!('hats' in moved));
});

test('every village has its models, its tunes, and moves that exist', async () => {
  const clips = new Set((await vite.ssrLoadModule('/src/game/clips.js')).CLIP_NAMES), music = readdirSync('public/audio/music'), known = /^(Idle|Walking|Running|Melee|Ranged|Skeletons|Waving|Cheering|Push_Ups|Sit|Jump|Hit|Death)/;
  for (const v of VILLAGES) {
    assert.ok(existsSync(`public/models/island_${v.id}.glb`), v.id); assert.ok(music.some((f) => f.startsWith(v.id)), `music for ${v.id}`);
    for (const name of [v.walk, ...v.idle, ...v.fidgets, ...v.cheer]) assert.ok(clips.has(name) || known.test(name) || name === 'burp', `${v.id}: ${name}`);
    for (const piece of Object.values(PIECES)) {
      assert.ok(existsSync(`public/models/${v.id}_${piece}.glb`), `${v.id}_${piece}`);
      assert.ok(CAST[v.id]?.[piece]?.gear, `the gear of ${v.id}_${piece}`);
      const [attack, power, ways] = v.fights[piece]; assert.ok(ATTACK_NAMES.includes(attack), `${v.id} ${piece}: ${attack}`); assert.ok(KI_NAMES.includes(power), `${v.id} ${piece}: ${power}`);
      for (const way of ways) assert.ok(WAY_NAMES.includes(way), `${v.id} ${piece}: ${way}`);
    }
  }
});

test('every sound the game asks for is there', () => {
  const files = readdirSync('public/audio/sfx'), list = readFileSync('src/audio.js', 'utf8').match(/const SFX = \{([^}]*)\}/)[1], takes = Object.fromEntries([...list.matchAll(/(\w+): \[(\d+),/g)].map(([, name, n]) => [name, +n]));
  assert.ok(Object.keys(takes).length > 20); for (const [name, n] of Object.entries(takes)) for (let i = 1; i <= n; i++) assert.ok(files.includes(`${name}_${i}.mp3`), `${name}_${i}`);
  assert.equal(files.length, Object.values(takes).reduce((a, b) => a + b), 'and none that it never plays');
  const code = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n'); for (const [, name] of code.matchAll(/\bsound(?:\(|: )'(\w+)'/g)) assert.ok(name in takes, name);
});

test('side missions give a star for every round, a belt for every finished one, and leave the rating alone', async () => {
  const { MISSIONS, BELTS } = await vite.ssrLoadModule('/src/game/missions.js'); progress.forget(); const elo = store.elo, [first, second] = MISSIONS.map((m) => m.id); assert.equal(BELTS.length, MISSIONS.length + 1);
  assert.equal(progress.nextRound(first), 1); const one = progress.learn(first, 1); assert.deepEqual([one.before, one.after, one.belt], [0, 1, false]); assert.equal(progress.nextRound(first), 2); assert.equal(store.coins, one.earned);
  assert.ok(progress.learn(first, 1).earned < one.earned, 'a repeat gives less'); assert.equal(progress.skillOf(first), 1); progress.learn(first, 2); assert.equal(progress.beltOf(), 0); assert.ok(progress.learn(first, 3).belt); assert.equal(progress.beltOf(), 1); assert.ok(!progress.learn(first, 3).belt);
  assert.equal(progress.nextRound(first), 1, 'a finished mission starts over'); assert.equal(progress.skillOf(second), 0); assert.equal(store.elo, elo); assert.equal(store.games, 0); assert.deepEqual(store.stars, {});
});
