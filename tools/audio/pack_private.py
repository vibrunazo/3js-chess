"""python tools/audio/pack_private.py <folder with .wav files named <sound>.wav, <sound>_2.wav, ...>
Writes private/sounds/<sound>_<n>.mp3: each take without silence at its start, as loud as the free sound of the same
name in public/audio/sfx/. Needs numpy, soundfile and ffmpeg."""
import glob, os, re, subprocess, sys
import numpy as np, soundfile as sf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT, FREE = os.path.join(ROOT, 'private', 'sounds'), os.path.join(ROOT, 'public', 'audio', 'sfx')

def loudest(x, sr):
    """The level of a sound's loudest tenth of a second, which is what the ear goes by for short sounds."""
    n = int(sr * .1); e = np.convolve(np.pad(x, (0, n)) ** 2, np.ones(n) / n, 'valid'); return float(np.sqrt(e.max()))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); takes = {}
    for old in glob.glob(os.path.join(OUT, '*.mp3')): os.remove(old)
    names = {re.sub(r'_\d+\.mp3$', '', os.path.basename(f)) for f in glob.glob(os.path.join(FREE, '*.mp3'))}
    for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.wav'))):
        name = re.sub(r'_\d+$', '', os.path.basename(f)[:-4])
        if name not in names: print(f'{name}: the game has no such sound'); continue
        x, sr = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; x = x[max(0, np.flatnonzero(np.abs(x) > .03 * np.abs(x).max())[0] - sr // 200):]
        free = [sf.read(g) for g in glob.glob(os.path.join(FREE, f'{name}_[0-9].mp3'))]; goal = np.mean([loudest(y if y.ndim < 2 else y.mean(1), r) for y, r in free])
        x = np.tanh(x * goal / loudest(x, sr) * 1.02) * .98; fade = min(len(x), sr // 50); x[-fade:] *= np.linspace(1, 0, fade)
        n = takes[name] = takes.get(name, 0) + 1; path = os.path.join(OUT, f'{name}_{n}')
        sf.write(path + '.wav', x, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path + '.wav', '-ac', '1', '-b:a', '128k', '-map_metadata', '-1', path + '.mp3'], check=True); os.remove(path + '.wav')
        print(f'{name}_{n}: {len(x) / sr:.2f} s (free: {np.mean([len(y) / r for y, r in free]):.2f} s), peak {np.abs(x).max():.2f}')
