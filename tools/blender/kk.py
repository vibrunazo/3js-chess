"""Builds new characters on top of KayKit's rigs (Blender 5.2, headless).

Set KAYKIT to the folder of "The Complete KayKit Collection" (CC0, kaylousberg.com). The kit is only read:
parts are appended from its .blend files into an empty scene, never saved back.

A character is made of
  take()   body parts of a KayKit character, repainted swatch by swatch, optionally reshaped
  ball/cyl/box/cone/tube/prism/lathe...   new parts, painted with KayKit's bottom-dark, top-light gradient
Every part is skinned to the rig, colours are stored per corner (no textures), and everything is joined into one
mesh with up to three materials: `paint`, `team` (tinted by the game with the owner's colour) and `glow`.

Blender space: Z up, the character faces -Y, its right hand is at -X.
"""
import bpy, bmesh, glob, math, os, sys
import numpy as np
from math import cos, sin, pi, tau
from mathutils import Matrix, Vector, Euler, Quaternion

KIT = os.environ.get('KAYKIT', '')
if not os.path.isdir(KIT):
    sys.exit('Set KAYKIT to the folder of The Complete KayKit Collection.')

TEAM = 'TEAM'            # the owner's colour
TEAM_DARK = 'TEAM_DARK'  # the same, darker
TEAM_LIGHT = 'TEAM_LIGHT'
GLOW = 'GLOW'            # 'GLOW#RRGGBB'
_GREY = {TEAM: .92, TEAM_DARK: .62, TEAM_LIGHT: 1.0}


def find(pattern):
    hits = sorted(glob.glob(os.path.join(KIT, pattern)))
    if not hits:
        sys.exit(f'not in the kit: {pattern}')
    return hits[0]


SOURCES = {
    'Knight': 'KayKit Adventurers*/SOURCE/Knight.blend', 'Mage': 'KayKit Adventurers*/SOURCE/Mage.blend',
    'Barbarian': 'KayKit Adventurers*/SOURCE/Barbarian.blend', 'Rogue': 'KayKit Adventurers*/SOURCE/Rogue.blend',
    'RogueHooded': 'KayKit Adventurers*/SOURCE/Rogue_Hooded.blend',
    'Barbarian_Large': 'KayKit Adventurers*/SOURCE/Barbarian_Large.blend',
    'Skeleton_Minion': 'KayKit Skeletons*/SOURCE/Skeleton_Minion.blend',
    'Skeleton_Mage': 'KayKit Skeletons*/SOURCE/Skeleton_Mage.blend',
    'Skeleton_Warrior': 'KayKit Skeletons*/SOURCE/Skeleton_Warrior.blend',
    'Skeleton_Golem': 'KayKit Skeletons*/SOURCE/Skeleton_Golem.blend',
    'OrcRaider': 'KayKit Mystery*/*Orc Raider/SOURCE/Orc_Source.blend',
    'OrcBrute': 'KayKit Mystery*/*Orc Brute/SOURCE/OrcBrute_Source.blend',
    'AvianSwordsman': 'KayKit Mystery*/*Avian*/SOURCE/AvianSwordsman_Source.blend',
    'Lorekeeper': 'KayKit Mystery*/*Lorekeeper/SOURCE/Lorekeeper_Source.blend',
    'Vampire': 'KayKit Mystery*/*Vampire/SOURCE/Vampire_Source.blend',
}


def srgb(hexa):
    h = hexa.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def linear(c):
    c = np.clip(np.asarray(c, float), 0, 1)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def luma(c):
    return float(np.dot(c, (.299, .587, .114)))


