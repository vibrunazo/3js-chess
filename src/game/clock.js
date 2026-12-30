// Game time. Everything that moves runs on it, so a tap can speed a battle up, a test can run the whole game fast,
// and leaving a match can drop all that is still going on with one call.
export const clock = { now: 0, base: 1, hurry: 1, slow: 1, tempo: 1 };
const jobs = new Set(); let still = 0;

export const ease = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 2,
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce(t) {
    if (t < 1 / 2.75) return 7.56 * t * t;
    if (t < 2 / 2.75) return 7.56 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.56 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.56 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};

/** Advances game time by real seconds and returns the game seconds that went by. */
export function tick(real) {
  let dt = Math.min(real, 0.1) * clock.base * clock.hurry * clock.slow * clock.tempo;
  if (still > 0) { still -= real * clock.base * clock.hurry; dt *= 0.03; }
  clock.now += dt;
  for (const job of [...jobs]) if (jobs.has(job)) job(dt);
  return dt;
}

/** Calls fn with 0..1 for `seconds`; resolves at the end. A dropped tween never resolves, which ends its story. */
export function tween(seconds, fn, curve = ease.smooth) {
  return new Promise((done) => {
    let t = 0;
    const job = (dt) => {
      t = seconds > 0 ? Math.min(1, t + dt / seconds) : 1;
      fn?.(curve(t), t);
      if (t >= 1) { jobs.delete(job); done(); }
    };
    jobs.add(job);
  });
}

export const wait = (seconds) => tween(seconds, null);

/** Calls fn(dt) every frame until the returned function is called. */
export function every(fn) { jobs.add(fn); return () => jobs.delete(fn); }

/** Everything stands still for a moment: the weight of a blow. */
export function hold(seconds) { still = Math.max(still, seconds); }

/** Drops everything that is still running. */
export function dropAll() { jobs.clear(); clock.hurry = clock.slow = clock.tempo = 1; still = 0; }

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
