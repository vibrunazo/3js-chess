"""Pieces of costume shared by the villages. They keep the chess pieces readable: every rook wears a castle
tower, every knight rides a stick horse of some kind, every bishop has the pointed hat with the slit, queens a
many-pointed coronet and a gown, kings the tall crown."""
from kk import *

GOLD, GOLD_D, GOLD_L = '#F2B632', '#C98A1B', '#FFDD6B'
WOOD, WOOD_D = '#A9683F', '#7A4A30'
STEEL, STEEL_D = '#A9B7C0', '#5F6E78'
STONE, STONE_D = '#A7AFB6', '#7C868F'


def crown(c, z=2.12, r=.36, h=.34, points=5, colour=GOLD, gem=TEAM, y=0, tilt=0, bone='head', ball=.055, cross=True, s=1):
    """The king's crown: a band with broad points; a small cross on a ball tops the front point."""
    with c.placed(bone, (0, y, z), (tilt, 0, 0), s):
        c.lathe((0, 0, 0), [(0, r), (.02, r * 1.06), (.09, r * 1.06), (.11, r)], colour, bone, seg=20)
        n = points * 4
        bm = bmesh.new(); rings = [[], [], [], []]
        for i in range(n):
            a = -pi / 2 + i * tau / n; up = [h, h * .55, h * .28, h * .55][i % 4]; f = 1 + up * .35
            for ring, rr, zz in ((0, r, .1), (1, r * f, .1 + up), (2, (r - .045) * f, .1 + up), (3, r - .045, .1)):
                rings[ring].append(bm.verts.new((rr * cos(a), rr * sin(a), zz)))
        for i in range(n):
            j = (i + 1) % n
            for p, q in ((0, 1), (1, 2), (2, 3), (3, 0)):
                bm.faces.new((rings[p][i], rings[p][j], rings[q][j], rings[q][i]))
        c.add(bm, colour, bone)
        for i in range(points):
            a = -pi / 2 + i * tau / points; f = 1 + h * .35
            c.ball((r * f * cos(a), r * f * sin(a), .1 + h + .02), ball, gem if i % 2 == 0 else GOLD_L, bone, seg=10, rings=7)
        for i in range(points * 2):
            a = -pi / 2 + i * tau / points / 2
            c.ball((r * 1.05 * cos(a), r * 1.05 * sin(a), .058), .034, '#E8433F' if i % 2 else '#4FC3E8', bone, seg=8, rings=5)
        if cross:
            f = 1 + h * .35; z0 = .1 + h + .06
            c.box((0, -r * f, z0 + .09), (.045, .04, .18), GOLD_L, bone, bevel=.008)
            c.box((0, -r * f, z0 + .10), (.14, .04, .045), GOLD_L, bone, bevel=.008)


def coronet(c, z=2.05, r=.34, h=.20, points=9, colour=GOLD, ball='#FFFFFF', y=0, tilt=0, bone='head', s=1):
    """The queen's coronet: many thin points, each with a pearl."""
    with c.placed(bone, (0, y, z), (tilt, 0, 0), s):
        c.torus((0, 0, .03), r, .035, colour, bone, seg=24, sides=6)
        for i in range(points):
            a = -pi / 2 + i * tau / points; f = 1.28
            c.tube([(r * cos(a), r * sin(a), .03), (r * f * cos(a), r * f * sin(a), h + .03)], [.055, .018], colour, bone, sides=6)
            c.ball((r * f * cos(a), r * f * sin(a), h + .06), .05, ball, bone, seg=8, rings=6)
        c.ball((0, -r * 1.02, .06), .06, TEAM, bone, seg=8, rings=6)


def mitre(c, z=1.98, r=.40, h=.78, colour=TEAM, trim=GOLD, ball=GOLD_L, y=.02, tilt=0, bone='head', s=1, slit='#2B2233'):
    """The bishop's hat: a pointed dome with the diagonal slit of the chess piece."""
    with c.placed(bone, (0, y, z), (tilt, 0, 0), s):
        c.lathe((0, 0, 0), [(0, r), (.03, r * 1.08), (.13, r * 1.08), (.16, r)], trim, bone, seg=18)
        prof = [(.14, r * .98), (.30, r * 1.06), (.46, r * .92), (.62, r * .58), (h - .02, r * .16)]
        c.lathe((0, 0, 0), prof, colour, bone, seg=18)
        c.ball((0, 0, h + .05), .085, ball, bone, seg=10, rings=7)
        # the slit: a dark blade sunk into the front of the dome
        c.box((.10, -r * .80, .43), (.34, .26, .06), slit, bone, rot=(24, -38, 6), bevel=.01, grad=(1, 1))


