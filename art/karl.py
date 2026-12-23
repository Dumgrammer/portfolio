"""
Karl, who walks around at /pier: Karl's round glasses, black hair, and skin
from the photo in public/Karl.png, drawn the way https://messenger.abeto.co/
draws people. About five heads tall, a wide round head, small dark eyes, hardly
a nose, hair in one mass with a ragged edge, loose clothes, and big shoes.

  blender -b -P art/karl.py -- --out public/pier

Writes karl.glb. The bones are moved by pier/src/world/karl.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *
from mathutils.bvhtree import BVHTree

SKIN, CREASE, HAIR = "#dba882", "#a8765f", "#3a4852"
BLUE, CREAM, OLIVE, YELLOW = "#3e93c8", "#eeeade", "#8b9276", "#eeb043"
SHOE, STRAP, SOLE, RED = "#f2f0e6", "#a9bab3", "#3a9d88", "#c4434f"
LINE, INSIDE = "#1b2128", "#2f3b45"
HEAD_Y = 1.362  # the chin

BONES = {
    "hips": (None, (0, .86, 0), (0, .97, 0)),
    "spine": ("hips", (0, .97, 0), (0, 1.12, 0)),
    "chest": ("spine", (0, 1.12, 0), (0, 1.3, 0)),
    "neck": ("chest", (0, 1.3, -.008), (0, 1.38, -.004)),
    "head": ("neck", (0, 1.38, -.004), (0, 1.68, 0)),
    "eyes": ("head", (0, HEAD_Y + .112, .08), (0, HEAD_Y + .112, .14)),
    "bag": ("hips", (.1, .95, .1), (.1, .75, .12)),
}
for s, k in ((-1, "R"), (1, "L")):
    BONES |= {
        "arm" + k: ("chest", (s * .122, 1.268, -.004), (s * .186, 1.04, -.012)),
        "fore" + k: ("arm" + k, (s * .186, 1.04, -.012), (s * .222, .83, .03)),
        "hand" + k: ("fore" + k, (s * .222, .83, .03), (s * .23, .72, .052)),
        "leg" + k: ("hips", (s * .078, .85, 0), (s * .084, .46, .01)),
        "shin" + k: ("leg" + k, (s * .084, .46, .01), (s * .086, .1, -.012)),
        "foot" + k: ("shin" + k, (s * .086, .1, -.012), (s * .092, .03, .13)),
    }
RIG = rig(BONES)
body = Model("Karl", crease=44)
smooth = lambda x: x * x * (3 - 2 * x)
step = lambda a, b, x: smooth(min(1, max(0, (x - a) / (b - a))))


# ---------------------------------------------------------------- the head
SLICES = [  # height, half width, front, back
    (0, (.008, .066, -.055)), (.004, (.024, .082, -.044)), (.012, (.044, .093, -.018)), (.028, (.067, .1, .014)), (.05, (.088, .103, .05)), (.075, (.103, .104, .08)),
    (.1, (.111, .104, .1)), (.13, (.116, .105, .114)), (.16, (.118, .107, .123)), (.19, (.117, .106, .126)), (.22, (.11, .1, .12)),
    (.25, (.095, .084, .104)), (.275, (.07, .058, .078)), (.29, (.042, .032, .048)), (.297, (.012, .008, .014)),
]
SEG = 72


def face_z(x, y):
    """What stands out of the face: a small nose."""
    up = np.interp(y, [.05, .062, .08, .11], [0, 1, .5, 0])
    return .011 * up * math.exp(-(x / .012) ** 2)


rows = []
for y in np.concatenate([np.linspace(0, .03, 12), np.linspace(.036, .16, 32), np.linspace(.17, .297, 18)]):
    w, f, b = lerp(SLICES, y)
    row = []
    for a in np.arange(SEG) / SEG * TAU - math.pi:
        x = w * math.copysign(abs(math.sin(a)) ** .94, math.sin(a))
        c = math.cos(a)
        # the jaw is widest further forward, towards the chin
        mid = max(0, (f - b) / 2)
        z = mid + (f - mid) * c**.88 if c > 0 else mid - (b + mid) * (-c) ** .95
        if c > 0:
            z += face_z(x, y)
        row.append((x, y + HEAD_Y, z))
    rows.append(row)
head = grid(rows, True, True)
FACE = 1
body.add(head, SKIN, FACE, bones="head")
TREE = BVHTree.FromPolygons([Vector(p) for p in head[0]], head[1])


def onto(x, y, out):
    """The point of the face straight behind (x, y)."""
    hit = TREE.ray_cast(Vector((x, y + HEAD_Y, 1)), Vector((0, 0, -1)))[0]
    return (x, y + HEAD_Y, (hit.z if hit else 0) + out)


def drawn(upper, lower, color, out, bone="head", ink=FACE):
    """A shape drawn on the face, between two lines from left to right."""
    rows = [[onto(*(np.array(u) + (np.array(l) - u) * t), out) for u, l in zip(upper, lower)] for t in np.linspace(0, 1, 5)]
    body.add(grid(rows), color, ink, bones=bone, away=(0, HEAD_Y + .1, -9))


def stroke(points, width, color, out=.0015, bone="head"):
    """A pen stroke on the face, thin at both ends."""
    p = spline(points, 11)
    w = [width * (1 - .8 * abs(2 * t - 1) ** 2.5) for t in np.linspace(0, 1, 11)]
    drawn([(x, y + h) for (x, y), h in zip(p, w)], [(x, y - h) for (x, y), h in zip(p, w)], color, out, bone)


EYE_X, EYE_Y = .047, .112
for s in (-1, 1):
    t = np.linspace(-1, 1, 15)  # from the nose outwards
    at = lambda k, y: (s * (EYE_X + k), EYE_Y + y)
    lid = lambda k: .0142 - .0075 * k * k + .002 * k
    # the eye: all iris, cut off flat by the lid
    low = [(.0128 * k, .0025 - .0165 * math.sqrt(max(0, 1 - k * k))) for k in t]
    drawn([at(x, max(y, lid(x / .026))) for x, y in low], [at(*q) for q in low], LINE, .0016, "eyes")
    # the lid runs on past it, out to a point
    drawn([at(.026 * k, lid(k) + .0026 * (1 - max(0, k) ** 3) * (1 - max(0, -k) ** 2 * .7)) for k in t],
          [at(.026 * k, lid(k) - .0022 * (1 - abs(k) ** 3)) for k in t], LINE, .0022, "eyes")
    # a crease over it, and the brow
    stroke([at(.018 * k, .0245 - .005 * k * k + .001 * k) for k in (-1, 0, 1)], .0007, CREASE)
    stroke([at(x, y) for x, y in ((-.021, .0455), (.002, .053), (.027, .0465))], .0034, INSIDE)
stroke([(-.001, .064), (.0035, .0605), (.0085, .0615)], .0011, LINE)
stroke([(-.015, .0395), (0, .0375), (.017, .0412)], .0012, "#5d3431")

for s in (-1, 1):  # ears
    out = [(0, .042), (.014, .041), (.024, .028), (.025, .01), (.017, -.014), (.007, -.03), (0, -.034)]
    base = V(s * .108, HEAD_Y + .108, -.004)
    outer = [base + V(s * x * .62, y, -x * .95) for x, y in out]
    root = [base + V(-s * .012, y * .92, .004) for x, y in out]
    back = [base + V(s * (x * .3 - .008), y * .9, -x * .8 - .016) for x, y in out]
    body.add(grid([root, outer, back]), SKIN, 2, bones="head")

# glasses
for s in (-1, 1):
    x, y, z = s * .0475, HEAD_Y + .113, .1185
    body.add(torus(.0375, .0026, (x, y, z), (0, s * .2, 0), 44, 6), LINE, 3, bones="head")
    body.add(tube([(s * .084, y + .006, z - .008), (s * .111, y + .009, .07), (s * .119, y + .008, -.005)], .0023, 6), LINE, 3, bones="head")
body.add(tube([(-.0105, HEAD_Y + .12, .1215), (0, HEAD_Y + .1245, .125), (.0105, HEAD_Y + .12, .1215)], .0024, 6), LINE, 3, bones="head")

# ---------------------------------------------------------------- hair
C = Vector((0, HEAD_Y + .165, -.012))


def hair_at(theta, phi, lift):
    d = Vector((math.sin(phi) * math.sin(theta), math.cos(phi), math.sin(phi) * math.cos(theta)))
    hit = TREE.ray_cast(C + d * .4, -d)[0]
    return np.array(C + d * ((hit - C).length + lift if hit else .1 + lift))


def phi_for(theta, y, lift):
    lo, hi = .2, 3.0
    for _ in range(18):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if hair_at(theta, mid, lift)[1] > y + HEAD_Y else (lo, mid)
    return lo


# the edge of the hair all the way round, in degrees from the nose: points hang
# down (1) from notches between them (0); parted a little to one side, short in
# front, tucked behind the ears, and longer at the nape
EDGE = [(12, .218, 0), (25, .174, 1), (30, .194, 0), (42, .164, 1), (47, .186, 0), (58, .15, 1), (63, .166, 0), (74, .116, 1), (83, .15, 0),
        (101, .16, 0), (114, .1, 1), (121, .116, 0), (135, .062, 1), (142, .082, 0), (157, .046, 1), (164, .066, 0), (177, .034, 1), (185, .06, 0),
        (198, .042, 1), (205, .07, 0), (220, .054, 1), (228, .1, 0), (244, .088, 1), (259, .16, 0),
        (277, .15, 0), (286, .112, 1), (297, .168, 0), (304, .15, 1), (311, .19, 0), (322, .162, 1), (328, .188, 0), (341, .168, 1), (347, .196, 0), (361, .172, 1)]
cols = []
for i, (a, y, tip) in enumerate(EDGE):
    b, y2, tip2 = EDGE[(i + 1) % len(EDGE)]
    b += 360 if b < a else 0
    for t in np.linspace(0, 1, 5)[:-1]:
        # locks bow out towards their point
        k = t**1.25 if tip2 else 1 - (1 - t) ** 1.25
        cols.append((math.radians(a + (b - a) * t), y + (y2 - y) * k, tip + (tip2 - tip) * t))
STEPS = 14
rows = []
for a, y, point in cols:
    front, back = max(0, math.cos(a)), max(0, -math.cos(a))
    hem = .011 + .014 * front + .005 * back
    end = phi_for(a, y, hem)
    row = []
    for s in np.linspace(0, 1, STEPS):
        # full on top, closer at the hem
        thick = hem + (.036 - hem) * (1 - s**2.2)
        # locks swell between the notches, which frays the edge of the shade
        thick += (.009 * point - .0045) * step(.4, .9, s)
        # at the nape they turn up a little
        thick += .026 * point * back * step(.75, 1, s)
        if s == 1 and point < .5:
            thick -= .006
        row.append(hair_at(a, .02 + (end - .02) * s, thick))
    rows.append(row)
rows.append(rows[0])
hair = Model("KarlHair", crease=70)
hair.add(grid(rows), HAIR, 4, bones="head", away=C)
# the underside, so a lock has a thickness
inner = [[np.array(C) + (p - np.array(C)) * (.93 if k < STEPS - 1 else 1) for k, p in enumerate(r)] for r in rows]
hair.add(grid(inner), INSIDE, 4, bones="head", away=C)
# a few pen marks at the crown
top = grid(rows)
OVER = BVHTree.FromPolygons([Vector(p) for p in top[0]], top[1])
for (x, z), (u, w) in (((-.012, -.02), (-.02, .012)), ((.006, -.026), (.017, .016)), ((.004, -.05), (.012, -.016))):
    line = [np.array(OVER.ray_cast(Vector((x + u * t, 3, z + w * t)), Vector((0, -1, 0)))[0]) for t in (0, .5, 1)]
    hair.add(tube(line, lambda t: .0022 * (1 - .7 * t), 6, 6), LINE, 4, bones="head")


# ---------------------------------------------------------------- neck and T-shirt
def trunk(p):
    y = p[1]
    up, chest = step(.9, 1.02, y), step(1.06, 1.18, y)
    return {"hips": 1 - up, "spine": up * (1 - chest), "chest": chest}


body.add(grid([ring(.06, .054, (0, 1.29, -.012), 24), ring(.051, .049, (0, 1.325, -.01), 24), ring(.048, .049, (0, 1.36, -.006), 24), ring(.048, .052, (0, 1.41, 0), 24)], True), SKIN, 5,
         bones=lambda p: {"chest": 1 - step(1.29, 1.32, p[1]), "neck": step(1.29, 1.32, p[1]) * (1 - step(1.36, 1.4, p[1])), "head": step(1.36, 1.4, p[1])})

TEE = [(.83, (.158, .114)), (.88, (.155, .112)), (.98, (.147, .106)), (1.1, (.143, .102)), (1.18, (.142, .099)), (1.24, (.136, .09)), (1.275, (.12, .08)), (1.302, (.094, .069)), (1.322, (.066, .059))]


def tee(a, y, out=0):
    """On the shirt, `a` round from the front; it hangs in a few soft folds."""
    rx, rz = lerp(TEE, y)
    loose = step(1.1, .85, y)
    fold = 1 + loose * .028 * math.sin(a * 5 + 1.2) + loose * .015 * math.sin(a * 9)
    s, c = math.sin(a), math.cos(a)
    x = math.copysign(abs(s) ** .93, s) * rx * fold
    z = math.copysign(abs(c) ** .93, c) * rz * fold
    n = V(s / rx, 0, c / rz)
    n /= np.linalg.norm(n)
    # the neck is cut lower in front
    return V(x, y - .02 * step(1.26, 1.322, y) * max(0, c), z) + n * out


around = np.arange(56) / 56 * TAU
HEM = .83
# half blue, half cream, over a cream sea
panel = lambda p: p[0] - (.03 + .085 * step(1.31, 1.08, p[1]) + .2 * step(1.12, 1.0, p[1]))
crest = lambda x: 1 - abs(((x / .098 + .22) % 1) * 2 - 1) ** .7
sea = lambda p: p[1] - (.868 + .034 * crest(p[0] if p[2] > 0 else -p[0]))
shirt = cut(cut(grid([[tee(a, y) for a in around] for y in np.concatenate([np.linspace(HEM, .93, 11), np.linspace(.95, 1.322, 20)])], True), panel), sea)
body.add(shirt, lambda p: CREAM if panel(p) > 0 or sea(p) < 0 else BLUE, 6, bones=trunk)
body.add(grid([[tee(a, HEM) for a in around], [tee(a, HEM + .004, -.008) for a in around], [tee(a, HEM + .06, -.03) for a in around]], True), INSIDE, 6, bones=trunk)
collar = [[tee(a, 1.318, .001), tee(a, 1.324, .004), tee(a, 1.334, .001) * (.97, 1, .97), tee(a, 1.328, -.006)] for a in around]
collar.append(collar[0])
body.add(grid(collar), "#2f7cae", 7, bones=trunk)

# ---------------------------------------------------------------- the bag
SLOPE, OVER_Y = -1.75, 1.165


def strap_at(a):
    lo, hi = .84, 1.318
    for _ in range(24):
        y = (lo + hi) / 2
        lo, hi = (lo, y) if y - OVER_Y - SLOPE * tee(a, y)[0] > 0 else (y, hi)
    return lo


loop = np.array([tee(a, strap_at(a)) for a in np.linspace(0, TAU, 73)[:-1]])
rows = []
for i, p in enumerate(loop):
    along = loop[(i + 1) % 72] - loop[i - 1]
    along /= np.linalg.norm(along)
    out = V(p[0] / .15**2, 0, p[2] / .105**2)
    out[1] = 14 * step(1.24, 1.31, p[1])  # over the shoulder it faces up
    out -= along * out.dot(along)
    out /= np.linalg.norm(out)
    side = np.cross(along, out) * .0145
    rows.append([p - side - out * .006, p - side + out * .006, p + side + out * .006, p + side - out * .006])
rows.append(rows[0])
body.add(grid(rows, True), YELLOW, 20, bones=trunk)

BAG, TURN = V(.12, .84, .14), (-.08, .32, .06)


def pouch(y, k=1.0, out=0.0):
    """Round the bag at height `y`, from -1 to 1."""
    w = (1 - abs(y) ** 3.4) ** (1 / 3.4)
    return turned(ring((.07 * w + out) * k, (.033 * w + out) * k, (0, y * .1, 0), 28, .8), TURN) + BAG


heights = np.sin(np.linspace(-1, 1, 15) * math.pi / 2)
body.add(grid([pouch(y) for y in heights], True, True), YELLOW, 21, bones="bag")
flap = [y for y in heights if y > .05]
body.add(grid([pouch(flap[0], 1, 0)] + [pouch(y, 1, .004) for y in flap], True, True), YELLOW, 22, bones="bag")
vs, fs = box((.024, .024, .008), (0, .01, .039))
body.add((turned(vs, TURN) + BAG, fs), "#8a5f35", bones="bag")


# ---------------------------------------------------------------- shorts, legs, and shoes
def leg_bones(k):
    def of(p):
        hip, knee = step(.72, .86, p[1]), step(.41, .5, p[1])
        return {"hips": hip, "leg" + k: (1 - hip) * knee, "shin" + k: (1 - hip) * (1 - knee)}
    return of


def seat_bones(p):
    hip, side = step(.68, .84, p[1]), min(1, max(0, .5 + p[0] / .12))
    return {"hips": hip, "legL": (1 - hip) * side, "legR": (1 - hip) * (1 - side)}


body.add(grid([ring(rx, rz, (0, y, 0), 36, .9) for y, rx, rz in ((.7, .05, .05), (.73, .1, .076), (.78, .122, .084), (.9, .118, .076))], True, True), OLIVE, 9, bones=seat_bones)
for s, k in ((-1, "R"), (1, "L")):
    def leg(y, k=1.0):
        rx, rz, cx = lerp([(.45, (.094, .108, .1)), (.55, (.09, .105, .094)), (.68, (.085, .102, .083)), (.79, (.076, .094, .072)), (.84, (.068, .082, .066)), (.89, (.06, .072, .06))], y)
        out = []
        for i, a in enumerate(np.arange(32) / 32 * TAU):
            fold = 1 + .022 * step(.72, .48, y) * math.sin(a * 4 + 1 + s)
            q = ring(rx * k, rz * k, n=32, power=lerp([(.45, .9), (.6, .84), (.75, .7), (.82, .76), (.89, .9)], y))[i] * fold
            out.append((q[0] + s * cx, y, q[2] + .004))
        return out
    body.add(grid([leg(y) for y in (.45, .47, .5, .55, .6, .65, .7, .75, .8, .85, .89)], True), OLIVE, 9, bones=leg_bones(k))
    body.add(grid([leg(.45), leg(.456, .93), leg(.54, .75)], True), INSIDE, 9, bones=leg_bones(k))
    # a pocket on the side, with a flap
    for y0, y1, out in ((.5, .625, .012), (.605, .645, .018)):
        side = [[(s * (lerp([(-.05, 0), (-.042, out), (.042, out), (.05, 0)], z) + .183 + (.6 - y) * .1), y, z) for z in (-.052, -.05, -.043, 0, .043, .05, .052)] for y in np.linspace(y0, y1, 5)]
        side = [[(x - s * (.03 if j in (0, 6) else 0), y, z) for j, (x, y, z) in enumerate(r)] for r in side]
        ends = [[(x - s * .03, y, z) for x, y, z in r] for r in (side[0], side[-1])]
        body.add(grid([ends[0]] + side + [ends[1]]), OLIVE, 24 if out < .015 else 25, bones=leg_bones(k), away=(0, .57, 0))

    CALF = [(.1, (.033, .036, -.012)), (.2, (.035, .038, -.012)), (.32, (.045, .05, -.012)), (.42, (.047, .05, 0)), (.56, (.056, .06, .004))]
    calf = lambda y, k=1: ring(*(lerp(CALF, y)[:2] * k), (s * (.086 - max(0, .2 - y) * .02), y, lerp(CALF, y)[2]), 22)
    body.add(grid([calf(y) for y in (.24, .3, .36, .42, .49, .56)], True), SKIN, 10, bones=leg_bones(k))
    body.add(grid([calf(.12, 1.06), calf(.2, 1.08), calf(.268, 1.08), calf(.27, .98)], True), CREAM, 10, bones="shin" + k)

    on = "foot" + k
    mid = lambda z: s * (.088 + max(0, z) * .1)
    FOOT = [(-.088, (.024, .05)), (-.08, (.038, .075)), (-.05, (.046, .105)), (-.01, (.049, .112)), (.03, (.053, .098)), (.07, (.058, .078)), (.11, (.058, .066)), (.145, (.048, .054)), (.165, (.03, .038)), (.172, (.01, .024))]
    shape = ((-1, 0), (-1.02, .3), (-.96, .62), (-.75, .88), (-.35, 1), (.35, 1), (.75, .88), (.96, .62), (1.02, .3), (1, 0))
    slab = lambda z, k=1.0, up=0.0: [(mid(z) + x * lerp(FOOT, z)[0] * k, .028 + y * lerp(FOOT, z)[1] * k + up, z) for x, y in shape]
    zs = [z for z, _ in FOOT]
    body.add(grid([slab(z) for z in sorted(zs + [.01, .05, .09, .13])], True, True), SHOE, 30, bones=on)
    sole = [[(mid(z) + x * (lerp(FOOT, z)[0] + .006), y + max(0, z - .1) * .12 * (1 if y < .01 else .5), z * 1.03) for x, y in ((-1, 0), (-1.03, .018), (-.98, .036), (.98, .036), (1.03, .018), (1, 0))] for z in zs]
    body.add(grid(sole, True, True), SOLE, 31, bones=on)
    # a high collar, the strap over the laces, and a red tongue
    cuff = lambda y, rx, rz, z: ring(rx, rz, (s * .086, y, z), 24, .9)
    body.add(grid([cuff(.09, .049, .062, -.018), cuff(.15, .046, .056, -.018), cuff(.196, .049, .058, -.016), cuff(.204, .045, .054, -.016), cuff(.18, .036, .042, -.014)], True), SHOE, 32, bones=on)
    band = [slab(z, 1.045, 0) for z in (.036, .05, .064, .078)]
    body.add(grid([slab(.036, .97)] + band + [slab(.078, .97)]), STRAP, 33, bones=on, away=(mid(.05), 0, .05))
    wrap = lambda x, y, z, out: (s * .086 + x, y, z + out - 16 * x * x)
    face = ((.125, .044), (.16, .042), (.2, .047), (.222, .05), (.228, .046))
    tongue = [[wrap(x, y, z, .004) for x in np.linspace(-.036, .036, 9)] for y, z in face]
    body.add(grid(tongue + [[wrap(x, y, z, -.008) for x in np.linspace(-.034, .034, 9)] for y, z in face[::-1]]), SHOE, 34, bones=on)
    body.add(grid([[wrap(x, y, z, .0065) for x in np.linspace(-.022, .022, 7)] for y, z in ((.162, .042), (.18, .0438), (.203, .0475))]), RED, 34, bones=on, away=(s * .086, .18, -1))

    # ---------------------------------------------------------------- arms
    A, E, W = [np.array(BONES[n + k][1], float) for n in ("arm", "fore", "hand")]

    def arm_bones(p, A=A, E=E, W=W, k=k):
        d = (W - A) / np.linalg.norm(W - A)
        t = np.dot(np.array(p) - A, d)
        e = np.dot(E - A, d)
        bend = step(e - .03, e + .035, t)
        top = step(-.02, .045, t)
        return {"chest": 1 - top, "arm" + k: top * (1 - bend), "fore" + k: top * bend}

    def at(t):
        """Along the arm: 0 the shoulder, 1 the elbow, 2 the wrist."""
        return A + (E - A) * t if t < 1 else E + (W - E) * (t - 1)

    tilt = math.atan2(W[0] - A[0], A[1] - W[1])
    tube_at = lambda t, rx, rz, n=24: turned(ring(rx, rz, n=n), (0, 0, tilt)) + at(t)
    body.add(grid([tube_at(*r) for r in ((.4, .039, .043), (.7, .037, .041), (.95, .035, .038), (1.1, .035, .039), (1.35, .035, .039), (1.65, .03, .033), (1.95, .024, .028), (2.05, .023, .027))], True), SKIN, 13, bones=arm_bones)
    sleeve = []
    for t, rx, rz in ((-.1, .004, .006), (-.07, .026, .036), (.02, .046, .058), (.2, .054, .066), (.45, .056, .068), (.7, .059, .071), (.92, .062, .074)):
        r = turned(ring(rx, rz, n=28, power=.94), (0, 0, tilt)) + at(max(0, t)) + V(-s * .03, 0, 0) * max(0, 1 - max(0, t) * 5)
        if t < 0:
            r = r + V(-s * .012, .028, 0) * (-t * 10)
        sleeve.append(r)
    paint = CREAM if s > 0 else BLUE
    body.add(grid(sleeve, True), paint, 12, bones=arm_bones)
    c = sleeve[-1].mean(0)
    body.add(grid([sleeve[-1], c + (sleeve[-1] - c) * .94, c + (sleeve[-2] - sleeve[-2].mean(0)) * .7 + (sleeve[-2].mean(0) - c)], True), INSIDE, 12, bones=arm_bones)

    # the hand: a palm, four fingers lying together, and a thumb
    down = np.array(BONES["hand" + k][2], float) - W
    down /= np.linalg.norm(down)
    fwd = V(0, 0, 1) - down * down[2]
    fwd /= np.linalg.norm(fwd)
    inw = np.cross(down, fwd) * (1 if np.cross(down, fwd)[0] * -s > 0 else -1)
    P = lambda d, f, i: W + down * d + fwd * f + inw * i
    palm = []
    for d, w, h, f in ((-.03, .024, .02, 0), (.005, .025, .0195, 0), (.03, .035, .019, .002), (.058, .039, .0175, .002), (.074, .035, .015, .002)):
        palm.append([P(d, f + w * math.cos(a), h * math.sin(a)) for a in np.arange(14) / 14 * TAU])
    hand = "hand" + k
    body.add(grid(palm, True, True), SKIN, 13, bones=hand)
    for f, long in ((.0285, .044), (.0105, .052), (-.0085, .049), (-.026, .038)):
        pts = [P(.056, f, 0), P(.072 + long * .4, f * .98, .004), P(.068 + long * .8, f * .95, .014), P(.064 + long * 1.05, f * .9, .024)]
        body.add(tube(pts, lambda u: .0112 * (1 - .25 * u**3), 8, 8), SKIN, 13, bones=hand)
    body.add(tube([P(.004, .018, .004), P(.03, .044, .012), P(.054, .052, .02), P(.074, .05, .025)], lambda u: .0122 * (1 - .25 * u**3), 8, 9), SKIN, 13, bones=hand)

body.build(RIG)
hair.build(RIG)
export("karl")
