"""Village 3: the graveyard. Nobody here is in a hurry, or in one piece."""
from parts import *

BONE, BONE_D, NIGHT, NIGHT_D = '#E4E6DC', '#B9BFB8', '#5A4A78', '#372D50'
SPOOK = GLOW + '#7CFFB2'
CRYPT, CRYPT_D = '#8A86A3', '#625D7D'
SKEL = {'12': BONE, '73': NIGHT_D, '63': NIGHT, '53': TEAM, '33': '#7F8790', 'eyes': SPOOK}


def pawn(c):
    """A skeleton that lost its skull and borrowed a pumpkin."""
    c.take('Skeleton_Minion', 'Body ArmLeft ArmRight LegLeft LegRight Cloak', SKEL)
    with c.placed('head', (0, -.02, 1.72)):
        c.lathe((0, 0, 0), [(-.46, .10), (-.44, .34), (-.24, .55), (.02, .61), (.26, .54), (.41, .32), (.40, .10), (.36, .05)], '#F0862B', 'head', seg=32,
                wave=lambda a, z, r: r * (1 - .085 * abs(sin(a * 4)) ** .6), squash=.95, sharp=60)
        c.tube([(0, 0, .34), (.01, .01, .50), (.10, .04, .60)], [.09, .06, .05], '#5E8C3A', 'head', sides=7)
        for s in (-1, 1):
            c.prism([(s * .27, -.02), (s * .07, -.02), (s * .20, .19)], .10, SPOOK, 'head', matrix=place((0, -.53, .03), (-4, 0, s * 10)))
            c.tube([(s * .10, .02, .40), (s * .28, 0, .44), (s * .40, -.06, .36)], [.015, .07, .004], '#5E8C3A', 'head', sides=5)
        grin = [(-.33, .02), (-.20, -.05), (-.14, .02), (-.07, -.075), (.0, -.01), (.07, -.075), (.14, .02), (.20, -.05), (.33, .02), (.22, -.17), (.10, -.13), (0, -.21), (-.10, -.13), (-.22, -.17)]
        c.prism(grin, .10, SPOOK, 'head', matrix=place((0, -.515, -.14)))
    with c.held('r'):
        bone_club(c, .80, BONE)


def rook(c):
    """A bone golem wearing its own crypt."""
    c.take('Skeleton_Golem', 'Head Jaw Eyes ArmLeft ArmRight LegLeft LegRight', {'12': BONE, '33': CRYPT_D, '32': '#7F8790', '21': TEAM_DARK, '61': NIGHT_D, '62': NIGHT, '51': BONE_D, 'eyes': SPOOK})
    tower(c, z=2.14, r=1.04, h=2.0, stone=CRYPT, dark=CRYPT_D, door=False)
    with c.placed('spine', (0, -1.0, 1.36)):  # the crypt door and its light
        arch = lambda k: [(-.34 * k, 0), (.34 * k, 0), (.34 * k, .62)] + [(.34 * k * cos(a), .62 + .34 * k * sin(a)) for a in np.linspace(.3, pi - .3, 7)] + [(-.34 * k, .62)]
        c.prism(arch(1.22), .14, CRYPT_D, 'spine'); c.prism(arch(1), .20, SPOOK, 'spine')
        for x in (-.17, 0, .17):
            c.cyl((x, -.13, 0), .03, .03, .90, NIGHT_D, 'spine', seg=6)
        c.cyl((-.30, -.13, .42), .03, .03, .60, NIGHT_D, 'spine', rot=(0, 90, 0), seg=6)
    for s in (-1, 1):  # gravestones for shoulder pads
        with c.placed('chest', (s * 1.10, 0, 2.86), (0, s * 26, 0)):
            pts = [(-.32, 0), (.32, 0), (.32, .36)] + [(.32 * cos(a), .36 + .30 * sin(a)) for a in np.linspace(.3, pi - .3, 7)] + [(-.32, .36)]
            c.prism(pts, .22, STONE, 'chest')
            c.box((0, -.12, .42), (.05, .03, .30), CRYPT_D, 'chest', bevel=0); c.box((0, -.12, .47), (.20, .03, .05), CRYPT_D, 'chest', bevel=0)
    flag(c, (.60, .64, 3.0), 1.45, size=(.8, .5), pole=NIGHT_D)