def tower(c, z=2.05, r=1.10, h=1.7, stone=STONE, dark=STONE_D, bone=None, merlons=8, y=0, door=True, seg=16, squash=.92, flare=1.16):
    """A castle tower worn around the body of a big character (rooks)."""
    bone = bone or c.spine_weights()
    top = z + h * .5; bot = z - h * .5
    c.lathe((0, y, 0), [(bot, r * 1.05), (bot + .12, r * 1.05), (bot + .16, r * .96), (top - .36, r * .93), (top - .30, r * flare), (top, r * flare), (top, r * flare - .16), (top - .16, r * flare - .2)], stone, bone, seg=seg, squash=squash)
    for i in range(merlons):
        a = -pi / 2 + (i + .5) * tau / merlons; R = r * flare - .08
        c.box((R * cos(a), y + R * squash * sin(a), top + .11), (.20, .36, .28), stone, bone, rot=(0, 0, math.degrees(a)), bevel=.03)
    # a few proud stones
    rng = np.random.default_rng(len(c.name) * 7 + merlons)
    for i in range(15):
        a = rng.uniform(0, tau); zz = rng.uniform(bot + .28, top - .5); R = r * .955
        if abs(((a + pi / 2 + pi) % tau) - pi) < .5: continue
        c.box((R * cos(a), y + R * squash * sin(a), zz), (.07, rng.uniform(.22, .36), .15), dark if i % 2 else stone, bone, rot=(0, 0, math.degrees(a)), bevel=.02)
    if door:
        with c.placed('spine', (0, y - r * .93 * squash, bot + .18)):
            arch = [(-.24, 0), (.24, 0), (.24, .40)] + [(.24 * cos(a), .40 + .24 * sin(a)) for a in np.linspace(.4, pi - .4, 6)] + [(-.24, .40)]
            c.prism([(x * 1.28, zz * 1.14) for x, zz in arch], .12, dark, 'spine')
            c.prism(arch, .20, WOOD, 'spine')
            c.box((0, -.10, .24), (.50, .05, .06), STEEL_D, 'spine', bevel=.01)
            c.ball((.13, -.13, .38), .04, GOLD, 'spine', seg=8, rings=5)
    return top


def flag(c, pos, h=.9, bone='chest', size=(.52, .34), colour=TEAM, pole=WOOD):
    c.cyl(pos, .035, .03, h, pole, bone, seg=8)
    x, y, z = pos
    pts = [(x, z + h - .03), (x + size[0], z + h - size[1] * .22), (x + size[0] * .72, z + h - size[1] * .5), (x + size[0], z + h - size[1] * .8), (x, z + h - size[1])]
    c.prism(pts, .035, colour, bone, matrix=Matrix.Translation((0, y, 0)))
    c.ball((x, y, z + h + .03), .06, GOLD, bone, seg=8, rings=6)


def stick_mount(c, stick=WOOD, bone='hips'):
    """The pole of a stick horse, held between the legs. Returns where its head goes."""
    c.tube([(0, .62, .16), (0, -.72, .98)], .042, stick, bone, sides=8)
    for s in (-1, 1):  # wheels at the back
        c.cyl((s * .04, .60, .13), .13, .13, .055, '#D9483B', bone, rot=(0, 90 * s, 0), seg=12, bevel=.012)
        c.ball((s * .10, .60, .13), .035, GOLD, bone, seg=8, rings=5)
    c.cyl((-.24, -.54, .87), .028, .028, .48, WOOD_D, bone, rot=(0, 90, 0), seg=8)  # handle


