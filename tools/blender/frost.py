"""Village 4: the ice village. Fish are weapons, snowballs are artillery."""
from parts import *

ICE, ICE_D, ICE_L = '#8FD3EE', '#5FA9D2', '#D6F3FC'
SNOW, SNOW_D = '#F4F9FC', '#C9DDE8'
INK, ORANGE = '#2F3B4E', '#F6A02D'
SHINE = GLOW + '#BDF4FF'


def penguin(c, coat=INK, face=SNOW, fat=1.0):
    """A penguin on KayKit's rig: round body, flippers, big feet."""
    torso(c, [(.16, .20), (.22, .34 * fat), (.45, .43 * fat), (.75, .42 * fat), (1.02, .33), (1.18, .22)], coat, belly=face, seg=20)
    c.ball((0, 0, 1.68), (.53, .50, .50), coat, 'head', seg=20, rings=12)
    for s in (-1, 1):  # the white mask
        c.ball((s * .20, -.20, 1.66), (.27, .335, .33), face, 'head', seg=14, rings=10)
        k = s
        c.ball((k * .50, .0, 1.09), (.36, .055, .135), coat, c.arm_weights('l' if s > 0 else 'r'), rot=(0, 0, 0), seg=14, rings=8)
        c.ball((k * .17, -.13, .05), (.14, .22, .06), ORANGE, 'foot.l' if s > 0 else 'foot.r', seg=10, rings=6)
        for t in (-.07, 0, .07):
            c.ball((k * .17 + t, -.32, .045), (.045, .07, .045), ORANGE, 'toes.l' if s > 0 else 'toes.r', seg=7, rings=5)
        c.cyl((k * .17, .01, .06), .06, .08, .20, ORANGE, 'lowerleg.l' if s > 0 else 'lowerleg.r', seg=8)
    eyes(c, -.515, 1.76, dx=.19, r=(.055, .03, .085))
    c.cyl((0, -.48, 1.60), .125, .01, .26, ORANGE, 'head', rot=(98, 0, 0), seg=10, sharp=80)


def fish(c, b='x', colour='#6FA7C9', s=1.0):
    c.ball((0, 0, .34 * s), (.085 * s, .15 * s, .34 * s), colour, b, seg=10, rings=8, colours=lambda p: '#E9F3F7' if p.y > .02 else colour)
    c.prism([(0, .08), (.16, -.12), (0, -.05), (-.16, -.12)], .04, colour, b, matrix=place((0, 0, -.02), (0, 0, 90)) @ Matrix.Diagonal((s, s, s, 1)))
    for k in (-1, 1):
        c.ball((k * .07 * s, -.06 * s, .52 * s), .035 * s, '#FFFFFF', b, seg=7, rings=5, grad=(1, 1)); c.ball((k * .095 * s, -.065 * s, .52 * s), .018 * s, '#15191D', b, seg=6, rings=4, grad=(1, 1))


def pawn(c):
    """A penguin with a scarf and a very fresh fish."""
    penguin(c)
    c.torus((0, 0, 1.22), .33, .10, TEAM, 'chest', seg=18, squash=.95)
    c.box((.16, -.36, 1.02), (.17, .07, .36), TEAM, 'chest', rot=(-10, 6, 0), bevel=.02)
    c.lathe((0, .02, 2.02), [(-.02, .40), (.02, .44), (.10, .43), (.12, .38), (.26, .30), (.36, .10)], TEAM, 'head', seg=16, rot=(-6, 0, 0), sharp=70)
    c.torus((0, .02, 2.05), .41, .07, SNOW, 'head', seg=18)
    c.ball((0, .04, 2.42), .11, SNOW, 'head', seg=10, rings=7)
    with c.held('r'):
        fish(c)


