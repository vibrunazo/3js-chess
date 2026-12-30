"""blender -b --factory-startup --python tools/blender/islands.py -- [village ...]
Builds public/models/island_<village>.glb: a floating island with a flat place for the board in the middle and the
village around it, made of KayKit props (CC0) and a few shapes of our own. The game shows it around the board and,
smaller, on the map. Colours are baked into the vertices, so an island is one or two draw calls.

Blender space here: the player sits at -Y and looks towards +Y; the board covers |x|, |y| < 4.6."""
import bpy, bmesh, glob, math, os, sys
import numpy as np
from math import cos, sin, pi, tau
from mathutils import Matrix, Vector, noise
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kk import KIT, srgb, linear, place, luma

FILES = {os.path.basename(f)[:-5].lower(): f for f in glob.glob(os.path.join(KIT, '*', '**', '*.gltf'), recursive=True)}
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'public', 'models'))
HEX_WINTER = 'hexagons_medieval_Winter.png'
HEX_FALL = 'hexagons_medieval_Fall.png'


class Island:
    def __init__(self, name, seed=1, texture=None, tint=None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.parts, self.texture, self.tint = name, [], texture, tint
        self.rng = np.random.default_rng(seed)
        self.protos, self.px = {}, {}
        self.mats = {}
        for k in ('paint', 'glow'):
            m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree
            bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = .9
            a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs['Color'], bsdf.inputs['Base Color'])
            self.mats[k] = m

    def pixels(self, img):
        if self.texture and 'hexagons_medieval' in img.name:
            f = glob.glob(os.path.join(KIT, 'KayKit Medieval Hexagon*', 'Textures', self.texture))[0]
            img = bpy.data.images.load(f, check_existing=True)
        if img.name not in self.px:
            w, h = img.size; self.px[img.name] = np.array(img.pixels[:], np.float32).reshape(h, w, -1)[:, :, :3]
        return self.px[img.name]

    def proto(self, name, tint):
        key = (name, id(tint))
        if key in self.protos:
            return self.protos[key]
        hits = FILES.get(name.lower()) or FILES.get(name.lower() + '_color1')
        if not hits:
            raise KeyError(f'{name}.gltf is not in the kit')
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=hits)
        bpy.context.view_layer.update()
        meshes = []
        for o in [o for o in bpy.data.objects if o not in before]:
            if o.type == 'MESH':
                me = o.data.copy(); me.transform(o.matrix_world); self.bake(me, tint); meshes.append(me)
        for o in [o for o in bpy.data.objects if o not in before]:
            bpy.data.objects.remove(o)
        self.protos[key] = meshes
        return meshes

    def bake(self, me, tint):
        n = len(me.loops); uv = np.zeros(n * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(n, 2)
        col = np.ones((n, 3))
        for p in me.polygons:
            m = me.materials[p.material_index]
            img = next((x.image for x in m.node_tree.nodes if x.type == 'TEX_IMAGE' and x.image), None)
            idx = list(p.loop_indices)
            if img is None:
                b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value
                col[idx] = np.array(b[:3]) ** (1 / 2.2); continue
            px = self.pixels(img); h, w, _ = px.shape
            c = uv[idx].mean(0); q = (c + (uv[idx] - c) * .85) % 1
            col[idx] = px[(q[:, 1] * h).astype(int) % h, (q[:, 0] * w).astype(int) % w]
        t = tint or self.tint
        if t:
            col = np.array([t(x) for x in col])
        self.store(me, col, 'paint')

    def store(self, me, col, mat):
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        for l in list(me.uv_layers): me.uv_layers.remove(l)
        at = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        rgba = np.ones((len(col), 4), np.float32); rgba[:, :3] = linear(col); at.data.foreach_set('color', rgba.ravel())
        me.materials.clear(); me.materials.append(self.mats[mat])
        me.polygons.foreach_set('material_index', np.zeros(len(me.polygons), np.int32))

    def put(self, name, x, y, z=0, turn=0, s=1.0, tint=None):
        """A KayKit prop; turn in degrees, 0 = its front towards the player."""
        for me in self.proto(name, tint):
            o = bpy.data.objects.new(name, me.copy()); bpy.context.collection.objects.link(o)
            o.data.transform(place((x, y, z), (0, 0, turn)) @ Matrix.Diagonal((s, s, s, 1))); self.parts.append(o)

    def add(self, bm, colour, matrix=None, glow=False, smooth=True, colours=None, grad=(.85, 1.08)):
        if matrix is not None: bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if len(bm.faces) == 1 and bm.faces[:][0].normal.z < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)  # a lone face lies on the ground
        me = bpy.data.meshes.new('own'); bm.to_mesh(me); bm.free()
        z = [v.co.z for v in me.vertices]; lo, hi = min(z), max(max(z), min(z) + 1e-4)
        col = np.zeros((len(me.loops), 3))
        for p in me.polygons:
            base = srgb(colours(p) if colours else colour)
            for i in p.loop_indices:
                t = (z[me.loops[i].vertex_index] - lo) / (hi - lo); col[i] = base * (1 if glow else grad[0] + (grad[1] - grad[0]) * t)
        self.store(me, col, 'glow' if glow else 'paint')
        if smooth: me.set_sharp_from_angle(angle=math.radians(32))
        else: me.polygons.foreach_set('use_smooth', [False] * len(me.polygons))
        o = bpy.data.objects.new('own', me); bpy.context.collection.objects.link(o); self.parts.append(o)

    def ball(self, c, r, colour, seg=10, rings=7, **k):
        r = (r,) * 3 if isinstance(r, (int, float)) else r
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
        self.add(bm, colour, place(c) @ Matrix.Diagonal((*r, 1)), **k)

    def cone(self, c, r1, r2, h, colour, seg=10, rot=(0, 0, 0), **k):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=max(r2, 1e-3), depth=h)
        bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
        self.add(bm, colour, place(c, rot), **k)

    def box(self, c, size, colour, rot=(0, 0, 0), **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        self.add(bm, colour, place(c, rot) @ Matrix.Diagonal((*size, 1)), **k)

    def ground(self, top, top2, side, side2, R=11.5, path='#D9C08F', wob=.09, seed=0):
        """The island itself: a flat top, an earthy edge, and a root of rock hanging below."""
        n = 72; f = lambda a, k=1.0: 1 + wob * k * (sin(a * 3 + seed) + .7 * sin(a * 5 + 2 * seed + 1) + .5 * sin(a * 9 + seed))
        self.edge = lambda a: R * f(a)
        bm = bmesh.new(); rings = []
        for rr, z, k in ((.55, 0, 0), (.80, 0, .6), (.965, 0, 1), (1.0, -.14, 1), (.985, -.55, 1), (.90, -1.3, 1.1), (.70, -2.6, 1.3), (.42, -4.3, 1.6), (.16, -6.2, 1.6)):
            rings.append([bm.verts.new((R * rr * f(i * tau / n, k) * cos(i * tau / n) + (0 if z > -1 else .3 * sin(i * 2.3)), R * rr * f(i * tau / n, k) * sin(i * tau / n), z + (0 if z > -1 else .5 * sin(i * 1.7 + z)))) for i in range(n)])
        c0 = bm.verts.new((0, 0, 0))
        for i in range(n): bm.faces.new((c0, rings[0][i], rings[0][(i + 1) % n]))
        for a, b in zip(rings, rings[1:]):
            for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        bm.faces.new(rings[-1])
        def pick(p):
            z = p.center.z
            if z > -.05: return top if noise.noise(p.center * .45) < .1 else top2
            if z > -.3: return top2
            return side if z > -2 else side2
        self.add(bm, None, colours=pick, smooth=False, grad=(1, 1))
        bm = bmesh.new(); m = 40  # the trampled place around the board
        vs = [bm.verts.new((5.55 * (abs(cos(i * tau / m)) ** .5) * np.sign(cos(i * tau / m)) * (1 + .03 * sin(i * 2.1)), 5.55 * (abs(sin(i * tau / m)) ** .5) * np.sign(sin(i * tau / m)) * (1 + .03 * sin(i * 1.3)), .012)) for i in range(m)]
        bmesh.ops.remove_doubles(bm, verts=vs, dist=1e-3); bm.faces.new([v for v in bm.verts if v.is_valid]); self.add(bm, path, smooth=False, grad=(1, 1))

    def scatter(self, names, n, s=(.8, 1.2), r=(6.6, 10.4), arc=(-25, 205), far=None, gap=1.1, z=0, tint=None, turn=None):
        """Props at random places around the board; arc in degrees, 90 = behind the enemy."""
        tries = 0; done = 0
        while done < n and tries < 900:
            tries += 1
            a = math.radians(self.rng.uniform(*arc)); R = self.rng.uniform(*r); x, y = R * cos(a), R * sin(a)
            if max(abs(x), abs(y)) < 6.0 or R > self.edge(a) - .7 or any((x - q[0]) ** 2 + (y - q[1]) ** 2 < (gap * .5 + q[2]) ** 2 for q in self.taken): continue
            self.put(names[self.rng.integers(len(names))], x, y, z, self.rng.uniform(0, 360) if turn is None else turn, self.rng.uniform(*s), tint); self.taken.append((x, y, gap * .5)); done += 1

    taken = ()

    def big(self, name, x, y, turn=0, s=1.0, keep=1.3, z=0, tint=None):
        """A landmark, with room kept free around it."""
        if not self.taken: self.taken = []
        self.put(name, x, y, z, turn, s, tint); self.taken.append((x, y, keep))

    def finish(self):
        bpy.ops.object.select_all(action='DESELECT'); path = os.path.join(OUT, f'island_{self.name}.glb')
        groups = {k: [o for o in self.parts if o.data.materials[0].name == k] for k in ('paint', 'glow')}
        for kind, obs in groups.items():
            if not obs: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in obs: o.select_set(True)
            bpy.context.view_layer.objects.active = obs[0]
            if len(obs) > 1: bpy.ops.object.join()
            obs[0].name = obs[0].data.name = f'{self.name}_{kind}'
            print(f'BUILT island {self.name} {kind}: {sum(len(p.vertices) - 2 for p in obs[0].data.polygons)} tris')
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False)
        print(f'BUILT {os.path.getsize(path) // 1024} KB')


