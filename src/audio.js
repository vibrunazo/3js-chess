// Sound effects and music. Nothing plays before the first tap: browsers don't allow it.
import { save, store } from './progress.js';

// how many takes there are of each sound, and how loud it is
const SFX = {
  tap: [1, 0.5], select: [2, 0.5], step_grass: [4, 0.35], step_snow: [4, 0.4], step_stone: [4, 0.35], land: [4, 0.5], drop: [3, 0.5],
  hoof: [4, 0.6], swing: [3, 0.45], whoosh: [2, 0.6], slash: [3, 0.6], bonk: [4, 0.8], thud: [3, 0.8], bodyfall: [2, 0.6], poof: [2, 0.6], pop: [3, 0.6], twinkle: [2, 0.5],
  throw: [2, 0.5], magic: [2, 0.5], ice: [2, 0.55], shatter: [3, 0.6], snow: [3, 0.7], fire: [2, 0.6], boom: [2, 0.55], puff: [1, 0.5],
  hint: [1, 0.5], check: [1, 0.55], coin: [4, 0.4], star: [3, 0.55], chest: [1, 0.7], lock: [1, 0.6],
  chicken: [1, 0.7], yay: [1, 0.55], boing: [1, 0.55], whistle_up: [1, 0.4], whistle_down: [1, 0.4], splat: [1, 0.7], laugh: [1, 0.55], uhuh: [1, 0.55], wahh: [1, 0.45], tada: [1, 0.55], gong: [1, 0.6], trombone: [1, 0.6],
};
const TUNES = { map: ['map_a', 'map_b'], humans: ['humans_a', 'humans_b'], orcs: ['orcs_a', 'orcs_b'], undead: ['undead_a', 'undead_b'], frost: ['frost_a', 'frost_b'], dragons: ['dragons_a', 'dragons_b'], victory: ['victory'], defeat: ['defeat'] };
const FADE = 2.2, MUSIC_VOLUME = 0.38;

const root = import.meta.env.BASE_URL, base = root + 'audio/';
/** Every take of a sound: the player's own from private/sounds/ if there are any (see vite.config.js), else the free ones. */
const takes = (name) => PRIVATE_SOUNDS[name]?.map((f) => `${root}private/sounds/${f}`) ?? Array.from({ length: SFX[name][0] }, (_, i) => `${base}sfx/${name}_${i + 1}.mp3`);
let ctx = null, effects, music, playing = null, wanted = null;
const buffers = new Map(), last = new Map();

const fetchSound = (file) => {
  if (!buffers.has(file)) buffers.set(file, fetch(file).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  return buffers.get(file);
};

/** Call from a tap: starts the audio, and whatever music is waiting. */
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext(); effects = ctx.createGain(); music = ctx.createGain(); effects.connect(ctx.destination); music.connect(ctx.destination);
    apply(); for (const name in SFX) takes(name).forEach(fetchSound);
  }
  if (ctx.state !== 'running') ctx.resume();
  if (wanted && playing?.name !== wanted) tune(wanted);
}

function apply() { if (!ctx) return; effects.gain.value = store.sound ? 1 : 0; music.gain.value = store.music ? MUSIC_VOLUME : 0; }
export function toggle(which) { store[which] = !store[which]; save(); apply(); return store[which]; }

export function sound(name, { volume = 1, rate = 1 } = {}) {
  if (!SFX[name]) { console.warn(`no sound called ${name}`); return; }
  if (!ctx || !store.sound || ctx.currentTime - (last.get(name) ?? -1) < 0.045) return;
  last.set(name, ctx.currentTime);
  const loud = SFX[name][1], files = takes(name);
  fetchSound(files[Math.floor(Math.random() * files.length)]).then((buffer) => {
    if (!buffer) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = loud * volume; s.connect(g).connect(effects); s.start();
  });
}

function start(name, file, once) {
  const el = new Audio(`${base}music/${file}.mp3`), gain = ctx.createGain(); el.crossOrigin = 'anonymous'; ctx.createMediaElementSource(el).connect(gain).connect(music);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6); el.play().catch(() => {});
  const track = { name, el, gain, file }; playing = track;
  el.ontimeupdate = () => { // the other take of the tune takes over before this one ends
    if (playing !== track || !el.duration || el.currentTime < el.duration - FADE) return;
    el.ontimeupdate = null; if (once) return;
    const list = TUNES[name]; fadeOut(track, FADE); start(name, list[(list.indexOf(file) + 1) % list.length]);
  };
}

function fadeOut({ el, gain }, seconds) {
  gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime); gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  setTimeout(() => { el.pause(); el.removeAttribute('src'); el.load(); }, seconds * 1000 + 100);
}

/** Plays a place's music until another is asked for; victory and defeat play once. */
export function tune(name) {
  wanted = name; if (!ctx || playing?.name === name) return;
  if (playing) fadeOut(playing, 0.8);
  const list = TUNES[name]; start(name, list[Math.floor(Math.random() * list.length)], list.length === 1);
}

document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
