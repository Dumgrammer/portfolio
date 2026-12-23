"""
Karl, who walks around at /pier, after the photo in public/Karl.png: round
glasses, parted black hair, a black uniform with gold buttons, and a haori
that is hexagons on one side and red on the other.

  blender -b -P art/karl.py -- --out public/pier

Writes karl.glb. The bones are moved by pier/src/world/karl.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SKIN, HAIR, CLOTH, WHITE, GOLD, RED = "#dba882", "#2c3640", "#3b4652", "#f2f1e8", "#f0b93f", "#cc4250"
LINE = "#1b2128"
HEAD_Y = 1.415  # the chin

BONES = {
    "hips": (None, (0, .93, 0), (0, 1.03, 0)),
    "spine": ("hips", (0, 1.03, 0), (0, 1.18, 0)),
    "chest": ("spine", (0, 1.18, 0), (0, 1.36, 0)),
    "neck": ("chest", (0, 1.36, -.005), (0, 1.44, 0)),
    "head": ("neck", (0, 1.44, 0), (0, 1.75, 0)),
    "eyes": ("head", (0, HEAD_Y + .127, .08), (0, HEAD_Y + .127, .14)),
}
for s, k in ((-1, "R"), (1, "L")):
    BONES |= {
        "arm" + k: ("chest", (s * .135, 1.335, 0), (s * .205, 1.1, -.01)),
        "fore" + k: ("arm" + k, (s * .205, 1.1, -.01), (s * .245, .885, .03)),
        "hand" + k: ("fore" + k, (s * .245, .885, .03), (s * .255, .78, .05)),
        "leg" + k: ("hips", (s * .07, .92, 0), (s * .078, .5, .012)),
        "shin" + k: ("leg" + k, (s * .078, .5, .012), (s * .08, .09, -.012)),
        "foot" + k: ("shin" + k, (s * .08, .09, -.012), (s * .083, .02, .13)),
        "coat" + k: ("hips", (s * .1, .95, 0), (s * .16, .52, 0)),
    }
RIG = rig(BONES)
body = Model("Karl", crease=44)


# ---------------------------------------------------------------- the head
SLICES = [  # height, half width, front, back
    (0, (.005, .062, -.056)), (.003, (.017, .076, -.046)), (.01, (.034, .0855, -.022)), (.024, (.052, .0905, .002)), (.045, (.069, .092, .034)), (.072, (.084, .092, .064)),
    (.1, (.094, .092, .088)), (.13, (.1, .092, .104)), (.16, (.103, .094, .114)), (.19, (.104, .095, .118)), (.22, (.1, .091, .115)),
    (.248, (.088, .078, .1)), (.27, (.068, .056, .078)), (.285, (.044, .034, .05)), (.292, (.012, .008, .014)),
]
SEG = 72


def face_z(x, y):
    """What stands out of the face: a nose, and hollows for the eyes."""
    up = np.interp(y, [.078, .086, .112, .15], [0, 1, .55, 0])
    nose = .021 * up * math.exp(-(x / (.0075 + .006 * np.interp(y, [.08, .15], [1, .3]))) ** 2)
    socket = -.005 * math.exp(-((abs(x) - .042) / .02) ** 2 - ((y - .13) / .015) ** 2)
    lips = .0025 * math.exp(-(x / .018) ** 2 - ((y - .046) / .01) ** 2)
    return nose + socket + lips


rows = []
for y in np.concatenate([np.linspace(0, .03, 12), np.linspace(.036, .16, 32), np.linspace(.17, .292, 18)]):
    w, f, b = lerp(SLICES, y)
    row = []
    for a in np.arange(SEG) / SEG * TAU - math.pi:
        x = w * math.copysign(abs(math.sin(a)) ** .92, math.sin(a))
        c = math.cos(a)
        # the jaw is widest further forward, towards the chin
        mid = max(0, (f - b) / 2)
        z = mid + (f - mid) * c**.86 if c > 0 else mid - (b + mid) * (-c) ** .95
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


def oval(cx, cy, rx, ry, color, out, bone="head", top=9):
    """Cut off flat at `top`, where the lid is."""
    a = np.linspace(-1, 1, 11)
    h = ry * np.sqrt(np.maximum(0, 1 - a**2))
    drawn([(cx + rx * t, min(cy + k, top)) for t, k in zip(a, h)], [(cx + rx * t, cy - k) for t, k in zip(a, h)], color, out, bone)


for s in (-1, 1):
    cx, cy = s * .043, .1275
    t = np.linspace(-1, 1, 11)  # from the nose outwards
    lid = [(cx + s * .0215 * k, cy + .0115 - .0085 * k * k + .0035 * k) for k in t]
    low = [(cx + s * .0195 * k, cy - .0105 + .0085 * k * k + .0015 * k) for k in t]
    drawn(lid, low, "#f6f1e6", .0012, "eyes")
    oval(cx - s * .001, cy + .0005, .0095, .0128, "#2a211f", .0018, "eyes", cy + .0115)
    oval(cx - s * .0035, cy + .0055, .0025, .003, "#ffffff", .0024, "eyes")
    thick = [.0014 + .0036 * (k + 1) / 2 + .001 * (1 - k * k) for k in t]
    drawn([(x, y + h) for (x, y), h in zip(lid, thick)], [(x + (s * .004 if i == 10 else 0), y - .0012) for i, (x, y) in enumerate(lid)], LINE, .003, "eyes")
    # brows: thick at the nose, sharp at the temple
    brow = [(cx + s * (.001 + .0265 * k), cy + .0335 + .0045 * k - .006 * k * k) for k in t]
    drawn([(x, y + .0042 * (1 - .75 * max(0, k))) for (x, y), k in zip(brow, t)], [(x, y - .0036 * (1 - .9 * max(0, k))) for (x, y), k in zip(brow, t)], HAIR, .0016)
# the mouth, a line with a trace of a smile, and the shade under the lip
t = np.linspace(-1, 1, 11)
mouth = [(.0185 * k + .001, .0475 + .0034 * k * k + .0008 * k) for k in t]
drawn([(x, y + .0013 * (1.15 - k * k)) for (x, y), k in zip(mouth, t)], [(x, y - .0013 * (1.15 - k * k)) for (x, y), k in zip(mouth, t)], "#6d3a33", .0012)
drawn([(.007 * k, .0375) for k in t], [(.007 * k, .0375 - .0018 * (1.05 - k * k)) for k in t], "#b9806a", .001)

for s in (-1, 1):  # ears
    out = [(0, .038), (.012, .036), (.02, .024), (.021, .008), (.014, -.012), (.006, -.026), (0, -.03)]
    base = V(s * .097, HEAD_Y + .118, -.012)
    outer = [base + V(s * x * .75, y, -x * .9) for x, y in out]
    root = [base + V(-s * .008, y * .9, .01) for x, y in out]
    back = [base + V(s * x * .3, y * .9, -x - .012) for x, y in out]
    body.add(grid([root, outer, back]), SKIN, 2, bones="head")
    hollow = [base + V(s * (x * .5 + .0015), y * .62 + .004, -x * .5 + .004) for x, y in out]
    body.add(grid([[(a + b) / 2 + V(s * .002, 0, .003) for a, b in zip(root, outer)], hollow]), "#b9806a", 2, bones="head")

# glasses
for s in (-1, 1):
    x, y, z = s * .0445, HEAD_Y + .124, .1105
    body.add(torus(.0335, .0024, (x, y, z), (0, s * .2, 0), 40, 6), LINE, 3, bones="head")
    body.add(tube([(s * .0775, y + .006, z - .007), (s * .1, y + .008, .07), (s * .106, y + .006, -.005)], .002, 6), LINE, 3, bones="head")
body.add(tube([(-.0115, HEAD_Y + .13, .1135), (0, HEAD_Y + .134, .117), (.0115, HEAD_Y + .13, .1135)], .0022, 6), LINE, 3, bones="head")

# ---------------------------------------------------------------- hair
C = Vector((0, HEAD_Y + .165, -.012))


def skull(theta, phi):
    d = Vector((math.sin(phi) * math.sin(theta), math.cos(phi), math.sin(phi) * math.cos(theta)))
    hit = TREE.ray_cast(C + d * .4, -d)[0]
    return d, (hit - C).length if hit else .1


def hair_at(theta, phi, lift):
    d, r = skull(theta, phi)
    return np.array(C + d * (r + lift))


def phi_for(theta, y, lift):
    lo, hi = .2, 3.0
    for _ in range(18):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if hair_at(theta, mid, lift)[1] > y + HEAD_Y else (lo, mid)
    return lo


# the edge of the hair all the way round, in degrees from the nose: points hang
# down (True) from notches between them (False); parted a little to one side
PART = 13
EDGE = [(13, .25, 0), (25, .186, 1), (29, .214, 0), (43, .166, 1), (47, .2, 0), (60, .15, 1), (65, .186, 0), (77, .1, 1), (85, .165, 0),
        (104, .168, 0), (114, .118, 1), (119, .138, 0), (130, .066, 1), (136, .096, 0), (148, .038, 1), (154, .07, 0), (166, .02, 1), (172, .056, 0), (182, .012, 1), (188, .052, 0),
        (198, .022, 1), (205, .068, 0), (214, .038, 1), (222, .094, 0), (231, .066, 1), (240, .136, 0), (247, .118, 1), (256, .168, 0),
        (275, .165, 0), (283, .1, 1), (294, .184, 0), (301, .148, 1), (311, .202, 0), (321, .164, 1), (328, .212, 0), (341, .176, 1), (347, .222, 0), (359, .192, 1), (364, .228, 0), (369, .218, 1)]
cols = []
for i, (a, y, tip) in enumerate(EDGE):
    b, y2, tip2 = EDGE[(i + 1) % len(EDGE)]
    b += 360 if b < a else 0
    for t in np.linspace(0, 1, 5)[:-1]:
        # locks bow out towards their point
        k = t**1.25 if tip2 else 1 - (1 - t) ** 1.25
        cols.append((a + (b - a) * t, y + (y2 - y) * k, tip + (tip2 - tip) * t))
STEPS = 13
rows = []
for a, y, point in cols:
    front = max(0, math.cos(math.radians(a)))
    side = ((a - PART + 180) % 360) - 180  # away from the parting
    a = PART + side
    root = PART + side * (1 - .42 * front)
    lift = .017 + .012 * front
    end = phi_for(math.radians(a), y, lift)
    row = []
    for s in np.linspace(0, 1, STEPS):
        theta = math.radians(root + (a - root) * s**1.3)
        crown = .029 + .007 * math.cos(math.radians(a - 190))
        thick = crown + (lift - crown) * s**1.6
        # each lock is a ridge, folded at the notches
        thick += (.015 * point - .007) * min(1, s * 1.2) ** 1.2 * (1 if s < .9 else .8)
        # the part is a shallow valley
        thick -= .016 * math.exp(-(side / 9) ** 2) * front * (1 - s * .4)
        if s == 1:
            thick = lift - .004 if front > .3 else .007
        row.append(hair_at(theta, .02 + (end - .02) * s, thick))
    rows.append(row)
rows.append(rows[0])
body.add(grid(rows), HAIR, 4, bones="head", away=C)
# the underside, so a lock has a thickness
inner = [[np.array(C) + (p - np.array(C)) * (.93 if k < STEPS - 1 else 1) for k, p in enumerate(r)] for r in rows]
body.add(grid(inner), "#222a33", 4, bones="head", away=C)


def lock(points, width, thick, color=HAIR, ink=None):
    """A pointed lock over the rest: (degrees from the nose, height 0..1 from crown down, lift)."""
    p = spline([hair_at(math.radians(a), f * math.pi / 2, l) for a, f, l in points], 9)
    d = np.gradient(p, axis=0)
    rows = []
    for k, (q, t) in enumerate(zip(p, d)):
        u = k / 8
        out = q - np.array(C)
        out /= np.linalg.norm(out)
        side = np.cross(t, out)
        side /= np.linalg.norm(side)
        w = width * (min(1, .45 + u * 2.2) * (1 - u**2.4)) + 1e-5
        h = thick * (1 - u**2) + 1e-5
        rows.append([q - side * w, q + out * h, q + side * w, q - out * h * .5])
    body.add(grid(rows, True, True), color, ink, bones="head")


# a few at the crown that won't lie down
for pts, w in (([(200, .1, .014), (150, .1, .034), (100, .3, .04)], .024), ([(180, .16, .014), (190, .3, .036), (196, .52, .04)], .026), ([(40, .08, .016), (-30, .16, .036), (-62, .4, .036)], .024)):
    lock(pts, w, .013, ink=4)

# ---------------------------------------------------------------- neck and uniform
smooth = lambda x: x * x * (3 - 2 * x)
step = lambda a, b, x: smooth(min(1, max(0, (x - a) / (b - a))))


def trunk(p):
    y = p[1]
    up, chest = step(.97, 1.08, y), step(1.12, 1.24, y)
    return {"hips": 1 - up, "spine": up * (1 - chest), "chest": chest}


body.add(grid([ring(.043, .046, (0, 1.36, -.012), 20), ring(.037, .04, (0, 1.4, -.006), 20), ring(.036, .042, (0, 1.455, .002), 20)], True), SKIN, 5,
         bones=lambda p: {"neck": 1 - step(1.42, 1.46, p[1]), "head": step(1.42, 1.46, p[1])})
TORSO = [(.94, (.112, .084)), (1.0, (.106, .078)), (1.08, (.112, .08)), (1.18, (.128, .088)), (1.26, (.138, .089)), (1.315, (.134, .08)), (1.35, (.105, .066)), (1.375, (.062, .054))]
body.add(grid([ring(*lerp(TORSO, y), (0, y, 0), 32, .92) for y in np.linspace(.94, 1.375, 16)], True), CLOTH, 6, bones=trunk)
collar = lambda y: ring(.05 + (1.42 - y) * .12, .052 + (1.42 - y) * .1, (0, y - .004, -.003), 24)
body.add(grid([collar(1.362), collar(1.412)], True), CLOTH, 7, bones="neck")
body.add(grid([collar(1.41) * (1.02, 1, 1.02), collar(1.422) * (1.02, 1, 1.02), collar(1.422) * (.94, 1, .94)], True), WHITE, 8, bones="neck")
front = lambda y: lerp(TORSO, y)[1]
body.add(grid([[(x, y, front(y) * (1 - abs(x) * 1.5) + .0035) for x in (-.002, .013)] for y in np.linspace(1.0, 1.36, 14)]), "#2a333d", 6, bones=trunk, away=(0, 1.2, 0))
for y in (1.045, 1.12, 1.195, 1.27, 1.335):
    body.add(ball((.0095, .0095, .006), (0, y, front(y) + .003), n=14, m=8), GOLD, bones=trunk)
body.add(grid([ring(*(lerp(TORSO, y) + .006), (0, y, 0), 32, .92) for y in (.95, .992)], True), WHITE, bones=trunk)
body.add(box((.036, .05, .012), (0, .971, .094)), "#dcdccf", bones=trunk)


# ---------------------------------------------------------------- legs
def leg_bones(k):
    def of(p):
        hip, knee = step(.86, .97, p[1]), step(.44, .56, p[1])
        return {"hips": hip, "leg" + k: (1 - hip) * knee, "shin" + k: (1 - hip) * (1 - knee)}
    return of


for s, k in ((-1, "R"), (1, "L")):
    def pleated(y):
        rx, rz, cx, cz = lerp([(.27, (.05, .056, .08, .0)), (.31, (.083, .09, .082, .006)), (.42, (.092, .1, .084, .012)), (.6, (.09, .096, .078, .01)), (.8, (.083, .09, .066, .002)), (.955, (.066, .082, .056, 0))], y)
        out = []
        for i, p in enumerate(ring(rx, rz, n=28, power=.92)):
            fold = 1 + (.045 if i % 4 == 0 else -.02) * step(.95, .5, y) * step(.27, .36, y)
            out.append((p[0] * fold + s * cx, y, p[2] * fold + cz))
        return out
    body.add(grid([pleated(y) for y in (.27, .29, .32, .37, .45, .55, .65, .75, .85, .955)], True), CLOTH, 9 if s < 0 else 10, bones=leg_bones(k))
    shin = lambda y: ring(*lerp([(.07, (.032, .036)), (.15, (.034, .038)), (.3, (.046, .05))], y), (s * .08, y, lerp([(.07, -.012), (.3, .0)], y)), 18)
    for a, b in ((.235, .3), (.17, .235), (.075, .17)):
        body.add(grid([shin(a), shin(b)], True), WHITE, bones="shin" + k)
    # shoes: a sole, a rounded toe, and a strap
    foot = []
    for z, w, h in ((-.062, .02, .05), (-.054, .031, .07), (-.02, .036, .082), (.02, .038, .076), (.06, .041, .058), (.1, .041, .046), (.13, .032, .036), (.144, .014, .026)):
        foot.append([(s * (.082 + max(0, z) * .06) + x * w, .02 + y * h, z) for x, y in ((-1, 0), (-1, .5), (-.72, .9), (-.25, 1), (.25, 1), (.72, .9), (1, .5), (1, 0))])
    on = "foot" + k
    body.add(grid(foot, True, True), "#4a5866", bones=on)
    sole = [[(s * (.082 + max(0, z) * .06) + x * (w + .004), y, z * 1.04) for x, y in ((-1, 0), (-1, .022), (1, .022), (1, 0))] for z, w in ((-.066, .02), (-.05, .034), (0, .038), (.06, .043), (.11, .041), (.138, .028), (.148, .012))]
    body.add(grid(sole, True, True), WHITE, bones=on)
    body.add(grid([[(p[0], p[1] + .004, p[2]) for p in foot[3]], [(p[0], p[1] + .004, p[2]) for p in foot[4]]]), RED if s > 0 else "#3f9a68", bones=on)


# ---------------------------------------------------------------- the haori
patterned = Model("KarlHexagons", "hexagons", crease=30)
COAT = [(1.405, (.058, .058)), (1.385, (.098, .07)), (1.36, (.134, .083)), (1.32, (.152, .094)), (1.24, (.156, .104)), (1.1, (.154, .112)), (.95, (.165, .126)), (.75, (.182, .144)), (.5, (.2, .16))]


def coat_bones(s, k):
    other = "L" if k == "R" else "R"
    def of(p):
        low = step(.98, .78, p[1])
        w = {b: x * (1 - low) for b, x in trunk(p).items()}
        # the back hangs between both sides
        mine = min(1, .5 + abs(p[0]) / .16)
        w["coat" + k] = low * mine
        w["coat" + other] = low * (1 - mine)
        return w
    return of


for s, k in ((-1, "R"), (1, "L")):
    into = patterned if s < 0 else body
    rows, uvs = [], []
    ys = np.concatenate([[1.405, 1.392, 1.376, 1.355, 1.325], np.linspace(1.28, .5, 13)])
    for y in ys:
        rx, rz = lerp(COAT[::-1], y)
        a0 = lerp([(.5, .5), (.95, .4), (1.2, .42), (1.35, .62), (1.405, 1.0)], y)
        row = []
        for i in range(25):
            t = i / 24
            a = a0 + (math.pi - a0) * t
            hem = step(1.2, .5, y)
            # sharp pleats that open towards the hem
            fold = 1 + hem * (.075 if i % 6 == 3 else -.015 if i % 6 == 0 else .02) * (0 if i == 24 else 1)
            row.append((s * math.sin(a) * rx * fold, y + (.012 * math.cos(a) if y < .55 else 0), math.cos(a) * rz * fold))
            uvs.append((t * 2.3, (1.41 - y) * 3.4))
        rows.append(row)
    into.add(grid(rows), RED, 11, bones=coat_bones(s, k), uv=uvs, away=(0, 1, 0))
    # inside, and the band along the opening
    body.add(grid([[(p[0] * .965, p[1] + .002, p[2] * .965) for p in r] for r in rows[4:]]), "#8f3140" if s > 0 else "#2c6a4c", 11, bones=coat_bones(s, k))
    band = [[np.array(r[0]) * (1.03, 1, 1.03) + V(-s * .006, 0, .003), np.array(r[0]) * (1, 1, 1) + V(s * .012, 0, .008), np.array(r[1]) * (1.04, 1, 1.04) + V(s * .004, 0, .002)] for r in rows]
    body.add(grid(band), "#a93342" if s > 0 else "#2f7f59", bones=coat_bones(s, k), away=(0, 1, 0))

    # ---------------------------------------------------------------- arms
    A, E, W = [np.array(BONES[n + k][1], float) for n in ("arm", "fore", "hand")]

    def arm_bones(p, A=A, E=E, W=W, k=k):
        d = (W - A) / np.linalg.norm(W - A)
        t = np.dot(np.array(p) - A, d)
        e = np.dot(E - A, d)
        bend = step(e - .035, e + .035, t)
        top = step(-.02, .045, t)
        return {"chest": 1 - top, "arm" + k: top * (1 - bend), "fore" + k: top * bend}

    def at(t):
        """Along the arm: 0 the shoulder, 1 the elbow, 2 the wrist."""
        return A + (E - A) * t if t < 1 else E + (W - E) * (t - 1)

    tilt = math.atan2(W[0] - A[0], A[1] - W[1])
    sleeve, uvs = [], []
    n = 20
    for t, rx, rz, drop in ((-.02, .004, .006, 0), (.0, .03, .044, 0), (.06, .046, .064, 0), (.25, .054, .072, 0), (.5, .054, .074, 0), (.75, .057, .078, 0), (.95, .06, .083, -.002), (1.08, .064, .088, -.004), (1.3, .069, .098, -.008), (1.55, .073, .11, -.014), (1.72, .074, .118, -.018)):
        c = at(max(0, t)) + V(-s * .022, -.006, 0) * max(0, 1 - t * 8)
        r = ring(rx, rz, n=n, power=.9)
        for i in range(n):
            crease = .05 if (i + int(t * 6)) % 5 == 0 and .3 < t < 1.6 else 0
            r[i] *= 1 + crease - (.02 if crease == 0 and t > .3 else 0)
        r = turned(r, (0, 0, tilt)) + c + V(0, 0, drop)
        r = np.vstack([r, r[:1]])
        sleeve.append(r)
        uvs += [(i / n * 1.7, (t + .2) * .95) for i in range(n + 1)]
    into.add(grid(sleeve), RED, 12, bones=arm_bones, uv=uvs, away=(A + W) / 2)
    mid = sleeve[-1].mean(0)
    body.add(grid([sleeve[-1], mid + (sleeve[-1] - mid) * .93, mid + (sleeve[-3] - sleeve[-3].mean(0)) * .8 + (sleeve[-3].mean(0) - mid)]), "#8f3140" if s > 0 else "#2c6a4c", 12, bones=arm_bones)
    # the uniform's own sleeve and a white cuff
    cuff = lambda t, r: turned(ring(r * .92, r * 1.1, n=16), (0, 0, tilt)) + at(t)
    body.add(grid([cuff(1.3, .037), cuff(1.86, .031)], True), CLOTH, bones="fore" + k)
    body.add(grid([cuff(1.84, .035), cuff(1.97, .034), cuff(1.97, .026)], True), WHITE, bones="fore" + k)

    # the hand: a palm, four fingers, and a thumb
    down = np.array(BONES["hand" + k][2], float) - W
    down /= np.linalg.norm(down)
    fwd = V(0, 0, 1) - down * down[2]
    fwd /= np.linalg.norm(fwd)
    inw = np.cross(down, fwd) * (1 if np.cross(down, fwd)[0] * -s > 0 else -1)
    P = lambda d, f, i: W + down * d + fwd * f + inw * i
    palm = []
    for d, w, h, f in ((-.03, .018, .017, 0), (.005, .021, .016, 0), (.03, .031, .0145, .002), (.058, .034, .013, .002), (.07, .031, .0115, .002)):
        palm.append([P(d, f + w * math.cos(a), h * math.sin(a)) for a in np.arange(12) / 12 * TAU])
    hand = "hand" + k
    body.add(grid(palm, True, True), SKIN, 13, bones=hand)
    for j, (f, long) in enumerate(((.026, .046), (.0095, .054), (-.0075, .051), (-.0225, .041))):
        pts = [P(.056, f, 0), P(.07 + long * .4, f * 1.02, .003), P(.066 + long * .8, f, .013), P(.062 + long * 1.05, f * .97, .024)]
        body.add(tube(pts, lambda u: .0088 * (1 - .32 * u**3), 8, 8), SKIN, 14 + j % 2, bones=hand)
    body.add(tube([P(.008, .018, .004), P(.03, .04, .012), P(.052, .046, .02), P(.068, .044, .024)], lambda u: .0098 * (1 - .3 * u**3), 8, 9), SKIN, 16, bones=hand)

body.build(RIG)
patterned.build(RIG)
export("karl")
