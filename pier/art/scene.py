"""
The painting behind /pier: Docker's whale moored at a wooden pier with the
sections of the portfolio as containers on its back.

  blender -b -P pier/art/scene.py -- --out DIR --font STENCIL.ttf [--night] [--scale 50] [--samples 128]

Writes day.webp or night.webp, and spots.json with the outline of everything
that can be picked, in percent of the picture.
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default
OUT = arg("--out", "/tmp")
NIGHT = "--night" in argv
SCALE = int(arg("--scale", "50"))
SAMPLES = int(arg("--samples", "64"))
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
FONT = bpy.data.fonts.load(arg("--font"))

# ---------------------------------------------------------------- paint
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)

def mixrgb(nt, mode, fac, a, b):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"; n.blend_type = mode; n.clamp_result = True
    f, ia, ib = n.inputs[0], n.inputs[6], n.inputs[7]
    for sock, v in ((f, fac), (ia, a), (ib, b)):
        if isinstance(v, bpy.types.NodeSocket): nt.links.new(v, sock)
        else: sock.default_value = v
    return n.outputs[2]

def ramp(nt, src, lo, hi):
    n = nt.nodes.new("ShaderNodeMapRange")
    n.inputs[1].default_value = lo; n.inputs[2].default_value = hi
    nt.links.new(src, n.inputs[0])
    return n.outputs[0]

def tex(nt, scale, stretch=(1, 1, 1), detail=3, coord="Object", rough=0.5):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
    ns = nt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = scale; ns.inputs["Detail"].default_value = detail
    ns.inputs["Roughness"].default_value = rough
    nt.links.new(tc.outputs[coord], mp.inputs[0]); nt.links.new(mp.outputs[0], ns.inputs[0])
    return ns.outputs[0]

MATS = {}
def paint(name, color, grain=None, rough=0.75, shade="#6b4a33", ao=0.55, emit=0):
    """A hand-painted surface: airbrushed patches, warm shade in the corners, and grain."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    base = lin(color); dark = lin(shade)
    c = mixrgb(nt, "MIX", 0.28, base, dark)
    c = mixrgb(nt, "MIX", ramp(nt, tex(nt, 0.9, coord="Object"), 0.3, 0.6), c, base)
    if grain:
        s = {"x": (0.5, 9, 9), "y": (9, 0.5, 9), "z": (9, 9, 0.5)}[grain]
        g = tex(nt, 1.5, s, detail=5, rough=0.65)
        c = mixrgb(nt, "MULTIPLY", ramp(nt, g, 0.48, 0.72), c, lin("#c9a78a"))
        info = nt.nodes.new("ShaderNodeObjectInfo")
        c = mixrgb(nt, "MULTIPLY", ramp(nt, info.outputs["Random"], 0, 2.2), c, lin("#c4a68c"))
    a = nt.nodes.new("ShaderNodeAmbientOcclusion"); a.samples = 8; a.inputs["Distance"].default_value = 0.5
    c = mixrgb(nt, "MULTIPLY", ramp(nt, a.outputs["AO"], 1.0, 1.0 - 1 / max(ao, 0.01) * 0.55), c, dark)
    nt.links.new(c, b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = 0.25
    if emit:
        b.inputs["Emission Color"].default_value = base; b.inputs["Emission Strength"].default_value = emit
    MATS[name] = m
    return m

def flat(name, color):
    """Something so far off that only the air's color is left."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial")
    e.inputs[0].default_value = lin(color); nt.links.new(e.outputs[0], o.inputs[0])
    MATS[name] = m
    return m

# ---------------------------------------------------------------- shapes
def link(ob, mat=None, smooth=False):
    scene.collection.objects.link(ob)
    if mat: ob.data.materials.append(mat)
    if smooth and ob.type == "MESH":
        for p in ob.data.polygons: p.use_smooth = True
    return ob

def mesh(name, verts, faces, mat=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    return link(bpy.data.objects.new(name, me), mat, smooth)

def box(name, size, at, mat, bevel=0.03, rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh(name, v, f, mat); o.location = at; o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3
    return o

def lathe(name, profile, at, mat, seg=48):
    v, f = [], []
    for r, z in profile:
        for i in range(seg):
            a = 2 * math.pi * i / seg; v.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(seg):
            n = (i + 1) % seg
            f.append((j * seg + i, j * seg + n, (j + 1) * seg + n, (j + 1) * seg + i))
    o = mesh(name, v, f, mat, True); o.location = at
    return o

def ball(name, size, at, mat, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), mat, True)
    o.scale = size; o.location = at; o.rotation_euler = rot
    return o

def rope(name, pts, r, mat):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_endpoint_u = True; sp.order_u = 3; sp.resolution_u = 8
    return link(bpy.data.objects.new(name, cu), mat)

def sag(a, b, drop, n=14):
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, i / n) - Vector((0, 0, drop * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)]

def words(name, text, at, size, mat, rot=(math.pi / 2, 0, 0), wide=None):
    cu = bpy.data.curves.new(name, "FONT"); cu.body = text; cu.font = FONT; cu.size = size
    cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = 0.004
    o = link(bpy.data.objects.new(name, cu), mat); o.location = at; o.rotation_euler = rot
    bpy.context.view_layer.update()
    PLAIN.objects.link(o)
    if wide and o.dimensions.x > wide: o.scale = (wide / o.dimensions.x,) * 3
    return o

def fuse(parts, voxel, smooth, mat, name):
    """Melts parts into one soft body."""
    bpy.context.view_layer.update()
    bm = bmesh.new()
    for p in parts:
        me = p.data.copy(); me.transform(p.matrix_world); bm.from_mesh(me)
        bpy.data.objects.remove(p)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), mat)
    r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new("s", "SMOOTH"); s.iterations = smooth; s.factor = 0.5
    dg = bpy.context.evaluated_depsgraph_get()
    done = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = done
    for p in done.polygons: p.use_smooth = True
    return o

def leaf_mesh(name, mat, l=0.2, w=0.13):
    v = [(0, 0, 0), (w * .5, l * .18, .012), (w * .52, l * .45, .016), (w * .25, l * .8, .008), (0, l, -.02),
         (-w * .25, l * .8, .008), (-w * .52, l * .45, .016), (-w * .5, l * .18, .012), (0, l * .45, -.006)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], [(8, i, i + 1) for i in range(7)] + [(8, 7, 0)]); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    return me

def leaf(me, at, rot, s=1):
    o = bpy.data.objects.new("leaf", me); scene.collection.objects.link(o)
    o.location = at; o.rotation_euler = rot; o.scale = (s, s, s)
    return o

# ---------------------------------------------------------------- palette
WOOD = paint("wood", "#d3b492", "y"); WOODX = paint("woodx", "#c39e7a", "x"); WOODZ = paint("woodz", "#a98467", "z")
CREAM = paint("cream", "#efe3d0", ao=0.4); INK = paint("ink", "#54392a", ao=0.1)
ROPE = paint("rope", "#cdb08a"); STEEL = paint("steel", "#a59a8c", rough=0.45); POT = paint("pot", "#c98f6b")
GREENS = [paint("leaf%d" % i, c, ao=0.35, shade="#3f4f35") for i, c in enumerate(("#93ae82", "#a9bd93", "#7e9c74", "#c6c6a0"))]
BULB = paint("bulb", "#ffd58c" if NIGHT else "#ffe9bd", ao=0.1, emit=5 if NIGHT else 0.35)
LAMP = paint("lampglass", "#ffc36b" if NIGHT else "#ffdf9e", ao=0.1, emit=3 if NIGHT else 0.5)

SPOTS = {}
PLAIN = bpy.data.collections.new("plain")  # drawn without ink lines
scene.collection.children.link(PLAIN)

# ---------------------------------------------------------------- the whale
DECK = 1.95
def whale():
    skin = paint("whale", "#79a9d0", shade="#44709a", ao=0.5, rough=0.6)
    nt = skin.node_tree; b = nt.nodes["Principled BSDF"]
    col = b.inputs["Base Color"].links[0].from_socket
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sp.inputs[0])
    m1 = nt.nodes.new("ShaderNodeMath"); m1.operation = "MULTIPLY_ADD"
    nt.links.new(sp.outputs["X"], m1.inputs[0]); m1.inputs[1].default_value = 0.055
    nt.links.new(sp.outputs["Z"], m1.inputs[2])
    # a pale belly, a little higher towards the tail
    nt.links.new(mixrgb(nt, "MIX", ramp(nt, m1.outputs[0], 0.80, 0.70), col, lin("#dfe3dc")), b.inputs["Base Color"])
    v, f, seg, n = [], [], 40, 44
    for i in range(n + 1):
        s = -1 + 2 * i / n
        front = (1 - max(s, 0) ** 5.0) ** (1 / 2.6); back = (1 - (max(-s, 0)) ** 2.6) ** (1 / 1.7)
        k = max(front * back, 0.02)
        w = 1.75 * k; zt = DECK - (1 - front) * 0.9 - (1 - back) * 0.55; zb = zt - 3.3 * k ** 0.8
        zc, h = (zt + zb) / 2, (zt - zb) / 2
        for j in range(seg):
            a = 2 * math.pi * j / seg; c, d = math.cos(a), math.sin(a)
            e = 0.42 if d > 0 else 0.85
            v.append((0.35 + s * 5.75, w * math.copysign(abs(c) ** e, c), zc + h * math.copysign(abs(d) ** e, d)))
    for i in range(n):
        for j in range(seg):
            q = (j + 1) % seg
            f.append((i * seg + j, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + j))
    f += [tuple(range(seg))[::-1], tuple(n * seg + j for j in range(seg))]
    parts = [mesh("hull", v, f)]
    spine = [((-3.9, 0, .55), 1.15), ((-4.9, 0, .55), .92), ((-5.7, 0, .75), .72), ((-6.35, 0, 1.2), .55),
             ((-6.75, 0, 1.8), .43), ((-6.92, 0, 2.4), .36), ((-6.95, 0, 2.85), .34)]
    for (a, ra), (c, rc) in zip(spine, spine[1:]):
        for t in range(6):
            t /= 6; r = ra + (rc - ra) * t
            parts.append(ball("t", (r, r, r), Vector(a).lerp(Vector(c), t), None))
    parts += [ball("f", (.8, .3, .36), (-7.5, 0, 3.12), None, (0, math.radians(20), 0)), ball("f", (.5, .2, .22), (-8.15, 0, 3.42), None, (0, math.radians(36), 0))]
    parts += [ball("f", (.8, .3, .36), (-6.42, 0, 3.2), None, (0, math.radians(-26), 0)), ball("f", (.5, .2, .22), (-5.82, 0, 3.6), None, (0, math.radians(-44), 0))]
    o = fuse(parts, 0.07, 14, skin, "whale")
    tree = BVHTree.FromPolygons([x.co for x in o.data.vertices], [p.vertices for p in o.data.polygons])
    def on(x, z):
        p, nrm, *_ = tree.ray_cast(Vector((x, -9, z)), Vector((0, 1, 0))); return p, nrm
    eye = paint("eye", "#33261f", ao=0.05, rough=0.25)
    p, nr = on(4.75, 1.18); q = nr.to_track_quat("Z", "Y").to_euler()
    ball("eye", (.15, .19, .07), p, eye, q)
    ball("glint", (.05, .05, .03), p + nr * .065 + Vector((.045, 0, .07)), paint("glint", "#ffffff", ao=0.05, emit=.6))
    p, nr = on(4.3, .82); ball("cheek", (.24, .13, .02), p, paint("cheek", "#d99a92", ao=.05), nr.to_track_quat("Z", "Y").to_euler())
    smile = []
    for i in range(9):
        t = i / 8; x = 4.72 + t * .62; z = .86 - math.sin(t * math.pi) * .13 + t * .06
        p, nr = on(x, z)
        if p: smile.append(tuple(p + nr * .01))
    rope("smile", smile, .022, eye)
    ball("fin", (.75, .13, .3), (2.5, -1.82, .32), skin, (math.radians(-24), math.radians(24), math.radians(-14)))
    return o
whale()

# ---------------------------------------------------------------- containers, one per section
L, H, D = 2.3, 1.2, 1.6
def container(id, title, color, at, tilt=0):
    body = paint("c-" + id, color, shade="#5b3a2a", ao=0.6)
    trim = paint("ct-" + id, color, shade="#3a241a", ao=0.6)
    parts = []
    def wave(length, n):  # corrugated wall
        out, step = [], length / n
        for i in range(n):
            x = -length / 2 + i * step
            out += [(x, 0), (x + step * .32, 0), (x + step * .5, .05), (x + step * .82, .05)]
        return out + [(length / 2, 0)]
    for length, dist, rz, n in ((L - .16, D / 2 - .02, 0, 11), (D - .16, L / 2 - .02, math.pi / 2, 8), (D - .16, L / 2 - .02, -math.pi / 2, 8)):
        pr = wave(length, n); v = [(x, -dist - .0 + y, z) for z in (-H / 2 + .06, H / 2 - .06) for x, y in pr]; k = len(pr)
        parts.append(mesh(id, v, [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], body)); parts[-1].rotation_euler.z = rz
    parts.append(box(id, (L - .1, D - .1, .05), (0, 0, H / 2 - .04), body, .01))
    parts.append(box(id, (L - .1, D - .16, H - .1), (0, .03, 0), body, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box(id, (.1, .1, H), (sx * (L / 2 - .05), sy * (D / 2 - .05), 0), trim, .015))
        for sz in (-1, 1):
            parts.append(box(id, (.08, D, .08), (sx * (L / 2 - .045), 0, sz * (H / 2 - .045)), trim, .015))
    for sy in (-1, 1):
        for sz in (-1, 1):
            parts.append(box(id, (L, .08, .08), (0, sy * (D / 2 - .045), sz * (H / 2 - .045)), trim, .015))
    parts.append(box(id, (L - .36, .03, .5), (0, -D / 2 - .012, 0), CREAM, .012))
    parts.append(words(id, title, (0, -D / 2 - .034, -.01), .33, INK, wide=L - .54))
    hub = bpy.data.objects.new("hub-" + id, None); scene.collection.objects.link(hub)
    for p in parts: p.parent = hub
    hub.location = at; hub.rotation_euler.z = tilt
    SPOTS[id] = [(hub, [(x * L / 2, -D / 2, z * H / 2) for x in (-1, 1) for z in (-1, 1)])]
row = lambda r: DECK + H / 2 + r * (H + .02) - .03
RED, SAGE, OCHRE, BLUE, PLUM, CLAY, TEAL = "#cf8d73", "#9db394", "#dcb676", "#8fabc6", "#ae95a3", "#d8a57e", "#93b3ad"
for i, (id, t, c) in enumerate((("about", "ABOUT ME", OCHRE), ("projects", "PROJECTS", RED), ("experience", "EXPERIENCE", SAGE), ("stack", "TECH STACK", BLUE))):
    container(id, t, c, (-3.45 + i * 2.35, 0, row(0)), random.uniform(-.012, .012))
for i, (id, t, c) in enumerate((("certifications", "CERTIFICATIONS", TEAL), ("achievements", "ACHIEVEMENTS", CLAY), ("log", "CAPTAIN'S LOG", PLUM))):
    container(id, t, c, (-2.4 + i * 2.35, .02, row(1)), random.uniform(-.02, .02))
container("contact", "COFFEE CHAT", RED, (-1.1, 0, row(2)), .03)

# ---------------------------------------------------------------- plants
def vines(at, n, length, spread, s=1.0, front=-1):
    me = [leaf_mesh("l%d" % i, g, .27, .22) for i, g in enumerate(GREENS[:3])]
    for k in range(n):
        x0 = at[0] + (k / max(n - 1, 1) - .5) * spread; ln = length * random.uniform(.45, 1)
        pts, x, y = [(x0 * .6 + at[0] * .4, at[1] + .25, at[2] + .16), (x0, at[1], at[2] + .1)], x0, at[1] - .07
        for j in range(1, int(ln / .13) + 1):
            x += random.uniform(-.03, .03); pts.append((x, y + random.uniform(-.015, .015), at[2] + .02 - j * .13))
        rope("vine", pts, .011, GREENS[2])
        for j, p in enumerate(pts):
            for side in (-1, 1):
                if random.random() < .9:
                    leaf(random.choice(me), p, (math.radians(random.uniform(-150, -105)), random.uniform(-.3, .3), side * random.uniform(.3, 1.2)), s * random.uniform(.65, 1.1) * (1 - .35 * j / len(pts)))
def bush(at, n, r, s=1.0):
    me = [leaf_mesh("b%d" % i, g, .3, .22) for i, g in enumerate(GREENS)]
    for _ in range(n):
        a = random.uniform(0, 2 * math.pi); u = random.uniform(.15, 1)
        p = (at[0] + r * math.cos(a) * math.sqrt(1 - u * u) * .9, at[1] + r * math.sin(a) * math.sqrt(1 - u * u) * .9, at[2] + r * u)
        leaf(random.choice(me), p, (random.uniform(-.6, 1.0), random.uniform(-.6, .6), a - math.pi / 2), s * random.uniform(.7, 1.2))
def pot(at, s=1.0):
    lathe("pot", [(0, 0), (.2 * s, 0), (.27 * s, .36 * s), (.31 * s, .36 * s), (.31 * s, .46 * s), (.25 * s, .46 * s), (.24 * s, .4 * s), (0, .4 * s)], at, POT)
top1 = row(1) + H / 2
pot((3.0, -.1, top1)); bush((3.0, -.1, top1 + .42), 70, .46); vines((3.55, -.62, top1 + .02), 5, 1.15, .42)
rope("stem", [(3.0, -.1, top1 + .45), (3.3, -.4, top1 + .5), (3.52, -.6, top1 + .1)], .02, GREENS[2])

# ---------------------------------------------------------------- a cat, asleep on the containers
def cat(at, s):
    fur = paint("cat", "#a9a4a1", shade="#5f5653", ao=.5)
    P = lambda x, y, z: (at[0] + x * s, at[1] + y * s, at[2] + z * s)
    c = [ball("c", (.62 * s, .36 * s, .34 * s), P(.1, 0, .3), None), ball("c", (.4 * s, .34 * s, .34 * s), P(.42, 0, .28), None),
         ball("c", (.27 * s, .25 * s, .22 * s), P(-.52, -.14, .22), None), ball("c", (.2 * s, .1 * s, .07 * s), P(-.35, -.32, .07), None)]
    for dx in (-.13, .13):
        c.append(lathe("e", [(0, .2 * s), (.02 * s, .19 * s), (.1 * s, 0), (0, -.05 * s)], P(-.52 + dx, -.12, .38), None, 16))
    fuse(c, .022 * s, 5, fur, "cat")
    rope("tail", [P(.75, .05, .12), P(.98, -.12, .1), P(.85, -.36, .08), P(.45, -.42, .08), P(.1, -.42, .08)], .06 * s, fur)
    for dx in (-.1, .1):
        rope("lid", [P(-.52 + dx - .05, -.385, .25), P(-.52 + dx, -.40, .222), P(-.52 + dx + .05, -.385, .25)], .009 * s, INK)
    ball("nose", (.022 * s, .015 * s, .016 * s), P(-.52, -.395, .19), paint("nose", "#c98f86"))
cat((1.2, -.25, top1), 1.1)

# ---------------------------------------------------------------- the pier
PIER = .55
for i in range(46):
    x = -13.6 + i * .6
    o = box("plank", (.575, 9 + random.uniform(-.08, .08), .14), (x, -9.3, PIER - .07 + random.uniform(-.012, .012)), WOOD, .02, (0, random.uniform(-.008, .008), random.uniform(-.004, .004)))
    for y in (-5.05,): ball("nail", (.028, .028, .012), (x - .14, y, PIER + .003), STEEL); ball("nail", (.028, .028, .012), (x + .14, y, PIER + .003), STEEL)
box("beam", (28, .22, .34), (0, -4.98, PIER - .32), WOODX, .03)
for x in (-9, -5.4, -1.8, 1.8, 5.4, 9):
    lathe("pile", [(0, -2), (.2, -2), (.2, .32), (0, .32)], (x, -4.8, 0), WOODZ, 24)
def bollard(x):
    lathe("bollard", [(0, 0), (.3, 0), (.3, .08), (.17, .12), (.15, .42), (.27, .5), (.27, .6), (.18, .67), (0, .68)], (x, -5.35, PIER), STEEL)
    for k in range(3): rope("loop", [(x + .2 * math.cos(a * math.pi / 8), -5.35 + .2 * math.sin(a * math.pi / 8), PIER + .2 + k * .07) for a in range(17)], .038, ROPE)
bollard(-3.4); bollard(3.9)
rope("line", sag((-3.4, -5.2, PIER + .33), (-6.4, -.52, 1.5), .5), .036, ROPE)
for k in range(3):
    t = math.radians(38); rope("tie", [(-6.5 + (k - 1) * .06 * math.cos(t) + .55 * math.cos(a * math.pi / 8) * math.sin(t) * 1.02, .57 * math.sin(a * math.pi / 8), 1.5 + (k - 1) * .075 + .55 * math.cos(a * math.pi / 8) * math.cos(t) * .55) for a in range(17)], .04, ROPE)
for k in range(5):
    r = .5 - k * .012
    rope("coil", [(-1.7 + r * math.cos(a * math.pi / 10), -6.1 + r * math.sin(a * math.pi / 10), PIER + .05 + k * .075) for a in range(21)], .045, ROPE)

def crate(at, s, rz=0, text=None):
    hub = bpy.data.objects.new("crate", None); scene.collection.objects.link(hub); ps = [box("cr", (s * .94, s * .94, s * .94), (0, 0, 0), WOODZ, .01)]
    for k in range(4):
        z = -s / 2 + s * (k + .5) / 4
        for sy in (-1, 1): ps.append(box("cr", (s, .05, s / 4 - .02), (0, sy * s / 2, z), WOODX, .012))
        for sx in (-1, 1): ps.append(box("cr", (.05, s, s / 4 - .02), (sx * s / 2, 0, z), WOOD, .012))
        ps.append(box("cr", (s, s / 4 - .02, .05), (0, z, s / 2), WOODX, .012))
    for sx in (-1, 1): ps.append(box("cr", (.13, .05, s), (sx * (s / 2 - .065), -s / 2 - .04, 0), WOODZ, .012))
    if text: ps.append(words("crt", text, (0, -s / 2 - .05, s / 8 - .01), s * .24, INK, wide=s * .66))
    for p in ps: p.parent = hub
    hub.location = (at[0], at[1], at[2] + s / 2 + .02); hub.rotation_euler.z = rz
crate((-7.1, -5.9, PIER), 1.25, .14, "docker"); crate((-5.75, -6.0, PIER), .85, -.2)
pot((-7.25, -5.85, PIER + 1.3), 1.15); bush((-7.25, -5.85, PIER + 1.8), 90, .55, 1.15)

def mug(at, s):
    c = paint("mug", "#a07c63", rough=.5); p = [(0, 0), (.19 * s, 0), (.21 * s, .04 * s), (.21 * s, .44 * s), (.185 * s, .44 * s), (.18 * s, .36 * s), (0, .36 * s)]
    lathe("mug", p[:5] + [(.18 * s, .08 * s), (0, .08 * s)], at, c); lathe("coffee", [(0, .37 * s), (.182 * s, .37 * s)], at, paint("coffee", "#5a3b28", rough=.2))
    rope("ear", [(at[0] + dx * s, at[1], at[2] + dz * s) for dx, dz in ((.19, .36), (.33, .38), (.37, .22), (.3, .1), (.19, .1))], .032 * s, c)
mug((-5.8, -6.05, PIER + .9), .95)
SPOTS["steam"] = [(-5.8, -6.05, PIER + 1.33)]

# posts, string lights, and a lantern
def post(x, y, h):
    lathe("post", [(0, 0), (.13, 0), (.1, .1), (.075, h), (.1, h + .02), (.1, h + .08), (0, h + .12)], (x, y, PIER), WOODZ, 24)
post(-8.35, -5.2, 5.3); post(8.0, -5.2, 5.3)
top2 = row(2) + H / 2; mast = (-.15, .45, top2 + 1.55)
lathe("mast", [(0, 0), (.09, 0), (.09, .05), (.045, .06), (.035, 1.55), (.06, 1.57), (.06, 1.63), (0, 1.66)], (mast[0], mast[1], top2), WOODZ, 20)
hooks = [(-8.35, -5.2, PIER + 5.2), mast, (8.0, -5.2, PIER + 5.2)]
wire = paint("wire", "#6b5040", ao=.1)
for a, b in zip(hooks, hooks[1:]):
    pts = sag(a, b, 1.0, 40); rope("wire", pts, .013, wire)
    for j in range(2, 40, 4):
        p = pts[j]; lathe("cap", [(0, .03), (.03, .03), (.035, -.05), (0, -.05)], p, wire, 12); ball("bulb", (.055, .055, .085), (p[0], p[1], p[2] - .12), BULB); SPOTS.setdefault("bulbs", []).append(p)
def lantern(at, s):
    lathe("ln", [(0, 0), (.2 * s, 0), (.2 * s, .06 * s), (0, .06 * s)], at, STEEL); lathe("lg", [(.13 * s, .06 * s), (.16 * s, .25 * s), (.12 * s, .46 * s)], at, LAMP)
    lathe("lt", [(.19 * s, .46 * s), (.1 * s, .6 * s), (.04 * s, .62 * s), (0, .66 * s)], at, STEEL)
    for a in range(4): t = a * math.pi / 2 + .5; rope("lb", [(at[0] + .18 * s * math.cos(t), at[1] + .18 * s * math.sin(t), at[2] + z * s) for z in (.05, .25, .47)], .012 * s, STEEL)
    rope("lh", [(at[0] + dx * s, at[1], at[2] + dz * s) for dx, dz in ((-.17, .48), (-.17, .85), (.17, .85), (.17, .48))], .013 * s, STEEL)
lantern((5.2, -5.95, PIER), 1.15)
SPOTS["lamp"] = [o for o in scene.objects if o.name[:2] in ("ln", "lg", "lt", "lh")]
if NIGHT:
    for p, e in (((5.2, -5.95, PIER + .4), 45), ((-5.0, -4.6, 4.8), 60), ((0, -4.2, 6.0), 110), ((5, -4.6, 4.8), 60)):
        l = bpy.data.lights.new("glow", "POINT"); l.energy = e; l.color = (1, .68, .36); l.shadow_soft_size = .3
        o = bpy.data.objects.new("glow", l); o.location = p; scene.collection.objects.link(o)

# the signpost to the other two versions
lathe("sign", [(0, 0), (.1, 0), (.09, 2.35), (0, 2.42)], (6.75, -5.75, PIER), WOODZ, 24)
def board(id, text, z, way, rz):
    w, h = 1.6, .4; x0 = w / 2 * way
    v2 = [(-x0, -h / 2), (x0 * .8, -h / 2), (x0 * 1.08, 0), (x0 * .8, h / 2), (-x0, h / 2)]
    if way < 0: v2 = v2[::-1]
    n = 5; v = [(x, -.05, y) for x, y in v2] + [(x, .05, y) for x, y in v2]
    o = mesh("board", v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)], WOODX)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = .02; bv.segments = 2
    hub = bpy.data.objects.new("bh", None); scene.collection.objects.link(hub); t = words("bt", text, (0, -.056, -.01), .24, CREAM, wide=1.25)
    for p in (o, t): p.parent = hub
    hub.location = (6.75, -5.88, PIER + z); hub.rotation_euler.z = rz; SPOTS[id] = [o, t]
board("harbor", "3D HARBOR", 2.02, 1, .08); board("ocean", "2D OCEAN", 1.52, -1, -.06)

# ---------------------------------------------------------------- a branch reaching in from the top corner
def branch():
    me = [leaf_mesh("t%d" % i, g, .3, .15) for i, g in enumerate(GREENS)]; bark = paint("bark", "#8d6b52", "x")
    def grow(p, d, ln, r, depth):
        pts = [tuple(p)]
        for _ in range(6):
            d = (d + Vector((random.uniform(-.16, .16), random.uniform(-.1, .1), random.uniform(-.17, .1)))).normalized(); p = p + d * ln / 6; pts.append(tuple(p))
            if depth and random.random() < .85: grow(p.copy(), (d + Vector((random.uniform(-.7, .4), random.uniform(-.3, .3), random.uniform(-.9, .6)))).normalized(), ln * .5, r * .5, depth - 1)
            if depth < 2:
                for _ in range(4): leaf(random.choice(me), p + Vector([random.uniform(-.13, .13) for _ in range(3)]), (random.uniform(-2.4, -.6), random.uniform(-.7, .7), random.uniform(-3, 3)), random.uniform(.7, 1.15))
        rope("br", pts, r, bark)
    grow(Vector((9.6, -3.2, 7.6)), Vector((-1, 0, -.02)), 4.4, .075, 2)
branch()

# ---------------------------------------------------------------- water, hills, cranes, sky
AIR = dict(sky="#f3e6d3", high="#e2d0ba", cloud="#fdf8ef", h1="#ddd2bf", h2="#cfcab6", h3="#bcbeaa", crane="#c2b19b", water="#a9c2ba", deep="#86a8a4") if not NIGHT else \
      dict(sky="#4b5573", high="#262d49", cloud="#5d6482", h1="#434d6b", h2="#39435f", h3="#2f3953", crane="#2b334c", water="#3f5670", deep="#2b3d58")
def water():
    n, m = 260, 200; v, f = [], []
    for j in range(m + 1):
        y = -9 + 75 * (j / m) ** 2.0
        for i in range(n + 1):
            x = (-1 + 2 * i / n) * (16 + (y + 9) * .75)
            z = .05 * noise.noise(Vector((x * .55, y * 1.5, 0))) + .022 * noise.noise(Vector((x * 1.6, y * 4.2, 5)))
            v.append((x, y, z / (1 + max(y, 0) * .06)))
    for j in range(m):
        for i in range(n): a = j * (n + 1) + i; f.append((a, a + 1, a + n + 2, a + n + 1))
    mt = bpy.data.materials.new("water"); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes["Principled BSDF"]
    c = mixrgb(nt, "MIX", ramp(nt, tex(nt, .35, (1, 3.5, 1), 4), .35, .65), lin(AIR["deep"]), lin(AIR["water"]))
    a = nt.nodes.new("ShaderNodeAmbientOcclusion"); a.samples = 12; a.inputs["Distance"].default_value = .55
    c = mixrgb(nt, "MIX", ramp(nt, a.outputs["AO"], .86, .62), c, lin("#eef0e4" if not NIGHT else "#7f93a8"))
    nt.links.new(c, b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .2
    mesh("water", v, f, mt, True)
water()
def hills(y, base, amp, color, seed):
    v, n = [], 160
    for i in range(n + 1):
        x = -70 + 140 * i / n; h = base + amp * noise.fractal(Vector((x * .045 + seed, seed, 0)), .9, 2.1, 4)
        v += [(x, y, -1), (x, y, max(h, .1))]
    mesh("hill", v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], flat("hill%d" % seed, color))
hills(64, 5.2, 4.5, AIR["h1"], 3); hills(56, 3.0, 3.2, AIR["h2"], 11); hills(48, 1.2, 1.6, AIR["h3"], 23)
def crane(x, y, s, way):
    m = flat("crane", AIR["crane"]); B = lambda a, b, r: rope("cr", [(x + a[0] * s * way, y, a[1] * s), (x + (a[0] + b[0]) / 2 * s * way, y, (a[1] + b[1]) / 2 * s), (x + b[0] * s * way, y, b[1] * s)], r * s, m)
    for a, b, r in (((-1, 0), (-1, 5), .11), ((1, 0), (1, 5), .11), ((-1, 2.4), (1, 2.4), .08), ((-1, 0), (1, 2.4), .05), ((1, 0), (-1, 2.4), .05), ((-2.4, 5), (5.2, 5), .13), ((0, 5), (0, 7), .09), ((0, 7), (4.6, 5), .04), ((0, 7), (-2.2, 5), .04), ((3.4, 5), (3.4, 3.4), .03)): B(a, b, r)
    box("load", (1.2 * s, .2, .55 * s), (x + 3.4 * s * way, y, 3.2 * s), m, 0)
crane(-17.5, 42, 1.15, 1); crane(-9.5, 44, .95, 1); crane(21, 43, 1.1, -1)
box("quay", (30, 1, 1.0), (-17, 42.5, .3), flat("quay", AIR["crane"]), 0); box("quay", (18, 1, 1.0), (24, 43.5, .3), flat("quay", AIR["crane"]), 0)
for i, (x, z) in enumerate(((-13.6, 0), (-12.1, 0), (-13, 1), (17, 0), (15.5, 0))):
    c = ("#c9a58e", "#b3b9a4", "#d0b98f", "#a9b6bd", "#c9a58e")[i] if not NIGHT else ("#5a4b58", "#46546a", "#5d5560", "#3f516e", "#5a4b58")[i]
    box("far", (1.4, .3, .7), (x, 41.8, 1.15 + z * .72), flat("far%d" % i, c), 0)

w = bpy.data.worlds.new("sky"); scene.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground")
tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sp.inputs[0])
c = mixrgb(nt, "MIX", ramp(nt, sp.outputs["Z"], .02, .38), lin(AIR["sky"]), lin(AIR["high"]))
c = mixrgb(nt, "MIX", ramp(nt, tex(nt, 2.6, (1, 1, 3.2), 5, "Generated"), .5, .78), c, lin(AIR["cloud"]))
nt.links.new(c, bg.inputs[0]); bg.inputs[1].default_value = .95 if not NIGHT else .5

sun = bpy.data.lights.new("sun", "SUN"); so = bpy.data.objects.new("sun", sun); scene.collection.objects.link(so)
sun.angle = math.radians(5 if not NIGHT else 3); sun.energy = 3.3 if not NIGHT else .9; sun.color = (1, .86, .68) if not NIGHT else (.62, .74, 1)
so.rotation_euler = Vector((-.62, .55, -.68)).to_track_quat("-Z", "Y").to_euler()
if NIGHT:
    ball("moon", (2.0, .2, 2.0), (17.5, 62, 27.5), flat("moon", "#f4e8cc"))

# ---------------------------------------------------------------- camera
cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); scene.collection.objects.link(co); scene.camera = co
co.location = (3.9, -21.5, 6.7); cam.lens = 38.5
co.rotation_euler = (Vector((-.35, 0, 3.2)) - co.location).to_track_quat("-Z", "Y").to_euler()

r = scene.render; r.resolution_x, r.resolution_y, r.resolution_percentage = 2560, 1600, SCALE
r.engine = "CYCLES"; scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True; scene.cycles.max_bounces = 5
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = kind; prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = "GPU"; print("DEVICE", kind); break
    except Exception as e: print(kind, e)
scene.view_settings.view_transform = "Standard"
r.use_freestyle = True; r.line_thickness_mode = "ABSOLUTE"; r.line_thickness = SCALE / 100
fs = bpy.context.view_layer.freestyle_settings; fs.crease_angle = math.radians(128)
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("ink")
ls.select_silhouette = True; ls.select_border = False; ls.select_crease = True
ls.select_by_collection = True; ls.collection = PLAIN; ls.collection_negation = "EXCLUSIVE"
st = ls.linestyle or bpy.data.linestyles.new("ink"); ls.linestyle = st
st.color = lin("#6a4a36" if not NIGHT else "#1d2236")[:3]; st.alpha = .85; st.thickness = 2.8

def finish():
    """Brush strokes over the render, and a bloom round the lamps."""
    t = bpy.data.node_groups.new("finish", "CompositorNodeTree"); scene.compositing_node_group = t
    t.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl, k, g, o = (t.nodes.new(n) for n in ("CompositorNodeRLayers", "CompositorNodeKuwahara", "CompositorNodeGlare", "NodeGroupOutput"))
    for n in (k, g): print(n.bl_idname, [(i.name, i.type, getattr(i, "default_value", None)) for i in n.inputs])
    k.inputs["Type"].default_value = "Anisotropic"; k.inputs["Size"].default_value = 5.0 * SCALE / 100
    g.inputs["Type"].default_value = "Bloom"; g.inputs["Threshold"].default_value = 1.0 if NIGHT else 1.2
    g.inputs["Strength"].default_value = 1.0 if NIGHT else .25; g.inputs["Size"].default_value = .55
    t.links.new(rl.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], o.inputs[0])
try: finish()
except Exception as e: print("FINISH FAILED", repr(e))

bpy.context.view_layer.update()
def outline(objs):
    dg = bpy.context.evaluated_depsgraph_get(); pts = set()
    for o in objs:
        o, corners = o if isinstance(o, tuple) else (o, o.bound_box)
        for c in corners:
            p = world_to_camera_view(scene, co, o.matrix_world @ Vector(c)); pts.add((round(p.x * 100, 2), round((1 - p.y) * 100, 2)))
    pts = sorted(pts)
    if len(pts) < 3: return pts
    def half(ps):
        h = []
        for p in ps:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        return h[:-1]
    return half(pts) + half(pts[::-1])
def dot(p):
    q = world_to_camera_view(scene, co, Vector(p)); return (round(q.x * 100, 2), round((1 - q.y) * 100, 2))
json.dump({k: [dot(p) for p in v] if k in ("bulbs", "steam") else outline(v) for k, v in SPOTS.items()}, open(os.path.join(OUT, "spots.json"), "w"))
r.image_settings.file_format = "WEBP"; r.image_settings.quality = 88; r.filepath = os.path.join(OUT, "night.webp" if NIGHT else "day.webp")
bpy.ops.render.render(write_still=True)