def rook(c):
    """A yeti that moved into its igloo."""
    fur, skin = '#EDF4F8', '#7FB6D6'
    c.take('OrcBrute', 'ArmLeft ArmRight LegLeft LegRight', {'03': fur, '33': fur, '73': skin, '62': fur, '63': skin, '12': fur, '02': ICE_L})
    for s in 'lr':
        k = -1 if s == 'r' else 1
        for i, (x, r) in enumerate(((1.15, .47), (1.62, .40), (2.02, .36))):
            c.lathe((k * x, 0, 2.70), [(-r * 1.0, r * .35), (-r * .5, r * 1.05), (0, r), (r * .6, r * .7), (r * .9, .05)], fur, c.arm_weights(s), seg=9, rot=(0, k * 90, 0),
                    wave=lambda a, z, q: q * (1 + .16 * (int(a * 9 / tau + .01) % 2)), sharp=20)
    w = c.spine_weights()   # igloo blocks
    rows = [(1.15, 1.10, .42, 11), (1.58, 1.14, .42, 11), (2.01, 1.12, .42, 11), (2.44, 1.06, .42, 10)]
    c.lathe((0, 0, 0), [(1.12, 1.02), (2.2, 1.05), (2.9, .96), (3.02, .5)], ICE_D, w, seg=18, squash=.92)
    for j, (z, R, h, n) in enumerate(rows):
        for i in range(n):
            a = -pi / 2 + (i + (j % 2) * .5) * tau / n
            if j < 2 and abs(((a + pi / 2 + pi) % tau) - pi) < .40: continue
            c.box((R * cos(a) * .98, R * .92 * sin(a), z + h / 2), (.20, tau * R / n - .05, h - .05), ICE_L if (i + j) % 3 else ICE, w, rot=(0, 0, math.degrees(a)), bevel=.035)
    for i in range(8):
        a = -pi / 2 + (i + .5) * tau / 8
        c.box((1.05 * cos(a), .97 * sin(a), 3.06), (.26, .42, .34), SNOW, w, rot=(0, 0, math.degrees(a)), bevel=.05)
    with c.placed('spine', (0, -1.0, 1.18)):  # the way in
        c.torus((0, 0, .30), .36, .10, SNOW, 'spine', rot=(90, 0, 0), seg=16); c.ball((0, .02, .30), (.34, .10, .34), INK, 'spine', grad=(1, 1))
    c.ball((0, -.22, 3.52), (.50, .44, .50), fur, 'head', seg=16, rings=10)   # head
    c.ball((0, -.50, 3.46), (.36, .20, .32), skin, 'head', seg=14, rings=9)
    eyes(c, -.695, 3.56, dx=.145, r=(.048, .03, .07), brow=fur, angle=14)
    c.ball((0, -.70, 3.33), (.17, .04, .065), INK, 'head', seg=10, rings=6, grad=(1, 1))
    for x in (-.10, .10):
        c.box((x, -.745, 3.30), (.05, .03, .07), '#FFFFFF', 'head', bevel=.008)
    horn(c, [(.38, -.20, 3.82), (.62, -.20, 3.94), (.68, -.24, 4.22)], .12, ICE_D)
    for i in range(7):
        a = i * tau / 7
        c.cyl((.22 * cos(a), -.18 + .2 * sin(a), 3.92), .12, .005, .26, fur, 'head', rot=(-30 * sin(a), 30 * cos(a), 0), seg=5)
    flag(c, (.60, .62, 3.0), 1.35, size=(.78, .5))


def reindeer_head(c, at=(0, -.76, 1.02)):
    horse_head(c, coat='#A9744E', dark='#6B4530', mane='#F1E6D6', muzzle='#E9D3B8', at=at, ears=True)
    with c.placed('hips', at):
        c.ball((0, -.545, .42), .075, GLOW + '#FF4B4B', 'hips', seg=10, rings=7)
        for s in (-1, 1):
            c.tube([(s * .08, .0, .62), (s * .20, .04, .82), (s * .22, .0, 1.02)], [.035, .032, .012], '#E9D3B8', 'hips', sides=6)
            c.tube([(s * .18, .03, .78), (s * .34, -.02, .88)], [.028, .010], '#E9D3B8', 'hips', sides=6)


def knight(c):
    """An explorer in a warm coat, on a stick reindeer."""
    c.take('Rogue', 'Head', {'03': '#E9A77C', '13': '#2E2A33'}, keep=lambda p: p.y < .1)
    c.lathe((0, .06, 1.70), [(-.50, .30), (-.44, .50), (-.10, .62), (.20, .60), (.44, .44), (.56, .10)], TEAM, 'head', seg=18, rot=(0, 0, 0), sharp=80, squash=.92, wave=lambda a, z, r: r * (1 - .52 * max(0, -sin(a)) ** 2))
    c.torus((0, -.32, 1.68), .50, .125, '#FBF1E2', 'head', rot=(84, 0, 0), seg=20, sides=8)
    c.take('Rogue', 'Head', {'03': '#E9A77C', '13': '#2E2A33'}, keep=lambda p: p.y < -.18, warp=lambda v: Vector((v.x * .92, v.y - .06, v.z)))
    torso(c, [(.34, .34), (.38, .42), (.70, .37), (1.02, .32), (1.18, .22)], TEAM, seg=18)
    c.torus((0, 0, .38), .41, .085, '#FBF1E2', 'hips', seg=18, squash=.9)
    c.box((0, -.37, .72), (.07, .06, .60), '#FBF1E2', c.spine_weights(), bevel=.02)
    for s in 'lr':
        k = -1 if s == 'r' else 1
        sleeve(c, s, TEAM, .15, .14, .18, .74); c.torus((k * .74, 0, 1.10), .13, .055, '#FBF1E2', f'lowerarm.{s}', rot=(0, 90, 0), seg=12); mitten(c, s, '#8A5230', .13)
    c.take('Mage', 'LegLeft LegRight', {'31': '#8A5230', '72': '#FBF1E2'})
    stick_mount(c, stick='#C98B5A')
    reindeer_head(c)


