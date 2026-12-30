"""Village 5: the dragon volcano. The last one, and they know it."""
from parts import *

RED, RED_D, CREAM = '#E2563B', '#A93426', '#FFE0A8'
TEAL, TEAL_D = '#3FB39A', '#27796B'
PLUM, PLUM_D = '#9A56B8', '#693784'
ROCK, ROCK_D = '#6A5A5E', '#443A40'
LAVA, HOT = GLOW + '#FF8A1E', GLOW + '#FFD24A'
HORN = '#FFF0CF'


def dragon_head(c, skin, belly, dark, lash=False, brow=True, s=1.0, z=1.68, horns='short', bone='head', teeth=True, y=0):
    """A big round dragon's head with a snout."""
    with c.placed(bone, (0, y, z), (0, 0, 0), s):
        c.ball((0, .02, .04), (.52, .49, .49), skin, 'head', seg=20, rings=12)
        c.ball((0, -.42, -.14), (.34, .34, .235), skin, 'head', seg=16, rings=10)
        c.ball((0, -.40, -.25), (.31, .33, .17), belly, 'head', seg=16, rings=9)
        for k in (-1, 1):
            c.ball((k * .13, -.72, -.03), (.07, .07, .055), skin, 'head', seg=9, rings=6); c.ball((k * .135, -.78, -.02), (.028, .02, .028), dark, 'head', seg=7, rings=5, grad=(1, 1))
            if teeth:
                c.cyl((k * .17, -.64, -.20), .034, .003, .09, '#FFFFFF', 'head', rot=(180, 0, 0), seg=6)
            c.ball((k * .235, -.415, .17), (.115, .05, .145), '#FFFFFF', 'head', seg=12, rings=8, grad=(1, 1))
            c.ball((k * .225, -.452, .165), (.06, .03, .095), '#1B1420', 'head', seg=10, rings=8, grad=(1, 1))
            c.ball((k * .205, -.480, .205), .021, '#FFFFFF', 'head', seg=6, rings=4, grad=(1, 1))
            if brow:
                c.box((k * .235, -.43, .345), (.24, .09, .06), dark, 'head', rot=(0, -k * 16, 0), bevel=.015)
            if lash:
                for i in range(3):
                    c.tube([(k * (.30 + i * .03), -.44, .26 - i * .05), (k * (.40 + i * .03), -.50, .35 - i * .07)], [.018, .004], '#1B1420', 'head', sides=4)
            if horns == 'short':
                c.cyl((k * .26, .06, .42), .09, .01, .24, HORN, 'head', rot=(8, k * 22, 0), seg=8, sharp=80)
            elif horns == 'long':
                horn(c, [(.28, .10, .40), (.46, .22, .62), (.50, .22, .92)], .115, HORN, 'head')
            c.prism([(k * .46, -.02), (k * .76, .20), (k * .70, .0), (k * .78, -.14), (k * .52, -.20)], .04, dark, 'head', matrix=place((0, .10, .02), (0, 0, k * 12)))   # ear fins
        for i in range(4):  # crest
            a = .25 + i * .42
            c.cyl((0, .02 + .47 * sin(a), .04 + .47 * cos(a)), .085, .004, .19, dark, 'head', rot=(-math.degrees(a), 0, 0), seg=5)


def limbs(c, skin, belly, claws='#FFF3DA', legs=True):
    for s in 'lr':
        k = -1 if s == 'r' else 1; W = c.arm_weights(s)
        c.tube([(k * .18, 0, 1.08), (k * .46, .01, 1.10), (k * .74, 0, 1.10)], [.14, .115, .11], skin, W, sides=9)
        mitten(c, s, skin, .13)
        for dy in (-.07, .0, .07):
            c.cyl((k * .96, dy, 1.09), .03, .003, .09, claws, f'hand.{s}', rot=(0, 90 * k, 0), seg=5)
        if legs:
            c.tube([(k * .17, 0, .50), (k * .18, -.02, .28), (k * .17, .01, .10)], [.17, .15, .12], skin, c.leg_weights(s), sides=9)
            c.ball((k * .17, -.10, .085), (.15, .22, .09), skin, f'foot.{s}', seg=11, rings=7)
            for t in (-.08, 0, .08):
                c.cyl((k * .17 + t, -.28, .06), .035, .003, .10, claws, f'toes.{s}', rot=(95, 0, 0), seg=5)