def horse_head(c, coat='#B87648', dark='#6B3F28', mane='#4A2C20', muzzle='#E3B58A', bone='hips', at=(0, -.76, 1.02), s=1, ears=True, bridle=TEAM):
    """A toy horse's head facing -Y."""
    with c.placed(bone, at, (0, 0, 0), s):
        c.tube([(0, .10, -.10), (0, .02, .16), (0, -.04, .40)], [.17, .165, .15], coat, bone, sides=10)       # neck
        c.ball((0, -.10, .46), (.19, .24, .19), coat, bone)                                                  # skull
        c.ball((0, -.34, .37), (.145, .20, .135), muzzle, bone, rot=(18, 0, 0))                              # muzzle
        for x in (-1, 1):
            c.ball((x * .06, -.52, .39), .022, dark, bone, seg=6, rings=4)
            c.ball((x * .165, -.20, .52), .045, '#FFFFFF', bone, seg=8, rings=6, grad=(1, 1))
            c.ball((x * .195, -.225, .52), .027, '#15191D', bone, seg=8, rings=5, grad=(1, 1))
            if ears:
                c.cyl((x * .10, -.02, .60), .055, .01, .17, coat, bone, rot=(-6, x * 14, 0), seg=6)
        for i in range(6):                                                                                   # mane
            t = i / 5
            c.ball((0, .10 + .13 * sin(t * 2.6), .68 - t * .62), (.055, .10, .085), mane, bone, seg=8, rings=6)
        c.ball((0, -.13, .68), (.05, .11, .06), mane, bone, seg=8, rings=6)
        c.torus((0, -.265, .40), .165, .022, bridle, bone, rot=(78, 0, 0), seg=14, sides=5)
        c.torus((0, .03, .10), .185, .03, bridle, bone, rot=(-8, 0, 0), seg=14, sides=5)


def gown(c, colour=TEAM, trim='#FFFFFF', hem=.52, waist=.27, top=1.12, wavy=.03, belt=GOLD, folds=9):
    """A bell-shaped gown that hides the legs; the character seems to glide."""
    w = c.spine_weights()
    c.lathe((0, 0, 0), [(.05, hem * .96), (.03, hem), (.12, hem * 1.0), (.32, hem * .86), (.52, waist * 1.35), (.68, waist), (.86, waist * 1.12), (top - .06, waist * 1.12), (top + .06, waist * .72)],
            colour, w, seg=36, squash=.92, wave=lambda a, z, r: r * (1 + wavy * cos(a * folds) * max(0, .6 - z)))
    c.lathe((0, 0, 0), [(.02, hem * 1.02), (.0, hem * 1.05), (.07, hem * 1.06), (.10, hem * 1.01)], trim, 'hips', seg=36, squash=.92,
            wave=lambda a, z, r: r * (1 + wavy * .6 * cos(a * folds)))
    c.torus((0, 0, .68), waist * 1.04, .035, belt, w, squash=.92, seg=20, sides=6)


def robe(c, colour, trim, hem=.42, stripe=None, top=1.14):
    w = c.spine_weights()
    c.lathe((0, 0, 0), [(.06, hem * .95), (.04, hem), (.14, hem), (.45, hem * .86), (.75, .33), (1.0, .33), (top, .24)], colour, w, seg=20, squash=.9)
    c.lathe((0, 0, 0), [(.03, hem * 1.0), (.03, hem * 1.05), (.12, hem * 1.04), (.13, hem * .98)], trim, 'hips', seg=20, squash=.9)
    if stripe:  # a stole down the front
        for x in (-.13, .13):
            c.tube([(x * .9, -.24, 1.12), (x, -.325, .95), (x * 1.05, -.36, .60), (x * 1.15, -hem * .93, .22)], .035, stripe, w, sides=4)


def sleeve(c, side, colour, r0=.13, r1=.19, start=.20, end=.78):
    s = -1 if side == 'r' else 1
    c.tube([(s * start, 0, 1.12), (s * .45, .01, 1.11), (s * end, 0, 1.09)], [r0, (r0 + r1) / 2, r1], colour, c.arm_weights(side), sides=10)


def mitten(c, side, colour, r=.125):
    s = -1 if side == 'r' else 1
    c.ball((s * .87, -.0, 1.10), (r * 1.05, r, r), colour, f'hand.{side}', seg=10, rings=8)
    c.ball((s * .83, -.11, 1.13), (.05, .065, .05), colour, f'hand.{side}', seg=8, rings=6)