def shade(hexa, k=1.0):
    """A tint: everything takes this hue, keeping light and dark."""
    b = srgb(hexa); l = max(luma(b), .05)
    return lambda c: np.clip(b * (luma(c) / l) ** .9 * k, 0, 1)


def humans():
    I = Island('humans', 3)
    I.ground('#8CC63F', '#7AB535', '#B98A5A', '#8E8078', path='#E3CB94')
    B = I.big
    B('building_castle_red', 0, 8.6, 0, 2.1, 2.2); B('building_windmill_red', -6.6, 7.0, 25, 1.9, 1.5); B('building_home_A_red', 5.4, 7.6, -20, 1.8, 1.2)
    B('building_home_B_red', 8.0, 4.4, -60, 1.8, 1.2); B('building_tavern_red', -8.4, 3.2, 70, 1.7, 1.4); B('building_market_red', 8.4, .6, -90, 1.6, 1.2)
    B('building_well_red', -8.0, -.6, 40, 1.6, 1.0); B('building_grain', -8.4, -3.8, 0, 1.6, 1.3); B('building_grain', 8.4, -3.4, 0, 1.6, 1.3)
    B('haybale', -6.6, -5.6, 30, 1.6, .6); B('wheelbarrow', 6.7, -5.4, -30, .62, .6); B('sack', 6.6, 2.4, 20, 1.6, .4); B('barrel', -6.5, 5.0, 0, 1.7, .4); B('bucket_water', -6.7, .7, 0, 1.6, .3)
    I.scatter(['trees_A_medium', 'trees_B_medium', 'tree_single_A', 'tree_single_B'], 20, (1.5, 2.3), gap=1.2)
    I.scatter(['trees_A_small', 'tree_single_A'], 5, (1.0, 1.4), arc=(205, 335), r=(8.2, 10.4))
    I.scatter(['rock_single_A', 'rock_single_C', 'Bush_1_A', 'Bush_2_A', 'Bush_3_A'], 12, (.7, 1.1), arc=(0, 360), gap=.7)
    for i in range(16):
        a = I.rng.uniform(0, tau); R = I.rng.uniform(6.5, 9.8)
        if max(abs(R * cos(a)), abs(R * sin(a))) > 6: I.ball((R * cos(a), R * sin(a), .12), (.10, .10, .09), ['#FFFFFF', '#FFD23F', '#FF7FA8'][i % 3], 6, 4)
    I.finish()


