"""python tools/audio/make_sfx.py [name ...]
Makes public/audio/sfx/*.mp3. Blows, blasts and power are synthesised right here; steps, hooves, glass and hinges are
layered from Kenney's CC0 recordings (kenney.nl): set KENNEY to the folder that holds his audio packs. Needs numpy,
scipy, soundfile and ffmpeg."""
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

def grit(x, much=3): return np.tanh(norm(x, 1) * much)
def fall(d, k): return np.exp(-k * t_(d))
def hall(x, long=.8, wet=.35, dark=5000):
    """The echo of a big place."""
    n = int(long * SR); room = low(rng.standard_normal(n), dark) * np.exp(-np.arange(n) / SR * 6.9 / long); y = np.concatenate([x, np.zeros(n)]); y[:-1] += wet * norm(sig.fftconvolve(x, room), np.abs(x).max()); return y
def saw(f, d, voices=(1, 1.007, .993), top=22):
    """Several strings or oscillators a little out of tune; f in Hz, over time if you like."""
    f = np.broadcast_to(f, int(d * SR)); return sum(sum(np.sin(h * phase(f * v, d) + 2.1 * i) / h * (f * h < 14000) for h in range(1, top)) for i, v in enumerate(voices))
def metal(freqs, d, k=6): t = t_(d); return sum(np.sin(TAU * f * t + i) * np.exp(-k * (1 + .35 * i) * t) / (1 + .3 * i) for i, f in enumerate(freqs)) * shape(d, .001, .05)
def taiko(f=78, d=.6): return mix((grit(drop(f * 2.3, f, d), 2), 1, 0), (low(noise(.08), 1800) * fall(.08, 60), .5, 0), (metal([f * 3.6, f * 5.3], .2, 26), .15, 0))
def blast(d=1.4, start=4200, end=160, k=3.2):
    """Fire tearing the air: noise whose top closes slowly."""
    x, f, y = noise(d), np.geomspace(start, end, int(d * SR)), np.zeros(int(d * SR)); step = 512; zi = np.zeros((1, 2))
    for i in range(0, len(x), step): y[i:i + step], zi = sig.sosfilt(sig.butter(2, f[i], 'low', fs=SR, output='sos'), x[i:i + step], zi=zi)
    return y * fall(d, k) * shape(d, .003, .1)
def flutter(x, slow, fast, deep=.6): return x * (1 - deep * (.5 + .5 * np.sin(TAU * np.cumsum(np.linspace(slow, fast, len(x))) / SR)))
def orch(notes, d, attack=.012): return sum(brass(N(k, 130.81), d, (.75, 1.25), attack) for k in notes)

def deep_laugh():
    return hall(mix(*[(voice([(0, f), (.25, f * 1.16), (1, f * .8)], [(0, 'a'), (.6, 'a'), (1, 'u')], .15, .92, .55, .012, .05), 1 - .09 * i, i * .185) for i, f in enumerate((128, 136, 128, 118, 106))]), .9, .3, 2500)

