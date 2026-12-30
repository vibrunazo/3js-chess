"""blender -b --factory-startup --python tools/blender/export.py -- humans_pawn [island_frost props ...]
Makes the game's models from the .blend files in art/, after changing one by hand. Run tools/shrink_models.mjs after it."""
import bpy, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from blend import ART, export

for name in sys.argv[sys.argv.index('--') + 1:]:
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ART, name + '.blend'))
    export(name)
