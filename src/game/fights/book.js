// Which fight belongs to which two characters. A fight has four parts:
//
//   answer   the victim defends itself, each of the 25 that can be taken in its own way                (answers.js)
//   trick    the attacker's reply, by the village the victim is from                                   (TRICK_OF, tricks.js)
//   move     the finishing move, by the piece the victim is                                            (MOVE_OF, moves.js...)
//   end      how the victim leaves                                                                     (endOf, ends.js)
//
// A king is only ever beaten by checkmate. It has an answer too, but then the piece that made the last move finishes it with
// a scene that belongs to that kind of piece                                                           (MATE_OF, mates.js)
//
// So no two pairs see the same fight. Two more rules keep them apart, and tests/fights.test.mjs checks them:
// within one army nobody shares a finishing move, and whoever takes a given piece does it with a move of its own.
import { ANSWERS } from './answers.js';
import { BULK, BULK_ENDINGS } from './bulk.js';
import { ENDS } from './ends.js';
import { MATE_ENDINGS, MATES } from './mates.js';
import { ENDINGS, MOVES } from './moves.js';
import { RIDES, RIDE_ENDINGS } from './rides.js';
import { SPELLS, SPELL_ENDINGS } from './spells.js';
import { TRICKS } from './tricks.js';

const HOMES = ['humans', 'orcs', 'undead', 'frost', 'dragons'], TAKEN = ['pawn', 'knight', 'bishop', 'rook', 'queen'], ALL = [...TAKEN, 'king'];
export const FINISHERS = { ...MOVES, ...SPELLS, ...RIDES, ...BULK, ...MATES }, GOOD_ENDS = { ...ENDINGS, ...SPELL_ENDINGS, ...RIDE_ENDINGS, ...BULK_ENDINGS, ...MATE_ENDINGS };

/** How each piece gives checkmate. */
const MATE_OF = { pawn: 'avatar', knight: 'ring', bishop: 'crossfire', rook: 'castle', queen: 'star', king: 'duel' };

/** Each fighter's finishing move against a pawn, knight, bishop, rook and queen. */
const MOVE_OF = {
  humans: {
    pawn: ['fish', 'pinball', 'clones', 'onepunch', 'cut'],
    knight: ['charge', 'leap', 'skyride', 'hindkick', 'joust'],
    bishop: ['thunder', 'beam', 'blades', 'geyser', 'prison'],
    rook: ['rocketfist', 'bellyflop', 'skeet', 'cannon', 'bulldoze'],
    queen: ['cross', 'flurry', 'nightcut', 'already', 'cyclone'],
    king: ['skyblade', 'comet', 'giant', 'stare', 'meteor'],
  },
  orcs: {
    pawn: ['homerun', 'fish', 'flurry', 'pinball', 'whirl'],
    knight: ['hooves', 'charge', 'stampede', 'lasso', 'hindkick'],
    bishop: ['volley', 'claw', 'anvil', 'puppet', 'thunder'],
    rook: ['boulder', 'roller', 'smash', 'quake', 'clap'],
    queen: ['nightcut', 'cyclone', 'reap', 'clones', 'cross'],
    king: ['giant', 'skyblade', 'boomerang', 'meteor', 'piledriver'],
  },
  undead: {
    pawn: ['drill', 'reap', 'homerun', 'fish', 'boomerang'],
    knight: ['phantom', 'circle', 'leap', 'stampede', 'lasso'],
    bishop: ['claw', 'blackhole', 'portals', 'chains', 'puppet'],
    rook: ['clap', 'boulder', 'cannon', 'skeet', 'roller'],
    queen: ['clones', 'nightcut', 'cut', 'cross', 'blades'],
    king: ['stare', 'already', 'skyblade', 'rain', 'comet'],
  },
  frost: {
    pawn: ['pinball', 'boomerang', 'heel', 'cut', 'fish'],
    knight: ['hindkick', 'hooves', 'joust', 'circle', 'leap'],
    bishop: ['prison', 'statue', 'geyser', 'wave', 'beam'],
    rook: ['bellyflop', 'bulldoze', 'boulder', 'smash', 'quake'],
    queen: ['blades', 'serpent', 'volley', 'comet', 'rain'],
    king: ['cyclone', 'meteor', 'piledriver', 'giant', 'anvil'],
  },
  dragons: {
    pawn: ['barrage', 'inferno', 'whirl', 'drill', 'heel'],
    knight: ['lasso', 'hindkick', 'charge', 'skyride', 'phantom'],
    bishop: ['geyser', 'wave', 'beam', 'volley', 'serpent'],
    rook: ['smash', 'cannon', 'clap', 'rocketfist', 'boulder'],
    queen: ['boomerang', 'cross', 'cyclone', 'reap', 'nightcut'],
    king: ['meteor', 'stare', 'comet', 'strafe', 'onepunch'],
  },
};