def bone_horse(c, at=(0, -.76, 1.02)):
    with c.placed('hips', at):
        for i in range(4):  # neck bones
            c.ball((0, .10 - i * .045, -.08 + i * .11), (.10, .10, .06), BONE_D, 'hips', seg=9, rings=6)
        c.ball((0, -.10, .46), (.18, .23, .18), BONE, 'hips')
        c.ball((0, -.36, .35), (.12, .20, .10), BONE, 'hips', rot=(20, 0, 0))
        c.box((0, -.28, .22), (.15, .34, .05), BONE_D, 'hips', rot=(14, 0, 0), bevel=.015)
        for s in (-1, 1):
            c.ball((s * .13, -.22, .50), (.05, .07, .07), '#1D1828', 'hips', seg=8, rings=6, grad=(1, 1))
            c.ball((s * .155, -.245, .50), .035, SPOOK, 'hips', seg=7, rings=5)
            c.ball((s * .055, -.545, .35), .03, '#1D1828', 'hips', seg=6, rings=4, grad=(1, 1))
            c.cyl((s * .10, -.02, .60), .045, .008, .16, BONE, 'hips', rot=(-6, s * 16, 0), seg=6)
        for i in range(6):  # a mane of ghost fire
            t = i / 5
            c.cyl((0, .02 + .16 * sin(t * 2.6), .62 - t * .55), .07, .004, .24, SPOOK, 'hips', rot=(-35 - 45 * t, 0, 0), seg=6)
        c.torus((0, .05, .07), .13, .03, TEAM, 'hips', rot=(-12, 0, 0), seg=12, sides=5)


def knight(c):
    c.take('Skeleton_Warrior', 'Head Jaw Eyes', {'12': BONE, 'eyes': SPOOK})
    c.take('Skeleton_Minion', 'Body ArmLeft ArmRight LegLeft LegRight', SKEL)
    with c.placed('head', (0, -.02, 1.95)):  # a rusty helmet with one good horn
        c.lathe((0, 0, 0), [(-.10, .50), (-.06, .53), (.02, .52), (.20, .46), (.34, .28), (.40, .04)], '#8C6A55', 'head', seg=16)
        c.torus((0, 0, -.06), .52, .035, '#5D4638', 'head', seg=18, sides=6)
        horn(c, [(.46, 0, .06), (.70, 0, .12), (.80, -.03, .40)], .09, BONE_D, both=False)
        c.cyl((-.46, 0, .06), .09, .07, .12, BONE_D, 'head', rot=(0, -70, 0), seg=8)
    c.cape(TEAM, width=.36, back=.26, flare=.10, bottom=.42)
    stick_mount(c, stick=BONE_D)
    bone_horse(c)


def bishop(c):
    """A ghost under a bed sheet."""
    w = lambda co: {'head': 1} if co.z > 1.35 else {'chest': 1} if co.z > .95 else {'spine': 1} if co.z > .55 else {'hips': 1}
    c.lathe((0, 0, 0), [(.10, .40), (.12, .52), (.35, .44), (.70, .36), (1.02, .34), (1.22, .42), (1.50, .52), (1.80, .52), (2.02, .40), (2.14, .16)], '#F6F4FF', w, seg=36, sharp=70,
            wave=lambda a, z, r: r * (1 + .10 * cos(a * 7) * max(0, .9 - z)), grad=(.66, 1.05))
    for s in (-1, 1):
        c.ball((s * .19, -.485, 1.66), (.085, .05, .13), '#231B38', 'head', seg=10, rings=8, grad=(1, 1))
        c.ball((s * .17, -.53, 1.71), .024, '#FFFFFF', 'head', seg=6, rings=4, grad=(1, 1))
        c.ball((s * .33, -.42, 1.50), (.07, .03, .04), '#F4A9C0', 'head', seg=8, rings=6, grad=(1, 1))
    c.ball((0, -.525, 1.44), (.07, .04, .09), '#231B38', 'head', seg=9, rings=7, grad=(1, 1))
    for s in 'lr':
        k = -1 if s == 'r' else 1
        c.tube([(k * .22, 0, 1.08), (k * .50, .0, 1.09), (k * .80, 0, 1.10), (k * .95, 0, 1.10)], [.17, .16, .15, .05], '#F6F4FF', c.arm_weights(s), sides=9, grad=(.8, 1.05))
    c.tube([(0, .20, .30), (0, .42, .18), (0, .66, .24)], [.22, .13, .01], '#E4E0FA', 'hips', sides=9)
    mitre(c, z=1.98, r=.38, colour=TEAM, trim='#C9C3E6', ball=SPOOK)
    with c.held('r'):  # a lantern
        c.torus((0, 0, -.06), .07, .018, NIGHT_D, 'x', rot=(90, 0, 0), seg=10, sides=5)
        c.cyl((0, 0, -.20), .16, .05, .08, NIGHT_D, 'x', seg=8); c.cyl((0, 0, -.52), .15, .15, .05, NIGHT_D, 'x', seg=8)
        c.cyl((0, 0, -.47), .11, .11, .27, SPOOK, 'x', seg=8)
        for i in range(4):
            a = i * pi / 2 + .78
            c.cyl((.13 * cos(a), .13 * sin(a), -.49), .015, .015, .30, NIGHT_D, 'x', seg=5)


