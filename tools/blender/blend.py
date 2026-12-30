"""The .blend files in art/: how the build scripts write them, and how one becomes a model of the game.

In a .blend every part (a head, a hat, a tree) is still an object of its own. The game's models are made from the same
scene afterwards: joined into one mesh per material, `paint`, `team` (the game gives it the owner's colour) and `glow`.
Colours are in the colour attribute `Col`, there are no textures. This file doesn't need the KayKit collection."""
import bpy, math, os, sys
import zstandard
from mathutils import Euler, Matrix, Vector

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ART, MODELS = os.path.join(ROOT, 'art'), os.path.join(ROOT, 'public', 'models')
KINDS = ('paint', 'team', 'glow')


def label(plain=()):
    """Names a new part after the function that makes it and its shape: `mitre_lathe`. Only the shape for one made
    right in a function named in `plain`, such as `pawn`."""
    f, shape = sys._getframe(1), 'add'
    while f.f_code.co_varnames[:1] == ('self',):
        shape, f = f.f_code.co_name, f.f_back
    shape = 'shape' if shape == 'add' else shape
    return shape if f.f_code.co_name in plain else f'{f.f_code.co_name}_{shape}'


def select(objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def center(o):
    """Moves a part's origin to its middle, so that it can be turned and scaled in place."""
    if o.matrix_basis == Matrix.Identity(4):
        lo, hi = (Vector([f(c[i] for c in o.bound_box) for i in range(3)]) for f in (min, max))
        o.data.transform(Matrix.Translation(-(lo + hi) / 2))
        o.location = (lo + hi) / 2


def settle(objects):
    """Puts the parts' own places, sizes and extra modifiers into their meshes, with all origins in the middle of the world."""
    bpy.context.view_layer.update()
    for o in objects:
        if any(m.type != 'ARMATURE' for m in o.modifiers):
            select([o])
            for m in [m for m in o.modifiers if m.type != 'ARMATURE']:
                bpy.ops.object.modifier_apply(modifier=m.name)
        if o.data.users > 1:
            o.data = o.data.copy()
        o.data.transform(o.matrix_world)
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.update()


def join(objects, name):
    select(objects)
    if len(objects) > 1:
        bpy.ops.object.join()
    objects[0].name = objects[0].data.name = name
    return objects[0]


def by_material(objects):
    return [(k, mine) for k in KINDS if (mine := [o for o in objects if o.data.materials[0].name == k])]


def triangles(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def write(path, **options):
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_animations=False, export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False, **options)
    print(f'BUILT {os.path.basename(path)}: {os.path.getsize(path) // 1024} KB')


# -- .blend files ----------------------------------------------------------------------------------------------
def save(name, height, middle=(0, 0, 0)):
    """Writes the scene to art/<name>.blend, looking at `middle` from far enough to see something `height` tall."""
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.users == 1:
            center(o)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    bpy.context.scene.name = os.path.basename(name)
    bpy.context.scene.view_settings.view_transform = 'Standard'  # the colours as they are painted
    for area in [a for s in bpy.data.screens for a in s.areas if a.type == 'VIEW_3D']:
        area.spaces[0].shading.type = 'MATERIAL'
        view = area.spaces[0].region_3d
        view.view_location, view.view_distance = middle, height * 2.2
        view.view_rotation = Euler((math.radians(76), 0, math.radians(24))).to_quaternion()
    for space in [s for w in bpy.data.screens for a in w.areas for s in a.spaces if s.type == 'FILE_BROWSER' and s.params]:
        space.params.directory = b'//'
    path = os.path.join(ART, name + '.blend')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=path, copy=True, compress=False)
    with open(path, 'rb') as f:
        data = f.read()
    # Blender notes where a file was saved; that is nobody's business, and it would make every build different
    for spelling in {path, path.replace('\\', '/')}:
        data = data.replace(spelling.encode(), bytes(len(spelling.encode())))
    with open(path, 'wb') as f:
        f.write(zstandard.ZstdCompressor(level=19).compress(data))
    print(f'SAVED {name}.blend: {sum(o.type == "MESH" for o in bpy.data.objects)} parts, {os.path.getsize(path) // 1024} KB')


# -- models for the game -----------------------------------------------------------------------------------------
def export_character(name, parts=None):
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    rig.data.pose_position = 'REST'
    parts = parts or [o for o in rig.children if o.type == 'MESH']
    settle(parts)
    body = join(parts, name)
    body.data.color_attributes.active_color = body.data.color_attributes['Col']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
    for v in body.data.vertices:
        assert v.groups, 'a vertex without a bone'
    body.parent = rig
    body.modifiers.clear()
    body.modifiers.new('rig', 'ARMATURE').object = rig
    print(f'{name}: {len(body.data.polygons)} tris, {max(v.co.z for v in body.data.vertices):.2f} m')
    # one mesh per material: the exporter loses the colours of a mesh's second and third material
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    meshes = [o for o in rig.children if o.type == 'MESH']
    for o in meshes:
        material = o.data.materials[o.data.polygons[0].material_index]
        o.data.materials.clear(); o.data.materials.append(material)
        o.name = o.data.name = f'{name}_{material.name}'
    select([rig, *meshes])
    write(os.path.join(MODELS, name + '.glb'), export_def_bones=True, export_rest_position_armature=True, export_extras=False)


def export_island(name, parts=None):
    parts = parts or [o for o in bpy.data.objects if o.type == 'MESH']
    settle(parts)
    done = [join(mine, f'{name.removeprefix("island_")}_{kind}') for kind, mine in by_material(parts)]
    for o in done:
        print(f'{o.name}: {triangles(o)} tris')
    select(done)
    write(os.path.join(MODELS, name + '.glb'))


def export_props(name):
    """Every prop is an empty with its parts; the empties only spread the props out."""
    done = []
    for spot in [o for o in bpy.data.objects if o.type == 'EMPTY']:
        prop, spot.name = spot.name, spot.name + '_spot'
        spot.matrix_world = Matrix.Identity(4)
        parts = [o for o in spot.children if o.type == 'MESH']
        settle(parts)
        done += [join(mine, prop + ('' if kind == 'paint' else '_' + kind)) for kind, mine in by_material(parts)]
    print(f'{len(done)} props')
    select(done)
    write(os.path.join(MODELS, name + '.glb'))


def export(name):
    (export_props if name == 'props' else export_island if name.startswith('island_') else export_character)(name)