def shoe(c, side, colour, l=.20, w=.13, sole=None):
    s = -1 if side == 'r' else 1
    c.ball((s * .17, -.09, .09), (w, l, .10), colour, f'foot.{side}', seg=12, rings=8)
    if sole:
        c.box((s * .17, -.09, .02), (w * 1.7, l * 1.7, .045), sole, f'foot.{side}', bevel=.02)


def star(r=.2, inner=.45, n=5):
    return [((r if i % 2 == 0 else r * inner) * sin(i * pi / n), (r if i % 2 == 0 else r * inner) * cos(i * pi / n)) for i in range(n * 2)]


def eyes(c, y, z, dx=.17, r=(.055, .03, .09), colour='#14191C', shine=True, brow=None, bone='head', angle=12, white=None):
    """KayKit-like oval eyes for heads that are not KayKit's."""
    for s in (-1, 1):
        if white:
            c.ball((s * dx, y + .012, z), (r[0] * 1.75, r[1], r[2] * 1.45), white, bone, seg=12, rings=8, grad=(1, 1))
        c.ball((s * dx, y - (.02 if white else 0), z), r, colour, bone, seg=10, rings=8, grad=(1, 1))
        if shine:
            c.ball((s * dx - .02, y - r[1] - (.012 if white else -.006), z + r[2] * .4), .018, '#FFFFFF', bone, seg=6, rings=4, grad=(1, 1))
        if brow:
            c.box((s * dx, y - .02, z + r[2] + .085), (.20, .07, .055), brow, bone, rot=(0, s * angle, 0), bevel=.012)


def tusks(c, y=-.50, z=1.40, dx=.13, h=.14, r=.045, colour='#FFF3DA', bone='head'):
    for s in (-1, 1):
        c.tube([(s * dx, y, z), (s * (dx + .02), y - .045, z + h * .5), (s * (dx + .005), y - .03, z + h)], [r, r * .8, .006], colour, bone, sides=7)


def horn(c, pts, r, colour, bone='head', both=True, sides=8):
    n = len(pts)
    for s in ((-1, 1) if both else (1,)):
        c.tube([(s * x, y, z) for x, y, z in pts], [r * (1 - i / (n - 1)) + .004 for i in range(n)], colour, bone, sides=sides)


def bone_club(c, l=.75, colour='#F3EAD2', b='x'):
    """A cartoon bone, for `with c.held()`."""
    c.cyl((0, 0, -.16), .05, .05, l, colour, b, seg=8)
    for z, r in ((-.17, .068), (l - .17, .10)):
        for s in (-1, 1):
            c.ball((s * r * .8, 0, z), r, colour, b, seg=9, rings=7)


def torso(c, prof, colour, belly=None, squash=.88, seg=18, front=.0):
    """A round body for creatures; the belly is painted on the front."""
    w = c.spine_weights()
    pick = (lambda p: belly if p.y < -front and abs(p.x) < -p.y * 1.15 else colour) if belly else None
    c.lathe((0, 0, 0), prof, colour, w, seg=seg, squash=squash, colours=pick, sharp=180)


def tail(c, pts, radii, colour, bone='hips', spikes=None):
    c.tube(pts, radii, colour, bone, sides=9, sharp=80)
    if spikes:
        for p, r in list(zip(pts, radii))[1:-1]:
            c.cyl((p[0], p[1], p[2] + r * .7), .055, .005, .13, spikes, bone, rot=(-25, 0, 0), seg=5)


def wing(c, side, colour, edge, s=1.0, at=(.16, .27, 1.05), bone='chest', up=.0):
    """A small bat wing on the back."""
    k = 1 if side == 'l' else -1
    P = [(0, 0), (.30, .42 + up), (.95, .55 + up), (.80, .15), (.62, .02), (.45, -.16), (.25, -.10), (.08, -.22)]
    with c.placed(bone, (k * at[0], at[1], at[2]), (0, 0, k * 22), s):
        c.prism([(k * x, z) for x, z in P], .03, colour, bone)
        c.tube([(0, 0, 0), (k * .30, 0, .42 + up), (k * .95, 0, .55 + up)], [.05, .045, .015], edge, bone, sides=6)
        for x, z in ((.80, .15), (.45, -.16)):
            c.tube([(k * .30, 0, .42 + up), (k * x, 0, z)], [.03, .01], edge, bone, sides=5)
        c.ball((k * .30, 0, .45 + up), .06, edge, bone, seg=7, rings=5)
