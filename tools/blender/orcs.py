"""Village 2: the goblin and orc camp. Bones, bruises and big appetites."""
from parts import *

GREEN, GREEN_D, GOB = '#7DBB4E', '#568F3A', '#A5CF4A'
HIDE, HIDE_D, BONE, FUR = '#9A6540', '#6B4530', '#F3EAD2', '#7C5F4A'


def pawn(c):
    """A goblin: all ears and nose, with a bone club."""
    c.take('Rogue', 'Head', {'03': GOB}, drop='13', warp=lambda v: Vector((v.x * 1.04, v.y, 1.72 + (v.z - 1.72) * .90)))
    c.ball((0, .02, 1.78), (.52, .50, .44), GOB, 'head', seg=16, rings=10)
    for s in (-1, 1):  # ears
        c.tube([(s * .42, .02, 1.70), (s * .72, .06, 1.80), (s * 1.02, .10, 1.98)], [.17, .15, .008], GOB, 'head', sides=8, matrix=None)
        c.tube([(s * .50, -.07, 1.72), (s * .72, -.045, 1.80), (s * .92, .03, 1.91)], [.08, .08, .006], '#E8A08C', 'head', sides=6)
    c.torus((.72, .02, 1.66), .07, .02, GOLD, 'head', rot=(90, 0, 0), seg=10, sides=5)
    c.tube([(0, -.42, 1.62), (0, -.60, 1.58), (0, -.76, 1.50)], [.11, .095, .06], '#8DBA3D', 'head', sides=9)
    c.ball((0, -.76, 1.50), .075, '#8DBA3D', 'head', seg=9, rings=7)
    tusks(c, y=-.47, z=1.33, dx=.11, h=.10, r=.03)
    for a in (-24, 0, 24):  # three stubborn hairs
        c.tube([(0, 0, 2.18), (sin(math.radians(a)) * .16, .04, 2.40)], [.035, .005], '#3B2A22', 'head', sides=5)
    c.take('OrcRaider', 'Body LegLeft LegRight ArmLeft ArmRight', {'03': GOB, '73': HIDE, '02': TEAM, '72': HIDE_D, '32': STEEL, '33': STEEL_D, '31': HIDE})
    with c.held('r'):
        bone_club(c)
    with c.held('l'):  # a pot lid for a shield
        c.lathe((0, 0, 0), [(-.02, .33), (.0, .36), (.03, .33), (.09, .10), (.10, .02)], TEAM, 'x', seg=16, rot=(90, 0, 0))
        c.ball((0, -.13, 0), .06, STEEL, 'x', seg=8, rings=6)


def rook(c):
    """An orc brute inside a log fort."""
    c.take('OrcBrute', 'Head', {'03': GREEN, '13': '#2E2622', '12': TEAM, '02': BONE})
    c.take('OrcBrute', 'ArmLeft ArmRight LegLeft LegRight', {'03': GREEN, '33': STEEL_D, '73': HIDE_D, '62': HIDE, '63': HIDE_D, '12': TEAM})
    w = c.spine_weights()
    n = 16
    for i in range(n):  # pointed logs
        a = i * tau / n; R = .98; top = 3.18 + .16 * (i % 2)
        x, y = R * cos(a), R * .92 * sin(a)
        c.lathe((x, y, 0), [(1.10, .19), (top - .02, .20), (top + .30, .02)], ['#A9683F', '#8E5535', '#B87A4C'][i % 3], w, seg=8, sharp=30)
    for z in (1.55, 2.72):
        c.torus((0, 0, z), 1.17, .075, '#E2C08A', w, squash=.92, seg=24, sides=6)
    with c.placed('spine', (0, -1.12, 1.98)):  # a skull over the door
        c.ball((0, 0, .06), (.30, .17, .27), BONE, 'spine'); c.box((0, -.03, -.20), (.28, .18, .17), BONE, 'spine', bevel=.03)
        for s in (-1, 1):
            c.ball((s * .115, -.13, .04), (.075, .06, .085), '#2A211D', 'spine', seg=8, rings=6, grad=(1, 1))
            c.box((s * .06, -.13, -.25), (.03, .02, .1), '#2A211D', 'spine', bevel=0, grad=(1, 1))
            horn(c, [(.24, 0, .16), (.44, -.03, .22), (.52, -.05, .44)], .07, BONE, 'spine')
    flag(c, (-.60, .66, 3.0), 1.4, size=(.80, .52))
    c.torus((0, .02, 3.28), .52, .15, FUR, 'chest', seg=16)


