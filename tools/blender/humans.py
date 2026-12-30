"""Village 1: the farm kingdom. Pots, pans and stick horses."""
from parts import *

SKIN, HAIR = '#F2BE98', '#8A5230'


def pawn(c):
    """A farm hand with a cooking pot for a helmet and a frying pan."""
    c.take('Rogue', 'Head', {'03': '#F6C7A2', '13': '#D98A3C'})
    c.take('Rogue', 'Body', {'12': TEAM, '02': '#F1E3C8', '53': WOOD, '72': WOOD_D, '63': WOOD_D, '33': GOLD})
    c.take('Rogue', 'ArmLeft ArmRight', {'02': '#F1E3C8', '12': TEAM, '71': WOOD, '53': WOOD, '03': '#F6C7A2'})
    c.take('Rogue', 'LegLeft LegRight', {'31': WOOD, '72': '#5B6E8C'})
    with c.placed('head', (0, .03, 1.93), (-9, 7, 0)):
        c.lathe((0, 0, 0), [(-.02, .60), (.02, .63), (.05, .60), (.10, .56), (.44, .54), (.53, .47), (.53, .1)], STEEL_D, 'head', seg=20)
        for s in (-1, 1):
            c.torus((s * .62, 0, .30), .10, .032, '#2F3A42', 'head', rot=(90, 0, 0), seg=10, sides=6)
        c.box((.2, -.50, .30), (.16, .05, .12), STEEL, 'head', rot=(0, 8, 20), bevel=.01)  # a patch
    for x in (-.17, .17, -.24, .23):
        c.ball((x, -.505 + abs(x) * .12, 1.47 + (abs(x) > .2) * .05), .018, '#D8895E', 'head', seg=6, rings=4)
    with c.held('r'):
        c.cyl((0, 0, -.14), .035, .03, .50, '#3A444B', 'x', seg=8)
        c.lathe((0, 0, .60), [(-.05, .20), (-.055, .23), (.035, .275), (.035, .25), (-.02, .205)], '#3F4A52', 'x', seg=18, rot=(90, 0, 0))


def rook(c):
    """A strong man wearing a castle."""
    c.take('Barbarian_Large', 'Head', {'03': SKIN, '13': HAIR})
    c.take('Barbarian_Large', 'ArmLeft ArmRight', {'03': SKIN, '71': '#F1E3C8', '62': WOOD, '22': STEEL, '63': WOOD_D, '53': WOOD, '32': STEEL_D})
    c.take('Barbarian_Large', 'LegLeft LegRight', {'31': WOOD_D, '72': '#5B6E8C', '03': '#5B6E8C', '62': WOOD, '22': WOOD_D})
    tower(c, z=2.12, r=1.02, h=2.0)
    with c.placed('head', (0, -.30, 3.80), (4, 0, 0)):  # a little tower for a hat
        c.lathe((0, 0, 0), [(-.10, .47), (-.06, .50), (.02, .50), (.05, .40), (.30, .39), (.34, .48), (.50, .48), (.50, .36), (.42, .34)], STONE, 'head', seg=14)
        for i in range(6):
            a = i * tau / 6
            c.box((.42 * cos(a), .42 * sin(a), .56), (.13, .22, .16), STONE, 'head', rot=(0, 0, math.degrees(a)), bevel=.02)
    flag(c, (.62, .62, 3.1), 1.35, size=(.78, .5))
    for s in (-1, 1):
        c.ball((s * 1.05, 0, 2.86), (.42, .44, .36), STONE_D, 'chest', seg=10, rings=7)


def knight(c):
    """A knight in shining armour on a stick horse."""
    c.take('Knight', 'Head', {'03': SKIN, '13': '#C9822F'})
    c.take('Knight', 'Helmet', {'33': '#B4C1CA', '73': GOLD})
    c.take('Knight', 'Body', {'33': '#B4C1CA', '73': '#D5DEE4', '72': TEAM_DARK, '63': WOOD, '02': TEAM, '12': '#FFFFFF', '22': GOLD})
    c.take('Knight', 'ArmLeft ArmRight LegLeft LegRight', {'33': '#B4C1CA', '73': '#D5DEE4', '43': STEEL_D, '72': TEAM_DARK, '63': WOOD})
    for i in range(6):  # plume
        t = i / 5
        c.ball((0, .0 + t * .50, 2.40 + .17 * sin(t * 2.8 + .3)), (.09, .15, .13), TEAM, 'head', seg=9, rings=6)
    stick_mount(c)
    horse_head(c)