def bishop(c):
    """A snowman; the carrot is not for eating."""
    w = c.spine_weights()
    c.ball((0, 0, .40), (.47, .45, .41), SNOW, 'hips', seg=20, rings=12, grad=(.80, 1.04))
    c.ball((0, 0, .95), (.35, .34, .32), SNOW, 'chest', seg=18, rings=11, grad=(.86, 1.04))
    c.ball((0, 0, 1.62), (.47, .46, .45), SNOW, 'head', seg=20, rings=12, grad=(.86, 1.04))
    eyes(c, -.445, 1.74, dx=.17, r=(.06, .035, .075), colour='#22262C')
    c.cyl((0, -.42, 1.62), .075, .008, .42, '#F2852B', 'head', rot=(94, 0, 0), seg=9, sharp=80)
    for i in range(5):
        x = -.18 + i * .09
        c.ball((x, -.44 + abs(x) * .18, 1.46 - .05 * (1 - (x / .18) ** 2)), .026, '#22262C', 'head', seg=7, rings=5)
    for z, y in ((.86, -.33), (1.04, -.325), (.52, -.44)):
        c.ball((0, y, z), .04, '#22262C', 'chest' if z > .7 else 'hips', seg=8, rings=5)
    for s in 'lr':
        k = -1 if s == 'r' else 1; W = c.arm_weights(s)
        c.tube([(k * .26, 0, 1.06), (k * .50, .01, 1.12), (k * .74, 0, 1.09), (k * .92, 0, 1.10)], [.05, .042, .04, .03], WOOD_D, W, sides=6)
        for dy, dz in ((-.12, .03), (.0, .10), (.10, -.02)):
            c.tube([(k * .88, 0, 1.10), (k * 1.02, dy, 1.10 + dz)], [.026, .008], WOOD_D, f'hand.{s}', sides=5)
        c.ball((k * .17, -.10, .06), (.15, .19, .085), SNOW_D, f'foot.{s}', seg=10, rings=6)
    c.torus((0, 0, 1.22), .32, .085, TEAM, 'chest', seg=18); c.box((-.17, -.34, 1.02), (.16, .07, .36), TEAM_DARK, 'chest', rot=(-10, -6, 0), bevel=.02)
    mitre(c, z=1.93, r=.36, colour=TEAM, trim=SNOW, ball=SNOW)
    with c.held('r'):  # a candy cane
        k = 17; pts = [(0, 0, -.90 + i * .15) for i in range(13)] + [(0, -.19 + .19 * cos(a), .92 + .22 * sin(a)) for a in np.linspace(.4, 3.5, 7)]
        for i in range(len(pts) - 1):
            c.tube(pts[i:i + 2], .045, '#E8433F' if i % 2 else '#FFFFFF', 'x', sides=8)