def pawn(c):
    """A hatchling that has not finished leaving the egg."""
    dragon_head(c, TEAL, CREAM, TEAL_D, teeth=False, brow=False, z=1.62)
    torso(c, [(.30, .16), (.36, .33), (.60, .37), (.88, .32), (1.12, .20)], TEAL, belly=CREAM)
    limbs(c, TEAL, CREAM)
    tail(c, [(0, .22, .48), (0, .52, .34), (0, .80, .36), (0, .98, .52)], [.19, .13, .08, .01], TEAL, spikes=TEAL_D)
    zig = lambda a, z, r: r
    with c.placed('head', (0, .05, 1.95), (-10, 8, 0)):  # half an eggshell for a hat
        n = 18; bm = bmesh.new(); rings = []
        for j, (z, r) in enumerate(((0, .555), (.18, .54), (.34, .42), (.46, .22), (.50, .03))):
            rings.append([bm.verts.new((r * cos(i * tau / n), r * sin(i * tau / n), z - (.10 * (i % 2) if j == 0 else 0))) for i in range(n)])
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(rings[-1]); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.04)
        c.add(bm, '#FFF7E8', 'head', sharp=50)
        for a, z, r in ((-1.9, .20, .53), (-1.0, .30, .46), (-.2, .16, .54), (1.2, .25, .50), (2.6, .2, .53)):
            c.ball((r * cos(a), r * sin(a), z), (.085, .085, .07), TEAM, 'head', seg=8, rings=6)
    c.torus((0, 0, 1.17), .24, .075, TEAM, 'chest', seg=14); c.prism([(-.17, .1), (.17, .1), (0, -.20)], .04, TEAM, 'chest', matrix=place((0, -.31, 1.05), (-14, 0, 0)))
    with c.held('r'):  # a matchstick
        c.cyl((0, 0, -.18), .034, .034, .78, '#E9C58F', 'x', seg=6)
        c.ball((0, 0, .62), (.07, .07, .10), '#C93A2B', 'x', seg=8, rings=6)
        c.lathe((0, 0, .60), [(0, .03), (.10, .12), (.22, .09), (.42, .004)], LAVA, 'x', seg=8, sharp=180)


def rook(c):
    """A lava giant with a volcano for a tower."""
    c.take('OrcBrute', 'ArmLeft ArmRight LegLeft LegRight', {'03': ROCK, '33': ROCK_D, '73': LAVA, '62': ROCK_D, '63': LAVA, '12': LAVA, '02': HORN})
    w = c.spine_weights()
    c.lathe((0, 0, 0), [(1.08, 1.22), (1.16, 1.26), (1.7, 1.13), (2.3, 1.0), (2.8, .96), (3.05, 1.06), (3.16, 1.02), (3.05, .80)], ROCK, w, seg=11, squash=.92, sharp=20,
            wave=lambda a, z, r: r * (1 + .05 * sin(a * 5 + z * 3)))
    for i in range(8):  # rocky merlons
        a = -pi / 2 + (i + .5) * tau / 8
        c.box((1.0 * cos(a), .92 * sin(a), 3.24), (.28, .36, .40), ROCK_D if i % 2 else ROCK, w, rot=(0, 8, math.degrees(a)), bevel=.06, taper=.7)
    c.lathe((0, 0, 0), [(3.0, .90), (3.08, .88)], LAVA, 'chest', seg=16, squash=.92)
    for a, h in ((-2.2, 1.5), (-1.05, 1.1), (-.2, 1.6), (.9, 1.3), (2.4, 1.4), (3.3, 1.0)):  # lava running down
        pts = [((1.02 + (3.0 - z) * .125) * cos(a + .10 * sin(z * 5)), (1.02 + (3.0 - z) * .125) * .92 * sin(a + .10 * sin(z * 5)), z) for z in np.linspace(3.08, 3.08 - h, 6)]
        c.tube(pts, [.11, .10, .12, .09, .10, .06], LAVA, w, sides=6)
    with c.placed('spine', (0, -1.13, 1.60), (-6, 0, 0)):  # an angry mouth of fire
        c.prism([(-.42, .16), (-.20, .06), (0, .14), (.20, .06), (.42, .16), (.30, -.16), (.10, -.08), (0, -.20), (-.10, -.08), (-.30, -.16)], .12, HOT, 'spine')
        for k in (-1, 1):
            c.prism([(k * .12, .30), (k * .40, .46), (k * .40, .30), (k * .22, .22)], .12, HOT, 'spine')
    dragon_head(c, RED, CREAM, RED_D, s=.98, z=3.62, y=-.12, horns='long')
    flag(c, (-.62, .60, 3.0), 1.5, size=(.8, .52), pole=ROCK_D)