def boar_head(c, at=(0, -.76, 1.02)):
    with c.placed('hips', at):
        coat, dark = '#8A5A44', '#4F342A'
        c.tube([(0, .10, -.10), (0, .02, .18), (0, -.05, .36)], [.19, .20, .20], coat, 'hips', sides=10)
        c.ball((0, -.12, .42), (.25, .27, .22), coat, 'hips')
        c.cyl((0, -.33, .36), .13, .12, .15, '#E39A8B', 'hips', rot=(100, 0, 0), seg=12, bevel=.02)
        for s in (-1, 1):
            c.ball((s * .05, -.485, .345), .028, dark, 'hips', seg=6, rings=4)
            c.ball((s * .15, -.30, .53), .05, '#FFFFFF', 'hips', seg=8, rings=6, grad=(1, 1)); c.ball((s * .165, -.34, .53), .03, '#15191D', 'hips', seg=7, rings=5, grad=(1, 1))
            c.tube([(s * .12, -.36, .28), (s * .22, -.44, .30), (s * .22, -.46, .46)], [.045, .04, .005], BONE, 'hips', sides=6)
            c.cyl((s * .17, -.06, .58), .085, .01, .19, coat, 'hips', rot=(-15, s * 35, 0), seg=6)
        for i in range(6):
            t = i / 5
            c.cyl((0, -.10 + .24 * sin(t * 2), .62 - t * .50), .07, .005, .20, dark, 'hips', rot=(-30 - 70 * t, 0, 0), seg=5)
        c.torus((0, .03, .08), .21, .035, TEAM, 'hips', rot=(-8, 0, 0), seg=14, sides=5)


def knight(c):
    """An orc raider on a stick boar."""
    c.take('OrcRaider', 'Head', {'03': GREEN, '13': '#2E2622', '12': TEAM, '43': GOLD})
    c.take('OrcRaider', 'Body ArmLeft ArmRight LegLeft LegRight', {'03': GREEN, '73': HIDE, '02': TEAM, '72': HIDE_D, '33': STEEL, '32': STEEL_D, '31': HIDE})
    for s in (-1, 1):
        c.ball((s * .27, .0, 1.20), (.20, .20, .15), STEEL_D, 'chest', seg=10, rings=7)
        c.cyl((s * .33, 0, 1.30), .05, .004, .17, BONE, 'chest', rot=(0, s * 30, 0), seg=6)
    stick_mount(c, stick=HIDE_D)
    boar_head(c)


def bishop(c):
    """The shaman, behind a mask that is far too big."""
    c.take('OrcRaider', 'Head', {'03': GREEN, '12': TEAM, '43': GOLD}, drop='13')
    robe(c, HIDE, FUR, stripe=TEAM)
    for s in 'lr':
        sleeve(c, s, HIDE_D, .12, .17); mitten(c, s, GREEN); shoe(c, s, GREEN_D)
    for i in range(9):  # tooth necklace
        a = -pi / 2 + (i - 4) * .33
        c.cyl((.27 * cos(a), .29 * sin(a) - .02, 1.08 - .05 * cos((i - 4) * .4)), .035, .004, .12, BONE, 'chest', rot=(180, 0, 0), seg=5)
    mitre(c, z=2.05, r=.40, colour=BONE, trim=HIDE_D, ball=TEAM, slit=TEAM_DARK)
    for s in (-1, 1):  # feathers
        for i, col in enumerate((TEAM, '#FFFFFF', TEAM_DARK)):
            with c.placed('head', (s * (.36 + i * .05), .05 + i * .05, 2.12), (0, s * (28 + i * 20), 0)):
                c.ball((0, 0, .26), (.065, .02, .26), col, 'head', seg=8, rings=7)
    with c.held('r'):
        c.tube([(0, 0, -.95), (.02, 0, -.3), (-.02, 0, .4), (0, 0, .95)], .04, HIDE_D, 'x', sides=7)
        c.ball((0, 0, 1.12), (.17, .18, .16), BONE, 'x'); c.box((0, -.06, .96), (.15, .15, .10), BONE, 'x', bevel=.02)
        for s in (-1, 1):
            c.ball((s * .07, -.15, 1.13), .045, GLOW + '#8CFF5A', 'x', seg=7, rings=5)
            horn(c, [(.14, 0, 1.18), (.26, 0, 1.24), (.30, 0, 1.40)], .045, BONE, 'x')


