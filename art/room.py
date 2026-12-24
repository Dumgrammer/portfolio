"""
Karl's room at the head of the pier, open to the front like a doll's house.

  blender -b -P art/room.py -- --out public/pier

Writes room.glb. `Front` is what closes the house, shown only from outside;
materials named `glow-*` shine at night. `Chair`, `Stool`, and `Cup` are moved by
the page. Where things stand has to agree with
pier/src/world/layout.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *

random.seed(8)
WALL, LOW, WOOD, DARK, DEEP = "#ece5d3", "#cbcab8", "#c09a70", "#8d6f55", "#5d4b40"
TEAL, TEAL_DARK, CREAM, PAPER, BRASS = "#5cabaa", "#3b8186", "#f2efe3", "#f7f3e6", "#e8b54a"
RED, BLUE, GREEN, YELLOW, PLUM = "#c9604c", "#5595bd", "#5c9c74", "#e3b04b", "#83688a"
STEEL, INKY, POT = "#aab6b6", "#35424e", "#c97a55"
LEAVES = ["#4f9c6c", "#357a56", "#68ae78"]

X0, X1, Z0, Z1, H = -5, 5, -3.6, 3.2, 3.5  # ROOM
D0, D1, DH = -1.5, 0, 2.45  # DOOR
T = .2
deep, midz = Z1 - Z0, (Z0 + Z1) / 2

r = Model("Room", crease=35)
bulbs, shade, panes = Model("Bulbs", "glow-bulb"), Model("Shade", "glow-shade"), Model("Panes", "glow-pane")
front = Model("Front", crease=35)
# what Karl moves; each is modeled round its own middle, and pier/src/world/layout.ts says where it stands
chair, stool, cup = Model("Chair", crease=35), Model("Stool", crease=35), Model("Cup", crease=35)
jit = lambda a: random.uniform(-a, a)

# ---------------------------------------------------------------- floor and walls
for i in range(14):
    d = deep / 14
    x = X0 - random.uniform(0, 1.8)
    while x < X1:
        long = random.uniform(2.2, 3.4)
        a, b = max(x, X0), min(x + long, X1)
        if b - a > .05:
            r.add(box((b - a, .03, d), ((a + b) / 2, .005, Z0 + d * (i + .5))), random.choice(["#c8a67e", "#c8a67e", "#c19e75", "#cdad86"]))
        x += long

W0, W1, S0, S1 = 2.05, 4.25, 1.15, 2.95  # the window
for a, b, lo, hi in ((X0 - T, W0, 0, H), (W1, X1 + T, 0, H), (W0, W1, 0, S0), (W0, W1, S1, H)):
    r.add(box((b - a, hi - lo, T), ((a + b) / 2, (lo + hi) / 2, Z0 - T / 2)), WALL, 1)
r.add(box((T, H, deep), (X0 - T / 2, H / 2, midz)), WALL, 2)
for a, b, lo, hi in ((Z0, D0, 0, H), (D1, Z1, 0, H), (D0, D1, DH, H)):
    r.add(box((T, hi - lo, b - a), (X1 + T / 2, (lo + hi) / 2, (a + b) / 2)), WALL, 3)


def strip(y, tall, out, color, ink):
    r.add(box((X1 - X0, tall, out), (0, y, Z0 + out / 2)), color, ink)
    r.add(box((out, tall, deep), (X0 + out / 2, y, midz)), color, ink)
    r.add(box((out, tall, D0 - Z0), (X1 - out / 2, y, (Z0 + D0) / 2)), color, ink)
    r.add(box((out, tall, Z1 - D1), (X1 - out / 2, y, (Z1 + D1) / 2)), color, ink)


strip(.5, 1, .03, LOW, 4)
strip(1.02, .07, .06, WOOD, 5)
strip(.09, .18, .05, WOOD, 6)
r.add(box((X1 - X0 + .5, .16, .34), (0, H + .08, Z0 - .08)), DARK, 7)
for x in (X0 - .08, X1 + .08):
    r.add(box((.34, .16, deep + .3), (x, H + .08, midz)), DARK, 7)
# seams in the panelling, and plaster that has been mended
for x in np.arange(X0 + .9, X1, 1.1):
    r.add(box((.012, .74, .034), (x, .56, Z0 + .017)), "#aeae9e", 4)
for z in np.arange(Z0 + 1, Z1, 1.1):
    r.add(box((.034, .74, .012), (X0 + .017, .56, z)), "#aeae9e", 4)
patch = lambda pts, z=Z0 + .004: (V(*[(x, y, z) for x, y in pts]), [tuple(range(len(pts)))])
r.add(patch([(4.42, 1.5), (4.4, 1.86), (4.6, 1.84), (4.62, 2.06), (4.86, 2.04), (4.9, 1.5)]), "#e3dbc6", 1, away=(0, 1.5, -99))

# ---------------------------------------------------------------- window and door
mx, my = (W0 + W1) / 2, (S0 + S1) / 2
for x in (W0, W1):
    r.add(box((.12, S1 - S0 + .12, T + .12), (x, my, Z0 - T / 2)), WOOD)
for y in (S0, S1):
    r.add(box((W1 - W0 + .12, .12, T + .12), (mx, y, Z0 - T / 2)), WOOD)
r.add(box((.06, S1 - S0, .06), (mx, my, Z0 - T / 2)), WOOD, 8)
r.add(box((W1 - W0, .06, .06), (mx, my + .3, Z0 - T / 2)), WOOD, 8)
r.add(box((W1 - W0 - .1, .07, .25), (mx, S0 - .06, Z0 + .055)), WOOD)
r.add(tube([(W0 - .62, S1 + .24, Z0 + .3), (W1 + .5, S1 + .24, Z0 + .3)], .028, 10, 0), DARK)
for x in (W0 - .62, W1 + .5):
    r.add(ball(.05, (x, S1 + .24, Z0 + .3)), DARK)


def curtain(a, b, seed):
    n = 41
    rows = []
    for y in np.linspace(S1 + .24, .9, 15):
        t = (S1 + .24 - y) / (S1 + .24 - .9)
        # gathered in the middle, loose at the ends
        wide = 1 - .3 * math.sin(math.pi * min(1, t * 1.25)) + .1 * t
        row = []
        for i in range(n):
            u = i / (n - 1)
            fold = math.sin(u * math.pi * 9 + seed)
            row.append(((a + b) / 2 + (u - .5) * (b - a) * wide, y - (.012 * abs(fold) if t == 1 else 0), Z0 + .3 + fold * (.028 + .02 * t)))
        rows.append(row)
    r.add(grid(rows), CREAM, away=(0, 1.5, -99), sway=lambda p: .075 * max(0, (S1 + .1 - p[1]) / 2.1) ** 1.6)
    r.add(box((abs(b - a) * .74, .05, .15), ((a + b) / 2, 1.62, Z0 + .3)), RED, sway=.014)


curtain(W0 - .56, W0 + .16, .4)
curtain(W1 - .16, W1 + .44, 1.9)

for z in (D0, D1):
    r.add(block((T + .1, DH + .06, .12), (X1 + T / 2, 0, z)), DARK, 9)
r.add(box((T + .1, .14, D1 - D0 + .2), (X1 + T / 2, DH + .02, (D0 + D1) / 2)), DARK, 9)
dx = X1 + T + .72
r.add(block((1.38, DH - .06, .08), (dx, .02, D0 - .06)), TEAL)
for y in (.35, 1.45):
    r.add(block((1.02, .8, .03), (dx, y, D0)), TEAL_DARK)
r.add(ball(.055, (X1 + T + 1.28, 1.1, D0 + .04)), BRASS)

# ---------------------------------------------------------------- bookshelf, with a small container for each project
bx, bz, bw, bh = -3.25, Z0 + .26, 1.35, 2.25
r.add(block((bw, bh, .05), (bx, 0, Z0 + .05)), DEEP)
for x in (-1, 1):
    r.add(block((.08, bh, .46), (bx + x * bw / 2, 0, bz)), DARK, 10)
for y in (.06, .6, 1.14, 1.68, bh):
    r.add(box((bw + .08, .07, .48), (bx, y, bz)), DARK, 11 if y < bh else 12)
SPINES = [RED, BLUE, GREEN, YELLOW, CREAM, TEAL_DARK, PLUM, "#3f6f96"]
for row, y in enumerate((.1, .64, 1.72)):
    x = bx - bw / 2 + .1
    while x < bx + bw / 2 - .2:
        t, tall = random.uniform(.07, .13), random.uniform(.3, .41)
        if random.random() > .08:
            lean = -.14 if random.random() < .12 else 0
            c = random.choice(SPINES)
            part = 100 + random.randrange(140)
            r.add(block((t, tall, .28), (x + t / 2, y, bz + .04), (0, 0, lean)), c, part)
            r.add(block((t + .004, .03, .284), (x + t / 2, y + tall * .7, bz + .04), (0, 0, lean)), CREAM if c != CREAM else RED, part)
        x += t + .008
for i, (c, d) in enumerate(((BLUE, "#33658f"), (RED, "#8f3d2c"), (GREEN, "#376b4d"), (YELLOW, "#a67424"), (TEAL, "#2f6f6e"))):
    x, y, z = bx - .5 + i * .25, 1.175, bz + .07
    r.add(block((.215, .15, .17), (x, y, z)), c)
    for k in range(6):
        r.add(block((.014, .11, .176), (x - .075 + k * .03, y + .02, z)), d, 13)
    for sx in (-1, 1):
        r.add(block((.018, .154, .178), (x + sx * .1, y, z)), d, 14)
    for yy in (0, .138):
        r.add(block((.218, .016, .178), (x, y + yy, z)), d, 14)

# ivy on top
r.add(lathe([(0, 0), (.13, 0), (.18, .26), (.21, .26), (.21, .32), (.17, .32), (.16, .28), (0, .28)], (bx - .35, bh + .03, bz)), POT)


def bush(at, size, count, seed, spread=1.35):
    rnd = random.Random(seed)
    for i in range(count):
        a, lean = rnd.random() * TAU, .15 + rnd.random() * spread
        reach = size * rnd.random() * .45
        p = V(at[0] + math.sin(a) * math.sin(lean) * reach, at[1] + math.cos(lean) * reach, at[2] + math.cos(a) * math.sin(lean) * reach)
        r.add(leaf(p, (lean, a, 0), size * (.38 + rnd.random() * .3)), rnd.choice(LEAVES), sway=lambda q, y=at[1]: .05 * max(0, q[1] - y) + .02 * abs(q[0] - at[0]))


def vine(points, size, seed):
    rnd = random.Random(seed)
    top = points[0][1]
    sway = lambda q: .035 * max(0, top - q[1]) ** 1.3
    r.add(tube(points, .011, 5), LEAVES[1], sway=sway)
    p = spline(points, 60)
    n = int(np.linalg.norm(np.diff(p, axis=0), axis=1).sum() / (size * .45))
    for i in range(n + 1):
        q = p[min(59, int(i / n * 59))]
        r.add(leaf(q + V(0, 0, .02), (math.pi - .35 - rnd.random() * .4, (rnd.random() - .5) * 1.4, (1 if i % 2 else -1) * (.5 + rnd.random() * .5)), size * (.75 + rnd.random() * .5)), rnd.choice(LEAVES), sway=sway)


bush((bx - .35, bh + .32, bz), .42, 44, 5)
vine([(bx - .4, bh + .34, bz + .1), (bx - .62, bh + .2, bz + .3), (bx - .78, 1.7, bz + .32), (bx - .82, 1.0, bz + .3)], .17, 1)
vine([(bx - .3, bh + .34, bz + .15), (bx - .4, bh + .15, bz + .34), (bx - .44, 1.9, bz + .36), (bx - .4, 1.55, bz + .34)], .16, 2)
vine([(bx - .5, bh + .34, bz + .1), (bx - .8, bh + .24, bz + .22), (bx - 1.02, 1.8, bz + .24), (bx - 1.06, .6, bz + .22)], .17, 3)

# ---------------------------------------------------------------- an old chart on the wall, and herbs drying under it
cx, cy, cz, cw, ch = -1.7, 2.16, Z0 + .03, 1.24, .86
paper = lambda x, y, out=0: (cx + x * cw / 2, cy + y * ch / 2, cz + .02 * abs(x) ** 3 + .012 * y * y + out)
r.add(grid([[paper(x, y) for x in np.linspace(-1, 1, 17)] for y in np.linspace(1, -1, 7)]), "#ead9ac", 20, away=(0, 1.5, -99))
draw = lambda pts, color, out, ink=None: r.add((V(*[paper(x, y, out) for x, y in pts]), [tuple(range(len(pts)))]), color, ink, away=(0, 1.5, -99))
for s in (-1, 1):
    draw([(-.94, s * .9), (.94, s * .9), (.94, s * .915), (-.94, s * .915)], "#a5855a", .004, 20)
    draw([(s * .94, -.915), (s * .955, -.915), (s * .955, .915), (s * .94, .915)], "#a5855a", .004, 20)


def island(x, y, w, h, seed, n=22):
    rnd = random.Random(seed)
    k = [rnd.uniform(.72, 1.18) for _ in range(n)]
    return [(x + math.cos(i / n * TAU) * w * k[i], y + math.sin(i / n * TAU) * h * k[i]) for i in range(n)]


for x, y, w, h, seed, c in ((-.5, .38, .3, .3, 1, "#8fb59a"), (-.2, -.1, .13, .2, 2, "#8fb59a"), (.12, -.52, .24, .2, 3, "#c8b27a"), (.55, .3, .24, .38, 4, "#c8b27a"), (-.66, -.5, .1, .15, 5, "#8fb59a"), (.28, .05, .06, .09, 7, "#8fb59a"), (.02, .55, .07, .09, 6, "#c8b27a")):
    draw(island(x, y, w, h, seed), c, .005)
route = spline([(-.42, .2, 0), (-.36, -.3, 0), (-.05, -.35, 0), (.2, -.2, 0), (.42, -.1, 0), (.5, .22, 0)], 44)
for i in range(0, 42, 4):
    (ax, ay, _), (dx2, dy2, _) = route[i], route[i + 2] - route[i]
    n = math.hypot(dx2, dy2) + 1e-6
    ox, oy = -dy2 / n * .011, dx2 / n * .015
    draw([(ax - ox, ay - oy), (ax + dx2 - ox, ay + dy2 - oy), (ax + dx2 + ox, ay + dy2 + oy), (ax + ox, ay + oy)], "#b34b3a", .012, 20)
for s in (-1, 1):
    draw([(.44, .3 - s * .1), (.47, .3 - s * .1), (.58, .3 + s * .1), (.55, .3 + s * .1)], "#b34b3a", .012, 20)
rose = [(.74 + math.sin(i / 16 * TAU) * k * ch / cw, -.6 + math.cos(i / 16 * TAU) * k) for i, k in enumerate([.26, .06, .11, .06] * 4)]
draw(rose, INKY, .008)
for s in (-1, 1):
    r.add(tube([(cx - cw / 2 - .07, cy + s * ch / 2, cz + .03), (cx + cw / 2 + .07, cy + s * ch / 2, cz + .03)], .026, 10, 0), DARK)
    for x in (-1, 1):
        r.add(ball(.038, (cx + x * (cw / 2 + .08), cy + s * ch / 2, cz + .03)), BRASS)
r.add(tube([(cx - .5, cy + ch / 2, cz + .03), (cx, cy + ch / 2 + .2, cz), (cx + .5, cy + ch / 2, cz + .03)], .008, 5, 0), DEEP)

r.add(box((1.3, .07, .05), (cx, 1.545, Z0 + .03)), WOOD)
for i, (x, c, long) in enumerate(((-.45, "#8a9a5b", .3), (-.13, "#a98bb0", .34), (.17, "#b98f4e", .27), (.46, "#7f9f73", .32))):
    x += cx
    r.add(tube([(x, 1.55, Z0 + .05), (x, 1.55, Z0 + .1)], .012, 8, 0), DARK)
    sway = lambda q: .05 * max(0, 1.52 - q[1])
    r.add(tube([(x, 1.55, Z0 + .09), (x, 1.47, Z0 + .09)], .006, 5, 0), DEEP, sway=sway)
    r.add(cyl(.022, .03, .04, (x, 1.45, Z0 + .09), 10), RED, sway=sway)
    rnd = random.Random(i)
    for k in range(13):
        a, b = rnd.uniform(-.34, .34), rnd.uniform(-.3, .3)
        r.add(leaf((x + a * .03, 1.45, Z0 + .09 + b * .03), (math.pi + b, 0, a), long * rnd.uniform(.7, 1), .16), c if k % 4 else "#cbb98a", 30 + i, sway=sway)

# ---------------------------------------------------------------- the desk: books, a mug, a notebook, and a lamp (the computer is further down)
top = .84
a, b, c, d = -.85, 3.1, Z0 + .08, -2.42
m = (c + d) / 2
r.add(box((b - a, .09, d - c), ((a + b) / 2, top - .045, m)), WOOD)
r.add(box((b - a - .3, .16, .05), ((a + b) / 2, top - .17, d - .1)), DARK)
for z in (c + .08, d - .08):
    r.add(block((.12, top - .09, .12), (a + .1, 0, z)), DARK)
r.add(block((.95, top - .09, d - c - .1), (b - .52, 0, m)), DARK)
for y in (.13, .37, .61):
    r.add(box((.84, .2, .04), (b - .52, y, d - .05)), WOOD)
    r.add(box((.16, .035, .04), (b - .52, y, d - .015)), BRASS)


def book(x, y, z, size, turn, color):
    w, h, dp = size
    r.add(box((w - .02, h - .024, dp - .02), (x + .006, y + h / 2, z), (0, turn, 0)), PAPER)
    for s in (0, h - .012):
        r.add(block((w, .012, dp), (x, y + s, z), (0, turn, 0)), color, 40)
    c_, s_ = math.cos(turn), math.sin(turn)
    r.add(block((.014, h, dp), (x - w / 2 * c_, y, z + w / 2 * s_), (0, turn, 0)), color, 40)
    return y + h


y = top
for w, h, dp, turn, color in ((.46, .075, .33, .05, BLUE), (.42, .06, .3, -.1, RED), (.38, .07, .28, .16, GREEN)):
    y = book(2.84, y, -3.12, (w, h, dp), turn, color)
x = .22
for t, tall, color in ((.075, .33, YELLOW), (.06, .29, TEAL_DARK), (.09, .36, PLUM), (.065, .31, CREAM)):
    r.add(block((t, tall, .25), (x + t / 2, top, -3.2)), color)
    r.add(block((t + .004, .025, .254), (x + t / 2, top + tall * .72, -3.2)), CREAM if color != CREAM else RED, 41)
    x += t + .004
r.add(block((.1, .16, .2), (x + .06, top, -3.2)), DARK)

# the captain's log, lying open
nx, nz, nt = 1.12, -2.74, .1
R = lambda x, y, z: turned(V(x, y, z), (0, nt, 0)) + (nx, top, nz)
r.add(box((.74, .02, .5), (nx, top + .01, nz), (0, nt, 0)), "#7a4a35")
for s in (-1, 1):
    page = [[R(s * u * .35, .022 + .035 * math.sin(math.pi * min(1, u * 1.15 + .06)) ** .7, z) for u in np.linspace(0, 1, 9)] for z in (-.23, .23)]
    r.add(grid(page), PAPER, 42 + s, away=(nx, -99, nz))
    for i in range(6):
        z = -.15 + i * .06
        far = .85 if i != 5 else .5
        line = [[R(s * u * .35, .0245 + .035 * math.sin(math.pi * min(1, u * 1.15 + .06)) ** .7, z + dz) for u in np.linspace(.16, far, 6)] for dz in (-.004, .004)]
        r.add(grid(line), "#8fb3c9", 42 + s, away=(nx, -99, nz))
r.add(box((.02, .004, .6), (nx + .02, top + .058, nz + .05), (0, nt, 0)), RED)
pen = lambda t: (nx + .5 + .05 * t, top + .013, nz + .16 - .3 * t)
r.add(tube([pen(0), pen(.85)], .012, 8, 0), INKY)
r.add(tube([pen(-.12), pen(0)], lambda u: .002 + .009 * u, 8, 0), BRASS)


def mug(x, y, z, color, turn=0, k=1.0, r=r):
    r.add(lathe([(p * k, q * k) for p, q in ((0, 0), (.05, 0), (.058, .01), (.06, .125), (.05, .125), (.048, .1), (0, .1))], (x, y, z), 20), color)
    # large enough for four fingers; sitting.ts closes a hand round the upright part, `GRIP` from the middle
    bow = ((.054, .112), (.085, .114), (.107, .1), (.112, .065), (.107, .03), (.085, .016), (.054, .018))
    r.add(tube([(x + math.cos(turn) * p * k, y + q * k, z - math.sin(turn) * p * k) for p, q in bow], .0095 * k, 9), color)
    r.add(cyl(.047 * k, .047 * k, .004, (x, y + .106 * k, z), 20), "#5a3a2a")


mug(2.55, top, -2.8, RED, -.5, 1.15)
r.add(cyl(.1, .1, .012, (2.55, top + .006, -2.8)), "#a98763")
lx, lz = 1.92, -2.92
r.add(lathe([(0, 0), (.15, 0), (.15, .02), (.05, .05), (.02, .07), (.018, .44), (0, .44)], (lx, top, lz), 20), BRASS)
shade.add(grid([ring(.24, .24, (lx, top + .41, lz), 28), ring(.15, .15, (lx, top + .71, lz), 28)], True, True), "#ffffff")
r.add(torus(.241, .008, (lx, top + .41, lz), (math.pi / 2, 0, 0)), DARK)
# a seedling on the sill
r.add(lathe([(0, 0), (.06, 0), (.08, .12), (.09, .12), (.09, .15), (0, .14)], (3.75, S0 - .025, Z0 + .13), 18), POT)
bush((3.75, S0 + .12, Z0 + .13), .24, 14, 12, 1.0)

# ---------------------------------------------------------------- the chair, which faces away from the viewer
chair.add(lathe([(0, 0), (.25, 0), (.29, .03), (.29, .08), (.25, .11), (0, .12)], (0, .46, 0), 28), TEAL)
chair.add(cyl(.035, .035, .34, (0, .3, 0), 10), STEEL)
chair.add(tube([(0, .48, .2), (0, .55, .31), (0, .82, .32)], .026, 8), STEEL)
# low, so whoever sits on it is seen from behind
chair.add(ball((.24, .16, .06), (0, .87, .3), (-.1, 0, 0), 26, 16), TEAL)
for k in range(5):
    q = k / 5 * TAU
    chair.add(tube([(0, .16, 0), (math.sin(q) * .3, .09, math.cos(q) * .3)], .026, 8, 0), STEEL, 50)
    chair.add(ball(.045, (math.sin(q) * .3, .045, math.cos(q) * .3), n=12, m=8), INKY)

# ---------------------------------------------------------------- the coffee corner
r.add(block((.62, .92, 2), (X0 + .33, 0, -1.5)), DARK)
r.add(box((.7, .07, 2.1), (X0 + .36, .95, -1.5)), WOOD)
for z in (-2, -1):
    r.add(box((.03, .7, .86), (X0 + .655, .48, z)), WOOD)
    r.add(ball(.035, (X0 + .7, .55, z + .32), n=12, m=8), BRASS)
kx, ky, kz = X0 + .36, .985, -1.9
r.add(block((.4, .06, .4), (kx, ky, kz)), INKY)
r.add(block((.16, .5, .4), (kx - .12, ky, kz)), RED, 51)
r.add(block((.4, .16, .4), (kx, ky + .46, kz)), RED, 51)
r.add(cyl(.05, .035, .05, (kx + .07, ky + .44, kz), 14), STEEL)
r.add(lathe([(0, 0), (.1, 0), (.125, .09), (.09, .19), (.1, .21), (0, .21)], (kx + .07, ky + .06, kz), 18), "#47606c")
r.add(box((.014, .03, .16), (kx + .205, ky + .55, kz)), CREAM)
for z, c in ((-1.3, CREAM), (-1.1, BLUE), (-.9, YELLOW)):
    mug(X0 + .34, .985, z, c, -.5)
tx, tz = -3.55, .65
r.add(cyl(.42, .42, .05, (tx, .765, tz), 36), WOOD)
r.add(lathe([(0, 0), (.28, 0), (.28, .03), (.08, .08), (.05, .14), (.045, .74), (0, .74)], (tx, .02, tz), 20), DARK)
mug(0, 0, 0, BLUE, .6, r=cup)
mug(tx - .16, .79, tz - .06, CREAM, 2.6)
for s, x, z in ((stool, 0, 0), (r, tx - .85, tz + .1)):
    s.add(lathe([(0, 0), (.17, 0), (.21, .025), (.21, .06), (.17, .085), (0, .09)], (x, .46, z), 24), YELLOW)
    for k in range(4):
        q = math.pi / 4 + k * math.pi / 2
        s.add(tube([(x + math.cos(q) * .11, .47, z + math.sin(q) * .11), (x + math.cos(q) * .18, .02, z + math.sin(q) * .18)], .02, 8, 0), DARK)
    s.add(torus(.14, .011, (x, .2, z), (math.pi / 2, 0, 0), 24, 6), DARK)

# ---------------------------------------------------------------- rug, cupboard, and lights
for rx, rz, y, c in ((2.05, 1.3, .03, TEAL_DARK), (1.84, 1.12, .036, CREAM), (1.68, .98, .042, TEAL), (1.0, .56, .048, "#7fc1bb")):
    r.add(grid([ring(rx, rz, (1, y - .012, .3), 64), ring(rx, rz, (1, y, .3), 64)], True, True), c, 52)
r.add(box((.5, .95, 1.9), (X0 + .26, 2.45, -1.5)), WOOD)
for z in (-1.96, -1.04):
    r.add(box((.03, .8, .84), (X0 + .52, 2.45, z)), DARK)
    r.add(ball(.03, (X0 + .55, 2.2, z + (.34 if z < -1.5 else -.34)), n=12, m=8), BRASS)
hooks = [(X0 + .1, 3.12, Z0 + .1), (-2.6, 3.24, Z0 + .1), (-.5, 3.2, Z0 + .1), (1.3, 3.26, Z0 + .1)]
for p, q in zip(hooks, hooks[1:]):
    p, q = V(*p), V(*q)
    hang = lambda t: p + (q - p) * t - V(0, .24 * 4 * t * (1 - t), 0)
    swing = lambda v: .02
    r.add(tube([hang(t) for t in np.linspace(0, 1, 13)], .009, 5, 0), DEEP, 53)
    for i in range(1, 7):
        x, y, z = hang(i / 7)
        r.add(cyl(.02, .026, .05, (x, y - .03, z), 8), DEEP, 53)
        bulbs.add(ball((.036, .05, .036), (x, y - .095, z), n=12, m=8), "#ffffff")

# ---------------------------------------------------------------- the computer; what it shows is SCREEN in layout.ts
SHELL, SHELL_DARK, KEY = "#e9dfc6", "#cdbf9f", "#f6f1e2"
sx, sy, sz, sw, sh = -.22, 1.262, -2.97, .72, .405  # the middle of the glass, and its size
lean, yaw = -.07, .1
C1 = 170


def computer(shape, color, ink):
    r.add((turned(turned(shape[0], (lean, 0, 0)), (0, yaw, 0)) + (sx, sy, sz), shape[1]), color, ink)


def slab(w, h, z, y=0):
    """A rectangle with its corners taken off."""
    w, h, c = w / 2, h / 2, .028
    return [(x, y + v, z) for x, v in ((-w + c, -h), (w - c, -h), (w, -h + c), (w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c))]


# a frame round the glass, deeper below it, and a back that narrows like a tube's
low = -.028
computer(grid([slab(sw + .05, sh + .05, -.012), slab(sw + .075, sh + .075, .022), slab(sw + .15, sh + .19, .022, low), slab(sw + .17, sh + .21, .002, low), slab(sw + .17, sh + .21, -.1, low)], True), SHELL, C1)
computer(grid([slab(sw + .13, sh + .17, -.1, low), slab(sw + .09, sh + .12, -.2, low), slab(.5, .36, -.4, -.03), slab(.44, .3, -.42, -.03)], True, True), SHELL_DARK, C1 + 1)
computer(grid([slab(sw + .051, sh + .051, -.011), slab(.1, .1, -.012)], True, True), INKY, C1 + 2)
computer(box((.055, .018, .012), (sw / 2 - .02, -sh / 2 - .072, .024)), RED, C1 + 3)
for i in range(5):
    computer(box((.012, .026, .008), (-sw / 2 + .02 + i * .026, -sh / 2 - .072, .022)), SHELL_DARK, C1 + 4)
put = lambda shape: (turned(shape[0], (0, yaw, 0)) + (sx, top, sz), shape[1])
r.add(put(block((.44, .035, .32), (0, 0, -.16))), SHELL_DARK, C1 + 5)
r.add(put(cyl(.09, .12, .08, (0, .06, -.17), 20)), SHELL, C1 + 6)
# keyboard and mouse, each on its wire
kb = lambda shape: (turned(shape[0], (.05, yaw, 0)) + (sx + .02, top, -2.63), shape[1])
r.add(kb(block((.6, .028, .205), (0, .004, 0))), SHELL, C1 + 7)
for row, keys in enumerate(((1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6), (1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1.1), (1.2, 1.2, 5.2, 1.2, 1.8))):
    x, unit = -.275, .55 / sum(keys)
    for n, w in enumerate(keys):
        r.add(kb(block((w * unit - .009, .015, .048), (x + w * unit / 2, .032, -.062 + row * .06))), RED if (row, n) == (0, 0) else TEAL if (row, n) == (0, 9) else KEY, C1 + 8 + (row + n) % 2)
        x += w * unit
r.add(tube([(sx, top + .02, -2.735), (sx - .03, top + .012, -2.79), (sx + .02, top + .014, -2.86)], .008, 6), INKY, C1 + 10)
mx_, mz_ = .3, -2.62
r.add(ball((.042, .034, .064), (mx_, top + .012, mz_), (0, -.12, 0), 18, 10), SHELL, C1 + 11)
r.add(box((.006, .012, .05), (mx_ + .004, top + .042, mz_ - .034), (-.35, -.12, 0)), INKY, C1 + 12)
r.add(tube([(mx_ + .008, top + .016, mz_ - .06), (mx_ + .03, top + .01, -2.8), (.2, top + .01, -2.95), (.1, top + .012, -3.05)], .007, 6), INKY, C1 + 10)

# ---------------------------------------------------------------- what closes the house, seen from the pier
f = front
f.add(box((X1 - X0 + T * 2, H, T), (0, H / 2, Z1 + T / 2)), WALL)
f.add(box((X1 - X0 + T * 2 + .04, 1, T), (0, .5, Z1 + T / 2 + .03)), LOW)
for x in (-2.6, 1.6):
    f.add(box((1.7, 1.4, T + .1), (x, 2, Z1 + T / 2)), DARK)
    f.add(box((.07, 1.3, .1), (x, 2, Z1 + T + .08)), DARK)
    panes.add(box((1.5, 1.2, .04), (x, 2, Z1 + T + .06)), "#ffffff")
ridge, eave = H + 1.75, .45
tilt = math.atan2(ridge - H - .1, deep / 2 + .3)
long = math.hypot(ridge - H - .1, deep / 2 + .3) + eave
for k in (-1, 1):
    for i in range(9):
        out = (i + .5) / 9 * long
        f.add(box((X1 - X0 + 1.1, .1, long / 9 + .09), (0, ridge - math.sin(tilt) * out + .05, midz + k * math.cos(tilt) * out), (k * (tilt - .07), 0, 0)), "#b5604c" if i % 2 else "#bf6a54")
f.add(box((X1 - X0 + 1.2, .16, .3), (0, ridge + .12, midz)), DARK)
for x in (X0 - T / 2, X1 + T / 2):
    f.add((V((x, ridge, midz), (x, H, Z1 + T), (x, H, Z0 - T)), [(0, 1, 2)]), WALL)

for model in (r, bulbs, shade, panes, front, chair, stool, cup):
    model.build()
export("room")