def dragon_stick(c, at=(0, -.76, 1.02)):
    with c.placed('hips', at):
        c.tube([(0, .10, -.10), (0, .02, .16), (0, -.04, .38)], [.17, .165, .16], PLUM, 'hips', sides=10)
        c.ball((0, -.10, .46), (.20, .23, .19), PLUM, 'hips'); c.ball((0, -.36, .38), (.15, .20, .11), PLUM, 'hips', rot=(10, 0, 0)); c.ball((0, -.33, .31), (.14, .19, .08), CREAM, 'hips')
        for k in (-1, 1):
            c.ball((k * .07, -.53, .43), .03, PLUM_D, 'hips', seg=6, rings=4)
            c.ball((k * .15, -.24, .55), .058, '#FFFFFF', 'hips', seg=8, rings=6, grad=(1, 1)); c.ball((k * .165, -.285, .55), .034, '#15191D', 'hips', seg=7, rings=5, grad=(1, 1))
            c.cyl((k * .11, .02, .60), .055, .005, .24, HORN, 'hips', rot=(-28, k * 14, 0), seg=6, sharp=80)
        for i in range(5):
            t = i / 4
            c.cyl((0, .04 + .15 * sin(t * 2.4), .64 - t * .52), .065, .004, .17, PLUM_D, 'hips', rot=(-30 - 55 * t, 0, 0), seg=5)
        c.torus((0, .03, .08), .19, .032, TEAM, 'hips', rot=(-8, 0, 0), seg=14, sides=5)
        c.lathe((0, -.56, .34), [(0, .02), (.08, .08), (.18, .06), (.34, .004)], LAVA, 'hips', seg=8, rot=(98, 0, 0), sharp=180)


def knight(c):
    """A young dragon that prefers to ride."""
    dragon_head(c, RED, CREAM, RED_D, horns=None)
    with c.placed('head', (0, .04, 1.98), (-6, 0, 0)):
        c.lathe((0, 0, 0), [(-.14, .54), (-.10, .57), (0, .55), (.16, .47), (.30, .28), (.36, .03)], STEEL, 'head', seg=16)
        c.torus((0, 0, -.10), .555, .035, GOLD, 'head', seg=18, sides=6)
        for k in (-1, 1):
            horn(c, [(.44, 0, .06), (.66, 0, .16), (.70, -.02, .42)], .09, HORN, both=False) if k > 0 else horn(c, [(-.44, 0, .06), (-.66, 0, .16), (-.70, -.02, .42)], .09, HORN, both=False)
    torso(c, [(.34, .16), (.40, .33), (.62, .37), (.90, .33), (1.14, .22)], STEEL, seg=18)
    c.torus((0, 0, .50), .36, .05, GOLD, 'hips', seg=18, squash=.9); c.prism(star(.13), .05, TEAM, 'chest', matrix=place((0, -.31, .88), (-8, 0, 0)))
    limbs(c, RED, CREAM)
    for k in (-1, 1):
        c.ball((k * .30, 0, 1.18), (.19, .20, .14), STEEL, 'chest', seg=10, rings=7)
    c.cape(TEAM, width=.36, back=.28, flare=.10, bottom=.46)
    tail(c, [(0, .24, .50), (0, .55, .30), (0, .85, .30)], [.17, .11, .01], RED, spikes=RED_D)
    stick_mount(c, stick=ROCK_D)
    dragon_stick(c)


def bishop(c):
    """The old fire priest."""
    dragon_head(c, PLUM, CREAM, PLUM_D, horns=None, teeth=False)
    for i, (x, z, r) in enumerate(((-.13, 1.36, .10), (.13, 1.36, .10), (0, 1.32, .12), (0, 1.18, .10), (0, 1.05, .07), (.01, .95, .045))):
        c.ball((x, -.60 + i * .015, z), (r, r * .8, r * 1.1), '#F6F0FF', 'head', seg=9, rings=6)
    robe(c, '#3D2C4A', LAVA, stripe=TEAM)
    for s in 'lr':
        k = -1 if s == 'r' else 1
        sleeve(c, s, TEAM, .13, .20); mitten(c, s, PLUM); c.ball((k * .17, -.18, .07), (.13, .20, .08), PLUM, f'foot.{s}', seg=10, rings=6)
    tail(c, [(0, .30, .30), (0, .62, .16), (0, .92, .22)], [.16, .10, .01], PLUM, spikes=PLUM_D)
    mitre(c, z=2.02, r=.40, colour=TEAM, trim=GOLD, ball=LAVA, slit='#FFF0CF')
    with c.held('r'):  # a brazier on a staff
        c.cyl((0, 0, -.95), .04, .036, 1.80, ROCK_D, 'x', seg=7)
        c.lathe((0, 0, .84), [(0, .05), (.06, .16), (.18, .20), (.18, .15)], GOLD_D, 'x', seg=10)
        c.lathe((0, 0, 1.0), [(0, .14), (.12, .17), (.26, .10), (.48, .004)], LAVA, 'x', seg=9, sharp=180)
        c.lathe((0, -.02, 1.0), [(0, .09), (.10, .10), (.20, .06), (.32, .004)], HOT, 'x', seg=8, sharp=180)


