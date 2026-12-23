"""Paint, shapes, props, and the finish shared by the pictures in this folder."""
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
# first of all, since outlines are measured with it
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 2560, 1600, SCALE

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
PLAIN = bpy.data.collections.new("plain")  # for anything drawn without ink lines
scene.collection.children.link(PLAIN)

# ---------------------------------------------------------------- the whale
# The same whale as in the 3D harbor, cube for cube: these numbers are the ones
# in 3d/src/world/fleet.ts. Change it there first, then here.
def curve(P, x):  # curveAt in src/world/pixels.ts
    last = len(P) - 1
    if x <= P[0][0]: return P[0][1]
    if x >= P[last][0]: return P[last][1]
    i = 0
    while P[i + 1][0] < x: i += 1
    rise = lambda n: (P[n + 1][1] - P[n][1]) / (P[n + 1][0] - P[n][0])
    def slope(n):
        if n in (0, last): return 0
        a, b = rise(n - 1), rise(n); return 2 * a * b / (a + b) if a * b > 0 else 0
    w = P[i + 1][0] - P[i][0]; t = (x - P[i][0]) / w
    return (2 * t**3 - 3 * t**2 + 1) * P[i][1] + (t**3 - 2 * t**2 + t) * w * slope(i) + (3 * t**2 - 2 * t**3) * P[i + 1][1] + (t**3 - t**2) * w * slope(i + 1)
TOP = [(3.9, 10.5), (5.2, 10.9), (6.6, 11.7), (7.6, 11.8), (23.2, 11.8), (23.8, 12.1), (24, 13)]
BOTTOM = [(3.9, 12.3), (4.3, 13), (5.1, 15.1), (6.1, 16.8), (7.3, 18), (8.8, 19.1), (10.6, 20), (12.7, 20.6), (15.6, 20.9),
          (18.6, 20.6), (20.9, 19.8), (22.3, 18.6), (23.3, 16.7), (23.9, 14.6), (24, 13.4)]
WIDTH = [(3.9, .9), (5.2, 1.3), (6.6, 2.2), (8.4, 3.6), (11, 4.5), (15, 4.8), (19, 4.7), (21.5, 4.1), (23, 3.1), (23.8, 1.9), (24, 1)]
SKIN, SKIN_DARK, SKIN_DEEP, SKIN_LIGHT = (lin(c) for c in ("#2b82c4", "#1d6aa6", "#165485", "#62abdf"))

def cubes(name, cells, size, mat, hub):
    """One mesh of every face of the cubes that shows, colored cube by cube."""
    v, f, col = [], [], []
    sides = (((1, 0, 0), ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1))), ((-1, 0, 0), ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0))),
             ((0, 1, 0), ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0))), ((0, -1, 0), ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1))),
             ((0, 0, 1), ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))), ((0, 0, -1), ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0))))
    rnd = random.Random(3)
    for (i, j, k), c in cells.items():
        g = rnd.uniform(.88, 1.1); c = tuple(min(1, x * g) for x in c[:3]) + (1,)
        for (a, b, d), quad in sides:
            if (i + a, j + b, k + d) in cells: continue
            n = len(v); v += [((i + x) * size, (j + y) * size, (k + z) * size) for x, y, z in quad]; f.append((n, n + 1, n + 2, n + 3)); col += [c] * 4
    o = mesh(name, v, f, mat); at = o.data.color_attributes.new("cube", "FLOAT_COLOR", "CORNER")
    for d, c in zip(at.data, col): d.color = c
    o.parent = hub; return o

