"""blender -b --factory-startup --python tools/blender/props.py
Builds public/models/props.glb: funny hats (prizes from the chest) and the small things battles and menus need.
Every prop is one node named after it, standing on its origin with its front towards -Y. A hat's origin is the
middle of its brim; it fits a head about .42 m in radius. All shapes here are our own."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from islands import *

GOLD, GOLD_L, WOOD, WOOD_D, STEEL = '#F2B632', '#FFDD6B', '#A9683F', '#7A4A30', '#A9B7C0'


class Props(Island):
    def begin(self, name):
        self.close(); self.current = name; self.start = len(self.parts)

    def close(self):
        if not getattr(self, 'current', None): return
        groups = {k: [o for o in self.parts[self.start:] if o.data.materials[0].name == k] for k in ('paint', 'glow')}
        for kind, mine in groups.items():
            if not mine: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in mine: o.select_set(True)
            bpy.context.view_layer.objects.active = mine[0]
            if len(mine) > 1: bpy.ops.object.join()
            mine[0].name = mine[0].data.name = self.current + ('' if kind == 'paint' else '_glow')
            self.done.append(mine[0])
        self.parts = self.parts[:self.start]; self.current = None

    done = []

    def lathe(self, c, prof, colour, seg=18, rot=(0, 0, 0), sq=(1, 1), **k):
        """A profile of (height, radius) turned round the z axis."""
        bm = bmesh.new(); rings = [[bm.verts.new((r * sq[0] * cos(i * tau / seg), r * sq[1] * sin(i * tau / seg), z)) for i in range(seg)] for z, r in prof]
        for a, b in zip(rings, rings[1:]):
            for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        self.add(bm, colour, place(c, rot), **k)

    def torus(self, c, R, r, colour, seg=18, sides=8, rot=(0, 0, 0), arc=tau, sq=1, **k):
        bm = bmesh.new(); full = arc > tau - .01; n = seg if full else seg + 1
        rings = [[bm.verts.new(((R + r * cos(j * tau / sides)) * cos(i * arc / seg), (R + r * cos(j * tau / sides)) * sin(i * arc / seg), r * sq * sin(j * tau / sides))) for j in range(sides)] for i in range(n)]
        for i in range(seg):
            a, b = rings[i], rings[(i + 1) % n]
            for j in range(sides): bm.faces.new((a[j], b[j], b[(j + 1) % sides], a[(j + 1) % sides]))
        if not full: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        self.add(bm, colour, place(c, rot), **k)

    def tube(self, pts, radii, colour, sides=8, **k):
        bm = bmesh.new(); rings = []; pts = [Vector(p) for p in pts]
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); q = d.to_track_quat('Z', 'Y'); r = radii[i] if isinstance(radii, (list, tuple)) else radii
            rings.append([bm.verts.new(p + q @ Vector((r * cos(j * tau / sides), r * sin(j * tau / sides), 0))) for j in range(sides)])
        for a, b in zip(rings, rings[1:]):
            for j in range(sides): bm.faces.new((a[j], b[j], b[(j + 1) % sides], a[(j + 1) % sides]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); self.add(bm, colour, **k)

    def flat(self, pts, thick, colour, c=(0, 0, 0), rot=(0, 0, 0), **k):
        """An outline in the x-z plane, pushed out along y."""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -thick / 2, z)) for x, z in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, thick, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 4]); self.add(bm, colour, place(c, rot), **k)

    def eyes(self, x, y, z, r, look=(0, -.4)):
        for s in (-1, 1):
            self.ball((s * x, y, z), (r, r * .7, r), '#FFFFFF', 12, 8, grad=(1, 1)); self.ball((s * x + look[0] * r, y - r * .5, z + .05 * r), (r * .5, r * .4, r * .55), '#241C2B', 10, 7, grad=(1, 1))


def star(n=5, a=1, b=.48):
    return [((a if i % 2 == 0 else b) * sin(i * pi / n), (a if i % 2 == 0 else b) * cos(i * pi / n)) for i in range(2 * n)]


def hats(P):
    P.begin('hat_party')
    P.lathe((0, 0, -.02), [(0, .30), (.72, .02)], None, 20, colours=lambda p: ['#FF5FA2', '#FFD84D', '#4FC3E8'][int((p.center.z * 7 + math.atan2(p.center.y, p.center.x) / tau * 3) % 3)])
    P.ball((0, 0, .73), .10, '#FFFFFF', 10, 7, smooth=False); P.torus((0, 0, 0), .30, .035, '#FFFFFF')

    P.begin('hat_propeller')
    P.lathe((0, 0, -.06), [(0, .42), (.10, .43), (.24, .36), (.34, .20), (.37, .04)], None, 16, colours=lambda p: ['#E8433F', '#FFD84D', '#3F8FE8', '#4FBF5A'][int((math.atan2(p.center.y, p.center.x) / tau + 1) * 8) % 4], grad=(1, 1))
    P.flat([(-.36, 0), (.36, 0), (.28, .05), (-.28, .05)], .30, '#E8433F', (0, -.46, -.05), (12, 0, 0)); P.cone((0, 0, .28), .03, .03, .14, STEEL)
    P.begin('propeller')
    for s in (0, 180): P.ball((.20 * (1 if s == 0 else -1), 0, 0), (.21, .075, .022), '#FFD84D', 12, 6)
    P.ball((0, 0, 0), .055, '#E8433F')

    P.begin('hat_banana')
    for i in range(4):
        a = i * tau / 4 + .4; P.tube([(0, 0, .30), (.24 * cos(a), .24 * sin(a), .24), (.42 * cos(a), .42 * sin(a), .02), (.47 * cos(a), .47 * sin(a), -.22)], [.05, .13, .11, .03], '#FFD93B', 6)
    P.tube([(0, 0, .22), (.02, 0, .44), (.08, 0, .60)], [.13, .09, .05], '#FFE88A', 8); P.cone((.075, 0, .58), .045, .035, .07, '#6B4A2B', 6)

    P.begin('hat_pirate')
    P.lathe((0, 0, -.05), [(0, .40), (.18, .38), (.32, .26), (.36, .05)], '#2C2A38')
    pts = [(-.66, .02), (-.50, .22), (-.26, .42), (0, .50), (.26, .42), (.50, .22), (.66, .02), (.3, -.05), (-.3, -.05)]
    P.flat(pts, .06, '#2C2A38', (0, -.36, 0), (-10, 0, 0)); P.flat(pts, .06, '#23212E', (0, .34, 0), (10, 0, 0))
    P.tube([(x, -.40 + z * .17, z) for x, z in pts[:7]], .022, GOLD, 6)
    P.ball((0, -.37, .24), (.115, .05, .105), '#FFFFFF', 12, 8); P.box((0, -.38, .13), (.11, .06, .07), '#FFFFFF')
    for s in (-1, 1): P.ball((s * .045, -.415, .23), (.03, .02, .035), '#23212E', 8, 6)
    P.tube([(-.17, -.375, .10), (.17, -.375, .30)], .018, '#F2F2F2', 6); P.tube([(.17, -.375, .10), (-.17, -.375, .30)], .018, '#F2F2F2', 6)

    P.begin('hat_chef')
    P.lathe((0, 0, -.05), [(0, .37), (.30, .39)], '#F3F1EA', 20)
    for i in range(7): a = i * tau / 7; P.ball((.25 * cos(a), .25 * sin(a), .40), (.20, .20, .19), '#FFFFFF', 10, 7, grad=(.88, 1.02))
    P.ball((0, 0, .50), (.27, .27, .17), '#FFFFFF', 12, 7, grad=(.9, 1.02))

    P.begin('hat_poop')
    for i, (z, R, r) in enumerate(((.05, .27, .15), (.24, .18, .125), (.39, .09, .10))): P.torus((.012 * i, 0, z), R, r, '#8A5A34', 18, 8, sq=.8); P.ball((0, 0, z), (R, R, r * .8), '#8A5A34', 12, 6)
    P.tube([(0, 0, .44), (.03, 0, .55), (-.03, 0, .64)], [.10, .06, .012], '#8A5A34'); P.eyes(.10, -.33, .20, .085)
    P.torus((0, -.40, .075), .08, .018, '#3B2415', 10, 6, (-90, 0, 0), arc=pi)

    P.begin('hat_top')
    P.lathe((0, 0, -.04), [(0, .56), (.045, .56)], '#2F2B3D', 22); P.lathe((0, 0, 0), [(0, .35), (.55, .39)], '#2F2B3D', 22); P.lathe((0, 0, .02), [(0, .362), (.11, .37)], '#C8435A', 22)
    P.flat([(-.09, -.05), (.09, -.05), (.09, .05), (-.09, .05)], .02, GOLD, (0, -.375, .075)); P.ball((0, 0, .55), (.38, .38, .02), '#3C374D')

    P.begin('hat_pot')
    P.lathe((0, 0, -.05), [(0, .43), (.03, .45), (.34, .44), (.38, .40)], '#7D8B96', 20); P.lathe((0, 0, -.06), [(0, .47), (.04, .47)], '#95A3AD', 20)
    P.tube([(0, .42, .14), (0, .70, .18), (0, 1.02, .22)], [.045, .04, .055], '#3C3F4C'); P.ball((-.15, -.44, .16), (.07, .03, .05), '#95A3AD')

    P.begin('hat_flower')
    P.torus((0, 0, 0), .40, .05, '#4FA84A', 20, 6)
    for i in range(9):
        a = i * tau / 9; x, y = .43 * cos(a), .43 * sin(a); col = ['#FF6FA8', '#FFFFFF', '#FFC23B', '#8F7BEA'][i % 4]
        for j in range(5): b = j * tau / 5; P.ball((x + .065 * cos(b) * abs(sin(a)) + .02 * cos(a), y + .065 * cos(b) * -cos(a) * .9 + .02 * sin(a), .02 + .07 * sin(b)), .05, col, 6, 5, grad=(1, 1))
        P.ball((x * 1.12, y * 1.12, .02), .045, '#FFE05A' if col != '#FFC23B' else '#8A4B2A', 6, 5, grad=(1, 1))
    P.tube([(0, 0, .12), (.03, 0, .32), (-.02, 0, .52)], .025, '#4FA84A', 6); P.ball((0, 0, .06), (.36, .36, .16), '#6CC25E', 14, 7)
    for j in range(8): b = j * tau / 8; P.ball((-.02 + .13 * cos(b), 0, .60 + .13 * sin(b)), (.085, .045, .085), '#FF6FA8', 8, 5, grad=(1, 1))
    P.ball((-.02, -.02, .60), (.10, .06, .10), '#FFE05A', 10, 6, grad=(1, 1))

    P.begin('hat_duck')
    P.ball((0, .05, .16), (.36, .42, .26), '#FFD93B', 16, 10); P.ball((0, -.17, .47), .22, '#FFD93B', 14, 10); P.cone((0, .36, .20), .16, .02, .30, '#FFD93B', 8, (-50, 0, 0))
    P.ball((0, -.40, .43), (.13, .12, .045), '#F28A2E', 10, 6); P.eyes(.095, -.345, .54, .055)
    for s in (-1, 1): P.ball((s * .34, .08, .20), (.08, .22, .13), '#F2C21F', 10, 7)

    P.begin('hat_unicorn')
    P.torus((0, 0, 0), .40, .04, '#FFFFFF', 20, 6); P.tube([(.05 * cos(i * 1.2) * (1 - i / 14), -.20 + .05 * sin(i * 1.2) * (1 - i / 14), .06 + i * .052) for i in range(14)], [.11 * (1 - i / 14.5) for i in range(14)], '#FFD84D', 8)
    P.ball((0, 0, 0), (.39, .39, .16), '#FFFFFF', 16, 8)
    for s in (-1, 1): P.cone((s * .30, .02, .08), .11, .01, .26, '#FFFFFF', 8, (0, s * 14, 0)); P.cone((s * .30, -.03, .09), .065, .008, .18, '#FF9CC2', 8, (0, s * 14, 0))
    for i, col in enumerate(('#FF6F6F', '#FFB347', '#FFE95A', '#6FD66F', '#5FB8F2', '#A77BEA')): a = .4 + i * .42; P.ball((.05 * sin(i * 2), .08 + .40 * sin(i * .27), .26 - .075 * i + .05), (.14, .14, .12), col, 10, 7, grad=(1, 1))

    P.begin('hat_pizza')
    P.lathe((0, 0, .02), [(0, .52), (.05, .55), (.10, .53)], '#D9974A', 20, rot=(-8, 5, 0)); P.lathe((0, 0, .06), [(0, .47), (.075, .46)], '#FFCF4F', 20, rot=(-8, 5, 0))
    for i in range(7): a = i * tau / 6 if i else 0; R = .29 if i else 0; P.lathe((R * cos(a), R * sin(a), .125 - R * sin(a) * .139 - R * cos(a) * .087), [(0, .085), (.03, .08)], '#D8433A', 10, rot=(-8, 5, 0))
    for x, y in ((.33, -.40), (-.28, -.46), (.02, -.53)): P.tube([(x, y, .10), (x * 1.05, y * 1.06, -.02), (x * 1.05, y * 1.07, -.14)], [.05, .04, .045], '#FFCF4F', 6)

    P.begin('hat_cactus')
    P.lathe((0, 0, -.04), [(0, .26), (.20, .32), (.21, .36), (.28, .36)], '#C96A3D', 16); P.ball((0, 0, .24), (.30, .30, .04), '#6B4A33')
    P.lathe((0, 0, .24), [(0, .15), (.15, .18), (.38, .17), (.50, .09), (.53, .02)], '#4FA85A', 10); P.tube([(.14, 0, .46), (.30, 0, .48), (.32, 0, .64)], [.06, .07, .055], '#4FA85A'); P.tube([(-.14, 0, .38), (-.28, 0, .40), (-.30, 0, .54)], [.055, .06, .045], '#4FA85A')
    for j in range(5): b = j * tau / 5; P.ball((.07 * cos(b), .07 * sin(b), .79), .055, '#FF6FA8', 6, 5, grad=(1, 1))
    P.eyes(.07, -.165, .56, .05); P.torus((0, -.175, .47), .045, .012, '#26552D', 8, 5, (-90, 0, 0), arc=pi)

    P.begin('hat_ufo')
    P.lathe((0, 0, .02), [(0, .16), (.05, .52), (.10, .56), (.16, .50), (.22, .26)], '#A3B4C4', 22); P.ball((0, 0, .22), (.25, .25, .24), '#9BE8F2', 14, 9, grad=(.9, 1.1))
    P.ball((0, -.05, .30), (.10, .09, .13), '#6FD66F', 10, 8); P.eyes(.045, -.20, .33, .04)
    for i in range(8): a = i * tau / 8; P.ball((.53 * cos(a), .53 * sin(a), .10), .045, ['#FFE95A', '#FF6FA8'][i % 2], 8, 6, glow=True)

    P.begin('hat_cheese')
    P.flat([(-.44, 0), (.40, 0), (.40, .32)], .52, '#FFC93B', (0, 0, -.02), (0, 0, 90), grad=(.95, 1.03))
    for x, y, z, r in ((-.262, -.10, .10, .07), (-.262, .16, .12, .09), (.262, .02, .09, .08), (.262, .24, .16, .06), (0, .02, .19, .07), (.10, .26, .28, .06)): P.ball((x, y, z), (r * .5 if abs(x) > .2 else r, r, r * (1 if abs(x) > .2 else .6)), '#E09A1E', 8, 6)
    P.ball((-.06, .10, .30), (.10, .15, .10), '#B9B4C4', 10, 7); P.ball((-.06, -.05, .33), .08, '#B9B4C4', 10, 7); P.ball((-.06, -.13, .325), .025, '#FF8FB0', 6, 5)
    for s in (-1, 1): P.ball((-.06 + s * .07, -.02, .42), (.055, .02, .055), '#FF9CB8', 8, 6); P.ball((-.06 + s * .035, -.115, .365), .016, '#241C2B', 6, 5)

    P.begin('hat_boot')
    P.lathe((0, .10, .06), [(0, .19), (.20, .18), (.42, .20), (.46, .21)], '#8A5636', 14); P.ball((0, -.12, .12), (.185, .32, .15), '#8A5636', 14, 8); P.box((0, -.04, .0), (.36, .60, .07), '#5B3A28'); P.box((0, .17, -.04), (.34, .18, .07), '#5B3A28')
    for i in range(3): P.tube([(-.10, -.10 + i * .035, .27 + i * .075), (.10, -.10 + i * .035, .31 + i * .075)], .016, '#FFE8B0', 6)
    P.ball((.05, -.40, .13), (.07, .05, .05), '#F2C49A', 8, 6); P.lathe((0, .10, .50), [(0, .205), (.05, .205)], '#D8433A', 14)


def chest(P):
    P.box((0, 0, .27), (1.0, .66, .50), WOOD); P.box((0, 0, .04), (1.06, .72, .09), GOLD); P.box((0, 0, .50), (1.06, .72, .07), GOLD)
    for x in (-.42, .42): P.box((x, 0, .27), (.13, .71, .52), GOLD)
    P.box((0, 0, .54), (.86, .52, .02), '#3B2415')


def chest_lid(P):
    """Its hinge, the back edge, is the origin."""
    bm = bmesh.new(); prof = [(.33 * cos(a), .30 * sin(a)) for a in [i * pi / 8 for i in range(9)]]
    for x0, x1, k, col in ((-.50, .50, 1.0, WOOD), (-.485, -.355, 1.08, GOLD), (.355, .485, 1.08, GOLD)):
        P.flat([(y * k, z * k) for y, z in prof], x1 - x0, col, ((x0 + x1) / 2, -.33, 0), (0, 0, 90))
    P.box((0, -.33, .01), (1.06, .72, .06), GOLD); P.box((0, -.70, -.02), (.20, .07, .24), GOLD_L); P.ball((0, -.74, 0), (.035, .02, .035), '#3B2415', 8, 6); P.box((0, -.745, -.05), (.025, .02, .07), '#3B2415')


def things(P):
    P.begin('coin'); P.lathe((0, .05, 0), [(0, .40), (.02, .44), (.08, .44), (.10, .40)], GOLD, 20, rot=(90, 0, 0), grad=(.9, 1.1)); P.flat(star(5, .24, .11), .13, GOLD_L)
    P.begin('star'); P.flat(star(5, .5, .25), .16, '#FFCB2E', grad=(.92, 1.1)); P.flat(star(5, .34, .17), .20, '#FFE27A', grad=(1, 1))
    P.begin('star_empty'); P.flat(star(5, .5, .25), .12, '#59617F', grad=(1, 1))
    for name, tilt in (('chest_shut', 0), ('chest_open', 105)):
        P.begin(name); chest(P); lid = len(P.parts); chest_lid(P)
        for o in P.parts[lid:]: o.data.transform(place((0, .33, .54), (-tilt, 0, 0)))
    P.begin('lock')
    P.box((0, 0, .32), (.74, .30, .62), GOLD); P.box((0, 0, .32), (.80, .24, .54), GOLD_L); P.torus((0, 0, .62), .23, .065, STEEL, 14, 8, (90, 0, 0), arc=pi); P.ball((0, -.15, .38), (.09, .04, .09), '#4A3420', 10, 7); P.box((0, -.155, .26), (.07, .04, .18), '#4A3420')
    P.begin('chicken')
    P.ball((0, .04, .34), (.25, .30, .25), '#FFFFFF', 14, 9, grad=(.85, 1.03)); P.ball((0, -.17, .62), (.155, .155, .18), '#FFFFFF', 12, 9, grad=(.95, 1.03)); P.cone((0, .26, .36), .15, .02, .28, '#FFFFFF', 7, (-42, 0, 0))
    for i in range(3): P.ball((0, -.24 + i * .07, .80 + .02 * (i == 1)), (.035, .055, .06), '#E8433F', 8, 6)
    P.cone((0, -.29, .60), .055, .005, .13, '#F2A02E', 8, (90, 0, 0)); P.ball((0, -.31, .52), (.03, .025, .05), '#E8433F', 8, 6); P.eyes(.075, -.28, .67, .05)
    for s in (-1, 1): P.ball((s * .25, .04, .36), (.06, .18, .13), '#EDE9E0', 10, 7); P.tube([(s * .09, 0, .14), (s * .09, 0, .02)], .022, '#F2A02E', 6); P.ball((s * .09, -.05, .015), (.05, .09, .015), '#F2A02E', 8, 4)
    P.begin('egg'); P.lathe((0, 0, 0), [(0, .04), (.05, .13), (.13, .17), (.24, .14), (.33, .07), (.36, .01)], '#FFF3DC', 12, grad=(.9, 1.05))
    P.begin('anvil'); P.box((0, 0, .08), (.62, .40, .16), '#4B5263'); P.box((0, 0, .24), (.30, .26, .20), '#4B5263'); P.box((.03, 0, .44), (.74, .36, .22), '#5E6679'); P.cone((-.32, 0, .45), .15, .02, .38, '#5E6679', 8, (0, -90, 0))
    P.begin('banana')
    for i in range(3): a = i * tau / 3 + .5; P.tube([(0, 0, .16), (.12 * cos(a), .12 * sin(a), .13), (.28 * cos(a), .28 * sin(a), .035), (.42 * cos(a), .42 * sin(a), .02)], [.04, .07, .065, .02], '#FFD93B', 6)
    P.tube([(0, 0, .12), (0, 0, .24)], [.05, .03], '#C9A21F', 6)
    P.begin('flag'); P.cone((0, 0, 0), .028, .028, 1.25, WOOD, 8); P.ball((0, 0, 1.26), .045, GOLD, 8, 6)
    bm = bmesh.new(); g = [[bm.verts.new((.03 + i * .085, .05 * sin(i * 1.1), 1.20 - j * .15 + .02 * sin(i * .9))) for j in range(4)] for i in range(8)]
    for i in range(7):
        for j in range(3): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    r = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.018); P.add(bm, '#FFFFFF', grad=(.93, 1.02))
    P.begin('tomb'); P.box((0, .02, .05), (.70, .36, .10), '#7C868F'); P.flat([(-.26, 0), (.26, 0), (.26, .46), (.20, .62), (.10, .70), (0, .73), (-.10, .70), (-.20, .62), (-.26, .46)], .16, '#A7AFB6', (0, 0, .08)); P.eyes(.09, -.09, .52, .06); P.torus((0, -.085, .30), .08, .016, '#5F6872', 10, 5, (90, 0, 0), arc=pi)
    P.begin('cloud')
    for x, y, z, r in ((0, 0, 0, .62), (-.62, .05, -.10, .44), (.64, 0, -.08, .47), (.26, -.18, .26, .42), (-.28, .10, .24, .40), (-1.0, 0, -.2, .26), (1.05, .05, -.2, .28)): P.ball((x, y, z), (r, r * .8, r * .72), '#FFFFFF', 12, 8, grad=(.90, 1.02))
    P.begin('snowball'); P.ball((0, 0, 0), .2, '#F4FBFF', 8, 6, smooth=False)
    P.begin('rock'); P.ball((0, 0, 0), (.24, .20, .19), '#8A8078', 7, 5, smooth=False)
    P.begin('bone'); P.tube([(-.16, 0, 0), (.16, 0, 0)], .045, '#F4EBD6')
    for s in (-1, 1):
        for k in (-1, 1): P.ball((s * .19, 0, k * .05), .062, '#F4EBD6', 8, 6)
    P.begin('fish'); P.ball((0, 0, 0), (.09, .26, .13), '#6FB4E0', 12, 8); P.flat([(0, 0), (.16, .12), (.16, -.12)], .03, '#4F93C4', (0, .20, 0), (0, 0, 90)); P.eyes(.07, -.15, .04, .04)
    P.begin('fireball'); P.ball((0, 0, 0), .22, '#FF7A1F', 8, 6, glow=True, smooth=False); P.ball((0, -.05, 0), .17, '#FFD94D', 8, 6, glow=True, smooth=False)
    P.begin('heart')
    P.flat([(.5 * .062 * 16 * sin(t) ** 3, .5 * .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in [i * tau / 28 for i in range(28)]], .18, '#F0496B', grad=(.9, 1.1))


if __name__ == '__main__':
    P = Props('props'); hats(P); things(P); P.close()
    bpy.ops.object.select_all(action='SELECT'); path = os.path.join(OUT, 'props.glb')
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False)
    print('BUILT', len(P.done), 'props', os.path.getsize(path) // 1024, 'KB')
