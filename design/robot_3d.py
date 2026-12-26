# 3D-робот помічника: махає рукою, кадри потім складаються в одну стрічку.
# blender -b -P design/robot_3d.py -- <тека для png> <розмір> <семпли> <hat|plain> [номери кадрів]
import os

# Форми, матеріали й світло ті самі, що в іконок
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons_3d.py'), encoding='utf-8').read().split('ICONS = (')[0])
HAT = argv[3] == 'hat'
FRAMES = 24
WANTED = [int(n) for n in argv[4:]] or range(FRAMES)


def glow(col, power):
    m = mat(col, .3)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = lin(col)
    b.inputs['Emission Strength'].default_value = power
    return m


def wire(root, pts, r, m):
    cu = bpy.data.curves.new('w', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, 6, True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    o = bpy.data.objects.new('w', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    o.parent = root
    for x in (pts[0], pts[-1]):
        ball(root, x, r, m)
    return o


def group(parent, loc=(0, 0, 0)):
    e = empty((0, 0, 0), loc)
    e.parent = parent
    return e


def visor_y(x, z):
    """Поверхня екрана обличчя: на ній лежать очі й усмішка."""
    k = 1 - (x / .72) ** 2 - ((z - .02) / .5) ** 2
    return -.36 - .47 * math.sqrt(max(k, 0)) - .012


def arm(root, side, white, green):
    p = group(root, (side * .56, -.04, -.26))
    ball(p, (0, 0, 0), .17, green)
    ball(p, (0, 0, -.27), .135, white, (1, 1, 2.0))
    ball(p, (0, 0, -.57), .175, green, (1, .9, 1.05))
    ball(p, (-side * .15, -.06, -.52), .075, green, (1, 1, 1.35))
    return p


def robot():
    white, green, dark = mat('#F7FCFA', .3), mat('#0B9A76', .34), mat('#06281F', .16)
    yellow, mint = mat('#FFC21F', .3), glow('#7CF5CF', 2.2)
    e = empty((0, 0, 0), (0, 0, -.1))
    # тулуб-крапля, він трохи висить у повітрі
    lathe(e, [(.001, -1.2), (.17, -1.18), (.33, -1.08), (.46, -.9), (.54, -.68), (.55, -.48), (.47, -.28), (.32, -.14), (.001, -.1)], white)
    torus(e, (0, 0, -.96), .425, .05, green)
    cyl(e, (0, 0, -.1), .24, .16, green, .04)
    ball(e, (0, -.52, -.56), .15, yellow, (1, .35, 1))

    head = group(e, (0, 0, .5))
    ball(head, (0, 0, 0), .8, white, (1.12, .92, .86))
    ball(head, (0, -.36, .02), 1, dark, (.72, .47, .5))
    for s in (-1, 1):
        cyl(head, (s * .9, 0, 0), .24, .16, green, .06, (0, math.pi / 2, 0))
        cyl(head, (s * 1.0, 0, 0), .13, .08, yellow, .03, (0, math.pi / 2, 0))
    if not HAT:
        cyl(head, (0, 0, .78), .045, .3, green, .01)
        ball(head, (0, 0, .97), .13, yellow)

    def face(points, r):
        return wire(head, [(x, visor_y(x, z), z) for x, z in points], r, mint)

    calm = [ball(head, (s * .26, visor_y(s * .26, .07), .07), .1, mint, (.85, .35, 1.25)) for s in (-1, 1)]
    before = set(bpy.data.objects)
    for s in (-1, 1):
        face([(s * .26 + .115 * math.cos(a), .02 + .13 * math.sin(a)) for a in [math.pi * i / 16 for i in range(17)]], .034)
    happy = [o for o in bpy.data.objects if o not in before]
    face([(.12 * math.cos(a), -.14 + .07 * math.sin(a)) for a in [math.pi + math.pi * i / 16 for i in range(17)]], .026)

    if HAT:
        before = set(bpy.data.objects)
        hat()
        top = [o for o in bpy.data.objects if o not in before]
        h = group(head, (-.05, .06, .93))
        h.rotation_euler = (math.radians(-6), math.radians(-9), 0)
        h.scale = (HAT_SIZE,) * 3
        for o in top:
            if o.parent is None:
                o.parent = h
    left, right = arm(e, -1, white, green), arm(e, 1, white, green)
    return e, head, left, right, calm, happy


HAT_SIZE = .47


def smooth(t):
    t = min(max(t, 0), 1)
    return t * t * (3 - 2 * t)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
body, head, left, right, calm, happy = robot()
w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = lin('#DDF6F0')
w.node_tree.nodes['Background'].inputs[1].default_value = .62
area((-3.6, -4.4, 5), 3, 420, '#FFF3DC')
area((4.6, -3, 1.6), 4, 120, '#D8F5FF')
area((1.5, 4, 4), 3, 260, '#FFE6B8')
cam = bpy.data.cameras.new('c')
cam.lens = 94
co = bpy.data.objects.new('c', cam)
sc.collection.objects.link(co)
target = Vector((.1, 0, .14 if HAT else .06))
co.location = target + Vector((0, -9.6, 1.5))
co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = co
sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = SIZE
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'

for n in WANTED:
    # 0-5 піднімає руку, 5-18 махає, 18-24 опускає
    up = smooth(n / 5) * (1 - smooth((n - 18) / 6))
    swing = math.sin((n - 5) / 13 * math.pi * 4) if 5 <= n <= 18 else 0
    right.rotation_euler = (0, math.radians(-14 - 106 * up - 21 * swing), 0)
    # Рука виходить уперед і трохи довшає, щоб долоня не ховалась за вухом
    right.location.y = -.04 - .3 * up
    right.scale = (1, 1, 1 + .22 * up)
    left.rotation_euler = (0, math.radians(14 + 8 * up), 0)
    head.rotation_euler = (math.radians(-3 * up), math.radians(-7 * up - 2 * swing), math.radians(4 - 4 * up))
    body.location.z = -.1 + .05 * up
    for o in calm:
        o.hide_render = up > .5
    for o in happy:
        o.hide_render = up <= .5
    sc.render.filepath = f'{OUT}/{n:02d}.png'
    bpy.ops.render.render(write_still=True)
