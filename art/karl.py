"""
Karl, who walks around at /pier: the wire glasses, the swept black hair with
short sides, and the skin are from the photo in public/Karl.png, drawn the way
https://messenger.abeto.co/ https://messenger.abeto.co/ draws people. About five and a half heads tall, a
long face with a clear jaw, small dark eyes, hardly a nose, loose clothes, and
big shoes.

  blender -b -P art/karl.py -- --out public/pier

Writes karl.glb. The bones are moved by pier/src/world/karl.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *
from mathutils.bvhtree import BVHTree

SKIN, CREASE, HAIR, SHORT = "#dba882", "#a8765f", "#35424c", "#2b363f"
NAVY, CREAM, RIB, STONE = "#416485", "#f1ecdd", "#34526f", "#d3c8b0"
SHOE, STRAP, SOLE = "#f4f1e8", "#34526f", "#4a97c9"
LINE, INSIDE = "#1b2128", "#2f3b45"
HEAD_Y = 1.362  # the chin

BONES = {
    "hips": (None, (0, .86, 0), (0, .97, 0)),
    "spine": ("hips", (0, .97, 0), (0, 1.12, 0)),
    "chest": ("spine", (0, 1.12, 0), (0, 1.3, 0)),
    "neck": ("chest", (0, 1.3, -.008), (0, 1.38, -.004)),
    "head": ("neck", (0, 1.38, -.004), (0, 1.68, 0)),
    "eyes": ("head", (0, HEAD_Y + .119, .08), (0, HEAD_Y + .119, .14)),
}
for s, k in ((-1, "R"), (1, "L")):
    BONES |= {
        "arm" + k: ("chest", (s * .122, 1.268, -.004), (s * .186, 1.04, -.012)),
        "fore" + k: ("arm" + k, (s * .186, 1.04, -.012), (s * .222, .83, .03)),
        "hand" + k: ("fore" + k, (s * .222, .83, .03), (s * .23, .72, .052)),
        "cord" + k: ("chest", (s * .024, 1.23, .1), (s * .024, 1.09, .115)),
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
    (0, (.013, .076, -.05)), (.004, (.027, .088, -.04)), (.012, (.041, .096, -.018)), (.028, (.0565, .1, .01)), (.05, (.072, .101, .042)), (.07, (.084, .101, .068)),
    (.095, (.0935, .101, .092)), (.13, (.101, .102, .11)), (.165, (.1045, .105, .12)), (.195, (.104, .104, .123)), (.225, (.098, .098, .117)),
    (.254, (.085, .082, .101)), (.28, (.062, .056, .075)), (.296, (.037, .031, .046)), (.303, (.012, .008, .014)),
]
SEG = 72


def face_z(x, y):
    """What stands out of the face: a small nose."""
    up = np.interp(y, [.054, .067, .088, .125], [0, 1, .5, 0])
    return .0125 * up * math.exp(-(x / .012) ** 2)


rows = []
for y in np.concatenate([np.linspace(0, .03, 12), np.linspace(.036, .16, 32), np.linspace(.17, .303, 18)]):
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


EYE_X, EYE_Y = .043, .119
for s in (-1, 1):
    t = np.linspace(-1, 1, 15)  # from the nose outwards
    at = lambda k, y: (s * (EYE_X + k), EYE_Y + y)
    lid = lambda k: .0142 - .0075 * k * k + .002 * k
    # the eye: all iris, cut off flat by the lid
    low = [(.0118 * k, .0025 - .016 * math.sqrt(max(0, 1 - k * k))) for k in t]
    drawn([at(x, max(y, lid(x / .0245))) for x, y in low], [at(*q) for q in low], LINE, .0016, "eyes")
    # the lid runs on past it, out to a point
    drawn([at(.0245 * k, lid(k) + .0026 * (1 - max(0, k) ** 3) * (1 - max(0, -k) ** 2 * .7)) for k in t],
          [at(.0245 * k, lid(k) - .0022 * (1 - abs(k) ** 3)) for k in t], LINE, .0022, "eyes")
    # a crease over it, and the brow
    stroke([at(.018 * k, .0245 - .005 * k * k + .001 * k) for k in (-1, 0, 1)], .0007, CREASE)
    stroke([at(x, y) for x, y in ((-.021, .0455), (.002, .053), (.027, .0465))], .0034, INSIDE)
stroke([(-.001, .069), (.0035, .0655), (.0085, .0665)], .0011, LINE)
stroke([(-.015, .0425), (0, .0405), (.0165, .0438)], .0012, "#5d3431")

for s in (-1, 1):  # ears
    out = [(0, .042), (.014, .041), (.024, .028), (.025, .01), (.017, -.014), (.007, -.03), (0, -.034)]
    base = V(s * .0955, HEAD_Y + .112, -.004)
    outer = [base + V(s * x * .62, y, -x * .95) for x, y in out]
    root = [base + V(-s * .012, y * .92, .004) for x, y in out]
    back = [base + V(s * (x * .3 - .008), y * .9, -x * .8 - .016) for x, y in out]
    body.add(grid([root, outer, back]), SKIN, 2, bones="head")

# glasses: thin wire, a little flat on top, close to the face
WIRE = .00165
for s in (-1, 1):
    pts = []
    for a in np.linspace(0, TAU, 49):
        c, d = math.cos(a), math.sin(a)
        x = EYE_X + .0315 * math.copysign(abs(c) ** .86, c)
        y = .1175 + (.0255 if d > 0 else .0295) * math.copysign(abs(d) ** .92, d)
        pts.append(onto(s * x, y, .0085 + .25 * max(0, x - .056)))
    body.add(tube(pts, WIRE, 6, 0), LINE, FACE, bones="head")
    side = pts[0]
    body.add(tube([side, (s * .09, side[1] + .007, side[2] - .022), (s * .103, side[1] + .01, .045), (s * .106, side[1] + .01, -.004)], WIRE, 6), LINE, FACE, bones="head")
body.add(tube([onto(-(EYE_X - .0315), .122, .009), onto(0, .1285, .0085), onto(EYE_X - .0315, .122, .009)], WIRE, 6), LINE, FACE, bones="head")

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


hair = Model("KarlHair", crease=60)


def shell(edge, lift, color, ink, sweep=1.0, part=0, steps=14):
    """
    Hair over the skull down to `edge`: (degrees from the nose, height, 1 for a
    point or 0 for a notch). `lift(a, s, point)` is how far it stands off, `s`
    going from the crown to the edge; `sweep` under 1 combs it from the parting.
    """
    rows = []
    for i, (a, y, tip) in enumerate(edge):
        b, y2, tip2 = edge[(i + 1) % len(edge)]
        b += 360 if b < a else 0
        for t in np.linspace(0, 1, 6)[:-1]:
            # locks bow out towards their point
            k = t**1.3 if tip2 else 1 - (1 - t) ** 1.3
            point = tip + (tip2 - tip) * t
            side = ((a + (b - a) * t - part + 180) % 360) - 180
            end = math.radians(part + side)
            root = math.radians(part + side * (sweep + (1 - sweep) * abs(side) / 180))
            low = phi_for(end, y + (y2 - y) * k, lift(end, 1, point))
            rows.append([hair_at(root + (end - root) * q**1.2, .02 + (low - .02) * q, lift(end, q, point)) for q in np.linspace(0, 1, steps)])
    rows.append(rows[0])
    hair.add(grid(rows), color, ink, bones="head", away=C)
    inner = [[np.array(C) + (p - np.array(C)) * (.92 if k < steps - 1 else 1) for k, p in enumerate(r)] for r in rows]
    hair.add(grid(inner), INSIDE, ink, bones="head", away=C)


# short at the sides and the back, round the ears
shell([(0, .235, 0), (45, .225, 0), (62, .2, 0), (70, .15, 0), (76, .108, 0), (82, .108, 0), (87, .15, 0), (100, .158, 0), (113, .12, 0), (125, .075, 0), (150, .05, 0), (180, .044, 0),
       (210, .05, 0), (235, .075, 0), (247, .12, 0), (260, .158, 0), (273, .15, 0), (278, .108, 0), (284, .108, 0), (290, .15, 0), (298, .2, 0), (315, .225, 0)],
      lambda a, q, point: .006 * (1 - q**6) + .0015, SHORT, 5)

# long on top, combed over from a parting on one side
PART = 24


def full(a, q, point):
    front, back = max(0, math.cos(a)), max(0, -math.cos(a))
    side = math.degrees((a - math.radians(PART) + math.pi) % TAU - math.pi)
    top = .034 + .012 * front - .004 * back
    hem = .017 + .012 * front
    out = hem + (top - hem) * (1 - q**2.4)
    # it rises from the parting before it falls
    out += .016 * math.exp(-((abs(side) - 34) / 26) ** 2) * front * math.sin(math.pi * min(1, q * 1.05))
    out -= .02 * math.exp(-(side / 8) ** 2) * front
    # waves, and locks that swell between the notches
    out += .004 * math.sin(a * 5 + 3 * q) * math.sin(math.pi * q)
    out += (.012 * point - .006) * step(.35, .9, q)
    return out + .01 * point * step(.8, 1, q)


shell([(24, .25, 0), (38, .226, 1), (43, .232, 0), (55, .196, 1), (61, .206, 0), (74, .15, 1), (81, .19, 0), (100, .15, 1), (108, .182, 0), (130, .124, 1), (139, .158, 0), (162, .104, 1), (172, .14, 0),
       (195, .104, 1), (205, .144, 0), (226, .124, 1), (235, .168, 0), (254, .15, 1), (262, .19, 0), (282, .142, 1), (291, .19, 0), (306, .176, 1), (314, .196, 0), (329, .2, 1), (336, .212, 0), (351, .216, 1), (357, .226, 0), (371, .234, 1), (376, .24, 0)],
      full, HAIR, 4, sweep=.45, part=PART)


def lock(points, width, thick):
    """A pointed lock over the rest: (degrees from the nose, degrees from the crown, how far off the rest)."""
    p = spline([hair_at(math.radians(a), math.radians(f), full(math.radians(a), min(1, f / 88), .5) + l) for a, f, l in points], 15)
    d = np.gradient(p, axis=0)
    rows = []
    for k, (q, t) in enumerate(zip(p, d)):
        u = k / 14
        out = q - np.array(C)
        out /= np.linalg.norm(out)
        side = np.cross(t, out)
        side /= np.linalg.norm(side)
        w = width * (min(1, .35 + u * 2.4) * (1 - u**2.6)) + 1e-5
        h = thick * (1 - u**2) + 1e-5
        rows.append([q - side * w, q - side * w * .6 + out * h * .8, q + out * h, q + side * w * .6 + out * h * .8, q + side * w, q - out * h * .5])
    hair.add(grid(rows, True, True), HAIR, 4, bones="head")




def fringe(tip, y, width, root):
    """A lock from the parting, over to one side, and down to its tip."""
    end = math.degrees(phi_for(math.radians(tip), y, .03))
    lock([(root + (tip - root) * u**.75, 16 + (end - 16) * u, -.008 + .0095 * min(1, u * 1.6) + .004 * u**3) for u in np.linspace(0, 1, 6)], width, .009)


# the fringe falls to both sides, the outer locks first
for tip, y, width, root in ((-62, .138, .021, 14), (74, .142, .02, 34), (-45, .155, .023, 15), (59, .157, .026, 32), (-26, .166, .024, 16), (41, .18, .025, 30), (-7, .185, .021, 18), (6, .212, .013, 20)):
    fringe(tip, y, width, root)
# two that won't lie down
lock([(200, 8, -.008), (176, 24, .002), (168, 42, .008), (166, 56, .02)], .026, .01)
lock([(300, 14, -.008), (272, 34, .002), (260, 54, .007), (255, 68, .017)], .026, .01)

# ---------------------------------------------------------------- neck and T-shirt
def trunk(p):
    y = p[1]
    up, chest = step(.9, 1.02, y), step(1.06, 1.18, y)
    return {"hips": 1 - up, "spine": up * (1 - chest), "chest": chest}


body.add(grid([ring(.06, .054, (0, 1.29, -.012), 24), ring(.051, .049, (0, 1.325, -.01), 24), ring(.048, .049, (0, 1.36, -.006), 24), ring(.048, .052, (0, 1.41, 0), 24)], True), SKIN, 5,
         bones=lambda p: {"chest": 1 - step(1.29, 1.32, p[1]), "neck": step(1.29, 1.32, p[1]) * (1 - step(1.36, 1.4, p[1])), "head": step(1.36, 1.4, p[1])})

TEE = [(.84, (.138, .1)), (.9, (.138, .1)), (.98, (.136, .1)), (1.1, (.137, .1)), (1.18, (.138, .098)), (1.24, (.132, .089)), (1.275, (.117, .079)), (1.302, (.092, .068)), (1.322, (.066, .059))]


def on_body(a, y, out=0):
    """On the T-shirt, `a` round from the front."""
    rx, rz = lerp(TEE, y)
    s, c = math.sin(a), math.cos(a)
    n = V(s / rx, 0, c / rz)
    n /= np.linalg.norm(n)
    # the neck is cut lower in front
    return V(math.copysign(abs(s) ** .93, s) * rx, y - .02 * step(1.26, 1.322, y) * max(0, c), math.copysign(abs(c) ** .93, c) * rz) + n * out


around = np.arange(48) / 48 * TAU
body.add(grid([[on_body(a, y) for a in around] for y in np.linspace(1.288, 1.322, 5)], True), CREAM, 6, bones=trunk)
collar = [[on_body(a, 1.318, .001), on_body(a, 1.324, .004), on_body(a, 1.334, .001) * (.97, 1, .97), on_body(a, 1.328, -.006)] for a in around]
collar.append(collar[0])
body.add(grid(collar), "#d9d3c2", 7, bones=trunk)

# ---------------------------------------------------------------- the hoodie
LOOSE = [(.77, (.153, .113)), (.8, (.157, .12)), (.822, (.158, .121)), (.838, (.164, .127)), (.87, (.168, .13)), (.94, (.163, .123)), (1.05, (.157, .115)), (1.15, (.154, .109)), (1.21, (.148, .101)), (1.25, (.136, .09)), (1.28, (.117, .08)), (1.31, (.09, .07))]


def hoodie(a, y, out=0):
    """On the hoodie, `a` round from the front. It hangs loose and gathers over the hem."""
    rx, rz = lerp(LOOSE, y)
    s, c = math.sin(a), math.cos(a)
    low = step(1.1, .88, y) * step(.822, .85, y)
    fold = low * (.0045 * math.sin(a * 5 + 1 + 9 * y) + .003 * math.sin(a * 11 - 14 * y))
    n = V(s / rx, 0, c / rz)
    n /= np.linalg.norm(n)
    return V(math.copysign(abs(s) ** .92, s) * rx, y, math.copysign(abs(c) ** .92, c) * rz) + n * (out + fold)


around = np.arange(60) / 60 * TAU
# the neck is cut low in front, under the hood
body.add(grid([[hoodie(a, y) - V(0, .06 * step(1.22, 1.31, y) * max(0, math.cos(a)) ** 1.5, 0) for a in around] for y in np.concatenate([[.822, .828, .838, .85, .87, .895], np.linspace(.92, 1.31, 22)])], True), NAVY, 11, bones=trunk)
body.add(grid([[hoodie(a, y, out) for a in around] for y, out in ((.824, -.006), (.822, .003), (.8, .003), (.782, .001), (.78, -.008), (.8, -.02))], True), RIB, 18, bones=trunk)
# one wide pocket in front, its openings on a slant
rows = []
for y in np.linspace(.855, .985, 9):
    w = lerp([(.85, .66), (.9, .66), (.925, .62), (.985, .36), (1, .3)], y)
    edge = .0 if y in (.855, .985) else .007
    rows.append([hoodie(w * k, y, .001 if abs(k) == 1 else .007) for k in (-1, -.97, -.7, -.35, 0, .35, .7, .97, 1)])
body.add(grid([[hoodie(math.atan2(p[0], p[2]), .853, .0) for p in rows[0]]] + rows + [[p * (1, 1, .93) for p in rows[-1]]]), NAVY, 19, bones=trunk, away=(0, .9, 0))

# the hood, lying round the neck and down the back
rows, rim = [], []
for a in np.arange(48) / 48 * TAU:
    c = math.cos(a)
    front, back = max(0, c) ** 3, max(0, -c)
    n = V(math.sin(a), 0, c)
    top = V(math.sin(a) * .067, 1.338 - .056 * front + .022 * back, c * .064 - .01 + .024 * front)
    base = hoodie(a, 1.262 - .036 * front - .1 * back**2.2, .002)
    out = top + n * (.022 + .034 * back) + V(0, -.004 - .008 * front, 0)
    rim.append([top * (.93, 1, .93) - V(0, .045, 0), top - n * .003 - V(0, .012, 0), top])
    # round in section, so no line is drawn along it
    rows.append(spline([top, top + n * (.009 + .012 * back) + V(0, .006 + .012 * back, 0), out, (out * .62 + base * .38) + n * (.007 + .022 * back), (out * .25 + base * .75) + n * (.006 + .017 * back) - V(0, .006 * back, 0), base], 14))
body.add(grid(rows + rows[:1]), NAVY, 21, bones=trunk, away=(0, 1.27, -.02))
body.add(grid(rim + rim[:1]), RIB, 21, bones=trunk)
for s, k in ((-1, "R"), (1, "L")):  # its cords
    way = [hoodie(s * lerp([(1.1, .3), (1.2, .27), (1.27, .2)], y), y, .007 + .005 * step(1.19, 1.23, y)) for y in (1.232, 1.195, 1.15, 1.1)]
    cord = lambda p, k=k: {"chest": step(1.19, 1.23, p[1]), "cord" + k: 1 - step(1.19, 1.23, p[1])}
    body.add(tube(way, .0036, 8, 10), CREAM, bones=cord)
    body.add(tube([way[-1] + V(0, .004, 0), way[-1] - V(0, .016, 0)], .005, 8, 3), CREAM, bones="cord" + k)


# ---------------------------------------------------------------- trousers and shoes
def leg_bones(k):
    def of(p):
        hip, knee = step(.62, .8, p[1]), step(.41, .5, p[1])
        return {"hips": hip, "leg" + k: (1 - hip) * knee, "shin" + k: (1 - hip) * (1 - knee)}
    return of


def seat_bones(p):
    hip, side = step(.62, .8, p[1]), min(1, max(0, .5 + p[0] / .12))
    return {"hips": hip, "legL": (1 - hip) * side, "legR": (1 - hip) * (1 - side)}


body.add(grid([ring(rx, rz, (0, y, 0), 36, .9) for y, rx, rz in ((.7, .05, .05), (.73, .1, .076), (.78, .122, .084), (.9, .116, .076))], True, True), STONE, 9, bones=seat_bones)
for s, k in ((-1, "R"), (1, "L")):
    def leg(y, k=1.0):
        rx, rz, cx = lerp([(.1, (.066, .079, .09)), (.2, (.067, .08, .089)), (.35, (.072, .085, .088)), (.5, (.079, .092, .088)), (.68, (.083, .1, .083)), (.74, (.079, .097, .078)), (.8, (.071, .084, .069)), (.84, (.066, .078, .064)), (.89, (.06, .072, .06))], y)
        out = []
        for i, a in enumerate(np.arange(32) / 32 * TAU):
            # soft folds, deeper where the cloth gathers over the shoe
            fold = 1 + .018 * step(.72, .4, y) * math.sin(a * 4 + 1 + s) + .035 * step(.3, .16, y) * step(.1, .15, y) * math.sin(y * 95 + a * 2)
            q = ring(rx * k, rz * k, n=32, power=lerp([(.1, .96), (.5, .9), (.72, .72), (.8, .85), (.89, .92)], y))[i] * fold
            out.append((q[0] + s * cx, y + .012 * step(.2, .1, y) * -math.cos(a), q[2] + lerp([(.1, -.012), (.3, -.002), (.5, .006), (.89, .002)], y)))
        return out
    body.add(grid([leg(y) for y in (*np.linspace(.1, .3, 13), .36, .42, .47, .52, .6, .67, .75, .8, .85, .89)], True), STONE, 9, bones=leg_bones(k))
    body.add(grid([leg(.1), leg(.106, .93), leg(.2, .8)], True), INSIDE, 9, bones=leg_bones(k))

    on = "foot" + k
    mid = lambda z: s * (.088 + max(0, z) * .1)
    FOOT = [(-.088, (.024, .05)), (-.08, (.038, .075)), (-.05, (.046, .105)), (-.01, (.049, .112)), (.03, (.053, .098)), (.07, (.058, .078)), (.11, (.058, .066)), (.145, (.048, .054)), (.165, (.03, .038)), (.172, (.01, .024))]
    shape = ((-1, 0), (-1.02, .3), (-.96, .62), (-.75, .88), (-.35, 1), (.35, 1), (.75, .88), (.96, .62), (1.02, .3), (1, 0))
    slab = lambda z, k=1.0, up=0.0: [(mid(z) + x * lerp(FOOT, z)[0] * k, .028 + y * lerp(FOOT, z)[1] * k + up, z) for x, y in shape]
    zs = [z for z, _ in FOOT]
    body.add(grid([slab(z) for z in sorted(zs + [.01, .05, .09, .13])], True, True), SHOE, 30, bones=on)
    sole = [[(mid(z) + x * (lerp(FOOT, z)[0] + .006), y + max(0, z - .1) * .12 * (1 if y < .01 else .5), z * 1.03) for x, y in ((-1, 0), (-1.03, .018), (-.98, .036), (.98, .036), (1.03, .018), (1, 0))] for z in zs]
    body.add(grid(sole, True, True), SOLE, 31, bones=on)
    # the collar round the ankle, a toe cap, laces, and a tab at the heel
    cuff = lambda y, rx, rz, z: ring(rx, rz, (s * .086, y, z), 24, .9)
    body.add(grid([cuff(.09, .049, .062, -.018), cuff(.15, .046, .056, -.018), cuff(.196, .049, .058, -.016), cuff(.204, .045, .054, -.016), cuff(.18, .036, .042, -.014)], True), SHOE, 32, bones=on)
    cap = [slab(z, 1.03) for z in (.112, .125, .14, .155, .165, .172)]
    body.add(grid([slab(.112, .95)] + cap + [slab(.173, .4)]), SHOE, 33, bones=on, away=(mid(.1), .03, .06))
    for z in (.036, .056, .076):
        body.add(tube([(mid(z) + x * lerp(FOOT, z)[0], .0315 + h * lerp(FOOT, z)[1], z) for x, h in ((-.62, .93), (-.3, 1.015), (.3, 1.015), (.62, .93))], .0045, 6, 9), STRAP, bones=on)
    body.add(grid([[(x * 1.0 + s * .086, y, -.018 - math.sqrt(max(0, 1 - (x / .049) ** 2)) * rz) for x in np.linspace(-.02, .02, 6)] for y, rz in ((.085, .0655), (.15, .0595), (.2, .0615))]), STRAP, bones=on, away=(s * .086, .14, 0))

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
    sleeve = []
    for t, rx, rz in ((-.1, .004, .006), (-.07, .028, .038), (.02, .05, .062), (.2, .057, .069), (.45, .057, .069), (.7, .056, .067), (.88, .055, .064), (1, .056, .063), (1.12, .055, .062), (1.3, .054, .061), (1.45, .055, .062), (1.58, .051, .057), (1.7, .054, .06), (1.8, .048, .053), (1.86, .035, .039)):
        r = turned(ring(rx, rz, n=28, power=.94), (0, 0, tilt)) + at(max(0, t)) + V(-s * .034, 0, 0) * max(0, 1 - max(0, t) * 2.4) ** 1.4
        if t < 0:
            r = r + V(-s * .012, .028, 0) * (-t * 10)
        # the cloth gathers towards the cuff
        r = r + V(0, 1, 0) * (.007 * step(1.2, 1.6, t) * step(1.86, 1.75, t) * np.sin(np.arange(28) / 28 * TAU * 2 + t * 9))[:, None]
        sleeve.append(r)
    body.add(grid(sleeve, True), NAVY, 12, bones=arm_bones)
    body.add(grid([tube_at(1.84, .033, .037), tube_at(1.87, .034, .038), tube_at(1.99, .031, .035), tube_at(2.01, .029, .033), tube_at(1.96, .022, .026)], True), RIB, 17, bones=arm_bones)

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