def voxel_whale(at, scale, turn=0):
    """`at` is the middle of its deck, and `scale` the size of a unit of the logo."""
    m = paint("whale", "#1f74b4", shade="#0c3556", ao=.6, rough=.7)
    if "cube" not in [n.name for n in m.node_tree.nodes]:
        nt = m.node_tree; b = nt.nodes["Principled BSDF"]; col = b.inputs["Base Color"].links[0].from_socket
        a = nt.nodes.new("ShaderNodeAttribute"); a.name = "cube"; a.attribute_name = "cube"
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = 1.1 * scale
        nt.links.new(mixrgb(nt, "MULTIPLY", ramp(nt, ao.outputs["AO"], 1, .25), a.outputs["Color"], lin("#4c7ba0")), b.inputs["Base Color"])
    rnd = random.Random(5); W = .5; hull = {}
    for i in range(-17, 25):
        x = (i + .5) * W + 12
        if x < 3.9 or x > 24: continue
        top, bottom = 11.8 - curve(TOP, x), 11.8 - curve(BOTTOM, x); mid, half, width = (top + bottom) / 2, (top - bottom) / 2, curve(WIDTH, x)
        for j in range(-20, 4):
            y = (j + .5) * W; dy = (y - mid) / half
            if abs(dy) > 1: continue
            reach = width * (1 - abs(dy) ** (5 if dy > 0 and x > 7 else 2.5)) ** (1 / 2.8)
            for k in range(-10, 10):
                if abs((k + .5) * W) > reach: continue
                tone = (top - y) / (top - max(bottom, -7.5)) + (rnd.random() - .5) * .3
                hull[(i, k, j)] = SKIN_LIGHT if y > top - W else SKIN if tone < .42 else SKIN_DARK if tone < .82 else SKIN_DEEP
    for side in (1, -1):
        for n in range(4):
            for a in range(4):
                for b in range(2): hull[(6 - n + a, 9 + n // 2 if side > 0 else -10 - n // 2, -9 - n // 2 + b)] = SKIN_DARK
    tail = {}; near, far = Vector((-5.4, 2.5, 3.8)), Vector((-1, 5.6, -3.8)); normal = near.cross(far).normalized()
    for tip in (near, far):
        bend = tip * .55 + Vector((1.1, -.45, 0))
        for s in range(61):
            t = s / 60; p0 = bend * 2 * t * (1 - t) + tip * t * t; tan = (bend * 2 * (1 - 2 * t) + tip * 2 * t).normalized()
            across = normal.cross(tan).normalized(); reach = curve([(0, .8), (.25, 1.3), (.55, 1.5), (.85, .8), (1, .2)], t); c = -reach
            while c <= reach:
                for n in (-.35, 0, .35):
                    p = p0 + across * c + normal * n
                    tail[(math.floor(p.x / W), math.floor(-p.z / W), math.floor(p.y / W))] = SKIN_LIGHT if t > .72 else SKIN
                c += .2
    # the joint, which the harbor hides with its rounder light
    for i in range(-2, 3):
        for k in range(-2, 2):
            for j in range(-2, 2): tail.setdefault((i, k, j), SKIN)
    hub = bpy.data.objects.new("whale", None); scene.collection.objects.link(hub)
    cubes("hull", hull, W, m, hub); o = cubes("flukes", tail, W, m, hub); o.location = (-7.4, -.03, .37)  # a hair off the grid, so no faces share a plane
    hub.location = at; hub.scale = (scale,) * 3; hub.rotation_euler.z = turn
    return hub

def smooth_whale(at, scale):
    """The harbor's whale without the cubes: the same outline and flukes, under a flat deck. `at` and `scale` as above."""
    m = paint("whale-soft", "#3f8fcb", shade="#1b5585", ao=.5, rough=.55)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; col = b.inputs["Base Color"].links[0].from_socket
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0])
    col = mixrgb(nt, "MULTIPLY", ramp(nt, sp.outputs["Z"], -1.2 * scale, -6.4 * scale), col, lin("#6f9fc4"))
    geo = nt.nodes.new("ShaderNodeNewGeometry"); up = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Normal"], up.inputs[0])
    col = mixrgb(nt, "MIX", ramp(nt, up.outputs["Z"], .55, .95), col, lin("#79b4dc"))
    # painted wood: the grain shows through, and the paint has worn thin in places
    grain = tex(nt, 1.1, (.35, 5, 5), 6, rough=.7)
    col = mixrgb(nt, "MULTIPLY", ramp(nt, grain, .46, .7), col, lin("#8db4d2"))
    wear = nt.nodes.new("ShaderNodeMath"); wear.operation = "MULTIPLY"
    nt.links.new(ramp(nt, tex(nt, 3.2, (.3, 3, 3), 6, rough=.75), .62, .7), wear.inputs[0]); nt.links.new(ramp(nt, tex(nt, .7), .5, .66), wear.inputs[1])
    col = mixrgb(nt, "MIX", wear.outputs[0], col, lin("#c3a27f")); nt.links.new(col, b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .25; bump.inputs["Distance"].default_value = .05
    nt.links.new(grain, bump.inputs["Height"]); nt.links.new(bump.outputs[0], b.inputs["Normal"])
    def loft(name, rings):
        n = len(rings[0]); v = [p for r in rings for p in r]
        f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rings) - 1) for j in range(n)]
        return mesh(name, v, f + [tuple(range(n))[::-1], tuple((len(rings) - 1) * n + j for j in range(n))])
    rings, seg = [], 72
    for i in range(121):
        x = 3.9 + 20.1 * (.5 - .5 * math.cos(math.pi * i / 120))
        top, bottom, w = 11.8 - curve(TOP, x), 11.8 - curve(BOTTOM, x), curve(WIDTH, x); mid, half = (top + bottom) / 2, (top - bottom) / 2; ring = []
        for j in range(seg):
            a = 2 * math.pi * j / seg; c, s = math.cos(a), math.sin(a); up = s > 0 and x > 7
            # a squared-off top is what makes the deck flat
            e, g = (.22, .3) if up else (.85, .8)
            ring.append(((x - 12) * scale, w * math.copysign(abs(c) ** g, c) * scale, (mid + half * math.copysign(abs(s) ** e, s)) * scale))
        rings.append(ring)
    parts = [loft("hull", rings)]
    near, far = Vector((-5.4, 2.5, 3.8)), Vector((-1, 5.6, -3.8)); normal = near.cross(far).normalized(); flip = lambda p: (p.x * scale, -p.z * scale, p.y * scale)
    root = Vector((-7.4, .1, 0))
    for tip in (near, far):
        bend = tip * .55 + Vector((1.1, -.45, 0)); rings = []
        for s in range(41):
            t = s / 40; p0 = bend * 2 * t * (1 - t) + tip * t * t; tan = (bend * 2 * (1 - 2 * t) + tip * 2 * t).normalized(); across = normal.cross(tan).normalized()
            r = curve([(0, .9), (.25, 1.35), (.55, 1.6), (.85, 1.0), (.96, .6), (1, .15)], t); th = curve([(0, .95), (.3, .6), (.8, .4), (.96, .28), (1, .12)], t)
            rings.append([flip(root + p0 + across * r * math.cos(2 * math.pi * j / 24) + normal * th * math.sin(2 * math.pi * j / 24)) for j in range(24)])
        parts.append(loft("fluke", rings))
    parts.append(ball("joint", (1.7 * scale, 1.05 * scale, 1.0 * scale), flip(root + Vector((.5, -.15, 0))), None, (0, math.radians(-12), 0)))
    o = fuse(parts, .05, 6, m, "whale"); o.location = at
    for side in (-1, 1):
        f = ball("fin", (1.7 * scale, .34 * scale, .75 * scale), (at[0] + 4.6 * scale, at[1] + side * 4.75 * scale, at[2] - 4.5 * scale), m, (math.radians(side * 22), math.radians(20), math.radians(side * 12)))
    return o