def orcs():
    I = Island('orcs', 5, texture=HEX_FALL)
    I.ground('#D2A24C', '#C08E3C', '#A5623A', '#74503F', path='#E8C583', seed=2)
    B = I.big
    B('mountain_B', -2.6, 9.0, 20, 1.9, 1.8); B('building_tent_red', 2.8, 7.4, -10, 2.3, 1.3); B('building_tent_red', 6.6, 6.2, -40, 1.9, 1.2); B('building_tower_catapult_red', -6.9, 6.0, 30, 2.0, 1.2)
    B('building_tent_red', -8.2, 2.4, 70, 2.0, 1.2); B('building_barracks_red', 8.3, 2.0, -80, 1.8, 1.4); B('building_lumbermill_red', -8.5, -2.2, 80, 1.7, 1.4); B('building_watchtower_red', 8.6, -2.4, -90, 1.8, 1.2)
    B('ribcage', 6.8, -5.4, 40, .9, .8); B('skull', -6.7, -5.5, 30, 1.2, .5); B('weaponrack', -6.6, .4, 80, 1.9, .5); B('target', 6.5, 4.2, -60, 1.8, .4)
    def fire(x, y, s=1.0):
        for i in range(5):
            a = i * tau / 5; I.cone((x + .28 * s * cos(a), y + .28 * s * sin(a), 0), .07 * s, .06 * s, .62 * s, '#8A5A3A', 6, (38 * sin(a), -38 * cos(a), 0))
        I.cone((x, y, .05), .24 * s, .01, .85 * s, '#FF8A1E', 7, glow=True); I.cone((x + .04, y - .10, .05), .15 * s, .01, .55 * s, '#FFD24A', 6, glow=True); I.taken.append((x, y, .7))
    fire(-6.6, 3.6, 1.2); fire(6.5, .2, 1.1)
    for i in range(18):  # palisade behind the camp
        a = math.radians(35 + i * 6.4); R = I.edge(a) - .55
        I.cone((R * cos(a), R * sin(a), -.1), .25, .22, 1.35 + .25 * (i % 3), ['#A9683F', '#8E5535'][i % 2], 7); I.cone((R * cos(a), R * sin(a), 1.25 + .25 * (i % 3)), .22, .01, .34, '#D9A873', 7)
    I.scatter(['trees_B_cut', 'tree_single_A', 'tree_single_B', 'tree_single_A_cut'], 9, (1.5, 2.1), gap=1.2)
    I.scatter(['bone_A', 'bone_B', 'bone_C', 'skull'], 8, (.8, 1.2), arc=(0, 360), gap=.6)
    I.scatter(['rock_single_A', 'rock_single_B', 'rock_single_D', 'resource_lumber', 'barrel', 'sack'], 14, (1.3, 2.0), arc=(-20, 380), gap=.8)
    I.finish()