def queen(c):
    """The orc queen; nobody has ever told her she cannot have a third helping."""
    c.take('Mage', 'Head', {'03': GREEN, '13': '#3A2230'})
    tusks(c, y=-.49, z=1.34, dx=.12, h=.12, r=.036)
    c.ball((0, -.505, 1.345), (.10, .03, .035), '#C23A56', 'head', seg=10, rings=6, grad=(1, 1))
    gown(c, trim=FUR, folds=7, wavy=.05, belt=BONE)
    for s in 'lr':
        k = -1 if s == 'r' else 1
        sleeve(c, s, GREEN, .11, .09, .18, .80); mitten(c, s, GREEN, .12)
        c.torus((k * .66, 0, 1.10), .10, .03, GOLD, f'lowerarm.{s}', rot=(0, 90, 0), seg=12)
    c.torus((0, .01, 1.17), .29, .10, FUR, 'chest', seg=16)
    coronet(c, z=2.08, r=.36, colour=BONE, ball=TEAM, h=.26, points=7)
    for s in (-1, 1):
        c.torus((s * .54, -.05, 1.40), .08, .022, GOLD, 'head', rot=(90, 0, 60 * s), seg=12, sides=5)
    with c.held('r'):  # a roast leg
        c.cyl((0, 0, -.12), .045, .04, .36, BONE, 'x', seg=8)
        c.ball((0, 0, -.13), .07, BONE, 'x', seg=8, rings=6)
        c.lathe((0, 0, 0), [(.18, .07), (.28, .17), (.45, .22), (.62, .18), (.70, .06)], '#B5602E', 'x', seg=12, sharp=180)
        c.ball((.12, -.12, .58), .10, '#F2C9A0', 'x', seg=8, rings=6)


def king(c):
    """The orc king: mostly belly."""
    fat = lambda co: (co.x * (1 + .5 * hump(co.z, .72, .4)), co.y * (1 + (1.0 if co.y < 0 else .3) * hump(co.z, .72, .4)), co.z)
    c.take('OrcRaider', 'Head', {'03': '#6FA844', '13': '#2E2622', '12': TEAM, '43': GOLD}, drop='13')
    tusks(c, y=-.52, z=1.36, dx=.20, h=.26, r=.065)
    c.take('OrcRaider', 'Body', {'03': '#6FA844', '73': HIDE, '02': TEAM, '72': HIDE_D, '32': GOLD, '33': GOLD}, warp=fat)
    c.ball((0, -.66, .70), .035, GREEN_D, 'spine', seg=7, rings=5)
    c.take('OrcRaider', 'ArmLeft ArmRight LegLeft LegRight', {'03': '#6FA844', '73': HIDE_D, '02': TEAM, '33': GOLD, '32': GOLD, '31': HIDE_D, '72': HIDE_D})
    c.torus((0, .03, 1.20), .37, .14, FUR, 'chest', seg=16, squash=.9)
    c.cape(TEAM_DARK, width=.44, back=.36, flare=.30)
    crown(c, z=2.05, r=.42, h=.30, cross=True, gem=BONE)
    horn(c, [(.40, .05, 2.10), (.70, .02, 2.16), (.84, -.04, 2.46)], .11, BONE)
    with c.held('r'):  # a stone hammer
        c.cyl((0, 0, -.30), .045, .042, 1.15, HIDE_D, 'x', seg=8)
        c.box((0, 0, .86), (.34, .56, .34), STONE, 'x', bevel=.06)
        c.box((0, 0, .86), (.37, .12, .37), GOLD, 'x', bevel=.02)


def hump(z, mid, half):
    return max(0, 1 - ((z - mid) / half) ** 2)