class Character:
    def __init__(self, name, large=False):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.large = name, large
        donor = 'Barbarian_Large' if large else 'Knight'
        with bpy.data.libraries.load(find(SOURCES[donor])) as (a, b):
            b.objects = [n for n in a.objects if n.startswith('Rig_')]
        self.rig = b.objects[0]
        self.rig.data.pose_position = 'REST'
        self.rig.animation_data_clear()
        bpy.context.collection.objects.link(self.rig)
        self.mats = {k: self._material(k) for k in ('paint', 'team', 'glow')}
        self.parts = []
        self._cache = {}

    def _material(self, name):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Roughness'].default_value = .85
        attr = nt.nodes.new('ShaderNodeVertexColor')
        attr.layer_name = 'Col'
        nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
        return m

    # -- KayKit parts --------------------------------------------------------------------------------------
    def _source(self, donor):
        if donor not in self._cache:
            with bpy.data.libraries.load(find(SOURCES[donor])) as (a, b):
                b.objects = [n for n in a.objects if not n.startswith('Rig')]
            objs = [o for o in b.objects if o and o.type == 'MESH']
            for o in objs:  # their world matrices are only worked out while they are in the scene
                bpy.context.collection.objects.link(o)
            bpy.context.view_layer.update()
            for o in objs:
                o['world'] = [x for row in o.matrix_world for x in row]
                bpy.context.collection.objects.unlink(o)
            self._cache[donor] = {o.name.split('.')[0]: o for o in objs}
        return self._cache[donor]

    def take(self, donor, parts, paint=None, warp=None, keep=None, bone=None, drop=''):
        """Copies parts of a KayKit character. `paint` maps texture swatches ('03' = column 0, row 3: skin;
        13 hair; 23 eyes) to colours, keeping the gradient. warp(co) -> co reshapes, keep(center) filters faces,
        `drop` lists swatches whose faces are left out (hair, jewellery...)."""
        paint = paint or {}
        src = self._source(donor)
        for part in parts.split():
            o = src.get(f'{donor}_{part}')
            if o is None:
                raise KeyError(f'{donor}_{part} not in {sorted(src)}')
            me = o.data.copy()
            ob = bpy.data.objects.new(f'{self.name}_{part}', me)
            bpy.context.collection.objects.link(ob)
            for g in o.vertex_groups:
                ob.vertex_groups.new(name=g.name)
            w = list(o['world']); me.transform(Matrix([w[i:i + 4] for i in range(0, 16, 4)]))
            img = next((n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None) \
                if o.data.materials and o.data.materials[0].node_tree else None
            cells = self._bake(me, img, paint)
            if keep or drop:
                gone = {i for cell in drop.split() for i in cells.get(cell, ())}
                bm = bmesh.new(); bm.from_mesh(me)
                bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index in gone or (keep and not keep(f.calc_center_median()))], context='FACES')
                bm.to_mesh(me); bm.free()
            if warp:
                for v in me.vertices:
                    v.co = Vector(warp(v.co.copy()))
            if bone:
                ob.vertex_groups.clear()
                ob.vertex_groups.new(name=bone).add(range(len(me.vertices)), 1, 'REPLACE')
            me.set_sharp_from_angle(angle=math.radians(35))
            self.parts.append(ob)
        return self

    def _bake(self, me, img, paint):
        n = len(me.loops)
        col = np.ones((n, 3)); slot = np.zeros(len(me.polygons), int); cells = {}
        if img:
            w, h = img.size
            key = (img.name, w)
            if key not in self._cache:
                self._cache[key] = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[:, :, :3]
            px = self._cache[key]
            uv = np.zeros(n * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(n, 2) % 1
            for p in me.polygons:
                idx = list(p.loop_indices); m = uv[idx].mean(0)
                cells.setdefault(f'{int(m[0] * 8)}{int(m[1] * 4)}', []).append((p.index, idx))
            for cell, faces in cells.items():
                cx = (int(cell[0]) + .5) / 8
                idx = np.concatenate([f[1] for f in faces])
                # sample in the middle of the swatch, so edges never bleed
                c = px[(np.clip(uv[idx, 1], .002, .998) * h).astype(int), int(cx * w)]
                target = paint.get(cell, paint.get('*'))
                if target is not None:
                    l = c @ np.array((.299, .587, .114)); shade = (l / max(l.mean(), 1e-3)) ** .8
                    base, s = self._colour(target)
                    c = base[None] * np.clip(shade, .6, 1.35)[:, None]
                    for f, _ in faces:
                        slot[f] = s
                col[idx] = c
        else:
            base, s = self._colour(paint.get('eyes', GLOW + '#7FE9FF'))
            col[:] = base; slot[:] = s
        self._store(me, col, slot)
        for l in list(me.uv_layers):
            me.uv_layers.remove(l)
        return {k: [f[0] for f in v] for k, v in cells.items()}

    def _colour(self, c):
        """-> (sRGB colour, material slot)"""
        if c in _GREY:
            return np.array([_GREY[c]] * 3), 1
        if c.startswith(GLOW):
            return srgb(c[4:]), 2
        return srgb(c), 0

    def _store(self, me, col, slot):
        for a in list(me.color_attributes):
            me.color_attributes.remove(a)
        at = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        rgba = np.ones((len(col), 4), np.float32); rgba[:, :3] = linear(col)
        at.data.foreach_set('color', rgba.ravel())
        me.materials.clear()
        for k in ('paint', 'team', 'glow'):
            me.materials.append(self.mats[k])
        me.polygons.foreach_set('material_index', slot.astype(np.int32))

    # -- new parts -----------------------------------------------------------------------------------------
    def add(self, bm, colour, bone, matrix=None, smooth=True, bevel=0, grad=(.80, 1.10), sharp=38, colours=None):
        """bone: a bone name, or a function (Vector) -> {bone: weight}. colours(face center) -> colour overrides."""
        if matrix is not None:
            bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
        if bevel:
            edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle() > math.radians(30)]
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect='EDGES', clamp_overlap=True)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(f'{self.name}_new')
        bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(me.name, me)
        bpy.context.collection.objects.link(ob)
        z = np.array([v.co.z for v in me.vertices]); lo, hi = z.min(), max(z.max(), z.min() + 1e-4)
        col = np.zeros((len(me.loops), 3)); slot = np.zeros(len(me.polygons), int)
        for p in me.polygons:
            base, s = self._colour(colours(p.center) if colours else colour)
            slot[p.index] = s
            for i in p.loop_indices:
                t = (z[me.loops[i].vertex_index] - lo) / (hi - lo)
                col[i] = base * (grad[0] + (grad[1] - grad[0]) * t) if s != 2 else base
        self._store(me, col, slot)
        if smooth:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        else:
            me.polygons.foreach_set('use_smooth', [False] * len(me.polygons))
        for v in me.vertices:
            for b, w in ({bone: 1} if isinstance(bone, str) else bone(v.co)).items():
                (ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
        self.parts.append(ob)
        return ob

    def ball(self, c, r, colour, bone, rot=(0, 0, 0), seg=14, rings=9, **k):
        r = (r, r, r) if isinstance(r, (int, float)) else r
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
        return self.add(bm, colour, bone, place(c, rot) @ Matrix.Diagonal((*r, 1)), sharp=180, **k)

    def cyl(self, c, r1, r2, h, colour, bone, rot=(0, 0, 0), seg=14, bevel=0, **k):
        """A cylinder or cone standing on c."""
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=max(r2, 1e-4), depth=h)
        bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
        return self.add(bm, colour, bone, place(c, rot), bevel=bevel, **k)

    def box(self, c, size, colour, bone, rot=(0, 0, 0), bevel=.02, taper=1, **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            if v.co.z > 0:
                v.co.x *= taper; v.co.y *= taper
        return self.add(bm, colour, bone, place(c, rot) @ Matrix.Diagonal((*size, 1)), bevel=bevel, **k)

    def torus(self, c, big, small, colour, bone, rot=(0, 0, 0), seg=16, sides=7, squash=1, **k):
        pts = [Vector((big * cos(a), big * squash * sin(a), 0)) for a in np.linspace(0, tau, seg, endpoint=False)]
        return self.tube(pts, small, colour, bone, sides=sides, closed=True, matrix=place(c, rot), **k)

    def tube(self, pts, radii, colour, bone, sides=8, closed=False, matrix=None, **k):
        """A tube through points; radii: one number or one per point (0 = a tip)."""
        pts = [Vector(p) for p in pts]; n = len(pts)
        radii = [radii] * n if isinstance(radii, (int, float)) else list(radii)
        bm = bmesh.new(); rings = []; up = None
        for i, p in enumerate(pts):
            a = pts[i - 1] if (i or closed) else p
            b = pts[(i + 1) % n] if (i < n - 1 or closed) else p
            t = (b - a).normalized()
            if up is None:
                up = Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))
            side = t.cross(up).normalized(); up = side.cross(t).normalized()
            rings.append([bm.verts.new(p + radii[i] * (cos(a_) * side + sin(a_) * up)) for a_ in np.linspace(0, tau, sides, endpoint=False)])
        for i in range(n if closed else n - 1):
            r, s = rings[i], rings[(i + 1) % n]
            for j in range(sides):
                bm.faces.new((r[j], r[(j + 1) % sides], s[(j + 1) % sides], s[j]))
        if not closed:
            bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
        return self.add(bm, colour, bone, matrix, **k)

    def lathe(self, c, profile, colour, bone, seg=16, squash=1, rot=(0, 0, 0), wave=None, **k):
        """profile: [(z, radius)...] turned around the vertical axis at c. wave(angle, z, r) -> r."""
        bm = bmesh.new(); rings = []
        for z, r in profile:
            rings.append([bm.verts.new(((wave(a, z, r) if wave else r) * cos(a), (wave(a, z, r) if wave else r) * squash * sin(a), z))
                          for a in np.linspace(0, tau, seg, endpoint=False)])
        for r, s in zip(rings, rings[1:]):
            for j in range(seg):
                bm.faces.new((r[j], r[(j + 1) % seg], s[(j + 1) % seg], s[j]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
        return self.add(bm, colour, bone, place(c, rot), **k)

    def prism(self, pts, thick, colour, bone, matrix=None, bevel=.015, **k):
        """An (x, z) outline, `thick` deep along y."""
        bm = bmesh.new()
        f = bm.faces.new([bm.verts.new((x, -thick / 2, z)) for x, z in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, thick, 0), verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)])
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        return self.add(bm, colour, bone, matrix, bevel=0, smooth=True, **k)

    def cape(self, colour, width=.42, top=1.2, bottom=.12, back=.30, flare=.18, bone_top='chest', lining=None):
        """A cape hanging from the shoulders, bending with the back."""
        bm = bmesh.new(); rows, cols = 7, 7; grid = []
        for i in range(rows):
            t = i / (rows - 1); z = top + (bottom - top) * t; row = []
            for j in range(cols):
                s = j / (cols - 1) * 2 - 1
                x = s * (width + flare * t); y = back + .16 * t - .10 * s * s * (1 - .3 * t) + .025 * cos(s * 9) * t
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for i in range(rows - 1):
            for j in range(cols - 1):
                bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.035)
        return self.add(bm, colour, self.spine_weights(), sharp=60)

    # -- weights and places ----------------------------------------------------------------------------------
    def spine_weights(self):
        """Weights by height, from the hips up to the chest."""
        h, s, c = (1.05, 1.75, 2.45) if self.large else (.45, .75, 1.02)
        def w(co):
            if co.z <= h: return {'hips': 1}
            if co.z <= s: t = (co.z - h) / (s - h); return {'hips': 1 - t, 'spine': t}
            if co.z <= c: t = (co.z - s) / (c - s); return {'spine': 1 - t, 'chest': t}
            return {'chest': 1}
        return w

    def arm_weights(self, side):
        """Weights along an arm in the T-pose, side 'l' or 'r'."""
        a, b, c = (1.464, 2.087, 2.30) if self.large else (.454, .713, .80)
        def w(co):
            x = abs(co.x); e = .10 if not self.large else .2
            if x < a - e: return {f'upperarm.{side}': 1}
            if x < a + e: t = (x - a + e) / (2 * e); return {f'upperarm.{side}': 1 - t, f'lowerarm.{side}': t}
            if x < b: return {f'lowerarm.{side}': 1}
            if x < c: return {f'wrist.{side}': 1}
            return {f'hand.{side}': 1}
        return w

    def leg_weights(self, side):
        a, b = (.70, .29) if self.large else (.29, .13)
        def w(co):
            if co.z > a: return {f'upperleg.{side}': 1}
            if co.z > b: return {f'lowerleg.{side}': 1}
            return {f'foot.{side}': 1}
        return w

    def hand(self, side='r', rot=(0, 0, 0), at=(0, 0, 0)):
        """Matrix for things held in a hand: build them upright (Z up, front -Y) around the grip."""
        b = self.rig.data.bones[f'handslot.{side}'].matrix_local
        return b @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))) @ place(at, rot)

    def held(self, side='r', rot=(0, 0, 0), at=(0, 0, 0)):
        """Everything made inside `with c.held():` is placed in the hand and skinned to it."""
        return _Held(self, f'handslot.{side}', self.hand(side, rot, at))

    def placed(self, bone, c=(0, 0, 0), rot=(0, 0, 0), scale=1):
        """The same for any other bone: build around the origin, end up at c."""
        return _Held(self, bone, place(c, rot) @ Matrix.Diagonal((scale, scale, scale, 1)))

    # -- export --------------------------------------------------------------------------------------------
    def finish(self, path):
        for o in [o for o in bpy.data.objects if o not in self.parts and o is not self.rig]:
            bpy.data.objects.remove(o)
        bpy.ops.object.select_all(action='DESELECT')
        for o in self.parts:
            o.select_set(True)
        body = self.parts[0]
        bpy.context.view_layer.objects.active = body
        if len(self.parts) > 1:
            bpy.ops.object.join()
        body.name = body.data.name = self.name
        body.data.color_attributes.active_color = body.data.color_attributes['Col']
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
        for v in body.data.vertices:
            assert v.groups, 'a vertex without a bone'
        body.parent = self.rig
        body.modifiers.clear()
        body.modifiers.new('rig', 'ARMATURE').object = self.rig
        tris, tall = len(body.data.polygons), max(v.co.z for v in body.data.vertices)
        # one mesh per material: the exporter loses the colours of a mesh's second and third material
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
        meshes = [o for o in bpy.data.objects if o.type == 'MESH']
        for o in meshes:
            slot = o.data.polygons[0].material_index
            kind = o.data.materials[slot].name.split('.')[0]
            o.data.materials.clear(); o.data.materials.append(self.mats[kind])
            o.name = o.data.name = f'{self.name}_{kind}'
            o.select_set(True)
        self.rig.select_set(True)
        self.rig.name = 'rig'
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_animations=False,
                                  export_def_bones=True, export_rest_position_armature=True, export_yup=True,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False,
                                  export_extras=False)
        print(f'BUILT {self.name}: {tris} tris, {tall:.2f} m, {os.path.getsize(path) // 1024} KB')


class _Held:
    def __init__(self, char, bone, matrix):
        self.char, self.bone, self.matrix = char, bone, matrix

    def __enter__(self):
        self.start = len(self.char.parts)
        return self.bone

    def __exit__(self, *_):
        for o in self.char.parts[self.start:]:
            o.data.transform(self.matrix)
            o.vertex_groups.clear()
            o.vertex_groups.new(name=self.bone).add(range(len(o.data.vertices)), 1, 'REPLACE')


def place(c, rot=(0, 0, 0)):
    """Translation and rotation (degrees)."""
    return Matrix.Translation(Vector(c)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
