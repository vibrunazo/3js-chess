"""python tools/audio/make_music.py <folder with the takes>
The tunes were made with ACE-Step 1.5 (MIT) from the captions in music.json: dit acestep-v15-turbo, lm acestep-5Hz-lm-1.7B,
8 steps, shift 3, guidance 7, instrumental. This picks the takes that are used, cuts the silence off their ends, sets
them all to the same loudness and writes public/audio/music/*.mp3. A place's two takes play in turn."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf

PICK = {'map_a': 'map_s6101', 'map_b': 'map_s6102', 'humans_a': 'humans_s6201', 'humans_b': 'humans_s6204', 'orcs_a': 'orcs_s6302', 'orcs_b': 'orcs_s6304',
        'undead_a': 'undead_s6403', 'undead_b': 'undead_s6401', 'frost_a': 'frost_s6503', 'frost_b': 'frost_s6501', 'dragons_a': 'dragons_s6604', 'dragons_b': 'dragons_s6602',
        'victory': 'victory_s6704', 'defeat': 'defeat_s6803'}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'audio', 'music')

def one(item):
    name, take = item; src = os.path.join(sys.argv[1], take + '.wav'); x, sr = sf.read(src); m = x.mean(1); n = sr // 10
    rms = np.sqrt((m[:len(m) // n * n].reshape(-1, n) ** 2).mean(1)); loud = np.flatnonzero(rms > np.median(rms) * .16); a, b = max(0, loud[0] * .1 - .1), (loud[-1] + 1) * .1
    out = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.2f}', '-to', f'{b:.2f}', '-i', src, '-af', f'loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.05,afade=t=out:st={b - a - .6:.2f}:d=0.6', '-ar', '44100', '-q:a', '5', '-map_metadata', '-1', out], check=True)
    return f'{name}: {take}, {b - a:.1f} of {len(x) / sr:.0f} s, {os.path.getsize(out) // 1024} KB'

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(6) as pool: print('\n'.join(pool.map(one, PICK.items())))
