"""blender -b --factory-startup --python tools/blender/build.py -- [village[.piece] ...]
Builds art/<village>_<piece>.blend and public/models/<village>_<piece>.glb for every village module below."""
import importlib, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kk import Character

VILLAGES = ['humans', 'orcs', 'undead', 'frost', 'dragons']
PIECES = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king']
want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else VILLAGES
for w in want:
    village, _, only = w.partition('.')
    mod = importlib.import_module(village)
    for piece in PIECES:
        if only and piece != only:
            continue
        c = Character(f'{village}_{piece}', large=piece in getattr(mod, 'LARGE', ('rook',)))
        getattr(mod, piece)(c)
        c.finish()
