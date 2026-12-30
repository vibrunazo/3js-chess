// Every two characters have a fight of their own: no two pairs see the same one, and what makes them differ is more than
// a detail. (tools/dev/fights.mjs plays them all in a browser.)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const { answer, ENDS, fightOf, FINISHERS, GOOD_ENDS, TRICKS } = await vite.ssrLoadModule('/src/game/fights/book.js'), { KI } = await vite.ssrLoadModule('/src/game/fights/stage.js'), { VILLAGES } = await vite.ssrLoadModule('/src/game/villages.js'), { PIECES } = await vite.ssrLoadModule('/src/game/assets.js');

const all = VILLAGES.flatMap((village) => Object.values(PIECES).map((piece) => ({ village, piece, name: `${village.id}_${piece}` }))), victims = all.filter((v) => v.piece !== 'king');
const fights = all.flatMap((a) => victims.map((v) => ({ a, v, name: `${a.name} takes ${v.name}`, ...fightOf(a, v) })));
const kings = all.filter((v) => v.piece === 'king'), mates = all.flatMap((a) => kings.map((v) => ({ a, v, name: `${a.name} mates ${v.name}`, ...fightOf(a, v) })));
const differ = (list, key, what) => { const seen = new Map(); for (const f of list) { const k = key(f); assert.ok(!seen.has(k), `${what}: ${seen.get(k)} and ${f.name} share ${k}`); seen.set(k, f.name); } };
const groups = (key) => { const by = new Map(); for (const f of fights) by.set(key(f), [...(by.get(key(f)) ?? []), f]); return [...by.values()]; };

test('all parts of all fights exist', () => {
  for (const f of [...fights, ...mates]) {
    assert.equal(typeof answer(f.answer), 'function', f.name); if (f.v.piece === 'king') assert.equal(f.trick, null); else assert.equal(typeof TRICKS[f.trick], 'function', `${f.name}: ${f.trick}`); assert.equal(typeof FINISHERS[f.move], 'function', `${f.name}: ${f.move}`);
    if (GOOD_ENDS[f.move].length) assert.equal(typeof ENDS[f.end], 'function', `${f.name}: ${f.end}`); else assert.equal(f.end, null);
  }
  for (const a of all) assert.ok(a.village.powers[a.piece] in KI, a.name); for (const list of Object.values(GOOD_ENDS)) for (const end of list) assert.ok(end in ENDS, end);
});

test('no two pairs share a fight', () => { assert.equal(fights.length, all.length * victims.length); differ(fights, (f) => [f.answer, f.trick, f.move, f.end].join(' + '), 'the whole fight'); });

test('in one army nobody shares a finishing move, and nobody takes a piece like somebody else does', () => {
  for (const list of groups((f) => `${f.a.village.id} ${f.v.village.id}`)) differ(list, (f) => f.move, 'one army against another');
  for (const list of groups((f) => f.v.name)) differ(list, (f) => f.move, 'the same victim');
});

test('a fighter meets every village with another trick, and every village has its own answers', () => {
  for (const list of groups((f) => `${f.a.name} ${f.v.piece}`)) { differ(list, (f) => f.trick, 'the same fighter'); differ(list, (f) => f.answer, 'the same fighter'); }
  for (const list of groups((f) => `${f.a.village.id} ${f.v.name}`)) differ(list, (f) => f.trick, 'the same victim');
});

test('every part that was made is seen in some fight', () => {
  const seen = (key) => new Set([...fights, ...mates].map((f) => f[key])); for (const [key, parts] of [['trick', TRICKS], ['move', FINISHERS], ['end', ENDS]]) for (const name of Object.keys(parts)) assert.ok(seen(key).has(name), `${key} ${name}`);
});

test('how a king is beaten depends on the piece that gives checkmate, and no two checkmates are the same', () => {
  const by = (piece) => new Set(mates.filter((f) => f.a.piece === piece).map((f) => f.move)), scenes = Object.values(PIECES).map((piece) => [...by(piece)]); for (const list of scenes) assert.equal(list.length, 1); assert.equal(new Set(scenes.flat()).size, scenes.length);
  for (const f of fights) assert.ok(!scenes.flat().includes(f.move), `${f.name} uses a scene that belongs to checkmate`); for (const v of kings) differ(mates.filter((f) => f.v === v), (f) => `${f.move} + ${f.end}`, `how ${v.name} is beaten`);
});

test('fights ask only for sounds that exist', () => {
  const sounds = new Set(readdirSync('public/audio/sfx').map((f) => f.replace(/_\d+\.mp3$/, ''))); for (const f of readdirSync('src/game/fights')) for (const [, name] of readFileSync(`src/game/fights/${f}`, 'utf8').matchAll(/\bsound(?:\(|: )(?:[^'(),]*\? )?'(\w+)'/g)) assert.ok(sounds.has(name), `${f}: ${name}`);
});