def queen(c):
    """The bat queen: up all night."""
    c.take('Mage', 'Head', {'03': '#D9D2EA', '13': '#2C2440'})
    for s in (-1, 1):  # a white streak and two polite fangs
        c.tube([(s * .10, -.46, 2.12), (s * .36, -.42, 1.92), (s * .50, -.26, 1.60)], [.05, .06, .03], '#F3F0FF', 'head', sides=6)
        c.cyl((s * .07, -.505, 1.385), .022, .003, .07, '#FFFFFF', 'head', rot=(180, 0, 0), seg=5)
        c.ball((s * .27, -.475, 1.46), (.07, .02, .04), '#D889B4', 'head', seg=8, rings=6, grad=(1, 1))
    c.ball((0, -.50, 1.395), (.095, .03, .03), '#A3264F', 'head', seg=10, rings=6, grad=(1, 1))
    gown(c, colour=NIGHT, trim=TEAM, folds=8, wavy=.09, belt=TEAM)
    for s in 'lr':
        sleeve(c, s, NIGHT_D, .13, .20, .18, .72); mitten(c, s, '#D9D2EA', .11)
        wing(c, s, TEAM_DARK, NIGHT_D, 1.0)
    for s in (-1, 1):  # high collar
        c.prism([(0, 0), (s * .34, .10), (s * .46, .52), (s * .20, .28)], .04, TEAM, 'chest', matrix=place((s * .03, .20, 1.12), (0, 0, s * 18)))
    coronet(c, z=2.08, r=.36, colour='#8E88A8', ball=SPOOK, h=.24, points=9)
    with c.held('r'):  # a candle
        c.cyl((0, 0, -.12), .055, .055, .36, '#F7F2E2', 'x', seg=9)
        c.lathe((0, 0, -.14), [(0, .05), (.0, .16), (.04, .17), (.03, .05)], GOLD_D, 'x', seg=12)
        c.lathe((0, 0, .25), [(0, .02), (.07, .06), (.14, .04), (.24, .003)], SPOOK, 'x', seg=8, sharp=180)


def king(c):
    """The bone king kept his crown, and his beard."""
    c.take('Skeleton_Minion', 'Head Jaw Eyes Body ArmLeft ArmRight LegLeft LegRight', SKEL)
    for i, (x, z, r) in enumerate(((-.20, 1.30, .12), (.20, 1.30, .12), (-.10, 1.20, .14), (.10, 1.20, .14), (0, 1.08, .15), (0, .94, .11), (.01, .84, .07))):
        c.ball((x, -.36 - (.04 if abs(x) < .15 else 0), z), (r, r * .75, r * 1.1), '#FFFFFF', 'head', seg=9, rings=7)
    c.torus((0, .01, 1.20), .33, .12, '#FFFFFF', 'chest', seg=16, squash=.9)
    for i in range(7):
        a = i * tau / 7
        c.ball((.42 * cos(a), .38 * sin(a), 1.24), .03, '#1D1828', 'chest', seg=5, rings=4)
    c.cape(TEAM, width=.42, back=.34, flare=.32)
    c.lathe((0, 0, 0), [(.36, .37), (.42, .36), (.62, .27), (.70, .27)], TEAM_DARK, 'hips', seg=16)
    c.torus((0, 0, .68), .27, .045, GOLD, 'spine', seg=16)
    crown(c, z=2.04, r=.40, h=.42, colour='#D9B45A', gem=SPOOK)
    with c.held('r'):  # a scythe
        c.tube([(0, 0, -.90), (0, .03, 0), (0, 0, .95)], .038, NIGHT_D, 'x', sides=7)
        blade = [(0, .0), (.22, .12), (.48, .10), (.76, -.16), (.50, -.05), (.24, -.08), (0, -.10)]
        c.prism(blade, .035, '#C9D3DA', 'x', matrix=place((0, 0, .92), (0, 0, -90)))
        c.ball((0, 0, .92), .08, TEAM, 'x', seg=8, rings=6)
