// The rules around the chess: which village opens when, the hidden rating, chests, and that every village's data
// names things that exist. Runs the game's own modules through Vite, without a browser.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'vite';

const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
globalThis.self ??= globalThis;
const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const progress = await vite.ssrLoadModule('/src/progress.js'), { VILLAGES } = await vite.ssrLoadModule('/src/game/villages.js');
const { ATTACK_NAMES, WAY_NAMES } = await vite.ssrLoadModule('/src/game/battle.js'), { HATS, PIECES } = await vite.ssrLoadModule('/src/game/assets.js');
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

test('chests cost coins and never give the same hat twice', () => {
  progress.forget(); assert.equal(progress.openChest(), null); store.coins = 5000; const got = [];
  for (let hat; (hat = progress.openChest());) got.push(hat);
  assert.equal(new Set(got).size, HATS.length); assert.equal(got.length, HATS.length);
  const left = store.coins; assert.equal(progress.openChest(), null); assert.equal(store.coins, left); assert.ok(!progress.canOpenChest());
  store.off.push(got[0]); assert.ok(!progress.wornHats().includes(got[0]));
});

test('every village has its models, its tunes, and moves that exist', async () => {
  const clips = new Set((await vite.ssrLoadModule('/src/game/clips.js')).CLIP_NAMES), music = readdirSync('public/audio/music'), known = /^(Idle|Walking|Running|Melee|Ranged|Skeletons|Waving|Cheering|Push_Ups|Sit|Jump|Hit|Death)/;
  for (const v of VILLAGES) {
    assert.ok(existsSync(`public/models/island_${v.id}.glb`), v.id); assert.ok(music.some((f) => f.startsWith(v.id)), `music for ${v.id}`);
    for (const name of [v.walk, ...v.idle, ...v.fidgets, ...v.cheer]) assert.ok(clips.has(name) || known.test(name) || name === 'burp', `${v.id}: ${name}`);
    for (const piece of Object.values(PIECES)) {
      assert.ok(existsSync(`public/models/${v.id}_${piece}.glb`), `${v.id}_${piece}`);
      const [attack, ways] = v.fights[piece]; assert.ok(ATTACK_NAMES.includes(attack) || known.test(attack), `${v.id} ${piece}: ${attack}`);
      for (const way of ways) assert.ok(WAY_NAMES.includes(way), `${v.id} ${piece}: ${way}`);
    }
  }
});