def undead():
    I = Island('undead', 8)
    I.ground('#6F7F5A', '#5E6E55', '#5B4B66', '#453A55', path='#8E8478', seed=4)
    B = I.big
    B('crypt', 0, 8.6, 0, .74, 1.9); B('tree_dead_large', -5.6, 7.6, 20, .95, 1.2); B('tree_dead_large_decorated', 6.0, 7.2, -30, .95, 1.2); B('shrine_candles', 8.0, 3.6, -70, .8, 1.0)
    B('grave_A', -7.4, 4.0, 60, .85, 1.0); B('grave_B', -8.0, 1.4, 80, .85, 1.0); B('grave_A_destroyed', 8.0, .8, -80, .85, 1.0); B('coffin_decorated', -7.0, -1.4, 60, .8, 1.0); B('gravemarker_A', 7.2, -1.6, -60, .9, .6)
    B('scarecrow', -7.4, -4.2, 30, .8, .7); B('wagon', 8.2, -4.4, -110, .7, 1.2); B('lantern_standing', -6.3, 5.9, 0, .8, .4); B('post_lantern', 6.4, 5.2, 0, .8, .5); B('post_skull', 6.5, -5.7, 0, .8, .5); B('lantern_standing', -6.2, -5.8, 0, .8, .4)
    I.scatter(['pumpkin_orange_jackolantern', 'pumpkin_orange', 'pumpkin_yellow_small', 'pumpkin_orange_small'], 11, (.6, .95), arc=(0, 360), gap=.8, turn=0)
    I.scatter(['gravestone', 'gravemarker_B', 'gravemarker_A', 'candle_triple', 'skull_candle'], 13, (.7, .95), gap=.8, turn=0)
    I.scatter(['tree_dead_medium', 'tree_dead_small', 'tree_pine_orange_medium', 'tree_pine_orange_small'], 12, (.6, .9), gap=1.0)
    for i in range(20):
        a = math.radians(20 + i * 7.4); R = I.edge(a) - .6; I.put(['fence', 'fence_broken'][i % 5 == 3], R * cos(a), R * sin(a), 0, math.degrees(a) + 90, .36)
    for i in range(9):  # will-o'-the-wisps
        a = I.rng.uniform(0, tau); R = I.rng.uniform(6.6, 9.5); I.ball((R * cos(a), R * sin(a), I.rng.uniform(.8, 2.4)), .075, '#7CFFB2', 7, 5, glow=True)
    I.finish()


