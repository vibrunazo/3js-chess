// Starts the game and swaps between its two screens: the map and a match.
import * as THREE from 'three';
import { unlock } from './audio.js';
import { loadBasics } from './game/assets.js';
import { Actor } from './game/actor.js';
import { clock, dropAll, tick } from './game/clock.js';
import { WorldMap } from './game/map.js';
import { Drill } from './game/drill.js';
import { Match } from './game/match.js';
import { nextStar, opponentElo, store } from './progress.js';
import { Ui } from './ui/ui.js';

// for development: ?debug&village=orcs&star=2&speed=6&move=beam&end=burst&trick=lock&grand=1 or ?debug&mission=rook&round=2
const debug = new URLSearchParams(location.search);

class App {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.ui = new Ui(this, document.getElementById('ui')); this.curtain = document.getElementById('curtain'); this.ray = new THREE.Raycaster(); this.screen = null;
    Actor.symbols = store.symbols; addEventListener('resize', () => this.resize()); this.#listen();
    if (debug.has('debug')) { globalThis.app = this; this.clock = clock; clock.base = +(debug.get('speed') ?? 1); const set = {}; for (const k of ['move', 'end', 'trick']) if (debug.get(k)) set[k] = debug.get(k); if (debug.get('grand')) set.grand = debug.get('grand') === '1'; if (Object.keys(set).length) this.fight = set; }
  }

  async start() {
    if (globalThis.Capacitor) import('./phone.js').then((m) => m.listen(this)); // in the Android app
    await loadBasics(); let last = performance.now();
    const frame = (now) => { requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; if (this.paused) return; this.step(real); if (this.screen) this.#pace(now); };
    requestAnimationFrame(frame); this.resize();
    if (debug.has('debug') && debug.get('mission')) await this.train(debug.get('mission'), +(debug.get('round') ?? 1)); else if (debug.has('debug') && debug.get('village')) await this.attack(debug.get('village'), +(debug.get('star') ?? 0)); else await this.toMap();
  }

  /** One picture, `real` seconds after the last one. tools/dev/fights.mjs pauses the game and calls this itself. */
  step(real, draw = true) { const dt = tick(real); if (!this.screen) return; this.screen.update(dt); if (!draw) return; this.renderer.render(this.screen.scene, this.screen.camera); this.screen.overlay?.render(this.renderer, dt, real); }

  /** Slow devices get fewer pixels rather than a slide show. */
  #pace(now) {
    this.frames = (this.frames ?? 0) + 1; this.since ??= now; if (now - this.since < 2500) return;
    const fps = this.frames / (now - this.since) * 1000; this.frames = 0; this.since = now;
    if (fps < 32 && this.sharp > 0.75 && !document.hidden) { this.sharp = Math.max(0.75, this.sharp * 0.8); this.resize(); } else if (fps < 24 && !document.hidden && this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.screen.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
  }

  resize() {
    this.width = innerWidth; this.height = innerHeight; this.sharp ??= Math.min(devicePixelRatio, 2);
    this.renderer.setPixelRatio(this.sharp); this.renderer.setSize(this.width, this.height, false); this.screen?.resize(this.width, this.height);
  }

  /** Closes the curtain, swaps the screen, opens it again. */
  async #show(make, begin) {
    if (this.changing) return; this.changing = true; this.curtain.classList.add('shut'); await new Promise((r) => setTimeout(r, this.screen ? 460 : 0));
    this.screen?.close(); dropAll(); this.screen = null; this.ui.root.replaceChildren();
    const next = make(); await next.open(); next.resize(this.width, this.height); this.screen = next; next.update(0.001); this.renderer.compile(next.scene, next.camera); this.renderer.render(next.scene, next.camera);
    this.curtain.classList.remove('shut'); this.changing = false; begin(next);
  }

  toMap(from = null, news = false) { return this.#show(() => new WorldMap(this), (m) => m.begin(news ? from : null)).catch(this.#fail); }

  /** Attacks a village; a game that was left there goes on where it was. */
  attack(id, star = 0) {
    this.screen?.dive?.(); const old = store.match, go = !star && old?.id === id && old.army === store.army ? old : { id, star: star || nextStar(id), elo: opponentElo(id, star || undefined) };
    return this.#show(() => new Match(this, go), (m) => m.begin()).catch(this.#fail);
  }

  /** Starts a round of a side mission: the next one, or the one that is asked for. fen: the same start again. */
  train(id, round = undefined, fen = null) { return this.#show(() => new Match(this, { drill: new Drill(id, round, fen) }), (m) => m.begin()).catch(this.#fail); }

  /** Back to the map, with the missions laid out over it. */
  toMissions() { return this.#show(() => new WorldMap(this), (m) => { m.begin(); this.ui.missions(); }).catch(this.#fail); }

  #fail = (error) => { console.error(error); this.failed = String(error?.stack ?? error); this.changing = false; };

  #listen() {
    const view = this.renderer.domElement, aim = (e) => { this.ray.setFromCamera(new THREE.Vector2(e.clientX / this.width * 2 - 1, 1 - e.clientY / this.height * 2), this.screen.camera); return this.ray.ray; };
    addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true); let finger = null;
    view.addEventListener('pointerdown', (e) => { if (!this.screen || finger !== null) return; finger = e.pointerId; view.setPointerCapture(finger); this.down = [e.clientX, e.clientY]; this.moved = false; this.screen.press(aim(e), e.clientX, e.clientY); });
    view.addEventListener('pointermove', (e) => { if (e.pointerId !== finger || !this.screen) return; if (!this.moved && Math.hypot(e.clientX - this.down[0], e.clientY - this.down[1]) < 12) return; this.moved = true; this.screen.pull(aim(e), e.clientX, e.clientY); });
    const up = (e) => { if (e.pointerId !== finger) return; finger = null; this.screen?.release(aim(e), e.clientX); }; view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; this.screen?.cancel(); } }); // the system took the finger: nothing was meant
    addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
  }
}

new App().start().catch((e) => { console.error(e); });
