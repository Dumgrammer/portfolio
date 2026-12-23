"""
The whale that leaps outside the window: a small sister of the ship at the
pier (pier/src/world/ship.ts), with the same ribbed steel, flat deck, blunt
bow, and flukes.

  blender -b -P art/whale.py -- --out public/pier

Writes whale.glb. The bow points to +x; the bones run from there to the tail
and are bent by pier/src/world/breach.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *

BLUE, FRAME, DECK, BELLY = "#3f8fc4", "#245f8c", "#a8cde0", "#f1e8d4"
STOPS = [2.3, 1.3, .3, -.7, -1.6, -2.4, -3.1]  # joints, from the bow
rigged = rig({f"s{i}": (f"s{i - 1}" if i else None, (a, 0, 0), (b, 0, 0)) for i, (a, b) in enumerate(zip(STOPS, STOPS[1:]))})
w = Model("Whale", crease=30)


def along(p):
    """Every corner follows the two joints nearest to it."""
    mid = [(a + b) / 2 for a, b in zip(STOPS, STOPS[1:])]
    x = p[0]
    if x >= mid[0]:
        return {"s0": 1}
    for i in range(len(mid) - 1):
        if x >= mid[i + 1]:
            t = (mid[i] - x) / (mid[i] - mid[i + 1])
            return {f"s{i}": 1 - t, f"s{i + 1}": t}
    return {f"s{len(mid) - 1}": 1}


SHAPE = [(-2.9, (.13, .1, -.12)), (-2.3, (.2, .2, -.24)), (-1.7, (.42, .42, -.5)), (-1.1, (.68, .56, -.74)), (-.3, (.8, .6, -.86)), (1.2, (.82, .6, -.86)), (1.8, (.76, .6, -.8)), (2.12, (.6, .6, -.68)), (2.3, (.34, .58, -.5))]


def section(x, out=0):
    """Half width, deck, and keel: flat on top, steep sides, cut corners below."""
    wide, top, low = lerp(SHAPE, x)
    wide += out
    span = top - low
    side = [(1, top), (1.0, top - span * .3), (.98, top - span * .5), (.88, top - span * .72), (.62, top - span * .9), (.2, low - out)]
    return [(x, y, k * wide) for k, y in side] + [(x, y, -k * wide) for k, y in side[::-1]]


stations = []
x = -2.9
while x < 2.24:
    stations += [(x, 0), (x + .05, 0), (x + .075, .035), (x + .145, .035)]
    x += .17
stations += [(2.3, 0)]
rows = [section(min(x, 2.3), out) for x, out in stations]
n = len(rows[0])
blue = [r[:4] for r in rows], [r[-4:] for r in rows]
for half in blue:
    w.add(grid(half), BLUE, 1, bones=along, away=(0, 0, 0))
w.add(grid([r[3:n - 3] for r in rows]), BELLY, 2, bones=along, away=(0, 9, 0))
w.add(grid([[r[0], r[-1]] for r in rows]), DECK, 3, bones=along, away=(0, -99, 0))
w.add((V(*rows[-1]), [tuple(range(n))]), BLUE, 1, bones=along, away=(0, 0, 0))
for s in (1, -1):  # the frame round the deck and along the waterline
    for pick, r_ in (((0, .06)), ((3, .03))):
        line = [np.array(section(x, .02)[pick if s > 0 else n - 1 - pick]) for x in np.linspace(-2.5, 2.28, 30)]
        w.add(tube(line, r_, 6, 0), FRAME, bones=along)
    fin = [[(.9 - u * .5 - t * .75, -.2 - .5 * t, s * (.8 + .55 * math.sin(t * 1.5)) + (.02 if k % 2 else 0)) for u in (0, .5, 1)] for k, t in enumerate(np.linspace(0, 1, 8))]
    w.add(grid(fin), BLUE, bones=along, away=(0, 0, 0))
    w.add(tube([fin[0][0], fin[4][0], fin[7][0], fin[7][1], fin[7][2], fin[4][2], fin[0][2]], .035, 6, 0), FRAME, bones=along)
w.add(tube([section(2.3)[0], (2.36, .58, 0), section(2.3)[-1]], .06, 6), FRAME, bones=along)
for x in (-1.2, -.1, 1.0):
    for s in (1, -1):
        w.add(tube([section(x, .02)[k if s > 0 else n - 1 - k] for k in range(4)], .045, 6, 0), FRAME, bones=along)
for s in (1, -1):  # the porthole where its eye would be
    w.add(torus(.12, .03, (1.62, -.02, s * .85), (0, 0, 0), 22, 7), "#e2aa3e", bones="s0")
    w.add(cyl(.11, .11, .05, (1.62, -.02, s * .84), 20, (math.pi / 2, 0, 0)), "#22333f", bones="s0")
    w.add(ball((.03, .03, .01), (1.59, .025, s * .868), n=10, m=6), BELLY, bones="s0")

# the flukes, turned a little so they are seen from the side as well
across, back = V(-.25, .42, .87), V(-.95, .1, -.28)
P = lambda u, v, t=0: V(-2.85, .02, 0) + across * u + back * v + np.cross(across, back) * t
upper = [(0, -.12), (.3, -.02), (.62, .16), (.95, .42), (1.2, .74)]
lower = [(0, .42), (.28, .46), (.6, .62), (.92, .78), (1.2, .74)]
for s in (-1, 1):
    ribs = [[P(s * (a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t, .045 if k % 2 else .015) for a, b in zip(upper, lower)] for k, t in enumerate(np.linspace(0, 1, 7))]
    w.add(grid(ribs), BLUE, 4, bones="s5", away=P(0, .3, -9))
    w.add(tube([P(s * u, v) for u, v in upper + lower[::-1][1:]], .05, 6, 0), FRAME, 5, bones="s5")

# what it carries
for x, z, y, c, d in ((-.95, 0, .6, "#e0ab45", "#a67424"), (-.05, 0, .6, "#cc6248", "#8f3d2c"), (.85, 0, .6, "#5c9c74", "#376b4d"), (-.5, 0, 1.12, "#58a5a0", "#2f6f6e"), (.4, 0, 1.12, "#e6dac0", "#ac9c7c")):
    on = max(along((x, 0, 0)).items(), key=lambda k: k[1])[0]
    w.add(block((.86, .5, .9), (x, y, z)), c, bones=on)
    for k in range(7):
        w.add(block((.05, .4, .93), (x - .33 + k * .11, y + .05, z)), d, 6, bones=on)
    for sx in (-1, 1):
        w.add(block((.06, .51, .94), (x + sx * .41, y, z)), d, 7, bones=on)
w.add(block((.42, .5, .7), (1.68, .6, 0)), BELLY, bones="s0")
w.add(block((.54, .07, .84), (1.68, 1.1, 0)), "#cc6248", bones="s0")
w.add(cyl(.11, .13, .32, (1.62, 1.3, 0), 14), BLUE, bones="s0")
w.build(rigged)
export("whale")