def queen(c):
    """The ice queen: elegant, and a little frosty."""
    c.take('Mage', 'Head', {'03': '#CFEAF6', '13': '#F2F8FC'})
    c.ball((0, -.50, 1.375), (.075, .03, .03), '#5C7FD0', 'head', seg=10, rings=6, grad=(1, 1))
    for s in (-1, 1):
        c.ball((s * .27, -.475, 1.46), (.07, .02, .04), '#9FC2F0', 'head', seg=8, rings=6, grad=(1, 1))
    gown(c, colour=TEAM, trim=ICE_L, folds=6, wavy=.08, belt=ICE_L)
    w = c.spine_weights()
    rng = np.random.default_rng(4)
    for i in range(16):  # ice crystals growing up the hem
        a = i * tau / 16
        c.cyl((.50 * cos(a), .46 * sin(a), .04), .055, .004, .22 + .16 * (i % 2), ICE if i % 2 else ICE_L, 'hips', rot=(-9 * sin(a), 9 * cos(a), 0), seg=5)
    for s in 'lr':
        sleeve(c, s, ICE_L, .12, .19, .18, .66); mitten(c, s, '#CFEAF6', .11)
    for i in range(7):  # a collar of icicles
        a = pi / 2 + (i - 3) * .42
        c.cyl((.24 * cos(a), .22 * sin(a), 1.14), .06, .004, .44 - .05 * abs(i - 3), ICE_L, 'chest', rot=(-34 * sin(a), 34 * cos(a), 0), seg=5)
    with c.placed('head', (0, 0, 2.06)):
        c.torus((0, 0, .02), .36, .035, ICE_D, 'head', seg=22, sides=6)
        for i in range(11):
            a = -pi / 2 + i * tau / 11; h = .42 if i == 0 else (.30 if i % 2 else .20)
            c.cyl((.36 * cos(a), .36 * sin(a), .02), .06, .004, h, SHINE if i % 2 == 0 else ICE, 'head', rot=(-16 * sin(a), 16 * cos(a), 0), seg=5)
        c.ball((0, -.385, .05), .06, TEAM, 'head', seg=8, rings=6)
    with c.held('r'):  # snowflake wand
        c.cyl((0, 0, -.20), .024, .02, .82, '#FFFFFF', 'x', seg=7)
        for i in range(3):
            c.box((0, 0, .76), (.05, .05, .50), SHINE, 'x', rot=(i * 60, 0, 0), bevel=.012)
        for i in range(6):
            a = i * pi / 3
            c.ball((0, .25 * cos(a), .76 + .25 * sin(a)), .045, ICE_L, 'x', seg=6, rings=4)


def king(c):
    """The walrus king."""
    coat, pale = '#8C7468', '#C9AE9C'
    torso(c, [(.14, .26), (.22, .48), (.50, .60), (.80, .55), (1.05, .40), (1.22, .28)], coat, belly=pale, seg=22, squash=.95)
    c.ball((0, 0, 1.68), (.54, .50, .50), coat, 'head', seg=20, rings=12)
    for s in (-1, 1):  # muzzle, whiskers, tusks
        c.ball((s * .17, -.44, 1.53), (.21, .19, .17), pale, 'head', seg=12, rings=9)
        for i in range(3):
            c.tube([(s * .30, -.54, 1.56 - i * .06), (s * .60, -.58, 1.60 - i * .10)], [.014, .004], '#FFFFFF', 'head', sides=4)
        c.tube([(s * .14, -.52, 1.42), (s * .16, -.58, 1.20), (s * .13, -.54, .98)], [.075, .062, .008], '#FFF6E2', 'head', sides=8)
    c.ball((0, -.62, 1.64), (.10, .07, .07), '#3A2C2A', 'head', seg=10, rings=7)
    eyes(c, -.475, 1.83, dx=.20, r=(.05, .03, .07), brow='#6A5349', angle=-10)
    for s in 'lr':
        k = -1 if s == 'r' else 1
        c.ball((k * .54, 0, 1.09), (.40, .075, .16), coat, c.arm_weights(s), seg=14, rings=8)
        c.ball((k * .19, -.14, .07), (.17, .26, .08), '#75604F', f'foot.{s}', seg=10, rings=6)
        c.cyl((k * .18, .0, .06), .11, .13, .22, coat, f'lowerleg.{s}', seg=9)
    c.torus((0, .01, 1.22), .38, .13, SNOW, 'chest', seg=18, squash=.95)
    c.cape(TEAM, width=.46, back=.46, flare=.30)
    crown(c, z=2.04, r=.38, h=.36, gem=TEAM)
    with c.held('r'):  # a trident, for the fish
        c.cyl((0, 0, -.80), .036, .034, 1.65, GOLD, 'x', seg=8)
        c.box((0, 0, .86), (.06, .46, .07), GOLD, 'x', bevel=.015)
        for y in (-.20, 0, .20):
            c.cyl((0, y, .86), .035, .03, .26 + .08 * (y == 0), GOLD, 'x', seg=6); c.cyl((0, y, 1.10 + .08 * (y == 0)), .07, .004, .16, GOLD_L, 'x', seg=6)
        with_fish = place((0, -.02, .62), (90, 0, 0))
