"""python tools/audio/make_sfx.py [name ...]
Makes public/audio/sfx/*.mp3. The comic sounds are synthesised right here; hits, steps and hinges are layered from
Kenney's CC0 recordings (kenney.nl): set KENNEY to the folder that holds his audio packs. Needs numpy, scipy,
soundfile and ffmpeg."""
import glob, os, subprocess, sys, zlib
import numpy as np, scipy.signal as sig, soundfile as sf

SR, TAU = 44100, 2 * np.pi
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'public', 'audio', 'sfx')
KENNEY = os.environ.get('KENNEY', '')
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def phase(f, d): return TAU * np.cumsum(np.broadcast_to(f, int(d * SR))) / SR
def curve(points, d): x, y = zip(*points); return np.interp(np.linspace(0, 1, int(d * SR)), x, y)
def shape(d, attack=.005, release=.05):
    n = int(d * SR); e = np.ones(n); a, r = max(1, int(attack * SR)), max(1, int(release * SR)); e[:a] = np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r) ** 1.5; return e
def noise(d): return rng.standard_normal(int(d * SR))
def band(x, lo, hi, order=2): return sig.sosfilt(sig.butter(order, [lo, min(hi, SR / 2.1)], 'band', fs=SR, output='sos'), x)
def low(x, hz, order=2): return sig.sosfilt(sig.butter(order, hz, 'low', fs=SR, output='sos'), x)
def high(x, hz, order=2): return sig.sosfilt(sig.butter(order, hz, 'high', fs=SR, output='sos'), x)
def norm(x, peak=.89): return x * peak / (np.abs(x).max() + 1e-9)

def mix(*layers):
    """Layers of (samples, gain, start in seconds)."""
    n = max(int(s * SR) + len(x) for x, _, s in layers); y = np.zeros(n)
    for x, g, s in layers: k = int(s * SR); y[k:k + len(x)] += norm(x, 1) * g
    return y

def rec(pack, name, i=0, rate=1.0):
    """A take of one of Kenney's recordings, silence cut off, played faster or slower."""
    files = sorted(glob.glob(os.path.join(KENNEY, pack, 'Audio', '**', name + '*.ogg'), recursive=True))
    if not files: raise SystemExit(f'{pack}/{name} not found: set KENNEY to the folder with Kenney\'s audio packs')
    x, sr = sf.read(files[i % len(files)]); x = x.mean(1) if x.ndim > 1 else x
    x = np.interp(np.arange(0, len(x) - 1, rate * sr / SR), np.arange(len(x)), x)
    on = np.flatnonzero(np.abs(x) > np.abs(x).max() * .02); return x[max(0, on[0] - 40):on[-1] + 400]

def sweep(d, points, width=.5, attack=.3):
    """Air rushing past: noise through a band that moves. points: centre in Hz over time."""
    x, f, y = noise(d), curve(points, d), np.zeros(int(d * SR)); step = 512; zi = None
    for k in range(0, len(x), step):
        c = f[min(k, len(f) - 1)]; sos = sig.butter(2, [c * (1 - width / 2), min(c * (1 + width / 2), SR / 2.2)], 'band', fs=SR, output='sos')
        zi = np.zeros((sos.shape[0], 2)) if zi is None else zi; y[k:k + step], zi = sig.sosfilt(sos, x[k:k + step], zi=zi)
    e = np.sin(np.pi * np.linspace(0, 1, len(y)) ** (np.log(.5) / np.log(attack))) ** 1.5; return y * e

def whistle(points, d, vib=6.5):
    t = t_(d); f = curve(points, d) * (1 + .012 * np.sin(TAU * vib * t)); p = phase(f, d)
    return (np.sin(p) + .18 * np.sin(2 * p) + .06 * np.sin(3 * p) + .05 * band(noise(d), 900, 5000)) * shape(d, .03, .09)

def bell(f, d=1.0, tone=(1, 2.76, 5.4), fall=5): t = t_(d); return sum(np.sin(TAU * f * k * t) * np.exp(-fall * (1 + .7 * i) * t) / (1 + i * 1.6) for i, k in enumerate(tone)) * shape(d, .002, .05)
def marimba(f, d=.35): t = t_(d); return (np.sin(TAU * f * t) * np.exp(-11 * t) + .35 * np.sin(TAU * f * 3.93 * t) * np.exp(-34 * t)) * shape(d, .002, .03)

