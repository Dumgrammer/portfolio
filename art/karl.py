"""
Karl, who walks around at /pier, drawn the way https://messenger.abeto.co/ draws
people: a mouth that is one line, straight brows, a clear profile, loose clothes,
and big shoes. Karl picked the height and the blue work jacket from one page of
choices, and from another the oval face, the smiling eyes, the hair parted in the
middle, the round wire glasses, and the headphones.

  blender -b -P art/karl.py -- --out public/pier

Writes karl.glb. The bones are moved by pier/src/world/karl.ts.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cel import *
from mathutils.bvhtree import BVHTree

SKIN, HAIR, SHORT = "#dba882", "#35424c", "#2b363f"
JACKET, EDGE, CREAM, BAND = "#3f86b8", "#34739f", "#f1ecdd", "#dcd6c6"
TROUSERS, TURNUP, WHITE = "#a8976f", "#c4b48c", "#f3f1e8"
SHOE, SOLE, STRAP, PATCH = "#f3f1e8", "#3f7fae", "#8fb6d2", "#e3a63f"
LINE, INSIDE = "#1b2128", "#2f3b45"
HEAD_Y = 1.332  # the chin

BONES = {
    "hips": (None, (0, .86, 0), (0, .97, 0)),
    "spine": ("hips", (0, .97, 0), (0, 1.12, 0)),
    "chest": ("spine", (0, 1.12, 0), (0, 1.3, 0)),
    "neck": ("chest", (0, 1.3, -.008), (0, 1.38, -.004)),
    "head": ("neck", (0, 1.38, -.004), (0, 1.68, 0)),
}
SPREAD = .6  # the arms are modeled held out by this much; karl.ts lets them down
for s, k in ((-1, "R"), (1, "L")):
    A = (s * .124, 1.236, -.004)
    E, W, H, F = [tuple(turned(p, (0, 0, s * SPREAD), A)) for p in ((s * .17, 1.012, -.014), (s * .194, .802, .022), (s * .197, .744, .033), (s * .2, .68, .045))]
    BONES |= {
        "arm" + k: ("chest", A, E),
        "fore" + k: ("arm" + k, E, W),
        "hand" + k: ("fore" + k, W, H),
        "fingers" + k: ("hand" + k, H, F),
        "leg" + k: ("hips", (s * .06, .85, 0), (s * .069, .46, .01)),
        "shin" + k: ("leg" + k, (s * .069, .46, .01), (s * .076, .1, -.012)),
        "foot" + k: ("shin" + k, (s * .076, .1, -.012), (s * .082, .03, .13)),
    }
body = Model("Karl", crease=44)
smooth = lambda x: x * x * (3 - 2 * x)
step = lambda a, b, x: smooth(min(1, max(0, (x - a) / (b - a))))


# ---------------------------------------------------------------- the head
# everything is measured from the middle, `a = |x|`, so both halves are the same to the last corner
face, hair = Model("KarlFace", crease=50), Model("KarlHair", crease=60)
bump = lambda x, y, cx, cy, sx, sy: math.exp(-((x - cx) / sx) ** 2 - ((y - cy) / sy) ** 2)
FACE = 1
# the underside runs back from the chin to the corner of the jaw, and then up to the ear
SLICES = [  # height, half width, front, back
    (0, (.015, .068, -.044)), (.004, (.0285, .0785, -.036)), (.013, (.0425, .0865, -.018)), (.03, (.0605, .0925, .008)), (.05, (.077, .096, .034)), (.072, (.0895, .0985, .07)), (.098, (.0985, .1, .104)),
    (.13, (.103, .1015, .12)), (.165, (.105, .102, .128)), (.195, (.102, .098, .126)), (.22, (.0935, .0895, .115)), (.245, (.078, .073, .096)), (.266, (.055, .049, .07)), (.278, (.033, .027, .043)), (.284, (.011, .007, .013)),
]
EYE_X, EYE_Y, MOUTH_Y = .0445, .117, .0465

# the face from the side: how far each height stands out in the middle
PROFILE = [(0, 0), (.005, .0055), (.013, .0112), (.021, .0104), (.0285, .0066), (.0345, .0088), (.0405, .0122), (.0462, .0104), (.0515, .0136), (.0565, .0122), (.0615, .0122), (.0648, .015), (.0682, .0222), (.0725, .0275), (.0775, .0288), (.0835, .0258), (.0905, .0205),
           (.098, .0152), (.106, .0108), (.115, .0076), (.123, .0066), (.133, .0084), (.145, .0094), (.158, .0072), (.175, .003), (.2, 0)]
MIDDLE = np.array([(y, lerp(PROFILE, y)) for y in np.linspace(0, .2, 260)])
# and how wide that is
SPAN = [(0, .021), (.013, .0225), (.0285, .022), (.0405, .0215), (.0515, .0205), (.0605, .013), (.067, .0122), (.0745, .0126), (.084, .0106), (.1, .009), (.115, .0105), (.127, .02), (.146, .04), (.2, .05)]
SPREAD_AT = np.array([(y, lerp(SPAN, y)) for y in np.linspace(0, .2, 260)])


def relief(a, y):
    """Brow, sockets, cheekbones, nose, lips, and chin."""
    z = np.interp(y, *MIDDLE.T) * math.exp(-(a / np.interp(y, *SPREAD_AT.T)) ** 2.2)
    z += .0054 * bump(a, y, .0135, .0715, .0058, .0056)  # the wings of the nose
    z += .002 * bump(a, y, .02, .047, .012, .014)  # the lips sit on a round front
    z += .003 * bump(a, y, .044, .147, .026, .0095)  # the brow
    z -= .0058 * bump(a, y, .032, .121, .021, .0145)  # the sockets, deepest by the nose
    z += .0022 * bump(a, y, .06, .088, .02, .014) - .0012 * bump(a, y, .056, .056, .016, .015)
    # the eyes sit well back from the nose
    return z - (.5 * max(0, a - .012) ** 1.35 / .1**.35) * step(-.035, .06, y) * step(.225, .15, y)


def skull(face, around, heights):
    rows = []
    for y in heights:
        w, f, b = lerp(SLICES, y)
        square = .94 - .04 * bump(y, 0, .04, 0, .028, 1)
        row = []
        for t in around:
            s, c = math.sin(t), math.cos(t)
            mid = max(0, (f - b) / 2)
            a = w * abs(s) ** (.94 if c > 0 else square)
            z = mid + (f - mid) * c**.88 if c > 0 else mid - (b + mid) * (-c) ** .95
            if face and c > 0:
                z += relief(a, y) * step(0, 1, c)
            row.append((math.copysign(a, s), y + HEAD_Y, z))
        rows.append(row)
    return grid(rows, True, True)


half = lambda n, even, tight: np.array([math.pi * (even * k + tight * k**3) for k in np.linspace(0, 1, n)])
mirrored = lambda t: np.concatenate([-t[::-1], t[1:-1]])  # exactly the same on both sides
plain = skull(False, mirrored(half(37, 1, 0)), np.concatenate([np.linspace(0, .03, 14), np.linspace(.036, .16, 32), np.linspace(.17, .284, 18)]))
TREE = BVHTree.FromPolygons([Vector(p) for p in plain[0]], plain[1])
real = skull(True, mirrored(half(76, .42, .58)), np.concatenate([np.linspace(0, .02, 12), np.linspace(.022, .16, 92), np.linspace(.167, .284, 16)]))
LOOKS = BVHTree.FromPolygons([Vector(p) for p in real[0]], real[1])


def onto(x, y, out, tree=None):
    """The point of the face straight behind (x, y); of the plain head for what only rests on it."""
    hit = (tree or LOOKS).ray_cast(Vector((abs(x), y + HEAD_Y, 1)), Vector((0, 0, -1)))[0]
    return (x, y + HEAD_Y, (hit.z if hit else 0) + out)


def drawn(upper, lower, color, out, n=5):
    """A shape drawn on the face, between two lines from left to right."""
    rows = [[onto(*(np.array(u) + (np.array(l) - u) * t), out) for u, l in zip(upper, lower)] for t in np.linspace(0, 1, n)]
    face.add(grid(rows), color, FACE, bones="head", away=(0, HEAD_Y + .1, -9))


SKIN_SIDE, SKIN_UNDER, SKIN_SOFT = "#cb9571", "#b07e5e", "#d29e79"  # skin that turns away, that faces down, and by the bridge of the nose
q = np.linspace(-1, 1, 41)

# the planes of the face, each as a curve that is above 0 inside: the paint ends right on it
edge = [(-.02, .017), (.012, .034), (.032, .052), (.052, .064), (.074, .0745), (.098, .0865), (.125, .0885), (.15, .0855), (.175, .083), (.21, .078)]
turn = np.array([(y, lerp(edge, y)) for y in np.linspace(-.02, .21, 200)])
side_of = lambda p: abs(p[0]) - np.interp(p[1] - HEAD_Y, *turn.T) if p[2] > .0 else .02


# a wedge from the brow down the side of the bridge
def socket(p):
    a, y = abs(p[0]), p[1] - HEAD_Y
    if p[2] < .04 or not .09 < y < .15: return -.01
    t = (y - .1) / (.1365 - .1)
    return min(a - .0082, .0084 + .0105 * max(0, t) ** 1.5 - a, .1365 - y - .55 * max(0, a - .0085))


def under_nose(p):
    a, y = abs(p[0]), p[1] - HEAD_Y
    if p[2] < .07 or a > .03 or y > .09: return -.01
    low, high = .0628 + .0022 * (a / .018) ** 2, .0702 + .0022 * math.exp(-((a - .0125) / .005) ** 2) - .001 * math.exp(-(a / .005) ** 2)
    return min(y - low, high - y, .0178 - a)


def under_lip(p):
    a, y = abs(p[0]), p[1] - HEAD_Y
    return min(.0118 - a, .0362 - y, y - .0305 - .0052 * (a / .0118) ** 2) if p[2] > .07 else -.01


PLANES = ((under_nose, SKIN_UNDER), (under_lip, SKIN_SIDE), (socket, SKIN_SOFT), (side_of, SKIN_SIDE))
shape = real
for f, _ in PLANES:
    shape = cut(shape, f)


def paint(p):
    for f, color in PLANES:
        if f(p) > 0:
            return color
    return SKIN


def skin_bones(p):
    z = step(.0, .055, p[2])
    low = HEAD_Y - .02 + .006 * z
    k = step(low, low + .085 - .075 * z, p[1])
    base = step(1.27, 1.32, p[1])
    return {"head": k, "neck": (1 - k) * base, "chest": (1 - k) * (1 - base)}


def calm(p):
    """The light never cuts across the face: its planes are painted, the same on both sides."""
    y, z = p[1] - HEAD_Y, p[2]
    k = .96 * step(-.02, .03, z) * step(.002, .014, y)
    return ((p[0] / .15, .75, 1.0), k) if k > .02 else None


face.add(shape, paint, FACE, bones=skin_bones, lit=calm)
neck = grid([ring(rx, rz, (0, y, z), 40) for y, rx, rz, z in ((1.255, .062, .05, -.012), (1.29, .052, .048, -.013), (1.325, .0455, .0465, -.014), (1.36, .044, .0475, -.017), (1.4, .0465, .051, -.022), (1.44, .051, .054, -.028), (1.47, .05, .05, -.03))], True, True)
face.add(cut(neck, lambda p: p[1] - (HEAD_Y - .03) - .25 * (.03 - p[2])), lambda p: SKIN_UNDER if p[1] > HEAD_Y - .03 + .25 * (.03 - p[2]) else SKIN, FACE, bones=skin_bones)

# ears
EAR, FLARE = V(lerp(SLICES, .112)[0] - .004, HEAD_Y + .108, -.012), .42


def ear_at(q, phi, front):
    v, u = .0195 * math.cos(phi) * (1 + .3 * math.sin(phi)) * q, (.039 if math.sin(phi) > 0 else .031) * math.sin(phi) * q
    v += .009 * max(0, math.sin(phi)) ** 2 * q + .009
    w = .007 * math.sqrt(max(0, 1 - q**6)) - .005 * math.exp(-(q / .6) ** 4) if front else -.005 * math.sqrt(max(0, 1 - q**4))
    c, d = math.cos(FLARE), math.sin(FLARE)
    return EAR + V(w * c + v * d, u, -(v * c - w * d))


turns = np.arange(40) / 40 * TAU
left = [[ear_at(k, t, False) for t in turns] for k in (.05, .4, .75, .93)] + [[ear_at(k, t, True) for t in turns] for k in (1, .97, .92, .85, .76, .66, .55, .42, .25, .05)]
for s in (-1, 1):
    face.add(grid([[V(s * p[0], p[1], p[2]) for p in row] for row in left], True, True), SKIN, FACE, bones="head")
    pts = [ear_at(.66 - .1 * u, math.radians(-62 + 215 * u), True) for u in np.linspace(0, 1, 16)]
    face.add(tube([V(s * (p[0] + .0012), p[1], p[2]) for p in pts], lambda u: .0013 * (1 - abs(2 * u - 1) ** 3) + .0003, 6, 0), "#9c6d53", FACE, bones="head")
# one line for the mouth, a little up at both ends
mouth = lambda k: MOUTH_Y + .0017 * k * k
thick = lambda k: .0011 * (1 - abs(k) ** 5) + .0004 * math.exp(-((abs(k) - .9) / .1) ** 2)
drawn([(.0205 * k, mouth(k) + thick(k)) for k in q], [(.0205 * k, mouth(k) - thick(k)) for k in q], "#33262a", .0009, n=3)

# ---------------------------------------------------------------- eyes and brows
# smiling: each eye is one arc
LONG = .0225
for s in (-1, 1):
    at = lambda x, y: (s * (EYE_X + x), EYE_Y + y)
    line = lambda k: -.0045 + .0135 * (1 - abs(k) ** 2.1) + (-.0008 if k > 0 else .0012) * k
    drawn([at(LONG * k, line(k) + .0044 * (1 - abs(k) ** (3.4 if k > 0 else 2.2))) for k in q], [at(LONG * k, line(k) - .0022 * (1 - abs(k) ** 1.6)) for k in q], LINE, .0015, n=3)
    fold_ = lambda k: line(k * .96) + .0088 - .003 * abs(k) ** 2.2
    drawn([at(.001 + LONG * .92 * k, fold_(k) + .0008 * (1 - k**4)) for k in q], [at(.001 + LONG * .92 * k, fold_(k) - .0008 * (1 - k**4)) for k in q], "#c08d6b", .0009, n=3)
    brow = lambda k: .0395 + .0008 * k - .005 * max(0, k) ** 2.2
    drawn([at(.002 + .0285 * k, brow(k) + .0038 * min(1, (1 + k) * 9 + .55) * (1 - .7 * max(0, k) ** 1.6)) for k in q], [at(.002 + .0285 * k, brow(k) - .00361 * min(1, (1 + k) * 9 + .7) * (1 - .7 * max(0, k) ** 1.6)) for k in q], HAIR, .0015)

# ---------------------------------------------------------------- round wire glasses
RX, UP, DOWN, WIRE = .0315, .0305, .0315, .0016


def rim(s, t):
    c, d = math.cos(t), math.sin(t)
    x = EYE_X + RX * c
    flat = onto(x, .1175, 0, TREE)[2] - .4 * max(0, x - .012) ** 1.35 / .1**.35  # a lens is flat from top to bottom
    return (s * x, HEAD_Y + .1175 + (UP if d > 0 else DOWN) * d, flat + .011 + .2 * max(0, x - .056))


for s in (-1, 1):
    face.add(tube([rim(s, t) for t in np.linspace(0, TAU, 121)], WIRE, 8, 0), LINE, FACE, bones="head")
    side = rim(s, .16)
    face.add(tube([side, (s * .092, side[1] + .003, side[2] - .02), (s * .1045, side[1] + .003, .045), (s * .1075, side[1] + .003, -.004)], .00165, 6), LINE, FACE, bones="head")
x, y, z = EYE_X - RX, HEAD_Y + .1225, rim(1, math.pi)[2]
face.add(tube([(-x, y, z), (-x * .5, y + .0035, z + .003), (0, y + .0045, z + .0042), (x * .5, y + .0035, z + .003), (x, y, z)], .00165, 6), LINE, FACE, bones="head")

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


def shell(edge, lift, color, ink, sweep=1.0, part=0, steps=19):
    """
    Hair over the skull down to `edge`: (degrees from the nose, height, 1 for a
    point or 0 for a notch). `lift(a, s, point)` is how far it stands off, `s`
    going from the crown to the edge; `sweep` under 1 combs it from the parting.
    """
    rows = []
    for i, (a, y, tip) in enumerate(edge):
        b, y2, tip2 = edge[(i + 1) % len(edge)]
        b += 360 if b < a else 0
        for t in np.linspace(0, 1, 9)[:-1]:
            k = t**1.3 if tip2 else 1 - (1 - t) ** 1.3
            point = tip + (tip2 - tip) * t
            side = ((a + (b - a) * t - part + 180) % 360) - 180
            end = math.radians(part + side)
            root = math.radians(part + side * (sweep + (1 - sweep) * abs(side) / 180))
            low = phi_for(end, y + (y2 - y) * k, lift(end, 1, point))
            rows.append([hair_at(root + (end - root) * u**1.2, .02 + (low - .02) * u, lift(end, u, point)) for u in np.linspace(0, 1, steps)])
    rows.append(rows[0])
    hair.add(grid(rows), color, ink, bones="head", away=C)
    inner = [[np.array(C) + (p - np.array(C)) * (.92 if k < steps - 1 else 1) for k, p in enumerate(r)] for r in rows]
    hair.add(grid(inner), SHORT, ink, bones="head", away=C)


def both(edge):
    """The same on the other side."""
    return edge + [(360 - a, y, t) for a, y, t in reversed(edge) if 0 < a < 180]


# parted in the middle, falling to both sides alike
def full(a, u, point):
    front, back = max(0, math.cos(a)), max(0, -math.cos(a))
    side = math.degrees((a + math.pi) % TAU - math.pi)
    top, hem = .037 + .012 * front + .008 * back, .017 + .012 * front
    out = hem + (top - hem) * (1 - u**2.4)
    # it rises from the parting before it falls
    out += .016 * math.exp(-((abs(side) - 34) / 26) ** 2) * front * math.sin(math.pi * min(1, u * 1.05))
    out -= .007 * math.exp(-(side / 8) ** 2) * front
    out += .004 * math.cos(side * math.pi / 36 + 3 * u) * math.sin(math.pi * u)
    out += (.012 * point - .006) * step(.35, .9, u)
    return out + .01 * point * step(.8, 1, u)


def lock(points, width, thick):
    """A pointed lock over the rest: (degrees from the nose, degrees from the crown, how far off the rest)."""
    p = spline([hair_at(math.radians(a), math.radians(f), full(math.radians(a), min(1, f / 88), .5) + l) for a, f, l in points], 28)
    d = np.gradient(p, axis=0)
    rows = []
    for k, (r, t) in enumerate(zip(p, d)):
        u = k / 27
        out = r - np.array(C)
        out /= np.linalg.norm(out)
        side = np.cross(t, out)
        side /= np.linalg.norm(side)
        w = width * (min(1, .35 + u * 2.4) * (1 - u**2.6)) + 1e-5
        h = thick * (1 - u**2) + 1e-5
        rows.append([r + side * w * math.cos(a) + out * h * (math.sin(a) if a < math.pi else .5 * math.sin(a)) for a in np.arange(14) / 14 * TAU][::-1])
    hair.add(grid(rows, True, True), HAIR, 4, bones="head")


def fringe(tip, y, width, root, up):
    """A lock from the parting, over to one side, and down to its tip."""
    end = math.degrees(phi_for(math.radians(tip), y, .03))
    lock([(root + (tip - root) * u**.75, 16 + (end - 16) * u, -.008 + .0095 * min(1, u * 1.6) + .004 * u**3 + up * math.sin(math.pi * u)) for u in np.linspace(0, 1, 6)], width, .009)


# short at the sides and the back, round the ears
shell(both([(0, .232, 0), (16, .22, 0), (30, .204, 0), (44, .184, 0), (56, .16, 0), (66, .13, 0), (74, .1, 0), (81, .06, 1), (86, .12, 0), (92, .152, 0), (103, .15, 0), (113, .1, 0), (123, .036, 1), (131, .05, 0), (143, .002, 1), (154, .022, 0), (168, -.008, 1), (180, .012, 0)]),
      lambda a, u, point: .006 * (1 - u**6) + .0015 + max(0, -math.cos(a)) * (.012 * u + .006 * point * step(.7, 1, u)), SHORT, 4)
# and long on top
shell(both([(0, .24, 0), (13, .215, 0), (31, .176, 1), (36, .19, 0), (51, .138, 1), (57, .164, 0), (73, .112, 1), (82, .18, 0), (100, .15, 1), (108, .182, 0), (130, .124, 1), (139, .158, 0), (162, .104, 1), (172, .14, 0), (180, .11, 1)]), full, HAIR, 4, sweep=.42)
for s in (-1, 1):
    for tip, y, width, root, up in ((68, .1, .027, 11, .004), (50, .122, .031, 10, .008), (34, .148, .03, 9, .011)):
        fringe(s * tip, y, width, s * root, up)
    lock([(s * 160, 14, -.008), (s * 164, 30, .001), (s * 160, 46, .006), (s * 157, 60, .012)], .026, .009)

# ---------------------------------------------------------------- headphones, resting on the collar
bone = lambda p: {"chest": .8, "neck": .2}
arc = [(math.sin(t) * .104, 1.352 - .05 * step(1.0, 2.5, abs(t)), -.02 - math.cos(t) * .096) for t in np.linspace(-2.45, 2.45, 41)]
body.add(tube(arc, .0085, 10, 0, 1.4), "#35424e", 50, bones=bone)
for s in (-1, 1):
    x, y, z = arc[-1] if s > 0 else arc[0]
    way = V(s * .62, .22, .75) / np.linalg.norm(V(.62, .22, .75))  # the cups face up and out from the chest
    side_ = np.cross(V(0, 1, 0), way)
    side_ /= np.linalg.norm(side_)
    up_ = np.cross(way, side_)
    mid = V(x, y - .012, z)
    disc = lambda r0, r1, d0, d1: grid([[mid + way * d + (side_ * math.cos(t) + up_ * math.sin(t)) * r for t in np.arange(32) / 32 * TAU] for r, d in ((r0 * .9, d0), (r0, d0 + .003), (r1, d1 - .003), (r1 * .9, d1))], True, True)
    body.add(disc(.03, .03, -.012, .004), "#35424e", 50, bones=bone)
    body.add(disc(.0315, .029, .003, .018), "#f1ecdd", 51, bones=bone)
    body.add(disc(.017, .016, .016, .0215), "#e2aa3e", 52, bones=bone)

# ---------------------------------------------------------------- neck and T-shirt
def trunk(p):
    y = p[1]
    up, chest = step(.9, 1.02, y), step(1.06, 1.18, y)
    return {"hips": 1 - up, "spine": up * (1 - chest), "chest": chest}


SHOULDERS = [(1.235, (.126, .098)), (1.268, (.104, .083)), (1.298, (.081, .068)), (1.322, (.063, .059))]
around = np.arange(56) / 56 * TAU
# standing at ease: the belly a little forward, the shoulders a little back and round
BOW = [(.76, (.002,)), (.88, (.007,)), (1.0, (.005,)), (1.12, (-.001,)), (1.22, (-.007,)), (1.3, (-.008,)), (1.35, (-.007,))]


def garment(profile, fold=.003, dip=.02):
    """A surface round the body: `a` round from the front, `y` up, and how far out."""
    def at(a, y, out=0):
        rx, rz = lerp(profile, y)
        s, c = math.sin(a), math.cos(a)
        n = V(s / rx, 0, c / rz)
        n /= np.linalg.norm(n)
        loose = step(1.12, .9, y) * (fold * math.sin(a * 5 + 1 + 6 * y) + fold * .6 * math.sin(a * 9 - 9 * y))
        return V(math.copysign(abs(s) ** .93, s) * rx, y - dip * step(1.26, 1.322, y) * max(0, c), math.copysign(abs(c) ** .93, c) * rz + lerp(BOW, y)) + n * (out + loose)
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
    """A collar lying open, from one front round the back of the neck to the other, in one piece."""
    rows = []
    for t in np.linspace(-1, 1, 45):
        s = -1 if t < 0 else 1
        (a, y), (b, z) = lerp(inner, abs(t)), lerp(outer, abs(t))
        p, q = at(s * a, y, .004), at(s * b, z, .005)
        rows.append([p - V(0, .012, 0), p, (p * .7 + q * .3) + at(s * a, y, lift) - at(s * a, y, .002), (p * .3 + q * .7) + at(s * b, z, lift * .8) - at(s * b, z, .002), q + at(s * b, z, .004) - at(s * b, z, 0), at(s * b, z, .001)])
    body.add(grid(rows), color, ink, bones=bones, away=(0, 1.2, 0))


def neckband(at, color, top=1.334):
    rows = [[at(a, 1.318, .001), at(a, 1.324, .004), at(a, top, .002) * (.97, 1, .97), at(a, top - .006, -.006)] for a in around]
    body.add(grid(rows + rows[:1]), color, 11, bones=trunk)


def leg_bones(p):
    hip, knee = step(.66, .82, p[1]), step(.41, .5, p[1])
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


HEM = .84
BOXY = [(.76, (.15, .142)), (.86, (.154, .146)), (1.0, (.15, .141)), (1.1, (.146, .131)), (1.18, (.138, .114))]
CAP = [(-.2, .008, .009), (-.17, .026, .028), (-.1, .043, .047), (0, .051, .056)]


def top(profile, hem, color, sleeve, trunk=trunk, dip=.034, ink=11, paint=None, fold=.003):
    """A garment with its sleeves grown out of it, without a seam."""
    on = garment(profile, fold, dip)

    def beside(p):
        rx, rz = lerp(profile, p[1])
        return math.hypot(p[0] / rx, p[2] / rz)

    def bones(p):
        k = "R" if p[0] < 0 else "L"
        A, E = arm_at(k, 0), arm_at(k, 1)
        out = step(-.045, .06, np.dot(p - A, (E - A) / np.linalg.norm(E - A))) * step(1.05, 1.36, beside(p))
        w = {b: w * (1 - out) for b, w in trunk(p).items()}
        for b, x in arm_bones(k)(p).items():
            w[b] = w.get(b, 0) + x * out
        return w

    sleeves = [grid(arm_rings(k, CAP + sleeve, 32), True, True) for k in "RL"]
    near = lambda p: step(.045, .1, abs(p[0])) * step(1.1, 1.16, p[1]) * step(.17, .09, math.hypot(abs(p[0]) - .125, p[1] - 1.225))
    shape = fuse([grid([[on(a, y) for a in around] for y in np.linspace(hem - .025, 1.35, 30)], True, True)] + sleeves, near, share=.3)
    shape = keep(shape, lambda p: p[1] - hem)
    shape = keep(shape, lambda p: 1.32 - p[1] - dip * min(1, max(0, p[2] / .058)) if abs(p[0]) < .09 else 1)
    if paint:
        for f in paint:
            shape = cut(shape, f)
        body.add(shape, color, ink, bones=bones)
    else:
        body.add(shape, color, ink, bones=bones)
    body.add(grid([[on(a, hem) for a in around], [on(a, hem + .003, -.008) for a in around], [on(a, hem + .07, -.02) for a in around]], True), INSIDE, ink, bones=trunk)
    return on


def cuffs(rings, color, ink=11, bones=None, ribs=None):
    for k in "RL":
        body.add(grid(arm_rings(k, rings, 28), True), color, ink, bones=bones + k if bones else arm_bones(k))


def open_shirt(on, hem, shirt, edge, tee, band, buttons="#f1ecdd"):
    wide = lambda y: lerp([(.79, .062), (.95, .052), (1.12, .05), (1.24, .056), (1.32, .05)], y)
    panel(on, np.linspace(hem - .001, 1.318, 22), lambda y: -wide(y), lambda y: wide(y), .0045, tee, 6, trunk)
    neckband(on, band, 1.33)
    for s in (-1, 1):
        panel(on, np.linspace(hem - .002, 1.26, 18), lambda y: s * wide(y) + min(0, s * .02), lambda y: s * wide(y) + max(0, s * .02), .009, edge, 11, trunk, 4)
        for y in (.93, 1.03, 1.13) if s > 0 else ():
            a = across(on, y, wide(y) + .01)
            body.add(ball((.0045, .0045, .003), on(a, y, .0105), (0, a, 0), 10, 6), buttons, 11, bones=trunk)
    collar_of(on, [(0, (math.pi, 1.348)), (.4, (1.8, 1.345)), (.65, (1.0, 1.325)), (1, (.5, 1.27))], [(0, (math.pi, 1.282)), (.4, (1.8, 1.278)), (.7, (1.05, 1.262)), (.85, (.82, 1.225)), (1, (.52, 1.262))], shirt, 11, .012)
    panel(on, np.linspace(1.085, 1.165, 6), lambda y: .078, lambda y: .125, .004, edge, 11, trunk, 5)


PUFFED = [(.25, .052, .061), (.6, .0535, .064), (.9, .0545, .065), (1.1, .0565, .066), (1.35, .0575, .066), (1.58, .055, .062), (1.72, .047, .053), (1.79, .039, .044)]
WRIST = [(1.75, .038, .041), (1.765, .0415, .0445), (1.92, .0405, .0435), (1.93, .038, .041), (1.9, .031, .034), (1.8, .028, .031)]

on = top(BOXY + SHOULDERS, HEM, JACKET, PUFFED, fold=.0045)
open_shirt(on, HEM, JACKET, EDGE, CREAM, BAND, "#e2aa3e")
cuffs(WRIST, EDGE)

# trousers: wide, short, and caught in a cuff
LEG = [(.28, (.05, .054, .079, -.012)), (.315, (.055, .059, .08, -.011)), (.345, (.073, .086, .085, -.01)), (.39, (.085, .109, .092, -.006)), (.46, (.083, .111, .0915, .003)), (.56, (.079, .107, .0865, .005)), (.68, (.077, .109, .075, .003)), (.76, (.07, .104, .062, 0)), (.84, (.055, .09, .05, 0))]
TURN = .315


def leg(s, y, k=1.0):
    rx, rz, cx, cz = lerp(LEG, y)
    out = ring(rx * k, rz * k, n=32, power=.95)
    a = np.arange(32) / 32 * TAU
    # pinched at the knee and above it, more on one side than the other
    gather = 0 * a
    gather = gather - .13 * np.exp(-((y - .515 - .028 * np.cos(a + s * .9)) / .017) ** 2) * (.45 + .55 * np.sin(a * s + .4)) - .05 * np.exp(-((y - .4 - .02 * np.sin(a * 2)) / .012) ** 2)
    gather = gather + .03 * step(.37, .33, y) * np.sin(a * 6 + s)
    return out * (1 + gather)[:, None] + V(s * cx, y, cz)


legs = [grid([leg(s, y) for y in np.linspace(TURN - .02, .84, 70)], True, True) for s in (-1, 1)]
seat = grid([ring(rx, rz, (0, y, 0), 40, .92) for y, rx, rz in ((.635, .008, .03), (.655, .03, .05), (.69, .075, .088), (.75, .122, .108), (.82, .133, .116), (.93, .128, .114))], True, True)
near = lambda p: max(step(.59, .67, p[1]) * step(.1, .05, abs(p[0])), .25)
trousers = keep(fuse([seat] + legs, near, .0065), lambda p: p[1] - TURN)
body.add(trousers, TROUSERS, 9, bones=leg_bones)


def shoe(s, k):
    """A big high-top: thick sole, a strap across, and a tongue that stands up."""
    on = "foot" + k
    mid = lambda z: s * (.082 + max(0, z) * .16)
    FOOT = [(-.1, (.026, .05)), (-.09, (.041, .085)), (-.055, (.0505, .115)), (-.01, (.0535, .118)), (.03, (.057, .102)), (.07, (.0615, .084)), (.115, (.0625, .071)), (.15, (.055, .06)), (.172, (.038, .046)), (.182, (.014, .03))]
    form = ((-1, 0), (-1.03, .3), (-1, .6), (-.82, .87), (-.4, 1), (.4, 1), (.82, .87), (1, .6), (1.03, .3), (1, 0))
    slab = lambda z, k=1.0, up=0.0: [(mid(z) + x * lerp(FOOT, z)[0] * k, .036 + y * lerp(FOOT, z)[1] * k + up, z) for x, y in form]
    zs = sorted([z for z, _ in FOOT] + [.01, .05, .09, .13])
    body.add(grid([slab(z) for z in zs], True, True), SHOE, 30, bones=on)
    sole = [[(mid(z) + x * (lerp(FOOT, z)[0] + .008), y + max(0, z - .1) * .2 * (1 if y < .01 else .4), z * 1.05) for x, y in ((-1, 0), (-1.04, .02), (-1, .044), (1, .044), (1.04, .02), (1, 0))] for z in [z for z, _ in FOOT]]
    body.add(grid(sole, True, True), SOLE, 30, bones=on)
    collar = lambda y, rx, rz, z=-.022: ring(rx, rz, (s * .08, y, z), 24, .85)
    body.add(grid([collar(.09, .0495, .066, -.02), collar(.14, .048, .062), collar(.186, .0475, .06, -.025), collar(.192, .044, .056, -.025), collar(.17, .037, .046, -.022)], True), SHOE, 30, bones=on)
    # the tongue leans forward, with a patch on it
    lean = lambda x, y, z: turned(V((x, y, z)), (.16, 0, 0))[0] + V(s * .083, .118, .041)
    pad = lambda w, y0, y1, z0, z1: ([lean(x, y, z) for z in (z0, z1) for x, y in ((-w, y0), (w, y0), (w * 1.06, y1 - .012), (w * .8, y1), (-w * .8, y1), (-w * 1.06, y1 - .012))], [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)])
    body.add(pad(.034, -.03, .072, -.02, .006), SHOE, 30, bones=on)
    body.add(pad(.0225, .022, .06, .004, .0088), PATCH, 30, bones=on)
    for z0, z1 in ((.026, .078),):
        band = [slab(z, 1.045) for z in np.linspace(z0, z1, 5)]
        body.add(grid([slab(z0, .97)] + band + [slab(z1, .97)]), STRAP, 30, bones=on, away=(mid(.05), .03, .05))


for s, k in ((-1, "R"), (1, "L")):
    body.add(grid([leg(s, .31, .9), leg(s, .29, 1.0), leg(s, .285, 1.07), leg(s, .352, .87), leg(s, .356, .8)], True), TURNUP, 9, bones=leg_bones)
    body.add(grid([leg(s, .286, 1.05), leg(s, .29, .9), leg(s, .34, .7)], True), INSIDE, 9, bones=leg_bones)
    calf = [(.17, .034, .038, -.016), (.24, .037, .042, -.018), (.32, .04, .046, -.016), (.36, .04, .046, -.012)]
    body.add(grid([ring(rx, rz, (s * .079, y, z), 24) for y, rx, rz, z in calf], True), SKIN, 10, bones=leg_bones)
    body.add(grid([ring(rx, rz, (s * .079, y, z), 24) for y, rx, rz, z in ((.15, .036, .04, -.016), (.2, .0375, .042, -.017), (.236, .0385, .044, -.018), (.238, .0365, .0415, -.018))], True), WHITE, 10, bones=leg_bones)
    shoe(s, k)

    # arm and palm in one, so there is no step at the wrist
    W, tip = [np.array(p, float) for p in BONES["hand" + k][1:]]
    down = (tip - W) / np.linalg.norm(tip - W)
    fwd = V(0, 0, 1) - down * down[2]
    fwd /= np.linalg.norm(fwd)
    side = np.cross(down, fwd)
    side *= np.sign(side[0])
    P = lambda d, f, i: W + down * d + fwd * f - side * s * i  # `i` is towards the palm
    FORE = [(.5, (.034, .038)), (.8, (.032, .035)), (1, (.0325, .0355)), (1.3, (.032, .0355)), (1.65, (.0265, .029)), (1.9, (.0215, .0245))]
    rows = arm_rings(k, [(t, *lerp(FORE, t)) for t in (1.6, 1.75, 1.88)])
    a = np.arange(24) / 24 * TAU
    for d, w, h, f in ((-.008, .0225, .019, 0), (.008, .026, .0175, .001), (.026, .0325, .0165, .002), (.045, .0365, .0155, .002), (.06, .0365, .0145, .001), (.07, .032, .011, .001)):
        rows.append([P(d, f + w * math.cos(q), -s * h * math.sin(q)) for q in a])
    body.add(grid(rows, True, True), SKIN, 13, bones=arm_bones(k))
    # open fingers, a little apart; karl.ts curls them
    for f, lean, long in ((.027, .035, .05), (.0096, .01, .058), (-.008, -.015, .054), (-.0245, -.05, .043)):
        pts = [P(.05, f, 0), P(.064 + long * .35, f + lean * long * .35, .001), P(.064 + long * .7, f + lean * long * .75, .003), P(.064 + long, f + lean * long * 1.1, .007)]
        body.add(tube(pts, lambda u: .0102 * tip_of(u), 10, 14), SKIN, 13, bones=lambda p: {"fingers" + k: step(.05, .075, np.dot(p - W, down)), "hand" + k: 1 - step(.05, .075, np.dot(p - W, down))})
    body.add(tube([P(.002, .012, .003), P(.022, .032, .008), P(.042, .044, .013), P(.064, .049, .016)], lambda u: .0118 * tip_of(u), 10, 14), SKIN, 13, bones="hand" + k)


# ---------------------------------------------------------------- how tall
# everything above is modeled at one size; here the legs grow and the torso shrinks
LEGS, TORSO, REACH, SKULL = 1.28, .9, 1.01, .99
rise = lambda y: min(y, .24) + max(0, min(y, .78) - .24) * LEGS + max(0, min(y, 1.3) - .78) * TORSO + max(0, y - 1.3)
JOINTS = {k: [np.array(BONES[n + k][1], float) for n in ("arm", "fore", "hand")] for k in "RL"}


def grow(p, limb):
    p = np.array(p, float)
    if limb == "head":
        y = HEAD_Y - .02
        return V(p[0] * SKULL, rise(HEAD_Y) - .02 + (p[1] - y) * SKULL, p[2] * SKULL)
    if limb:  # along the arm, which stays as thick as it is; so does the hand
        A, E, W = JOINTS[limb]
        d, f = E - A, W - E
        t, u = np.dot(p - A, d) / np.dot(d, d), np.dot(p - E, f) / np.dot(f, f)
        q = A + d * t if t < 1 else E + f * max(0, u)
        long = (W - A) * REACH + q - W if t >= 1 and u > 1 else (q - A) * REACH
        return V(A[0], rise(A[1]), A[2]) + long + p - q
    return V(p[0], rise(p[1]), p[2])


def limb(bone):
    return bone[-1] if bone.startswith(("arm", "fore", "hand", "fingers")) else "head" if bone == "head" else ""


for model in (body, face, hair):
    weights = iter(model.w)
    for vs in model.v:
        for i, w in zip(range(len(vs)), weights):
            vs[i] = sum(grow(vs[i], limb(b)) * x for b, x in w.items()) / sum(w.values())
RIG = rig({n: (up, *(tuple(grow(p, limb(n))) for p in ends)) for n, (up, *ends) in BONES.items()})
body.build(RIG)
face.build(RIG)
hair.build(RIG)
export("karl")