# ---------------------------------------------------------------- props
def lantern(at, s):
    lathe("ln", [(0, 0), (.2 * s, 0), (.2 * s, .06 * s), (0, .06 * s)], at, STEEL); lathe("lg", [(.13 * s, .06 * s), (.16 * s, .25 * s), (.12 * s, .46 * s)], at, LAMP)
    lathe("lt", [(.19 * s, .46 * s), (.1 * s, .6 * s), (.04 * s, .62 * s), (0, .66 * s)], at, STEEL)
    for a in range(4): t = a * math.pi / 2 + .5; rope("lb", [(at[0] + .18 * s * math.cos(t), at[1] + .18 * s * math.sin(t), at[2] + z * s) for z in (.05, .25, .47)], .012 * s, STEEL)
    rope("lh", [(at[0] + dx * s, at[1], at[2] + dz * s) for dx, dz in ((-.17, .48), (-.17, .85), (.17, .85), (.17, .48))], .013 * s, STEEL)
def mug(at, s):
    c = paint("mug", "#a07c63", rough=.5); p = [(0, 0), (.19 * s, 0), (.21 * s, .04 * s), (.21 * s, .44 * s), (.185 * s, .44 * s), (.18 * s, .36 * s), (0, .36 * s)]
    lathe("mug", p[:5] + [(.18 * s, .08 * s), (0, .08 * s)], at, c); lathe("coffee", [(0, .37 * s), (.182 * s, .37 * s)], at, paint("coffee", "#5a3b28", rough=.2))
    rope("ear", [(at[0] + dx * s, at[1], at[2] + dz * s) for dx, dz in ((.19, .36), (.33, .38), (.37, .22), (.3, .1), (.19, .1))], .032 * s, c)

# ---------------------------------------------------------------- the finish
def finish():
    """Brush strokes over the render, and a bloom round the lamps."""
    t = bpy.data.node_groups.new("finish", "CompositorNodeTree"); scene.compositing_node_group = t
    t.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl, k, g, o = (t.nodes.new(n) for n in ("CompositorNodeRLayers", "CompositorNodeKuwahara", "CompositorNodeGlare", "NodeGroupOutput"))
    k.inputs["Type"].default_value = "Anisotropic"; k.inputs["Size"].default_value = 5.0 * SCALE / 100
    g.inputs["Type"].default_value = "Bloom"; g.inputs["Threshold"].default_value = 1.0 if NIGHT else 1.2
    g.inputs["Strength"].default_value = 1.0 if NIGHT else .25; g.inputs["Size"].default_value = .55
    t.links.new(rl.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], o.inputs[0])
def render(name):
    """Renders `name`, or its night version, as painted."""
    r = scene.render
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

    finish()
    r.image_settings.file_format = "WEBP"; r.image_settings.quality = 88; r.filepath = os.path.join(OUT, name.replace("day", "night") + ".webp" if NIGHT else name + ".webp")
    bpy.ops.render.render(write_still=True)