VOWELS = {'a': (850, 1400, 2900), 'e': (560, 2100, 2900), 'i': (330, 2700, 3500), 'u': (380, 900, 2500), 'm': (270, 1000, 2200)}
def voice(f0, vowel, d, size=1.35, rough=0, attack=.02, release=.07):
    """A small creature: a hummed tone shaped by the resonances of a small mouth. f0 and vowel over time."""
    n = int(d * SR); t = t_(d); f = curve(f0, d) * (1 + .018 * np.sin(TAU * 6.2 * t)); p = phase(f, d)
    F = np.array([VOWELS[v] for _, v in vowel], float) * size; at = [k for k, _ in vowel]; x = np.linspace(0, 1, n); F = np.array([np.interp(x, at, F[:, i]) for i in range(3)])
    y = np.zeros(n)
    for h in range(1, 26):
        fh = f * h; gain = sum(a * np.exp(-((fh - F[i]) / (90 * size + .09 * F[i])) ** 2) for i, a in enumerate((1, .6, .3))) + .02; y += gain * np.sin(h * p) * (fh < 15000) / h ** .35
    if rough: y = np.tanh(y * (1 + rough * 3)) + rough * .25 * band(noise(d), 1500, 6000) * np.abs(y)
    return (y + .02 * band(noise(d), 2000, 8000)) * shape(d, attack, release)

def brass(f, d, bright=(.3, 1), attack=.03, bend=0, vib=0):
    """bright: how open the tone is at the start and at its fullest (a plunger mute going wah)."""
    t = t_(d); fr = f * (1 + bend * np.linspace(0, 1, len(t)) ** 2) * (1 + vib * np.sin(TAU * 5.5 * t)); p = phase(fr, d); u = np.linspace(0, 1, len(t))
    cut = 700 + 3600 * (bright[0] + (bright[1] - bright[0]) * np.sin(np.pi * np.minimum(1, u * 1.25) ** .7))
    return sum(np.sin(h * p) / h * 1 / (1 + (h * fr / cut) ** 4) for h in range(1, 24)) * shape(d, attack, .1)

def cymbal(d=1.1): t = t_(d); return high(noise(d), 5000) * np.exp(-4.5 * t)
def drop(f0, f1, d): return np.sin(phase(curve([(0, f0), (.25, f1 + (f0 - f1) * .25), (1, f1)], d), d)) * np.exp(-5 * t_(d) / d) * shape(d, .002, .03)
def flames(d): t = t_(d); crack = np.zeros(len(t)); crack[rng.integers(0, len(t), int(45 * d))] = rng.uniform(.3, 1, int(45 * d)); return low(noise(d), 900) * (1 + .3 * low(rng.standard_normal(len(t)), 14) * 12) + .5 * band(noise(d), 900, 3200) * .5 + 4 * band(np.convolve(crack, np.exp(-np.arange(200) / 30), 'same'), 1200, 7000)
def arp(notes, gap, d=.8, fall=6): return mix(*[(bell(f, d, fall=fall), 1 - .04 * i, i * gap) for i, f in enumerate(notes)])

N = lambda semis, base=523.25: base * 2 ** (semis / 12)
IMP, FOL, RPG = 'Impact Sounds', 'Foley Sounds', 'RPG Audio'

def spring(d=.95):
    t = t_(d); f = 205 * (1 + .55 * np.exp(-2.2 * t) * np.sin(TAU * (17 - 6 * t) * t)) * (1 + .35 * t); p = phase(f, d)
    return np.tanh(1.8 * (np.sin(p) + .5 * np.sin(2.01 * p) + .3 * np.sin(3.98 * p))) * np.exp(-3.6 * t) * shape(d, .003, .1)

def chicken():
    bok = lambda f, d: voice([(0, f * .8), (.3, f * 1.15), (1, f * .75)], [(0, 'u'), (1, 'a')], d, 1.2, .7, .008, .04)
    return mix((bok(430, .10), .7, 0), (bok(450, .10), .7, .2), (bok(440, .09), .75, .37), (voice([(0, 480), (.25, 1020), (.7, 900), (1, 560)], [(0, 'u'), (.2, 'a'), (1, 'a')], .46, 1.15, .9, .01, .12), 1, .52))

def crowd():
    out = []
    for i in range(9): f = rng.uniform(420, 760); out.append((voice([(0, f * .8), (.35, f * 1.3), (1, f * .95)], [(0, 'i'), (.2, 'e'), (1, 'i')], rng.uniform(.8, 1.15), rng.uniform(1.2, 1.5)), rng.uniform(.5, 1), rng.uniform(0, .16)))
    for i in range(26): out.append((band(noise(.03), 900, 4200) * np.exp(-t_(.03) * 160), rng.uniform(.15, .4), rng.uniform(.25, 1.5)))
    return mix(*out)