def queen(c):
    """The dragon queen: do not touch her gold."""
    dragon_head(c, PLUM, CREAM, PLUM_D, lash=True, brow=False, horns=None, teeth=False)
    c.ball((0, -.70, 1.485), (.12, .05, .035), '#D83A6A', 'head', seg=10, rings=6, grad=(1, 1))
    for k in (-1, 1):
        horn(c, [(.30, .16, 2.06), (.48, .32, 2.16), (.44, .44, 2.40)], .09, GOLD_L)
    gown(c, colour=TEAM, trim=GOLD, folds=10, wavy=.05, belt=GOLD_L)
    for z, r, n in ((.90, .315, 9), (.99, .315, 9), (1.07, .30, 8)):  # golden scales
        for i in range(n):
            a = -pi / 2 + (i - (n - 1) / 2) * .30 + (.15 if z == .99 else 0)
            c.ball((r * cos(a), r * .94 * sin(a), z), (.062, .03, .062), GOLD, 'chest', rot=(0, 0, math.degrees(a) + 90), seg=8, rings=5)
    limbs(c, PLUM, CREAM, claws='#D83A6A', legs=False)
    for s in 'lr':
        wing(c, s, PLUM_D, PLUM, 1.1)
    tail(c, [(0, .36, .34), (0, .72, .16), (0, 1.04, .24), (0, 1.20, .44)], [.19, .12, .08, .01], PLUM, spikes=GOLD)
    coronet(c, z=2.10, r=.36, h=.24, ball=LAVA)
    with c.held('r'):  # a fan of flames
        c.cyl((0, 0, -.14), .03, .03, .42, GOLD, 'x', seg=7)
        for i in range(5):
            with c.placed('x', (0, 0, .24), ((i - 2) * 26, 0, 0)):
                c.lathe((0, 0, 0), [(0, .03), (.20, .10), (.34, .08), (.54, .004)], LAVA if i % 2 else HOT, 'x', seg=7, sharp=180)


def king(c):
    """The dragon king."""
    dragon_head(c, RED, CREAM, RED_D, horns='long')
    torso(c, [(.26, .20), (.32, .46), (.55, .55), (.82, .50), (1.06, .36), (1.20, .24)], RED, belly=CREAM, seg=20, squash=.96)
    limbs(c, RED, CREAM)
    for s in 'lr':
        wing(c, s, RED_D, RED, 1.35, at=(.16, .40, 1.05))
    tail(c, [(0, .40, .44), (0, .82, .22), (0, 1.20, .24), (0, 1.46, .50)], [.26, .17, .11, .01], RED, spikes=RED_D)
    c.torus((0, .01, 1.22), .37, .12, '#FFF6E6', 'chest', seg=18, squash=.95)
    c.cape(TEAM, width=.40, back=.52, flare=.18, bottom=.38)
    c.ball((0, -.44, 1.14), .085, TEAM, 'chest', seg=9, rings=7); c.torus((0, -.43, 1.14), .09, .022, GOLD, 'chest', rot=(90, 0, 0), seg=12, sides=5)
    crown(c, z=2.09, r=.35, h=.38, gem=LAVA)
    with c.held('r'):  # a sceptre with a captured flame
        c.cyl((0, 0, -.40), .042, .038, 1.05, GOLD, 'x', seg=8)
        for i in range(4):
            a = i * pi / 2
            c.tube([(0, 0, .62), (.15 * cos(a), .15 * sin(a), .74), (.12 * cos(a), .12 * sin(a), .94)], [.03, .028, .006], GOLD_L, 'x', sides=5)
        c.ball((0, 0, .79), .115, LAVA, 'x', seg=9, rings=7)
