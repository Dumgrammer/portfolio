"""
What the models for /pier share: shapes in flat colors, and the export.

Everything is measured as on the page: x to the right, y up, z towards the
viewer. Three things are stored with every corner besides its color: `_INK`,
a number per part, so the page draws a line wherever two parts meet; `_SWAY`,
how far it moves in the wind; and the bones it follows, if there are any.
"""
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = ARGS[ARGS.index("--out") + 1] if "--out" in ARGS else "."
bpy.ops.wm.read_factory_settings(use_empty=True)

V = lambda *a: np.array(a, float)
TAU = math.tau


def lin(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def lerp(points, t):
    """Reads a value off a list of (t, value), smoothly; a value may be a tuple."""
    ts = [p[0] for p in points]
    vs = np.array([np.atleast_1d(p[1]) for p in points], float)
    out = []
    for k in range(vs.shape[1]):
        v = vs[:, k]
        i = min(max(np.searchsorted(ts, t) - 1, 0), len(ts) - 2)
        h = ts[i + 1] - ts[i]
        u = min(1, max(0, (t - ts[i]) / h))
        slope = lambda j: 0 if j in (0, len(ts) - 1) and False else (
            (v[min(j + 1, len(ts) - 1)] - v[max(j - 1, 0)]) / (ts[min(j + 1, len(ts) - 1)] - ts[max(j - 1, 0)]))
        a, b = slope(i) * h, slope(i + 1) * h
        out.append((2 * u**3 - 3 * u**2 + 1) * v[i] + (u**3 - 2 * u**2 + u) * a + (-2 * u**3 + 3 * u**2) * v[i + 1] + (u**3 - u**2) * b)
    return out[0] if len(out) == 1 else np.array(out)


def turned(p, turn=(0, 0, 0), about=(0, 0, 0)):
    """Turned about x, then y, then z."""
    p = np.asarray(p, float) - about
    for axis, a in enumerate(turn):
        if a:
            c, s = math.cos(a), math.sin(a)
            i, j = [(1, 2), (2, 0), (0, 1)][axis]
            q = p.copy()
            q[..., i], q[..., j] = c * p[..., i] - s * p[..., j], s * p[..., i] + c * p[..., j]
            p = q
    return p + about


# ---------------------------------------------------------------- shapes: (corners, faces)
def grid(rows, closed=False, cap=False):
    """Skin over rows of points; `closed` joins the ends of each row."""
    rows = [np.asarray(r, float) for r in rows]
    n = len(rows[0])
    vs = np.concatenate(rows)
    fs = []
    for r in range(len(rows) - 1):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            fs.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    if cap:
        fs += [tuple(range(n))[::-1], tuple((len(rows) - 1) * n + i for i in range(n))]
    return vs, fs


def box(size, at, turn=(0, 0, 0)):
    x, y, z = [s / 2 for s in size]
    vs = V([-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z])
    return turned(vs, turn) + at, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)]


def block(size, at, turn=(0, 0, 0)):
    return box(size, (at[0], at[1] + size[1] / 2, at[2]), turn)


def ring(rx, rz, at=(0, 0, 0), n=24, power=1, turn=(0, 0, 0)):
    """A flat ring facing up; `power` under 1 squares it off."""
    a = np.arange(n) / n * TAU
    s, c = np.sin(a), np.cos(a)
    p = np.stack([np.sign(s) * np.abs(s) ** power * rx, a * 0, np.sign(c) * np.abs(c) ** power * rz], 1)
    return turned(p, turn) + at


def lathe(profile, at, n=24):
    return grid([ring(max(r, .0001), max(r, .0001), (at[0], at[1] + y, at[2]), n) for r, y in profile], True, True)


def cyl(top, bottom, height, at, n=20, turn=(0, 0, 0)):
    vs, fs = grid([ring(bottom, bottom, (0, -height / 2, 0), n), ring(top, top, (0, height / 2, 0), n)], True, True)
    return turned(vs, turn) + at, fs


def ball(size, at, turn=(0, 0, 0), n=20, m=12):
    size = (size,) * 3 if np.isscalar(size) else size
    rows = [ring(math.sin(k / m * math.pi) + 1e-5, math.sin(k / m * math.pi) + 1e-5, (0, -math.cos(k / m * math.pi), 0), n) for k in range(m + 1)]
    vs, fs = grid(rows, True)
    return turned(vs * size, turn) + at, fs


def spline(points, n):
    points = np.asarray(points, float)
    ts = np.linspace(0, 1, len(points))
    return np.array([lerp(list(zip(ts, points)), t) for t in np.linspace(0, 1, n)])