SOUNDS = {
    'tap': [lambda: marimba(N(7), .2)],
    'select': [lambda: mix((marimba(N(0)), 1, 0), (marimba(N(7)), 1, .07)), lambda: mix((marimba(N(2)), 1, 0), (marimba(N(9)), 1, .07))],
    'step_grass': [lambda i=i: rec(IMP, 'footstep_grass', i) for i in range(4)], 'step_snow': [lambda i=i: rec(IMP, 'footstep_snow', i) for i in range(4)], 'step_stone': [lambda i=i: rec(IMP, 'footstep_concrete', i) for i in range(4)],
    'land': [lambda i=i: mix((rec(IMP, 'impactSoft_medium', i), 1, 0), (rec(IMP, 'footstep_wood', i), .5, 0)) for i in range(4)],
    'drop': [lambda i=i: mix((rec(IMP, 'impactWood_medium', i), 1, 0), (marimba(N(-12 + 2 * i), .15), .25, 0)) for i in range(3)],
    'hoof': [lambda i=i: mix((rec(IMP, 'impactWood_light', i, .8), 1, 0), (rec(IMP, 'impactWood_light', i + 1, .95), .8, .085)) for i in range(4)],
    'swing': [lambda i=i: sweep(.26, [(0, 900 + 150 * i), (.5, 2600), (1, 1200)], .6, .55) for i in range(3)],
    'whoosh': [lambda: sweep(.7, [(0, 400), (.45, 1700), (1, 350)], .7, .45), lambda: sweep(.6, [(0, 500), (.5, 2100), (1, 450)], .7, .5)],
    'slash': [lambda i=i: mix((rec(FOL, 'Swords/swordMetal', i), .9, 0), (rec(IMP, 'impactPunch_medium', i), .8, .005)) for i in range(3)],
    'bonk': [lambda i=i: mix((rec(FOL, 'Swords/hitHelmet', i, .8), .7, 0), (rec(IMP, 'impactPunch_heavy', i), .8, 0), (marimba(N(-17 + 3 * i), .3), .8, 0)) for i in range(4)],
    'thud': [lambda i=i: mix((rec(IMP, 'impactSoft_heavy', i, .85), 1, 0), (drop(130, 42, .45), .9, 0)) for i in range(3)],
    'bodyfall': [lambda i=i: mix((rec(IMP, 'impactSoft_heavy', i + 2), 1, .0), (rec(IMP, 'impactSoft_medium', i), .6, .13), (rec(RPG, 'dropLeather'), .5, .02)) for i in range(2)],
    'poof': [lambda i=i: mix((low(noise(.5), 1500 + 500 * i) * np.exp(-9 * t_(.5)) * shape(.5, .012, .1), 1, 0), (drop(260, 90, .16), .7, 0)) for i in range(2)],
    'pop': [lambda i=i: np.sin(phase(curve([(0, 260 + 60 * i), (1, 1150 + 160 * i)], .075), .075)) * shape(.075, .003, .02) for i in range(3)],
    'twinkle': [lambda: arp([N(28), N(35), N(40)], .06, .6, 7), lambda: arp([N(31), N(36), N(43)], .06, .6, 7)],
    'throw': [lambda i=i: sweep(.3, [(0, 500), (1, 1900 + 300 * i)], .5, .4) for i in range(2)],
    'magic': [lambda i=i: mix((arp([N(k + 2 * i) for k in (12, 16, 19, 24, 28, 31, 36)], .075, .9, 5), 1, 0), (sweep(1.0, [(0, 1500), (1, 6500)], .4, .6), .35, 0)) for i in range(2)],
    'ice': [lambda i=i: mix((arp([N(k) for k in (36, 31 + i, 33, 26, 28, 21)], .045, .5, 9), .8, .1), (sweep(.45, [(0, 6500), (1, 2500)], .5, .3), .5, 0), (rec(IMP, 'impactGlass_light', i), .6, .28)) for i in range(2)],
    'shatter': [lambda i=i: mix((rec(IMP, 'impactGlass_heavy', i), 1, 0), (rec(IMP, 'impactGlass_medium', i + 1, 1.2), .7, .05), (rec(IMP, 'impactGlass_light', i, 1.3), .5, .14)) for i in range(3)],
    'snow': [lambda i=i: mix((rec(IMP, 'footstep_snow', i, .75), 1, 0), (rec(IMP, 'impactSoft_medium', i), .8, 0)) for i in range(3)],
    'fire': [lambda i=i: mix((flames(.95) * np.sin(np.pi * np.linspace(0, 1, int(.95 * SR)) ** .5) ** .8, 1, 0), (sweep(.8, [(0, 250), (.4, 900 + 150 * i), (1, 300)], .8, .35), .9, 0)) for i in range(2)],
    'boom': [lambda i=i: mix((drop(150, 38, .8), 1, 0), (low(noise(.8), 1100) * np.exp(-6 * t_(.8)) * shape(.8, .003, .1), .9, 0), (flames(.7) * np.exp(-3 * t_(.7)), .4, .08)) for i in range(2)],
    'puff': [lambda: sweep(.5, [(0, 700), (1, 2300)], .5, .75)],
    'hint': [lambda: arp([N(16), N(23)], .1, .8, 5)],
    'check': [lambda: mix((marimba(N(0), .3), 1, 0), (marimba(N(6), .3), 1, .13), (marimba(N(0), .3), 1, .26), (marimba(N(6), .4), 1, .39))],
    'coin': [lambda i=i: mix((bell(N(23 + i), .12, fall=9), .7, 0), (bell(N(28 + i), .6, fall=7), 1, .065)) for i in range(4)],
    'star': [lambda i=i: mix((arp([N(12 + 4 * i), N(16 + 4 * i), N(19 + 4 * i), N(24 + 4 * i)], .055, 1.1, 4), 1, 0), (cymbal(.7), .15, .16)) for i in range(3)],
    'chest': [lambda: mix((rec(RPG, 'metalLatch'), .7, 0), (rec(RPG, 'creak', 1), .6, .15), (arp([N(k) for k in (0, 4, 7, 12, 16, 19, 24)], .07, 1.2, 4), 1, .5), (cymbal(1.2), .2, .95))],
    'lock': [lambda: mix((rec(RPG, 'metalLatch'), 1, 0), (rec(RPG, 'metalClick'), .8, .1), (rec(RPG, 'metalLatch'), .7, .2))],
    'chicken': [chicken], 'yay': [crowd], 'boing': [spring],
    'whistle_up': [lambda: whistle([(0, 520), (.15, 560), (1, 2300)], .75)], 'whistle_down': [lambda: whistle([(0, 2100), (.1, 2050), (1, 480)], 1.0)],
    'splat': [lambda: mix((low(noise(.28), 1700) * np.exp(-16 * t_(.28)), 1, 0), (sweep(.22, [(0, 2600), (1, 380)], .5, .15), .9, .01), (rec(IMP, 'impactSoft_heavy', 1), .9, 0), (drop(420, 85, .2), .5, 0))],
    'laugh': [lambda: mix(*[(voice([(0, f * .95), (.3, f * 1.1), (1, f * .85)], [(0, 'e'), (1, 'i')], .105, 1.45, 0, .012, .04), 1 - .1 * i, i * .125) for i, f in enumerate((620, 690, 640, 590, 540, 500))])],
    'uhuh': [lambda: mix((voice([(0, 400), (1, 385)], [(0, 'm'), (.5, 'u'), (1, 'm')], .17, 1.2, 0, .02, .05), 1, 0), (voice([(0, 330), (1, 270)], [(0, 'm'), (.4, 'u'), (1, 'm')], .27, 1.2, 0, .02, .1), 1, .24))],
    'wahh': [lambda: voice([(0, 520), (.12, 830), (.5, 720), (1, 380)], [(0, 'u'), (.15, 'a'), (1, 'a')], 1.15, 1.35, .15, .02, .75)],
    'tada': [lambda: mix(*[(brass(N(k, 261.63), .13), .7, 0) for k in (0, 4, 7, 12)], *[(brass(N(k, 261.63), 1.0, (.6, 1.1), .02, 0, .006), .8, .19) for k in (0, 4, 7, 12, 16)], (cymbal(1.2), .5, .19))],
    'gong': [lambda: mix((sum(np.sin(TAU * f * t_(1.3)) * np.exp(-k * t_(1.3)) * a for f, k, a in ((392, 3.2, 1), (1043, 4.5, .7), (1710, 6, .5), (2650, 8, .4), (4120, 12, .3))) * shape(1.3, .001, .1), 1, 0), (rec(IMP, 'impactMetal_heavy', 1), .8, 0), (rec(FOL, 'Swords/hitHelmet', 2, .7), .6, 0))],
    'trombone': [lambda: mix((brass(233, .34, (.05, .8), .04, -.03), 1, 0), (brass(220, .34, (.05, .8), .04, -.03), 1, .42), (brass(207.6, .34, (.05, .8), .04, -.03), 1, .84), (brass(196, 1.15, (.05, .8), .05, -.09, .02), 1, 1.26))],
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or SOUNDS
    for name in want:
        for i, make in enumerate(SOUNDS[name], 1):
            rng = np.random.default_rng(zlib.crc32(f'{name}{i}'.encode())); x = norm(np.nan_to_num(make())); x = np.concatenate([x, np.zeros(400)]); path = os.path.join(OUT, f'{name}_{i}')
            sf.write(path + '.wav', x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path + '.wav', '-ac', '1', '-b:a', '96k', '-map_metadata', '-1', path + '.mp3'], check=True); os.remove(path + '.wav')
            e = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
            print(f'{name}_{i}: {len(x) / SR:.2f} s, rms {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):.0f} dB, centre {(e * f).sum() / e.sum():.0f} Hz')