SOUNDS = {
    'tap': [lambda: mix((metal([1900, 3150], .07, 60), 1, 0), (high(noise(.02), 3000) * fall(.02, 200), .5, 0))],
    'select': [lambda i=i: hall(mix((sweep(.3, [(0, 700), (1, 5200)], .5, .7), .8, 0), (metal([1318 * (1 + .12 * i), 1976 * (1 + .12 * i), 3950], .4, 9), .55, .1), (drop(300, 90, .14), .7, .08)), .4, .25) for i in range(2)],
    'step_grass': [lambda i=i: rec(IMP, 'footstep_grass', i) for i in range(4)],
    'step_snow': [lambda i=i: rec(IMP, 'footstep_snow', i) for i in range(4)],
    'step_stone': [lambda i=i: rec(IMP, 'footstep_concrete', i) for i in range(4)],
    'land': [lambda i=i: mix((rec(IMP, 'impactSoft_medium', i), 1, 0), (rec(IMP, 'footstep_wood', i), .5, 0)) for i in range(4)],
    'drop': [lambda i=i: mix((rec(IMP, 'impactWood_medium', i), 1, 0), (marimba(N(-12 + 2 * i), .15), .25, 0)) for i in range(3)],
    'hoof': [lambda i=i: mix((rec(IMP, 'impactWood_light', i, .8), 1, 0), (rec(IMP, 'impactWood_light', i + 1, .95), .8, .085)) for i in range(4)],
    'swing': [lambda i=i: sweep(.26, [(0, 900 + 150 * i), (.5, 2600), (1, 1200)], .6, .55) for i in range(3)],
    'whoosh': [lambda: sweep(.7, [(0, 400), (.45, 1700), (1, 350)], .7, .45), lambda: sweep(.6, [(0, 500), (.5, 2100), (1, 450)], .7, .5)],
    'slash': [lambda i=i: mix((rec(FOL, 'Swords/swordMetal', i), .9, 0), (rec(IMP, 'impactPunch_medium', i), .8, .005)) for i in range(3)],
    'bodyfall': [lambda i=i: mix((rec(IMP, 'impactSoft_heavy', i + 2), 1, .0), (rec(IMP, 'impactSoft_medium', i), .6, .13), (rec(RPG, 'dropLeather'), .5, .02)) for i in range(2)],
    'twinkle': [lambda: arp([N(28), N(35), N(40)], .06, .6, 7), lambda: arp([N(31), N(36), N(43)], .06, .6, 7)],
    'ice': [lambda i=i: mix((arp([N(k) for k in (36, 31 + i, 33, 26, 28, 21)], .045, .5, 9), .8, .1), (sweep(.45, [(0, 6500), (1, 2500)], .5, .3), .5, 0), (rec(IMP, 'impactGlass_light', i), .6, .28)) for i in range(2)],
    'shatter': [lambda i=i: mix((rec(IMP, 'impactGlass_heavy', i), 1, 0), (rec(IMP, 'impactGlass_medium', i + 1, 1.2), .7, .05), (rec(IMP, 'impactGlass_light', i, 1.3), .5, .14)) for i in range(3)],
    'fire': [lambda i=i: mix((flames(.95) * np.sin(np.pi * np.linspace(0, 1, int(.95 * SR)) ** .5) ** .8, 1, 0), (sweep(.8, [(0, 250), (.4, 900 + 150 * i), (1, 300)], .8, .35), .9, 0)) for i in range(2)],
    'boom': [lambda i=i: mix((drop(150, 38, .8), 1, 0), (low(noise(.8), 1100) * np.exp(-6 * t_(.8)) * shape(.8, .003, .1), .9, 0), (flames(.7) * np.exp(-3 * t_(.7)), .4, .08)) for i in range(2)],
    'hint': [lambda: arp([N(16), N(23)], .1, .8, 5)],
    'check': [lambda: hall(mix((taiko(82, .4), 1, 0), (taiko(82, .4), .8, .17), (taiko(66, .7), 1, .34), (orch((0, 6, 12), .34), .5, 0), (orch((1, 7, 13), .8), .6, .34)), .8, .3)],
    'coin': [lambda i=i: mix((bell(N(23 + i), .12, fall=9), .7, 0), (bell(N(28 + i), .6, fall=7), 1, .065)) for i in range(4)],
    'star': [lambda i=i: hall(mix((taiko(74, .6), 1, 0), (blast(.5, 7000, 900, 8), .5, 0), (metal([N(12 + 2 * i), N(19 + 2 * i), N(24 + 2 * i), N(31 + 2 * i)], 1.0, 4), .7, .02), (orch((0 + 2 * i, 7 + 2 * i, 12 + 2 * i), .5), .4, 0)), .9, .35) for i in range(3)],
    'chest': [lambda: hall(mix((flutter(low(noise(.55), 220, 3), 18, 30, .6) * np.linspace(.3, 1, int(.55 * SR)), .8, 0), (metal([410, 730, 1230], .15, 25), .5, .02), (metal([430, 770, 1290], .15, 25), .5, .2), (metal([460, 810, 1350], .15, 25), .5, .36), (grit(drop(200, 36, .7), 5), 1, .5), (blast(.9, 8000, 900, 4), .8, .5)), .9, .3)],
    'lock': [lambda: mix((rec(RPG, 'metalLatch'), 1, 0), (rec(RPG, 'metalClick'), .8, .1), (rec(RPG, 'metalLatch'), .7, .2))],
    'laugh': [deep_laugh],
    'gong': [lambda: hall(mix((sum(np.sin(TAU * 98 * k * t_(2.4) + i) * np.exp(-(1.1 + .28 * i) * t_(2.4)) * (1 - .8 * np.exp(-t_(2.4) * (22 - i))) * a for i, (k, a) in enumerate(((1, 1), (1.47, .8), (2.09, .75), (2.76, .6), (3.52, .5), (4.4, .45), (5.63, .35), (7.2, .28), (9.1, .2)))) * shape(2.4, .002, .3), 1, 0), (taiko(62, .5), .8, 0)), 1.2, .3)],
    'no': [lambda: mix((taiko(95, .22), 1, 0), (taiko(80, .3), 1, .13), (saw(curve([(0, 98), (1, 92)], .3), .3) * shape(.3, .01, .15), .25, .0))],
    'blink': [lambda i=i: mix((np.sin(phase(curve([(0, 3400 + 500 * i), (.4, 900), (1, 260)], .11), .11)) * shape(.11, .002, .05), .55, 0), (sweep(.14, [(0, 6500), (1, 1300)], .7, .15), 1, 0)) for i in range(3)],
    'dash': [lambda i=i: mix((sweep(.34, [(0, 900 + 200 * i), (.25, 5200), (1, 700)], .8, .22), 1, 0), (drop(190, 55, .2), .75, 0)) for i in range(3)],
    'hit': [lambda i=i: mix((grit(drop(250 - 20 * i, 62, .2), 4), 1, 0), (band(noise(.12), 500, 4200) * fall(.12, 42), .9, 0), (high(noise(.015), 2500) * fall(.015, 250), .6, 0)) for i in range(4)],
    'hit_big': [lambda i=i: hall(mix((grit(drop(210 - 25 * i, 34, .7), 5), 1, 0), (blast(.6, 5200, 260, 9), .95, 0), (grit(drop(420, 70, .12), 6), .6, 0)), .9, .3, 2500) for i in range(3)],
    'slash_big': [lambda i=i: hall(mix((sweep(.3, [(0, 1800), (.3, 8200), (1, 2400)], .6, .25), 1, 0), (metal([2093 + 130 * i, 3322, 4811, 6920, 8544], .8, 6), .5, .03), (grit(drop(240, 45, .4), 3), .75, .04)), .7, .3) for i in range(2)],
    'shing': [lambda i=i: hall(mix((metal([2650 + 210 * i, 4120, 5480, 7350, 9100], 1.0, 4) * np.minimum(1, t_(1.0) / .07), 1, .04), (sweep(.22, [(0, 2500), (1, 9000)], .4, .8), .8, 0)), .6, .25, 9000) for i in range(2)],
    'clang': [lambda i=i: hall(mix((metal([830 + 90 * i, 1710, 2380, 3560, 4900, 6650], .8, 6), 1, 0), (high(noise(.05), 2500) * fall(.05, 90), .9, 0), (grit(drop(260, 80, .12), 3), .6, 0)), .6, .25) for i in range(3)],
    'dissolve': [lambda i=i: hall(mix((sweep(.75, [(0, 7500), (1, 900)], .5, .15), .9, 0), *[(metal([rng.uniform(1800, 5200)], .3, 14), .3, rng.uniform(0, .5)) for _ in range(16)], (drop(160, 45, .4), .6, 0)), .7, .35) for i in range(2)],
    'blastoff': [lambda i=i: hall(mix((sweep(1.0, [(0, 500), (.2, 4200), (1, 500)], .8, .2), 1, 0), (saw(curve([(0, 760 + 60 * i), (.15, 900), (1, 170)], 1.0), 1.0) * fall(1.0, 2.6) * shape(1.0, .01, .2), .35, 0), (grit(drop(230, 36, .6), 4), .9, 0)), .8, .3) for i in range(2)],
    'quake': [lambda i=i: mix((grit(low(noise(1.3), 130, 4), 3) * np.sin(np.pi * np.linspace(0, 1, int(1.3 * SR)) ** .5), 1, 0), (flutter(blast(1.2, 1500, 160, 2.2), 13, 9), .7, 0), *[(low(noise(.12), 1600) * fall(.12, 40), rng.uniform(.4, .8), k * .14 + rng.uniform(0, .06)) for k in range(7)]) for i in range(2)],
    'portal': [lambda: hall(mix((flutter(saw(curve([(0, 46), (1, 62)], 1.3), 1.3, (1, 1.013, 1.498)), 5, 14, .5) * np.linspace(0, 1, int(1.3 * SR)) ** .7 * shape(1.3, .1, .2), 1, 0), (sweep(1.3, [(0, 200), (.8, 2400), (1, 300)], .5, .8), .7, 0)), .9, .4, 2200)],
    'charge': [lambda i=i: mix((flutter(low(saw(np.geomspace(55 + 4 * i, 175, int(1.0 * SR)), 1.0), 1800), 9, 34, .65) * np.linspace(.15, 1, SR) * shape(1.0, .05, .06), 1, 0), (sweep(1.0, [(0, 300), (1, 5200)], .5, .85), .75, 0), (np.sin(phase(np.geomspace(220, 1500, SR), 1.0)) * np.linspace(0, 1, SR) ** 2 * shape(1.0, .05, .05), .16, 0)) for i in range(2)],
    'power': [lambda i=i: hall(mix((grit(drop(170, 32, .8), 5), 1, 0), (flutter(blast(1.2, 6500, 700, 2.4), 24, 17, .5), 1, 0), (low(saw(np.full(int(1.1 * SR), 65.4 + 3 * i), 1.1, (1, 1.01, 1.5)), 1500) * fall(1.1, 2.4), .4, 0)), .9, .3) for i in range(2)],
    'beam': [lambda i=i: hall(mix((flutter(grit(saw(curve([(0, 150), (.1, 98 + 8 * i), (1, 82)], 1.05), 1.05, (1, 1.012, .5, 2.01)), 2), 47, 38, .45) * shape(1.05, .01, .22), .75, 0), (flutter(band(noise(1.05), 500, 6500), 31, 27, .5) * shape(1.05, .01, .25), .75, 0), (grit(drop(260, 34, .6), 5), 1, 0)), .7, .3) for i in range(2)],
    'explosion': [lambda i=i: hall(mix((grit(drop(140, 27, 1.1), 6), 1, 0), (grit(blast(1.5, 6000, 130, 3), 2.2), 1, 0), (flames(1.0) * fall(1.0, 2.5), .3, .15), (high(noise(.03), 1500) * fall(.03, 120), .7, 0)), 1.2, .35, 2200) for i in range(3)],
    'cannon': [lambda i=i: hall(mix((grit(drop(230, 38, .5), 7), 1, 0), (blast(.6, 7000, 300, 8), 1, 0), (metal([310, 520, 880], .3, 14), .3, 0)), 1.0, .4, 2600) for i in range(2)],
    'shot': [lambda i=i: hall(mix((saw(np.geomspace(2100 + 300 * i, 210, int(.2 * SR)), .2, (1, 1.01)) * fall(.2, 9) * shape(.2, .002, .05), .6, 0), (sweep(.2, [(0, 7000), (1, 900)], .7, .1), .8, 0), (drop(260, 80, .14), .7, 0)), .4, .25) for i in range(3)],
    'cutin': [lambda: hall(mix((sweep(.22, [(0, 900), (1, 7000)], .6, .85), .8, 0), (taiko(70, .7), 1, .17), (metal([2793, 4180, 5990, 8300], .7, 5), .45, .17), (orch((0, 7, 12, 15), .5), .45, .17)), .8, .3)],
    'equip': [lambda: hall(mix((metal([1480, 2790, 4120, 6200], .5, 8), 1, 0), (metal([1970, 3700, 5400], .7, 6), .9, .09), (grit(drop(240, 80, .12), 3), .7, 0)), .5, .25)],
    'rewind': [lambda: mix((sweep(.75, [(0, 600), (.5, 3800), (1, 900)], .5, .85), 1, 0), (np.sin(phase(curve([(0, 180), (.6, 1500), (1, 240)], .75) * (1 + .12 * np.sin(TAU * 17 * t_(.75))), .75)) * shape(.75, .15, .08), .35, 0))],
    'found': [lambda: hall(mix((taiko(70, .7), 1, 0), (orch((0, 7, 12, 16), .16), .7, 0), (orch((-2, 5, 10, 14), .16), .7, .17), (taiko(70, .8), 1, .34), (orch((0, 7, 12, 16, 19), 1.1), .9, .34), (cymbal(1.4), .5, .34)), 1.0, .3)],
    'win': [lambda: hall(mix(*[(taiko(74, .5), .9, k) for k in (0, .16, .32, .64, .96)], (orch((0, 7, 12), .28), .7, 0), (orch((3, 10, 15), .28), .7, .32), (orch((5, 12, 17), .28), .7, .64), (orch((7, 14, 19, 23), 1.5), .9, .96), (cymbal(1.6), .5, .96)), 1.2, .3)],
    'neigh': [lambda i=i: hall(voice([(0, 520 + 60 * i), (.15, 1050), (.45, 900), (1, 380)], [(0, 'i'), (.3, 'e'), (1, 'a')], .85, .85, .9, .02, .25) * (1 - .55 * (.5 + .5 * np.sin(TAU * 15 * t_(.85)))), .7, .25) for i in range(2)],
    'gallop': [lambda i=i: mix(*[(mix((grit(drop(230 + 20 * (k % 3), 85, .09), 3), 1, 0), (band(noise(.05), 500, 2600) * fall(.05, 70), .8, 0)), (1, .75, .9)[k % 3], (k // 3) * .3 + (0, .075, .15)[k % 3]) for k in range(9)]) for i in range(2)],
    'run': [lambda i=i: mix(*[(mix((low(noise(.06), 1500) * fall(.06, 55), 1, 0), (drop(150, 70, .07), .6, 0)), rng.uniform(.8, 1), k * .1) for k in range(7)]) for i in range(2)],
}

DEEP = {'hit', 'hit_big', 'explosion', 'power', 'cannon', 'gong', 'portal', 'quake', 'charge', 'check', 'star', 'chest', 'no', 'gallop', 'beam'}
def clear(x):
    """Deep sounds get overtones, or the small speaker of a phone would leave nothing of them."""
    x = norm(x, 1); return x + .55 * norm(high(np.tanh(x * 6), 480), 1) * np.minimum(1, np.abs(x) * 6 + .15)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or SOUNDS
    for name in want:
        for i, make in enumerate(SOUNDS[name], 1):
            rng = np.random.default_rng(zlib.crc32(f'{name}{i}'.encode())); x = np.nan_to_num(make()); x = norm(clear(x) if name in DEEP else x); x = np.concatenate([x, np.zeros(400)]); path = os.path.join(OUT, f'{name}_{i}')
            sf.write(path + '.wav', x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path + '.wav', '-ac', '1', '-b:a', '96k', '-map_metadata', '-1', path + '.mp3'], check=True); os.remove(path + '.wav')
            e = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
            print(f'{name}_{i}: {len(x) / SR:.2f} s, rms {20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9):.0f} dB, centre {(e * f).sum() / e.sum():.0f} Hz')