def tube(points, r, n=8, steps=None, flat=1.0):
    """A pipe along points; `r` may be a function of 0..1."""
    p = spline(points, steps or len(points) * 4) if steps != 0 else np.asarray(points, float)
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
    side = np.cross(d[0], V(0, 0, 1) if abs(d[0][2]) < .9 else V(1, 0, 0))
    rows = []
    for k, (q, t) in enumerate(zip(p, d)):
        side = side - t * np.dot(side, t)
        side /= np.linalg.norm(side) + 1e-9
        up = np.cross(t, side)
        w = r(k / (len(p) - 1)) if callable(r) else r
        rows.append([q + (side * math.cos(a) + up * math.sin(a) * flat) * w for a in np.arange(n) / n * TAU])
    return grid(rows, True, True)


def torus(R, r, at, turn=(0, 0, 0), n=32, m=8):
    rows = []
    for a in np.arange(n + 1) / n * TAU:
        rows.append([((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for b in np.arange(m) / m * TAU])
    vs, fs = grid(rows, True)
    return turned(vs, turn) + at, fs


def leaf(at, turn, size, wide=.32):
    vs = V([0, 0, 0], [-wide, .42, .1], [wide, .42, .1], [0, .48, 0], [0, 1, .14])
    return turned(vs * size, turn) + at, [(0, 3, 1), (1, 3, 4), (0, 2, 3), (3, 2, 4)]


def cut(shape, f):
    """Cuts a shape along the line where f(corner) is 0, so a color can end there."""
    vs, fs = [np.asarray(p, float) for p in shape[0]], []
    k = [f(p) or 1e-9 for p in vs]
    new = {}

    def between(i, j):
        key = (min(i, j), max(i, j))
        if key not in new:
            new[key] = len(vs)
            t = k[i] / (k[i] - k[j])
            vs.append(vs[i] + (vs[j] - vs[i]) * t)
        return new[key]

    for face in shape[1]:
        if len({k[i] > 0 for i in face}) == 1:
            fs.append(face)
            continue
        for sign in (1, -1):
            part = []
            for i, j in zip(face, face[1:] + face[:1]):
                if k[i] * sign > 0:
                    part.append(i)
                if (k[i] > 0) != (k[j] > 0):
                    part.append(between(i, j))
            if len(part) > 2:
                fs.append(tuple(part))
    return np.array(vs), fs


def fuse(shapes, near, size=.007, passes=14, share=.3):
    """
    Closed shapes grown together into one skin, so no line is drawn where they
    meet. `near` says how much a corner is smoothed, from 0 to 1, and `share`
    how many of the faces are kept in the end.
    """
    import bmesh
    from mathutils.bvhtree import BVHTree
    vs, fs = [], []
    for v, f in shapes:
        fs += [tuple(i + len(vs) for i in q) for q in f]
        vs += [tuple(p) for p in v]
    me = bpy.data.meshes.new("fuse")
    me.from_pydata(vs, [], fs)
    bm = bmesh.new()
    bm.from_mesh(me)
    start = 0
    bm.faces.ensure_lookup_table()
    for _, f in shapes:  # every shape has to face outwards by itself
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[start:start + len(f)])
        start += len(f)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("fuse", me)
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("fuse", "REMESH")
    m.mode, m.voxel_size = "VOXEL", size
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([tuple(q.co) for q in done.vertices])
    f = [tuple(q.vertices) for q in done.polygons]
    e = np.array([tuple(q.vertices) for q in done.edges])
    bpy.data.objects.remove(o)
    tree = BVHTree.FromPolygons([Vector(q) for q in vs], fs)
    count = np.bincount(e.ravel(), minlength=len(v))[:, None]
    soft = np.array([near(q) for q in v])[:, None]
    for k in range(passes):
        mean = np.zeros_like(v)
        np.add.at(mean, e[:, 0], v[e[:, 1]])
        np.add.at(mean, e[:, 1], v[e[:, 0]])
        v = v + (mean / count - v) * np.maximum(soft, .5 if k < 3 else 0)
    # away from the joins it lies exactly on the shapes it was made from
    on = np.array([tuple(tree.find_nearest(Vector(q))[0]) for q in v])
    me = bpy.data.meshes.new("fuse")
    me.from_pydata([tuple(q) for q in on + (v - on) * soft], [], f)
    o = bpy.data.objects.new("fuse", me)
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.new("fewer", "DECIMATE").ratio = share
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = np.array([tuple(q.co) for q in done.vertices]), [tuple(q.vertices) for q in done.polygons]
    bpy.data.objects.remove(o)
    return out


def keep(shape, f):
    """The part of a shape where f(corner) is above 0."""
    vs, fs = cut(shape, f)
    fs = [q for q in fs if f(vs[list(q)].mean(0)) > 0]
    used = sorted({i for q in fs for i in q})
    new = {i: n for n, i in enumerate(used)}
    return vs[used], [tuple(new[i] for i in q) for q in fs]


# ---------------------------------------------------------------- models
class Model:
    """One mesh, put together from many shapes."""

    def __init__(self, name, material="cel", crease=38):
        self.name, self.material, self.crease = name, material, crease
        self.v, self.f, self.c, self.ink, self.sway, self.w = [], [], [], [], [], []
        self.lit = []
        self.count = 0
        self.thin = []
        self.part = 0

    def add(self, shape, color, ink=None, sway=0, bones=None, away=None, lit=None):
        """
        `color` may be a function of the middle of a face (see `cut`).
        `ink` groups shapes that no line should be drawn between. `sway` is a
        number or a function of a corner; `bones` is a name, or a function
        from a corner to {name: weight}. Something thin has to be told which
        way it faces: `away` from a point behind it. `lit` gives a corner another
        direction to be shaded by, and how much of it, so shade falls in one clean shape.
        """
        vs, fs = np.asarray(shape[0], float), shape[1]
        self.part += 1
        if away is not None:
            self.thin.append((len(self.f), len(self.f) + len(fs), V(*away)))
        number = ink if ink is not None else self.part + 40
        self.v.append(vs)
        self.f += [tuple(i + self.count for i in f) for f in fs]
        self.c += [lin(color(vs[list(f)].mean(0)) if callable(color) else color) for f in fs]
        self.ink += [((number * 37) % 251 + 2) / 255] * len(vs)
        self.sway += [sway(p) if callable(sway) else sway for p in vs]
        self.w += [bones(p) if callable(bones) else {bones: 1} if bones else {} for p in vs]
        self.lit += [lit(p) if lit else None for p in vs]
        self.count += len(vs)
        return self

    def build(self, rig=None):
        import bmesh
        vs = np.concatenate(self.v)
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([(x, -z, y) for x, y, z in vs], [], self.f)
        me.update()
        # a color belongs to a face, so it ends sharply where the next one starts
        paint = me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
        paint.data.foreach_set("color", np.array([c for f, c in zip(self.f, self.c) for _ in f]).ravel())
        me.color_attributes.active_color = paint
        me.attributes.new("_INK", "FLOAT", "POINT").data.foreach_set("value", np.array(self.ink, "f"))
        if any(self.sway):
            me.attributes.new("_SWAY", "FLOAT", "POINT").data.foreach_set("value", np.array(self.sway, "f"))
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.faces.ensure_lookup_table()
        for a, b, (x, y, z) in self.thin:
            fs = bm.faces[a:b]
            for f in fs:
                f.normal_update()
            if sum(f.normal.dot(f.calc_center_median() - Vector((x, -z, y))) * f.calc_area() for f in fs) < 0:
                bmesh.ops.reverse_faces(bm, faces=fs)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(self.crease))
        if any(self.lit):
            turned_to = []
            for loop, n in zip(me.loops, me.corner_normals):
                n, to = Vector(n.vector), self.lit[loop.vertex_index]
                if to:
                    (x, y, z), k = to
                    n = (n * (1 - k) + Vector((x, -z, y)).normalized() * k).normalized()
                turned_to.append(n)
            me.normals_split_custom_set(turned_to)
        m = bpy.data.materials.get(self.material) or bpy.data.materials.new(self.material)
        m.use_backface_culling = False
        me.materials.append(m)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        if rig:
            names = sorted({b for w in self.w for b in w})
            groups = {b: o.vertex_groups.new(name=b) for b in names}
            for i, w in enumerate(self.w):
                total = sum(w.values())
                for b, x in w.items():
                    if x > .001:
                        groups[b].add([i], x / total, "REPLACE")
            o.modifiers.new("rig", "ARMATURE").object = rig
            o.parent = rig
        return o


def rig(bones, name="rig"):
    """An armature from {name: (parent, head, tail)}."""
    arm = bpy.data.armatures.new(name)
    o = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    for b, (parent, head, tail) in bones.items():
        e = arm.edit_bones.new(b)
        e.head, e.tail = [(p[0], -p[2], p[1]) for p in (head, tail)]
        if parent:
            e.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


def export(name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_animations=False, export_attributes=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT", export_skins=True, export_morph=False)
    print("Saved:", path, os.path.getsize(path) // 1024, "KB", sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"), "faces")