def frost():
    snow = lambda c: np.clip(c * .55 + .48, 0, 1)
    I = Island('frost', 11, texture=HEX_WINTER)
    I.ground('#F3F9FD', '#E1EFF8', '#A9CFE6', '#7FB0D4', path='#CFE6F4', seed=6)
    B = I.big
    B('mountain_A', -3.4, 9.0, 0, 2.0, 1.8); B('mountain_C', 3.6, 9.2, 40, 1.8, 1.7); B('gingerbread_house_decorated', 7.2, 5.6, -35, .62, 1.3); B('christmas_tree_decorated', 0, 7.2, 0, .75, 1.0)
    B('snowman_A', -6.7, 3.2, 40, .75, .7); B('snowman_B', 6.8, -5.4, -30, .7, .6); B('snowball_cannon', 7.4, 1.0, 180, .8, .8); B('snowball_pile', 6.7, 2.6, 0, .7, .5); B('candycane_large', -6.3, 5.6, 0, .75, .4); B('candycane_large', 6.3, 7.0, 180, .75, .4)
    for x, y, s in ((-7.8, 6.0, 1.35), (-8.3, -1.6, 1.15), (8.5, -2.0, 1.2)):  # igloos
        I.taken.append((x, y, 1.5 * s))
        I.ball((x, y, 0), (1.15 * s, 1.15 * s, 1.0 * s), '#EAF6FD', 16, 10, colours=lambda p: '#D3EAF7' if (int((p.center.z + 9) * 3.2 / s) + int(math.atan2(p.center.y - y, p.center.x - x) * 2.6 + 9)) % 2 else '#F2FAFF', smooth=False)
        k = -1 if x > 0 else 1; a = 0 if x < 0 else pi
        I.cone((x + k * .75 * s, y, .0), .48 * s, .46 * s, .75 * s, '#DDF0FA', 12, (0, 0, 0)); I.ball((x + k * 1.12 * s, y, .24 * s), (.16 * s, .26 * s, .30 * s), '#3B5B78', 10, 7)
    for i in range(12):  # ice crystals
        a = I.rng.uniform(-.4, pi + .4); R = I.rng.uniform(6.8, 10); x, y = R * cos(a), R * sin(a)
        if max(abs(x), abs(y)) < 6: continue
        for j in range(3): I.cone((x + j * .16 - .16, y + (j % 2) * .14, 0), .13, .01, .5 + .35 * (j == 1), ['#8FD3EE', '#C9EFFC', '#6FBFE4'][j], 5, (I.rng.uniform(-16, 16), I.rng.uniform(-16, 16), 0), smooth=False)
    I.scatter(['trees_A_medium', 'trees_A_large', 'tree_single_A', 'trees_B_small'], 17, (1.5, 2.2), gap=1.2)
    I.scatter(['present_A_red', 'present_B_blue', 'present_C_green', 'present_E_yellow', 'present_D_white'], 9, (.45, .7), arc=(20, 160), r=(6.3, 7.8), gap=.6)
    I.scatter(['rock_single_A', 'rock_single_C', 'snowball', 'rock_single_E'], 10, (1.0, 1.6), arc=(0, 360), gap=.8)
    I.finish()