def bishop(c):
    """An old wise man; the book is his weapon."""
    c.take('Lorekeeper', 'Head', {'03': SKIN, '13': '#F4F1EA'})
    robe(c, '#F7F1E3', GOLD, stripe=TEAM)
    for s in 'lr':
        sleeve(c, s, TEAM); mitten(c, s, SKIN); shoe(c, s, WOOD_D)
    mitre(c, z=2.02, r=.39)
    with c.held('r'):  # a shepherd's crook
        c.cyl((0, 0, -.95), .038, .034, 2.0, WOOD, 'x', seg=8)
        c.tube([(0, 0, 1.0)] + [(0, -.21 + .21 * cos(a), 1.12 + .25 * sin(a)) for a in np.linspace(0, 4.1, 9)], [.036] * 9 + [.05], GOLD, 'x', sides=8)
    with c.held('l', rot=(0, 0, 0)):  # a heavy book
        c.box((0, -.04, .10), (.14, .34, .44), '#8E2F3C', 'x', bevel=.02)
        c.box((0, -.07, .10), (.10, .32, .40), '#FFF6DF', 'x', bevel=.005)
        c.prism(star(.10), .02, GOLD, 'x', matrix=place((.075, -.04, .10), (0, 0, 90)))


def queen(c):
    c.take('Mage', 'Head', {'03': '#F7CBA8', '13': '#B5442C'})
    gown(c, trim='#FFF3D6')
    for s in 'lr':
        sleeve(c, s, TEAM_LIGHT, .14, .13, .18, .50); sleeve(c, s, '#F7CBA8', .07, .07, .45, .80); mitten(c, s, '#F7CBA8', .11)
    c.torus((0, 0, 1.16), .235, .055, '#FFF3D6', 'chest', seg=16)
    c.ball((0, -.27, 1.10), .055, GOLD_L, 'chest', seg=8, rings=6)
    coronet(c, z=2.08, r=.36)
    for s in (-1, 1):
        c.ball((s * .53, -.08, 1.50), .05, GOLD_L, 'head', seg=8, rings=6)
        c.ball((s * .27, -.475, 1.46), (.07, .02, .045), '#F29C8C', 'head', seg=8, rings=6, grad=(1, 1))
    with c.held('r'):  # star wand
        c.cyl((0, 0, -.18), .026, .022, .80, '#FFFFFF', 'x', seg=8)
        c.prism(star(.21), .07, GOLD_L, 'x', matrix=place((0, 0, .74)))


def king(c):
    """A round, cheerful king."""
    fat = lambda co: (co.x * (1 + .42 * bump(co.z, .72, .36)), co.y * (1 + (.75 if co.y < 0 else .3) * bump(co.z, .72, .36)), co.z)
    c.take('Barbarian', 'Head', {'03': '#F4BE9A', '13': '#E9E2D4'})
    c.take('Knight', 'Body', {'33': TEAM, '73': '#FFFFFF', '72': WOOD_D, '63': WOOD, '02': GOLD, '12': GOLD, '22': GOLD}, warp=fat)
    for s in 'lr':
        sleeve(c, s, TEAM, .15, .16, .18, .76); mitten(c, s, '#F4BE9A')
        c.torus(((-1 if s == 'r' else 1) * .76, 0, 1.09), .15, .045, '#FFFFFF', f'lowerarm.{s}', rot=(0, 90, 0), seg=12)
    c.take('Mage', 'LegLeft LegRight', {'31': WOOD_D, '72': '#FFFFFF'})
    c.torus((0, .01, 1.20), .34, .10, '#FFFFFF', 'chest', seg=16, squash=.9)
    c.cape(TEAM_DARK, width=.40, back=.34, flare=.26)
    crown(c, z=2.04, r=.40, h=.36)
    with c.held('r'):
        c.cyl((0, 0, -.40), .038, .034, 1.05, GOLD, 'x', seg=8)
        c.ball((0, 0, .72), .13, TEAM_LIGHT, 'x'); c.torus((0, 0, .72), .14, .028, GOLD_L, 'x', seg=12)
        c.ball((0, 0, .89), .05, GOLD_L, 'x', seg=8, rings=6)


def bump(z, mid, half):
    return max(0, 1 - ((z - mid) / half) ** 2)
