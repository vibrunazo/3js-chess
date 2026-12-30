// What the game remembers, and the rating it keeps to itself. The player never sees the number: it only decides how
// strong the next opponent plays. A grown-up can read it in the browser's console: chessProgress().elo
import { VILLAGES } from './game/villages.js';
import { GEAR } from './game/gear.js';
import { MISSIONS } from './game/missions.js';

const KEY = '3js-chess';
const fresh = () => ({ version: 2, elo: 200, games: 0, wins: 0, losses: 0, stars: {}, army: 'humans', coins: 0, chests: 0, gear: [], off: [], sound: true, music: true, symbols: false, match: null, seen: {}, skills: {} });

// what the chests of the first version held: who had won such a hat finds a piece of gear in its place
const HATS = ['party', 'propeller', 'banana', 'chef', 'duck', 'pirate', 'top', 'poop', 'flower', 'pot', 'unicorn', 'cactus', 'pizza', 'boot', 'cheese', 'ufo'];
function read() {
  try {
    const old = JSON.parse(localStorage.getItem(KEY)), all = { ...fresh(), ...old };
    if (old?.hats) { const now = (list = []) => list.map((h) => GEAR[HATS.indexOf(h)]).filter(Boolean); Object.assign(all, { version: 2, gear: now(old.hats), off: now(old.off) }); delete all.hats; } return all;
  } catch { return fresh(); }
}
export const store = read();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private window: play on without saving */ } }
export function forget() { for (const k of Object.keys(store)) delete store[k]; Object.assign(store, fresh()); save(); }
globalThis.chessProgress = () => structuredClone(store);

export const starsOf = (id) => store.stars[id] ?? 0;
/** A village can be attacked once the one before it has been beaten. */
export const isOpen = (id) => { const i = VILLAGES.findIndex((v) => v.id === id); return i === 0 || starsOf(VILLAGES[i - 1].id) > 0; };
/** Armies to play as: the humans, and everyone beaten so far. */
export const armies = () => VILLAGES.filter((v) => v.id === 'humans' || starsOf(v.id) > 0).map((v) => v.id);

/** Which star the next game in a village is for (3 once all are won). */
export const nextStar = (id) => Math.min(3, starsOf(id) + 1);

/** How strong the opponent plays: the village's level, a little less after lost games, and once a village
 *  has given all its stars, as strong as the player has become. */
export function opponentElo(id, star = nextStar(id)) {
  const levels = VILLAGES.find((v) => v.id === id).levels, level = levels[star - 1];
  if (starsOf(id) >= 3) return Math.round(Math.max(level, Math.min(1600, store.elo + 40)));
  return Math.round(Math.max(100, level - Math.min(3, store.losses) * 0.12 * level));
}

/** Books a finished game: score 1 won, 0.5 drawn, 0 lost. Returns the change in rating. */
export function rate(opponent, score) {
  const expected = 1 / (1 + 10 ** ((opponent - store.elo) / 400)), change = (store.games < 20 ? 40 : 24) * (score - expected);
  store.elo = Math.max(100, Math.round(store.elo + change)); store.games++;
  if (score === 1) { store.wins++; store.losses = 0; } else if (score === 0) store.losses++;
  save(); return change;
}

export const chestPrice = () => Math.min(60, 20 + store.chests * 6);

/** Pays for a chest and gives a new piece of gear; null when all have been found (the coins stay). */
export function openChest() {
  const left = GEAR.filter((h) => !store.gear.includes(h));
  if (!left.length || store.coins < chestPrice()) return null;
  store.coins -= chestPrice(); store.chests++;
  const found = store.chests <= 2 ? left[0] : left[Math.floor(Math.random() * left.length)];
  store.gear.push(found); save(); return found;
}

export const canOpenChest = () => store.coins >= chestPrice() && store.gear.length < GEAR.length;
/** The gear the pawns wear: all that was won, except what was taken off. */
export const wornGear = () => store.gear.filter((h) => !store.off.includes(h)).reverse();

// ---- side missions: up to three stars each, no rating, and nothing else depends on them ----

export const skillOf = (id) => store.skills[id] ?? 0;
/** Which round of a mission comes next. A finished one starts over, for practice. */
export const nextRound = (id) => skillOf(id) % 3 + 1;
/** The belt the player has earned: one step for every finished mission. */
export const beltOf = () => MISSIONS.filter((m) => skillOf(m.id) >= 3).length;

/** Books a round that was won. Returns the stars before and after, the coins it gives (few for a repeat), and whether there is a new belt. */
export function learn(id, round) {
  const before = skillOf(id), belt = beltOf(); store.skills[id] = Math.max(before, round); const after = skillOf(id), earned = after > before ? 6 + 4 * round : 3; store.coins += earned; save();
  return { before, after, earned, belt: beltOf() > belt };
}