def dragons():
    dark = shade('#5D4C52', .9)
    I = Island('dragons', 21)
    I.ground('#5E4B50', '#524146', '#4A383E', '#33272D', path='#86686A', seed=9)
    I.taken = []
    bm = bmesh.new(); rings = []; n = 22  # the volcano
    prof = [(3.6, 0), (3.1, .9), (2.4, 2.1), (1.75, 3.4), (1.25, 4.5), (1.05, 4.7), (.8, 4.4)]
    for r, z in prof: rings.append([bm.verts.new((r * (1 + .08 * sin(i * 2.4 + z)) * cos(i * tau / n), 9.2 + r * .8 * (1 + .08 * sin(i * 1.7 + z)) * sin(i * tau / n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    I.add(bm, '#5A4348', smooth=False, grad=(.75, 1.25)); I.taken.append((0, 9.2, 3.4))
    I.cone((0, 9.2, 4.42), .98, .95, .06, '#FFD24A', 16, glow=True)
    for a0, l in ((-1.9, 6), (-1.2, 7), (-.6, 5), (-2.6, 5)):  # lava streams
        for i in range(l):
            t0, t1 = i / 6, (i + 1) / 6
            f = lambda t: ((1.12 + 2.5 * t ** 1.15) * cos(a0 + .16 * sin(t * 9)), 9.2 + (1.12 + 2.5 * t ** 1.15) * .8 * sin(a0 + .16 * sin(t * 9)) - .05, 4.62 * (1 - t) + .06)
            p, q = Vector(f(t0)), Vector(f(t1)); d = q - p
            I.cone(p, .17, .15, d.length * 1.08, '#FF8A1E' if i % 2 else '#FFA63A', 6, [math.degrees(v) for v in d.to_track_quat('Z', 'Y').to_euler()], glow=True)
    for x, y, r in ((-7.6, 1.2, 1.25), (7.9, 2.8, 1.35), (7.4, -4.6, .95), (-7.0, -5.0, .85)):  # lava pools
        I.taken.append((x, y, r + .3)); bm = bmesh.new(); m = 14
        bm.faces.new([bm.verts.new((x + r * (1 + .12 * sin(i * 2.2)) * cos(i * tau / m), y + r * .85 * (1 + .12 * sin(i * 1.6)) * sin(i * tau / m), .03)) for i in range(m)]); I.add(bm, '#FF7A1A', glow=True)
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x - .1 + r * .55 * cos(i * tau / m), y + r * .45 * sin(i * tau / m), .045)) for i in range(m)]); I.add(bm, '#FFC23D', glow=True)
        for i in range(12):
            a = i * tau / 12; I.ball((x + r * 1.12 * cos(a), y + r * .98 * sin(a), .04), (.24, .22, .17 + .06 * (i % 3)), '#43343A', 6, 4, smooth=False)
    def eggs(x, y, s=1.0):
        I.taken.append((x, y, .8 * s))
        for i in range(9):
            a = i * tau / 9; I.ball((x + .62 * s * cos(a), y + .62 * s * sin(a), .10), (.26 * s, .16 * s, .15 * s), '#8E6A4A', 6, 4)
        for i, col in enumerate(('#3FB39A', '#E2563B', '#9A56B8')):
            a = i * tau / 3 + .5; I.ball((x + .27 * s * cos(a), y + .27 * s * sin(a), .42 * s), (.24 * s, .24 * s, .34 * s), col, 10, 8); I.ball((x + .27 * s * cos(a) - .08, y + .27 * s * sin(a) - .17 * s, .50 * s), .08 * s, '#FFF0CF', 6, 4)
    eggs(-6.6, 4.0, 1.25); eggs(6.7, .2, 1.1)
    def gold(x, y, s=1.0):
        I.taken.append((x, y, .9 * s)); I.cone((x, y, 0), .95 * s, .12 * s, .62 * s, '#E9AE2B', 12, smooth=False, grad=(.7, 1.2))
        for i in range(26):
            a, R = I.rng.uniform(0, tau), I.rng.uniform(.1, 1.0) * s; I.cone((x + R * cos(a), y + R * sin(a), max(0, .60 * s * (1 - R / s)) + .02), .11, .11, .045, '#FFD859', 8, (I.rng.uniform(-35, 35), I.rng.uniform(-35, 35), 0))
        I.ball((x + .2, y - .3, .5 * s), .11, '#E8433F', 6, 5); I.ball((x - .3, y - .35, .38 * s), .10, '#4FC3E8', 6, 5)
    gold(-7.6, -2.0, 1.2); gold(4.6, 7.4, 1.1)
    I.scatter(['Rock_1_A', 'Rock_2_A', 'Rock_3_A', 'Rock_1_J', 'Rock_3_N', 'Rock_2_D'], 24, (.24, .46), gap=1.1, tint=dark)
    I.scatter(['Rock_1_A', 'Rock_3_A', 'rock_single_A'], 7, (.16, .26), arc=(200, 340), r=(7.6, 10), gap=.9, tint=dark)
    I.scatter(['Tree_Bare_1_A', 'Tree_Bare_2_A', 'Tree_Bare_1_B'], 9, (.55, .8), gap=1.0, tint=shade('#3A2C31'))
    I.scatter(['ribcage', 'skull', 'bone_A', 'bone_C'], 8, (.8, 1.1), arc=(0, 360), gap=.8)
    for i in range(12):  # spikes of dark glass
        a = I.rng.uniform(-.5, pi + .5); R = I.rng.uniform(7, 10); x, y = R * cos(a), R * sin(a)
        if max(abs(x), abs(y)) < 6.2: continue
        for j in range(3): I.cone((x + j * .2 - .2, y + (j % 2) * .15, -.05), .17, .01, .8 + .6 * (j == 1), ['#3B2C3F', '#54405C', '#2E2233'][j], 5, (I.rng.uniform(-14, 14), I.rng.uniform(-14, 14), 0), smooth=False)
    I.finish()


if __name__ == '__main__':
    want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['humans', 'orcs', 'undead', 'frost', 'dragons']
    for w in want: globals()[w]()
