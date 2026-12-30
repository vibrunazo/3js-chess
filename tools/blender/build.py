"""blender -b --factory-startup --python tools/blender/build.py -- [village[.piece] ...]
Builds public/models/<village>_<piece>.glb for every village module below."""
import importlib, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kk import Character

VILLAGES = ['humans', 'orcs', 'undead', 'frost', 'dragons']
PIECES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king']
OUT = os.path.join(HERE, '..', '..', 'public', 'models')
os.makedirs(OUT, exist_ok=True)
want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else VILLAGES
for w in want:
    village, _, only = w.partition('.')
    mod = importlib.import_module(village)
    for piece in PIECES:
        if only and piece != only:
            continue
        c = Character(f'{village}_{piece}', large=piece in getattr(mod, 'LARGE', ('rook',)))
        getattr(mod, piece)(c)
        c.finish(os.path.normpath(os.path.join(OUT, f'{village}_{piece}.glb')))
