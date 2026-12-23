"""
The desk the captain's log lies on, seen from above. The notebook itself is
drawn by the page, over the empty middle.

  blender -b -P art/logbook.py -- --out DIR --font STENCIL.ttf [--night] [--scale 50] [--samples 128]

Writes log-day.webp or log-night.webp.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

TOP_WOOD = paint("desktop", "#a9805c", "x", rough=.5)
for i in range(-8, 9):
    box("board", (30, 1.27, .3), (random.uniform(-2, 2), i * 1.3, -.15 + random.uniform(-.008, .008)), TOP_WOOD, .03)

box("under", (40, 30, .2), (0, 0, -.42), paint("under", "#4a3020"), 0)

# the whale, whittled small, with three containers
hub = voxel_whale((-6.75, 3.3, .72), .1, math.radians(24))
hub.rotation_euler = (math.radians(26), 0, math.radians(24))
for i, c in enumerate(("#d9ab5f", "#c9775a", "#8ba583")):
    b = box("toy", (3.2, 5.4, 2.4), (-1.4 + i * 3.6, 0, 1.3), paint("toy%d" % i, c), .15); b.parent = hub

# coffee
mug((6.75, 3.35, 0), 3.4)

# a pencil and a brass compass
def pencil(at, turn, color):
    hub = bpy.data.objects.new("pencil", None); scene.collection.objects.link(hub)
    ps = [lathe("p", [(0, 0), (.1, 0), (.1, 2.6), (.035, 2.95)], (0, 0, 0), paint("p" + color, color), 6), lathe("p", [(.035, 2.95), (0, 3.06)], (0, 0, 0), INK, 8),
          lathe("p", [(.105, -.02), (.105, .16)], (0, 0, 0), STEEL, 16), lathe("p", [(0, -.24), (.09, -.22), (.1, 0)], (0, 0, 0), paint("rubber", "#d99a92"), 16)]
    for p in ps: p.parent = hub
    hub.location = at; hub.rotation_euler = (math.pi / 2, 0, turn)
pencil((6.6, -1.9, .1), math.radians(9), "#d9a549"); pencil((7.15, -1.6, .1), math.radians(-5), "#4f86b3")
def compass(at, s):
    brass = paint("brass", "#c79a4e", rough=.35)
    lathe("case", [(0, 0), (s, 0), (s * 1.04, .12), (s, .26), (s * .9, .27), (s * .88, .2), (0, .2)], at, brass, 64)
    lathe("dial", [(0, .21), (s * .87, .21)], at, CREAM)
    for k in range(16):
        a = k * math.pi / 8; r = s * .76
        box("tick", (.02, s * (.16 if k % 4 == 0 else .08), .01), (at[0] + r * math.sin(a), at[1] + r * math.cos(a), at[2] + .215), INK, 0, (0, 0, -a))
    for way, m in ((1, paint("north", "#b5533c")), (-1, STEEL)):
        t = math.radians(32); n = mesh("needle", [(-.07, 0, 0), (.07, 0, 0), (0, way * s * .66, 0)], [(0, 1, 2) if way > 0 else (0, 2, 1)], m); n.location = (at[0], at[1], at[2] + .24); n.rotation_euler.z = -t
    ball("pin", (.05, .05, .03), (at[0], at[1], at[2] + .25), brass)
compass((-6.9, -3.35, 0), .85)
me = [leaf_mesh("d%d" % i, g, .5, .34) for i, g in enumerate(GREENS)]
for x, y, t in ((-7.5, -.5, .6), (-6.9, -.9, 2.1), (-7.3, .5, 4.0), (5.4, 4.6, 1.2)): leaf(random.choice(me), (x, y, .03), (0, 0, t))

w = bpy.data.worlds.new("room"); scene.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs[0].default_value = lin("#f3e3cc" if not NIGHT else "#3a4668"); bg.inputs[1].default_value = .75 if not NIGHT else .22
def light(kind, at, energy, color, size, aim=(0, 0, 0)):
    l = bpy.data.lights.new("l", kind); l.energy = energy; l.color = color
    if kind == "SUN": l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new("l", l); scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
if NIGHT: light("POINT", (-4.5, 6.2, 4.2), 900, (1, .7, .4), .5); light("POINT", (7.5, -5, 5), 160, (1, .66, .36), .5)
else: light("SUN", (-6, 7, 8), 2.6, (1, .87, .7), math.radians(4))

cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); scene.collection.objects.link(co); scene.camera = co
co.location = (0, -1.2, 22); cam.lens = 46
co.rotation_euler = (-co.location).to_track_quat("-Z", "Y").to_euler()
render("log-day")
