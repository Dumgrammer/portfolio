"""
Karl, who walks around at /pier: the wire glasses, the swept black hair with
short sides, and the skin are from the photo in public/Karl.png, drawn the way
https://messenger.abeto.co/ draws people. About five and a half heads tall, a
face with a strong square jaw, small dark eyes, hardly a nose, loose clothes, and
big shoes.

  blender -b -P art/karl.py -- --out public/pier

Writes karl.glb. The bones are moved by pier/src/world/karl.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *
from mathutils.bvhtree import BVHTree

SKIN, CREASE, HAIR, SHORT = "#dba882", "#a8765f", "#35424c", "#2b363f"
SHIRT, EDGE, ROLL, CREAM, BAND = "#5e8068", "#527159", "#7d9b83", "#f1ecdd", "#dcd6c6"
JEANS, FOLD, TURNUP = "#46586c", "#36465a", "#6f8297"
SHOE, LACE, SOLE = "#f4f1e8", "#c9c3b4", "#d9a24a"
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
SPREAD = .6  # the arms are modeled held out by this much; karl.ts lets them down
for s, k in ((-1, "R"), (1, "L")):
    A = (s * .134, 1.243, -.004)
    E, W, H, F = [tuple(turned(p, (0, 0, s * SPREAD), A)) for p in ((s * .174, 1.012, -.012), (s * .197, .802, .026), (s * .2, .744, .037), (s * .203, .68, .049))]
    BONES |= {
        "arm" + k: ("chest", A, E),
        "fore" + k: ("arm" + k, E, W),
        "hand" + k: ("fore" + k, W, H),
        "fingers" + k: ("hand" + k, H, F),
        "leg" + k: ("hips", (s * .06, .85, 0), (s * .069, .46, .01)),
        "shin" + k: ("leg" + k, (s * .069, .46, .01), (s * .076, .1, -.012)),
        "foot" + k: ("shin" + k, (s * .076, .1, -.012), (s * .082, .03, .13)),
    }
RIG = rig(BONES)
body = Model("Karl", crease=44)
smooth = lambda x: x * x * (3 - 2 * x)
step = lambda a, b, x: smooth(min(1, max(0, (x - a) / (b - a))))


# ---------------------------------------------------------------- the head
SLICES = [  # height, half width, front, back
    (.002, (.02, .077, -.05)), (.005, (.033, .087, -.042)), (.012, (.047, .0985, -.022)), (.026, (.0625, .1045, .004)), (.041, (.0765, .1015, .028)), (.054, (.086, .1025, .047)),
    (.07, (.0912, .1015, .069)), (.1, (.0962, .101, .096)), (.13, (.1015, .102, .11)), (.165, (.1045, .105, .12)), (.195, (.104, .104, .123)), (.225, (.098, .098, .117)),
    (.254, (.085, .082, .101)), (.28, (.062, .056, .075)), (.296, (.037, .031, .046)), (.303, (.012, .008, .014)),
]
CHIN = SLICES[0][0]
SEG = 72


def face_z(x, y):
    """What stands out of the face: a small nose."""
    up = np.interp(y, [.057, .07, .09, .125], [0, 1, .5, 0])
    return .0125 * up * math.exp(-(x / .012) ** 2)


rows = []
for y in np.concatenate([np.linspace(CHIN, CHIN + .03, 14), np.linspace(CHIN + .036, .16, 32), np.linspace(.17, .303, 18)]):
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
stroke([(-.001, .072), (.0035, .0685), (.0085, .0695)], .0011, LINE)
stroke([(-.015, .0475), (0, .0455), (.0165, .0488)], .0012, "#5d3431")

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


body.add(grid([ring(.056, .05, (0, 1.29, -.012), 24), ring(.046, .046, (0, 1.325, -.01), 24), ring(.0425, .046, (0, 1.36, -.008), 24), ring(.044, .05, (0, 1.41, -.002), 24)], True), SKIN, 5,
         bones=lambda p: {"chest": 1 - step(1.29, 1.32, p[1]), "neck": step(1.29, 1.32, p[1]) * (1 - step(1.36, 1.4, p[1])), "head": step(1.36, 1.4, p[1])})
SHOULDERS = [(1.245, (.139, .087)), (1.275, (.124, .078)), (1.3, (.095, .068)), (1.322, (.066, .059))]
around = np.arange(56) / 56 * TAU


def garment(profile, fold=.003, dip=.02):
    """A surface round the body: `a` round from the front, `y` up, and how far out."""
    def at(a, y, out=0):
        rx, rz = lerp(profile, y)
        s, c = math.sin(a), math.cos(a)
        n = V(s / rx, 0, c / rz)
        n /= np.linalg.norm(n)
        loose = step(1.12, .9, y) * (fold * math.sin(a * 5 + 1 + 6 * y) + fold * .6 * math.sin(a * 9 - 9 * y))
        return V(math.copysign(abs(s) ** .93, s) * rx, y - dip * step(1.26, 1.322, y) * max(0, c), math.copysign(abs(c) ** .93, c) * rz) + n * (out + loose)
    return at


def across(at, y, x):
    """How far round the point `x` to the side is, at this height."""
    rx = at(math.pi / 2, y)[0]
    return math.copysign(math.asin(min(1, abs(x) / rx) ** (1 / .93)), x)


def panel(at, ys, left, right, out, color, ink, bones, n=9):
    """Something flat on the cloth, between two edges."""
    rows = []
    for y in ys:
        a, b = across(at, y, left(y)), across(at, y, right(y))
        rows.append([at(a, y, 0)] + [at(a + (b - a) * t, y, out) for t in np.linspace(0, 1, n)] + [at(b, y, 0)])
    body.add(grid([[p - V(0, 0, out) for p in rows[0]]] + rows + [[p - V(0, 0, out) for p in rows[-1]]]), color, ink, bones=bones, away=(0, ys[0], 0))


def collar_of(at, inner, outer, color, ink, lift=.012, bones=trunk):
    """A collar lying open, from the back of the neck down both fronts."""
    for s in (-1, 1):
        rows = []
        for t in np.linspace(0, 1, 22):
            (a, y), (b, z) = lerp(inner, t), lerp(outer, t)
            p, q = at(s * a, y, .004), at(s * b, z, .005)
            rows.append([p - V(0, .012, 0), p, (p * .7 + q * .3) + at(s * a, y, lift) - at(s * a, y, .002), (p * .3 + q * .7) + at(s * b, z, lift * .8) - at(s * b, z, .002), q + at(s * b, z, .004) - at(s * b, z, 0), at(s * b, z, .001)])
        body.add(grid(rows), color, ink + (s > 0), bones=bones, away=(0, 1.2, 0))


def neckband(at, color, top=1.334):
    rows = [[at(a, 1.318, .001), at(a, 1.324, .004), at(a, top, .002) * (.97, 1, .97), at(a, top - .006, -.006)] for a in around]
    body.add(grid(rows + rows[:1]), color, 7, bones=trunk)


def leg_bones(p):
    hip, knee = step(.62, .8, p[1]), step(.41, .5, p[1])
    left = step(-.03, .03, p[0])
    return {b + k: (1 - hip) * w * side for k, side in (("L", left), ("R", 1 - left)) for b, w in (("leg", knee), ("shin", 1 - knee))} | {"hips": hip}


def arm_at(k, t):
    """Along an arm: 0 the shoulder, 1 the elbow, 2 the wrist."""
    A, E, W = [np.array(BONES[n + k][1], float) for n in ("arm", "fore", "hand")]
    return A + (E - A) * t if t < 1 else E + (W - E) * (t - 1)


def arm_rings(k, rings, n=24, power=1):
    A, W = arm_at(k, 0), arm_at(k, 2)
    tilt = math.atan2(W[0] - A[0], A[1] - W[1])
    return [turned(ring(rx, rz, n=n, power=power), (0, 0, tilt)) + arm_at(k, t) for t, rx, rz in rings]


def tip_of(u):
    """How thick a finger is along its length: round at the end."""
    return (1 - .15 * u) * math.sqrt(max(.03, 1 - max(0, (u - .8) / .2) ** 2))


def arm_bones(k):
    A, E, W = [np.array(BONES[n + k][1], float) for n in ("arm", "fore", "hand")]
    d, f = (E - A) / np.linalg.norm(E - A), (W - E) / np.linalg.norm(W - E)
    def of(p):
        bend = step(-.045, .045, np.dot(p - E, d + f) / 2)
        wrist = step(-.045, .012, np.dot(p - W, f))
        return {"arm" + k: 1 - bend, "fore" + k: bend * (1 - wrist), "hand" + k: bend * wrist}
    return of


# ---------------------------------------------------------------- an open shirt over a T-shirt
on = garment([(.76, (.137, .102)), (.86, (.1345, .099)), (.98, (.1315, .096)), (1.1, (.136, .096)), (1.19, (.141, .092))] + SHOULDERS, .003, .034)
HEM = .79


def beside(p):
    """How far a point is out of the body, sideways: 1 on it."""
    rx, rz = lerp([(.76, (.137, .102)), (.98, (.1315, .096)), (1.19, (.141, .092))] + SHOULDERS, p[1])
    return math.hypot(p[0] / rx, p[2] / rz)


def shirt_bones(p):
    k = "R" if p[0] < 0 else "L"
    A, E = arm_at(k, 0), arm_at(k, 1)
    out = step(-.045, .06, np.dot(p - A, (E - A) / np.linalg.norm(E - A))) * step(1.05, 1.42, beside(p))
    return {b: w * (1 - out) for b, w in trunk(p).items()} | {"arm" + k: out}


# the sleeves grow out of the shirt, without a seam
sleeves = [grid(arm_rings(k, [(-.2, .008, .009), (-.17, .026, .028), (-.1, .041, .045), (0, .048, .053), (.2, .049, .054), (.5, .0475, .052), (.86, .046, .05)], 32), True, True) for k in "RL"]
near = lambda p: step(.045, .1, abs(p[0])) * step(1.1, 1.16, p[1]) * step(.17, .09, math.hypot(abs(p[0]) - .135, p[1] - 1.235))
shirt = fuse([grid([[on(a, y) for a in around] for y in np.linspace(HEM - .025, 1.35, 30)], True, True)] + sleeves, near)
shirt = keep(shirt, lambda p: p[1] - HEM)
shirt = keep(shirt, lambda p: 1.32 - p[1] - .034 * min(1, max(0, p[2] / .058)) if abs(p[0]) < .09 else 1)
body.add(shirt, SHIRT, 11, bones=shirt_bones)
body.add(grid([[on(a, HEM) for a in around], [on(a, HEM + .003, -.008) for a in around], [on(a, HEM + .07, -.02) for a in around]], True), INSIDE, 11, bones=trunk)
wide = lambda y: lerp([(.79, .062), (.95, .052), (1.12, .05), (1.24, .056), (1.32, .05)], y)
panel(on, np.linspace(.789, 1.318, 22), lambda y: -wide(y), lambda y: wide(y), .0045, CREAM, 6, trunk)
neckband(on, BAND, 1.33)
for s in (-1, 1):  # the edges, with their buttons
    panel(on, np.linspace(.788, 1.26, 18), lambda y: s * wide(y) + min(0, s * .02), lambda y: s * wide(y) + max(0, s * .02), .009, EDGE, 15 + s, trunk, 4)
    for y in (.86, .95, 1.04, 1.13) if s > 0 else ():
        a = across(on, y, wide(y) + .01)
        body.add(ball((.0045, .0045, .003), on(a, y, .0105), (0, a, 0), 10, 6), "#f1ecdd", bones=trunk)
collar_of(on, [(0, (math.pi, 1.348)), (.4, (1.8, 1.345)), (.65, (1.0, 1.325)), (1, (.5, 1.27))], [(0, (math.pi, 1.282)), (.4, (1.8, 1.278)), (.7, (1.05, 1.262)), (.85, (.82, 1.225)), (1, (.52, 1.262))], SHIRT, 19, .012)
panel(on, np.linspace(1.085, 1.165, 6), lambda y: .078, lambda y: .125, .004, SHIRT, 25, trunk, 5)

# jeans: narrow at the hips, loose at the knee, and gathered a little at the foot
LEG = [(.1, (.044, .051, .077, -.014)), (.2, (.0455, .054, .0765, -.015)), (.32, (.049, .059, .074, -.009)), (.46, (.0505, .06, .0695, .006)), (.58, (.0525, .067, .0645, .007)), (.7, (.0555, .076, .061, .003)), (.76, (.053, .077, .057, .001)), (.84, (.047, .072, .05, 0))]


def leg(s, y, k=1.0):
    rx, rz, cx, cz = lerp(LEG, y)
    out = ring(rx * k, rz * k, n=32, power=.95)
    a = np.arange(32) / 32 * TAU
    gather = .035 * step(.25, .16, y) * np.sin(y * 105 + np.sin(a + s) * 1.6) + .02 * math.exp(-((y - .45) / .045) ** 2) * np.sin(y * 85 + np.cos(a) * 2)
    return out * (1 + gather)[:, None] + V(s * cx, y, cz)


TURN = .125
legs = [grid([leg(s, y) for y in np.linspace(TURN - .02, .84, 60)], True, True) for s in (-1, 1)]
seat = grid([ring(rx, rz, (0, y, 0), 40, .92) for y, rx, rz in ((.695, .006, .03), (.712, .026, .052), (.74, .058, .068), (.775, .098, .077), (.82, .11, .08), (.9, .108, .078))], True, True)
near = lambda p: step(.62, .7, p[1]) * step(.09, .04, abs(p[0]))
jeans = keep(fuse([seat] + legs, near, .0065), lambda p: p[1] - TURN)
body.add(jeans, JEANS, 9, bones=leg_bones)
CLOTH = BVHTree.FromPolygons([Vector(p) for p in jeans[0]], jeans[1])


def fold(points, width, back=False):
    """A crease in the jeans: a dark stroke, thin at both ends."""
    p = spline(points, 12)
    w = [width * (1 - abs(2 * t - 1) ** 2) + .0002 for t in np.linspace(0, 1, 12)]
    d = -1 if back else 1
    lay = lambda x, y: (x, y, CLOTH.ray_cast(Vector((x, y, d)), Vector((0, 0, -d)))[0].z + d * .0012)
    body.add(grid([[lay(x, y + h * t) for (x, y), h in zip(p, w)] for t in (-1, 0, 1)]), FOLD, 9, bones=leg_bones, away=(0, .5, 0))


for s in (-1, 1):
    fold([(s * .014, .722), (s * .036, .716), (s * .066, .722)], .0026)
    fold([(s * .018, .7), (s * .034, .696), (s * .05, .699)], .002)
    fold([(s * .034, .468), (s * .056, .456), (s * .084, .463)], .0024)
    fold([(s * .108, .438), (s * .09, .43), (s * .068, .436)], .002)
    fold([(s * .045, .2), (s * .066, .19), (s * .096, .197)], .0024)
    fold([(s * .03, .455), (s * .055, .448), (s * .088, .457)], .0026, True)
    fold([(s * .025, .73), (s * .055, .715), (s * .085, .728)], .0026, True)

for s, k in ((-1, "R"), (1, "L")):
    body.add(grid([leg(s, TURN), leg(s, TURN + .005, .93), leg(s, TURN + .08, .8)], True), INSIDE, 9, bones=leg_bones)
    body.add(grid([leg(s, .12, 1.0), leg(s, .118, 1.07), leg(s, .152, 1.08), leg(s, .155, 1.0)], True), TURNUP, 8, bones=leg_bones)
    body.add(grid([ring(.034, .04, (s * .077, y, -.014), 20) for y in (.06, .2)], True), "#e9e4d6", bones="shin" + k)

    on = "foot" + k
    mid = lambda z: s * (.079 + max(0, z) * .1)
    FOOT = [(-.088, (.024, .05)), (-.08, (.038, .075)), (-.05, (.046, .105)), (-.01, (.049, .112)), (.03, (.053, .098)), (.07, (.058, .078)), (.11, (.058, .066)), (.145, (.048, .054)), (.165, (.03, .038)), (.172, (.01, .024))]
    shape = ((-1, 0), (-1.02, .3), (-.96, .62), (-.75, .88), (-.35, 1), (.35, 1), (.75, .88), (.96, .62), (1.02, .3), (1, 0))
    slab = lambda z, k=1.0, up=0.0: [(mid(z) + x * lerp(FOOT, z)[0] * k, .028 + y * lerp(FOOT, z)[1] * k + up, z) for x, y in shape]
    zs = [z for z, _ in FOOT]
    body.add(grid([slab(z) for z in sorted(zs + [.01, .05, .09, .13])], True, True), SHOE, 30, bones=on)
    sole = [[(mid(z) + x * (lerp(FOOT, z)[0] + .006), y + max(0, z - .1) * .12 * (1 if y < .01 else .5), z * 1.03) for x, y in ((-1, 0), (-1.03, .018), (-.98, .036), (.98, .036), (1.03, .018), (1, 0))] for z in zs]
    body.add(grid(sole, True, True), SOLE, 31, bones=on)
    cuff = lambda y, rx, rz, z: ring(rx, rz, (s * .077, y, z), 24, .9)
    body.add(grid([cuff(.085, .047, .06, -.018), cuff(.12, .043, .054, -.018), cuff(.124, .039, .05, -.018), cuff(.1, .034, .042, -.018)], True), SHOE, 30, bones=on)
    cap = [slab(z, 1.03) for z in (.112, .125, .14, .155, .165, .172)]
    body.add(grid([slab(.112, .95)] + cap + [slab(.173, .4)]), SHOE, 33, bones=on, away=(mid(.1), .03, .06))
    for z in (.036, .056, .076):
        body.add(tube([(mid(z) + x * lerp(FOOT, z)[0], .0315 + h * lerp(FOOT, z)[1], z) for x, h in ((-.62, .93), (-.3, 1.015), (.3, 1.015), (.62, .93))], .0045, 6, 9), LACE, bones=on)

    # the sleeve is rolled up to just above the elbow
    roll = arm_rings(k, [(.84, .041, .045), (.775, .0475, .052), (.79, .051, .0555), (.95, .0505, .055), (.965, .048, .052), (.94, .04, .044), (.8, .036, .04)], 28)
    body.add(grid(roll, True), ROLL, 26, bones="arm" + k)

    # arm and palm in one, so there is no step at the wrist
    W, tip = [np.array(p, float) for p in BONES["hand" + k][1:]]
    down = (tip - W) / np.linalg.norm(tip - W)
    fwd = V(0, 0, 1) - down * down[2]
    fwd /= np.linalg.norm(fwd)
    side = np.cross(down, fwd)
    side *= np.sign(side[0])
    P = lambda d, f, i: W + down * d + fwd * f - side * s * i  # `i` is towards the palm
    FORE = [(.8, (.032, .035)), (1, (.0325, .0355)), (1.3, (.032, .0355)), (1.65, (.0265, .029)), (1.9, (.0215, .0245))]
    rows = arm_rings(k, [(t, *lerp(FORE, t)) for t in (.8, .86, .9, .94, .97, 1, 1.03, 1.06, 1.1, 1.15, 1.22, 1.32, 1.45, 1.6, 1.75, 1.88)])
    a = np.arange(24) / 24 * TAU
    for d, w, h, f in ((-.008, .0225, .019, 0), (.008, .026, .0175, .001), (.026, .0325, .0165, .002), (.045, .0365, .0155, .002), (.06, .0365, .0145, .001), (.07, .032, .011, .001)):
        rows.append([P(d, f + w * math.cos(q), -s * h * math.sin(q)) for q in a])
    body.add(grid(rows, True, True), SKIN, 13, bones=arm_bones(k))
    # open fingers, a little apart; karl.ts curls them
    for f, lean, long in ((.0275, .07, .05), (.0098, .02, .058), (-.0082, -.03, .054), (-.0252, -.09, .043)):
        pts = [P(.05, f, 0), P(.064 + long * .35, f + lean * long * .35, .001), P(.064 + long * .7, f + lean * long * .75, .003), P(.064 + long, f + lean * long * 1.1, .007)]
        body.add(tube(pts, lambda u: .0102 * tip_of(u), 10, 14), SKIN, 13, bones=lambda p: {"fingers" + k: step(.05, .075, np.dot(p - W, down)), "hand" + k: 1 - step(.05, .075, np.dot(p - W, down))})
    body.add(tube([P(.002, .012, .003), P(.022, .032, .008), P(.042, .044, .013), P(.064, .049, .016)], lambda u: .0118 * tip_of(u), 10, 14), SKIN, 13, bones="hand" + k)

body.build(RIG)
hair.build(RIG)
export("karl")