/** What each fighter thinks of humans, orcs, undead, the ice village and dragons. */
const TRICK_OF = {
  humans: {
    pawn: ['juggle', 'feint', 'stomp', 'sweep', 'slip'],
    knight: ['disarm', 'tremor', 'glare', 'dust', 'vault'],
    bishop: ['shots', 'pull', 'float', 'surge', 'copycat'],
    rook: ['lock', 'taunt', 'bump', 'tremor', 'surge'],
    queen: ['blitz', 'sweep', 'disarm', 'weave', 'juggle'],
    king: ['surge', 'float', 'shield', 'glare', 'blitz'],
  },
  orcs: {
    pawn: ['stomp', 'taunt', 'vault', 'slip', 'weave'],
    knight: ['shield', 'vault', 'tremor', 'disarm', 'dust'],
    bishop: ['shots', 'weave', 'pull', 'float', 'surge'],
    rook: ['lock', 'bump', 'taunt', 'shield', 'tremor'],
    queen: ['blitz', 'juggle', 'weave', 'feint', 'disarm'],
    king: ['glare', 'shield', 'surge', 'blitz', 'float'],
  },
  undead: {
    pawn: ['dust', 'sweep', 'slip', 'vault', 'stomp'],
    knight: ['shield', 'vault', 'dust', 'disarm', 'glare'],
    bishop: ['pull', 'weave', 'float', 'copycat', 'shots'],
    rook: ['tremor', 'shield', 'taunt', 'bump', 'lock'],
    queen: ['weave', 'disarm', 'blitz', 'sweep', 'vault'],
    king: ['glare', 'surge', 'lock', 'blitz', 'clash'],
  },
  frost: {
    pawn: ['juggle', 'dust', 'slip', 'stomp', 'taunt'],
    knight: ['disarm', 'tremor', 'vault', 'glare', 'shield'],
    bishop: ['float', 'copycat', 'pull', 'shots', 'weave'],
    rook: ['taunt', 'bump', 'lock', 'shield', 'tremor'],
    queen: ['sweep', 'blitz', 'juggle', 'weave', 'disarm'],
    king: ['surge', 'glare', 'clash', 'float', 'blitz'],
  },
  dragons: {
    pawn: ['slip', 'stomp', 'clash', 'dust', 'juggle'],
    knight: ['tremor', 'dust', 'disarm', 'vault', 'clash'],
    bishop: ['float', 'surge', 'weave', 'shots', 'pull'],
    rook: ['taunt', 'lock', 'shield', 'tremor', 'bump'],
    queen: ['weave', 'disarm', 'blitz', 'juggle', 'sweep'],
    king: ['clash', 'blitz', 'glare', 'surge', 'lock'],
  },
};

const BY_POWER = { fire: 'embers', ice: 'frozen', soul: 'abyss', dark: 'abyss' };
/** Moves that send the victim flying: it has to fly. */
const FLYING = new Set(['onepunch', 'homerun', 'hindkick', 'whirl', 'bulldoze', 'already']);

/** The same move ends another way for every village; fire burns, ice freezes, and bones fall apart. */
function endOf(move, attacker, victim) {
  const good = GOOD_ENDS[move]; if (!good.length) return null; // the move is an end in itself
  const i = HOMES.indexOf(victim.village.id), n = i + ALL.indexOf(attacker.piece) + TAKEN.indexOf(victim.piece), power = BY_POWER[attacker.village.powers[attacker.piece]], end = good[(i + ALL.indexOf(attacker.piece)) % good.length];
  if (FLYING.has(move)) return end; if (victim.village.id === 'undead' && n % 2) return 'scatter'; return power && n % 5 < 2 ? power : end;
}

/** The same king leaves another way for every village that beats it. */
function lastOf(move, attacker, victim) {
  const i = HOMES.indexOf(attacker.village.id), n = i + HOMES.indexOf(victim.village.id), power = BY_POWER[attacker.village.powers[attacker.piece]];
  return power && n % 2 ? power : victim.village.id === 'undead' && attacker.village.id === 'orcs' ? 'scatter' : GOOD_ENDS[move][n % 5];
}

/** The fight of two characters, as names: { answer: 'orcs pawn', trick, move, end }. Actors, or { village, piece }. */
export function fightOf(attacker, victim) {
  if (victim.piece === 'king') { const move = MATE_OF[attacker.piece]; return { answer: `${victim.village.id} king`, trick: null, move, end: lastOf(move, attacker, victim) }; }
  const move = MOVE_OF[attacker.village.id][attacker.piece][TAKEN.indexOf(victim.piece)];
  return { answer: `${victim.village.id} ${victim.piece}`, trick: TRICK_OF[attacker.village.id][attacker.piece][HOMES.indexOf(victim.village.id)], move, end: endOf(move, attacker, victim) };
}

/** The parts themselves, by name. */
export const answer = (name) => { const [village, piece] = name.split(' '); return ANSWERS[village][piece]; };
export { ENDS, TRICKS };
