# 3D-іконки сайту: вікно «Дати оголошення», галузі, меню профілю, Telegram, сповіщення, статуси, фільтри, зима.
# blender -b -P design/icons_3d.py -- <тека для png> <розмір> <семпли> [назви]
import bpy, math, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, SIZE, SAMPLES = argv[0], int(argv[1]), int(argv[2])
ONLY = argv[3:]


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(col, rough=.42, metal=0):
    m = bpy.data.materials.new(col)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


def finish(o, m, bevel=0, root=None):
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method = bevel, 8, 'ANGLE'
    o.modifiers.new('n', 'WEIGHTED_NORMAL')
    o.parent = root
    return o


def box(root, loc, size, m, bevel=.06, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, bevel, root)


def slab(root, loc, w, h, d, r, m, bevel=.05):
    """Плитка w×h з круглими кутами r, лицем до -Y."""
    cu = bpy.data.curves.new('s', 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    sp = cu.splines.new('POLY')
    pts = []
    for cx, cz, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(13):
            a = math.radians(a0 + 90 * i / 12)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    sp.points.add(len(pts) - 1)
    for p, (x, z) in zip(sp.points, pts):
        p.co = (x, z, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude = d / 2 - bevel
    cu.bevel_depth = bevel
    cu.bevel_resolution = 5
    o = bpy.data.objects.new('slab', cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, (math.pi / 2, 0, 0)
    cu.materials.append(m)
    o.parent = root
    return o


def cyl(root, loc, r, d, m, bevel=.04, rot=(0, 0, 0), seg=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, vertices=seg, location=loc, rotation=rot)
    return finish(bpy.context.object, m, bevel, root)


def ball(root, loc, r, m, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=32, location=loc)
    o = bpy.context.object
    o.scale = scale
    return finish(o, m, 0, root)


def torus(root, loc, r, t, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=72, minor_segments=20, location=loc, rotation=rot)
    return finish(bpy.context.object, m, 0, root)


def lathe(root, prof, m, sx=1, seg=96):
    vs, fs, n = [], [], len(prof)
    for r, z in prof:
        vs += [(sx * r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    for k in range(n - 1):
        fs += [(k*seg+i, k*seg+(i+1) % seg, (k+1)*seg+(i+1) % seg, (k+1)*seg+i) for i in range(seg)]
    me = bpy.data.meshes.new('l')
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('l', me)
    bpy.context.collection.objects.link(o)
    return finish(o, m, 0, root)


def check(root, x, y, z, s, m, w=.12):
    """Галочка з двох паличок."""
    box(root, (x - .17*s, y, z - .06*s), (w*s, .1*s, .36*s), m, .045*s, (0, math.radians(-45), 0))
    box(root, (x + .12*s, y, z + .04*s), (w*s, .1*s, .66*s), m, .045*s, (0, math.radians(40), 0))


def empty(rot, loc=(0, 0, 0)):
    e = bpy.data.objects.new('root', None)
    bpy.context.collection.objects.link(e)
    e.rotation_euler = [math.radians(a) for a in rot]
    e.location = loc
    return e


def helmet(badge=True):
    yellow, dark, white = mat('#FFC21F', .28), mat('#0B7A63', .4), mat('#FFFFFF', .35)
    e = empty((-6, 9, 26))
    dome = [(1.0, 0), (1.0, .12), (.985, .3), (.93, .5), (.82, .7), (.66, .86), (.44, .98), (.2, 1.04), (.001, 1.055)]
    lathe(e, [(r * 1.12, z * 1.12) for r, z in dome], yellow)
    # козирок: спереду ширший
    brim = lathe(e, [(1.05, .02), (1.3, -.03), (1.4, -.07), (1.42, -.12), (1.38, -.16), (1.25, -.13), (1.0, -.08)], yellow)
    for v in brim.data.vertices:
        if v.co.y < 0:
            r = math.hypot(v.co.x, v.co.y)
            front = (-v.co.y / r) ** 2
            v.co.y *= 1 + .3 * front * (r - .95) / .45
            v.co.z -= .1 * front * (r - .95) / .45
    # три ребра зверху
    for x, h in ((0, 1.0), (-.34, .93), (.34, .93)):
        pts = 40
        cu = bpy.data.curves.new('rib', 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', (.105 if x == 0 else .075), 6
        sp = cu.splines.new('POLY')
        sp.points.add(pts)
        for i, p in enumerate(sp.points):
            a = math.radians(16 + 148 * i / pts)
            R = 1.12 * math.sqrt(1 - (x / 1.12) ** 2)
            p.co = (x, -R * math.cos(a), 1.07 * R * math.sin(a) + .02, 1)
        cu.use_fill_caps = True
        o = bpy.data.objects.new('rib', cu)
        bpy.context.collection.objects.link(o)
        cu.materials.append(yellow)
        o.parent = e
    if not badge:
        return
    # значок спереду
    b = empty((0, 0, 0))
    b.parent = e
    b.location, b.rotation_euler = (0, -1.13, .42), (math.radians(-20), 0, 0)
    slab(b, (0, -.02, 0), .62, .56, .16, .16, dark, .05)
    check(b, 0, -.12, 0, .5, white, .14)


def cv():
    paper, line, green, skin, hair, gold, white, back = (
        mat('#FFFFFF', .5), mat('#BFE6D8', .5), mat('#0E8C74', .4), mat('#FFC9A3', .5),
        mat('#7A4A2B', .5), mat('#FFC21F', .28), mat('#FFFFFF', .4), mat('#1F6FE0', .4))
    e = empty((-4, 7, 20))
    b = empty((0, -9, 0), (.16, .16, -.02))
    b.parent = e
    slab(b, (0, 0, 0), 1.9, 2.5, .14, .24, back)
    slab(e, (0, 0, 0), 1.9, 2.5, .14, .24, paper)
    # портрет
    slab(e, (-.42, -.1, .62), .8, .84, .1, .2, line, .04)
    ball(e, (-.42, -.2, .74), .19, skin)
    ball(e, (-.42, -.175, .82), .2, hair, (1.02, .95, .72))
    ball(e, (-.42, -.18, .36), .3, green, (1, .5, .62))
    # рядки тексту
    for x, z, w, m in ((.5, .86, .62, green), (.42, .6, .46, line), (.5, .38, .62, line),
                       (0, -.08, 1.42, line), (-.1, -.34, 1.22, line), (0, -.6, 1.42, line), (-.32, -.86, .78, line)):
        slab(e, (x, -.1, z), w, .13, .09, .06, m, .03)
    # печатка з галочкою
    c = empty((0, 0, 0), (.78, -.26, -.86))
    c.parent = e
    cyl(c, (0, 0, 0), .5, .2, gold, .06, (math.pi / 2, 0, 0))
    check(c, 0, -.13, 0, .82, white, .15)


def gig():
    paper, red, line, gold, gold2, dark, green, white = (
        mat('#FFFFFF', .5), mat('#E8622C', .38), mat('#FBE0C4', .5), mat('#FFC21F', .25, .15),
        mat('#F0A51F', .3, .15), mat('#7A4A2B', .4), mat('#0E8C74', .4), mat('#FFFFFF', .4))
    e = empty((-4, 7, 22), (-.1, 0, .08))
    slab(e, (0, 0, 0), 2.2, 2.2, .34, .3, paper, .08)
    slab(e, (0, -.04, .8), 2.24, .66, .4, .28, red, .08)
    for x in (-.55, .55):
        torus(e, (x, -.02, 1.12), .2, .055, dark, (0, math.pi / 2, 0))
    for r in range(3):
        for k in range(4):
            on = (r, k) == (1, 1)
            slab(e, (-.72 + k * .48, -.2, .2 - r * .42), .34, .3, .1 if not on else .16, .09, green if on else line, .03)
    check(e, -.24, -.31, -.215, .36, white, .16)
    # монети
    for i, (dx, dy) in enumerate(((0, 0), (.04, -.03), (-.03, .02))):
        cyl(None, (.98 + dx, -.95 + dy, -1.06 + i * .19), .47, .17, gold if i % 2 == 0 else gold2, .045)
    c = empty((8, -10, 20), (.2, -1.62, -.62))
    cyl(c, (0, 0, 0), .5, .17, gold, .045, (math.pi / 2, 0, 0))
    torus(c, (0, -.08, 0), .37, .03, gold2, (math.pi / 2, 0, 0))
    star = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rr = .24 if i % 2 == 0 else .105
        star.append((rr * math.cos(a), rr * math.sin(a)))
    cu = bpy.data.curves.new('star', 'CURVE')
    cu.dimensions, cu.fill_mode, cu.extrude, cu.bevel_depth, cu.bevel_resolution = '2D', 'BOTH', .03, .02, 3
    sp = cu.splines.new('POLY')
    sp.points.add(9)
    for p, (x, z) in zip(sp.points, star):
        p.co = (x, z, 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new('star', cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = (0, -.1, 0), (math.pi / 2, 0, 0)
    cu.materials.append(white)
    o.parent = c


def plate(root, loc, pts, d, m, bevel=.04):
    """Довільний контур (x, z) товщиною d, лицем до -Y."""
    cu = bpy.data.curves.new('p', 'CURVE')
    cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, (x, z) in zip(sp.points, pts):
        p.co = (x, z, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = max(d / 2 - bevel, .001), bevel, 5
    o = bpy.data.objects.new('plate', cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, (math.pi / 2, 0, 0)
    cu.materials.append(m)
    o.parent = root
    return o


def zavod():
    wall, roof, pipe, white, win, door = (mat('#FFF6E6', .5), mat('#0E8C74', .4), mat('#E8622C', .4),
                                          mat('#FFFFFF', .6), mat('#FFC93C', .3), mat('#0B6B58', .4))
    e = empty((2, 0, 24))
    pts = [(-1.3, -1), (1.3, -1), (1.3, .02)]
    for x in (.433, -.433, -1.3):
        pts += [(x, .5), (x, .02)] if x > -1.2 else [(x, .5)]
    plate(e, (0, 0, 0), pts, 1.5, wall, .04)
    for x in (.433, -.433, -1.3):
        box(e, (x + .45, 0, .33), (1.04, 1.64, .15), roof, .05, (0, math.atan(.48 / .867), 0))
    for x, h in ((.32, 1.15), (.95, .85)):
        cyl(e, (x, .3, .3 + h / 2), .23, h + .5, pipe, .05)
        cyl(e, (x, .3, .3 + h * .72), .245, .2, white, .03)
    for x, z, r in ((.36, 1.75, .2), (.62, 1.95, .27), (1.0, 2.02, .2)):
        ball(e, (x, .3, z), r, white)
    for x in (-.85, .85):
        slab(e, (x, -.8, -.38), .52, .46, .1, .1, win, .03)
    slab(e, (0, -.8, -.62), .6, .84, .12, .12, door, .03)


def sklad():
    card, tape, white, green = mat('#E3A35C', .6), mat('#FFE2AE', .45), mat('#FFFFFF', .5), mat('#0E8C74', .4)
    e = empty((12, 0, 32))
    box(e, (0, 0, 0), (2, 2, 1.75), card, .1)
    box(e, (0, 0, .01), (.5, 2.03, 1.78), tape, .1)
    slab(e, (.62, -1.02, -.42), .5, .5, .06, .08, white, .02)
    plate(e, (.62, -1.07, -.42), [(-.13, -.02), (0, .15), (.13, -.02), (.05, -.02), (.05, -.16), (-.05, -.16), (-.05, -.02)], .05, green, .015)


def budivn():
    helmet(False)


def pryb():
    pink, white, teal, water, label = (mat('#EE5C8D', .22), mat('#FFFFFF', .35), mat('#0E8C74', .35),
                                       mat('#58BDEB', .15), mat('#FFD9E6', .45))
    e = empty((4, 8, 16))
    lathe(e, [(.001, -1.25), (.6, -1.25), (.7, -1.19), (.74, -1.08), (.74, -.35), (.7, -.12), (.56, .12), (.36, .3), (.28, .42), (.28, .6)], pink)
    slab(e, (0, -.72, -.66), .8, .66, .14, .16, label, .05)
    ball(e, (-.08, -.8, -.64), .17, water, (1, .5, 1))
    ball(e, (.16, -.8, -.5), .09, water, (1, .5, 1))
    cyl(e, (0, 0, .6), .36, .28, white, .06)
    box(e, (-.14, 0, .98), (1.2, .56, .5), white, .16)
    cyl(e, (-.84, 0, 1.0), .17, .26, teal, .05, (0, math.pi / 2, 0))
    box(e, (-.52, 0, .52), (.16, .3, .62), teal, .07, (0, math.radians(-22), 0))
    for x, z, r in ((-1.2, 1.02, .13), (-1.42, 1.28, .1), (-1.44, .78, .1)):
        ball(e, (x, 0, z), r, water)


def vodiy():
    blue, white, glass, dark, gold, hub = (mat('#5566EE', .3), mat('#FFFFFF', .4), mat('#BDE8FF', .12),
                                           mat('#2B2F55', .5), mat('#FFC21F', .3), mat('#E6EAF7', .35))
    e = empty((6, 0, 34))
    box(e, (.05, 0, -.62), (2.7, 1.1, .2), dark, .05)
    box(e, (.52, 0, .2), (1.78, 1.36, 1.5), white, .13)
    box(e, (.52, 0, -.22), (1.8, 1.39, .26), gold, .05)
    box(e, (-.92, 0, -.1), (.92, 1.28, 1.0), blue, .2)
    box(e, (-1.3, 0, .1), (.2, 1.02, .44), glass, .08)
    slab(e, (-.95, -.63, .12), .46, .4, .08, .1, glass, .03)
    for y in (-.42, .42):
        ball(e, (-1.38, y, -.36), .1, gold)
    for x in (-.86, .95):
        for y in (-.6, .6):
            cyl(e, (x, y, -.7), .36, .3, dark, .08, (math.pi / 2, 0, 0))
            cyl(e, (x, y * 1.24, -.7), .17, .1, hub, .03, (math.pi / 2, 0, 0))


def kuhnia():
    white, band = mat('#FFFFFF', .55), mat('#E8622C', .4)
    e = empty((6, 10, 0))
    lathe(e, [(.001, -1.1), (.8, -1.1), (.84, -1.05), (.84, -.1), (.8, .2), (.001, .2)], white)
    lathe(e, [(.8, -1.04), (.9, -1.02), (.91, -.92), (.91, -.76), (.9, -.68), (.8, -.66)], band)
    for i in range(7):
        a = 2 * math.pi * i / 7 + .2
        ball(e, (.66 * math.cos(a), .6 * math.sin(a), .32), .56, white)
    ball(e, (0, 0, .62), .72, white)


def it():
    case, body, screen, keys = mat('#5566EE', .32), mat('#E6EAF7', .35), mat('#23285C', .3), mat('#A9B4E6', .5)
    lines = [mat(c, .4) for c in ('#FFC93C', '#5FE0B7', '#FF8FB3', '#8FD3FF')]
    e = empty((10, 0, 22))
    box(e, (0, -.45, -.86), (2.7, 1.7, .2), body, .09)
    box(e, (0, -.28, -.755), (2.3, .82, .05), keys, .02)
    box(e, (0, -1.02, -.755), (.8, .34, .04), keys, .015)
    s = empty((-14, 0, 0), (0, .42, -.72))
    s.parent = e
    slab(s, (0, 0, .92), 2.7, 1.84, .16, .2, case, .06)
    slab(s, (0, -.09, .92), 2.42, 1.56, .06, .12, screen, .02)
    for x, z, w, i in ((-.62, 1.42, .7, 0), (.12, 1.42, .5, 1), (-.42, 1.1, .7, 2), (.35, 1.1, .6, 3), (-.5, .78, .5, 1), (-.62, .46, .7, 0)):
        slab(s, (x, -.14, z), w, .17, .06, .08, lines[i], .02)


def office():
    frame, screen, stand = mat('#FFFFFF', .4), mat('#1C7FC4', .28), mat('#B7D3E6', .4)
    bars = [mat(c, .35) for c in ('#FFC93C', '#5FE0B7', '#FFFFFF')]
    e = empty((2, 0, 22))
    cyl(e, (0, .1, -1.24), .72, .16, stand, .06)
    box(e, (0, .16, -.9), (.36, .22, .7), stand, .06)
    slab(e, (0, 0, .28), 2.7, 1.9, .28, .24, frame, .08)
    slab(e, (0, -.15, .32), 2.36, 1.5, .06, .14, screen, .02)
    for i, (x, h) in enumerate(((-.62, .5), (0, .8), (.62, 1.12))):
        slab(e, (x, -.24, -.3 + h / 2), .38, h, .16, .1, bars[i], .04)


def med():
    white, red, pink = mat('#FFFFFF', .4), mat('#E93F62', .3), mat('#F9A8BF', .4)
    e = empty((6, 4, 24))
    slab(e, (0, 0, -.2), 2.5, 1.9, .95, .36, white, .14)
    slab(e, (0, 0, -.2), 2.54, 1.94, .2, .38, pink, .06)
    torus(e, (0, 0, .82), .42, .12, red, (math.pi / 2, 0, 0))
    a, b = .19, .58
    plate(e, (0, -.52, -.24), [(-a, b), (a, b), (a, a), (b, a), (b, -a), (a, -a),
                               (a, -b), (-a, -b), (-a, -a), (-b, -a), (-b, a), (-a, a)], .2, red, .06)


def education():
    navy, dark, gold = mat('#3D4BC4', .38), mat('#28318A', .45), mat('#FFC21F', .28)
    e = empty((20, 0, 14))
    lathe(e, [(.001, -.75), (.72, -.75), (.8, -.68), (.8, -.1), (.7, .3), (.001, .3)], dark)
    box(e, (0, 0, .36), (2.05, 2.05, .17), navy, .06, (0, 0, math.pi / 4))
    cyl(e, (0, 0, .48), .15, .12, gold, .04)
    cyl(e, (.6, -.12, .48), .045, 1.22, gold, 0, (0, math.pi / 2, math.radians(-11)))
    cyl(e, (1.2, -.24, .1), .045, .76, gold, 0)
    ball(e, (1.2, -.24, -.24), .12, gold)
    lathe(e, [(.001, -.24), (.09, -.26), (.17, -.7), (.001, -.72)], gold).location = (1.2, -.24, 0)


def work():
    green, dark, gold = mat('#0E8C74', .36), mat('#075746', .42), mat('#FFC21F', .28)
    e = empty((6, 4, 24))
    slab(e, (0, 0, -.18), 2.6, 1.85, .95, .32, green, .13)
    torus(e, (0, 0, .78), .44, .12, dark, (math.pi / 2, 0, 0))
    box(e, (0, 0, -.02), (2.63, .99, .16), dark, .05)
    slab(e, (0, -.52, -.04), .5, .46, .2, .12, gold, .06)


def heart():
    red = mat('#F0406A', .2)
    e = empty((-2, 8, 16))
    pts = []
    for i in range(120):
        t = 2 * math.pi * i / 120
        pts.append((16 * math.sin(t) ** 3 / 14, (13 * math.cos(t) - 5 * math.cos(2*t) - 2 * math.cos(3*t) - math.cos(4*t)) / 14))
    o = plate(e, (0, 0, .1), pts, .95, red, 0)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    r = o.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', .045, True
    s = o.modifiers.new('s', 'SMOOTH')
    s.factor, s.iterations = .5, 60


def letter():
    paper, flap, line, gold, white = (mat('#FFFFFF', .45), mat('#BFE6D8', .45), mat('#0E8C74', .4),
                                      mat('#FFC21F', .28), mat('#FFFFFF', .4))
    e = empty((-2, 6, 20))
    slab(e, (0, 0, 0), 2.7, 1.85, .34, .24, paper, .08)
    plate(e, (0, -.19, 0), [(-1.18, .82), (1.18, .82), (.12, -.12), (-.12, -.12)], .12, flap, .05)
    ball(e, (0, -.24, -.06), .2, line, (1, .5, 1))
    c = empty((0, 0, 0), (1.05, -.3, -.72))
    c.parent = e
    cyl(c, (0, 0, 0), .54, .22, gold, .06, (math.pi / 2, 0, 0))
    check(c, 0, -.14, 0, .88, white, .15)


def people():
    e = empty((0, 0, 0))
    for x, y, z, s, shirt, skin, hair in ((.62, .7, .16, .9, '#2F7FE0', '#FFC9A3', '#5B3A22'),
                                          (-.42, -.2, -.1, 1, '#0E8C74', '#FFD3B0', '#C9702B')):
        p = empty((0, 0, 14), (x, y, z))
        p.parent, p.scale = e, (s, s, s)
        lathe(p, [(.001, -1.1), (.92, -1.1), (.98, -1.02), (.96, -.66), (.78, -.3), (.44, -.1), (.001, -.06)], mat(shirt, .4))
        cyl(p, (0, 0, -.02), .2, .4, mat(skin, .5), .05)
        ball(p, (0, 0, .52), .55, mat(skin, .5))
        ball(p, (0, .07, .7), .56, mat(hair, .5), (1.05, 1, .78))


def tg():
    blue, white, grey = mat('#2AA6E2', .25), mat('#FFFFFF', .4), mat('#B9DDF2', .45)
    e = empty((-4, 8, 22))
    cyl(e, (0, 0, 0), 1.4, .46, blue, .16, (math.pi / 2, 0, 0))
    plate(e, (-.04, -.34, -.02), [(-.9, .06), (.86, .72), (.52, -.7), (.06, -.38), (-.16, -.6), (-.26, -.2)], .2, white, .06)
    plate(e, (-.04, -.46, -.02), [(-.22, -.18), (.56, .44), (-.02, -.34), (-.14, -.52)], .06, grey, .02)


def disc(col, rim):
    """Кругла печатка для сповіщень і статусів."""
    e = empty((-4, 8, 20))
    cyl(e, (0, 0, 0), 1.36, .5, mat(col, .28), .17, (math.pi / 2, 0, 0))
    torus(e, (0, -.24, 0), 1.06, .07, mat(rim, .3), (math.pi / 2, 0, 0))
    return e


def ok():
    e = disc('#10A97C', '#7BE3BF')
    check(e, 0, -.36, .02, 1.5, mat('#FFFFFF', .35), .17)


def alert():
    e, white = disc('#E93F62', '#FFA9BC'), mat('#FFFFFF', .35)
    slab(e, (0, -.36, .2), .3, .84, .24, .14, white, .06)
    ball(e, (0, -.38, -.5), .19, white, (1, .7, 1))


def no():
    e, white = disc('#8FA39C', '#D3DEDA'), mat('#FFFFFF', .35)
    for a in (-45, 45):
        box(e, (0, -.36, 0), (.26, .2, 1.2), white, .09, (0, math.radians(a), 0))


def info():
    e, white = disc('#2F8FEA', '#A9D6FF'), mat('#FFFFFF', .35)
    slab(e, (0, -.36, -.2), .3, .8, .24, .14, white, .06)
    ball(e, (0, -.38, .5), .19, white, (1, .7, 1))


def rounded(pts, r, n=8):
    """Скруглює кути контуру."""
    out = []
    for i, p in enumerate(pts):
        p, a, b = Vector(p), Vector(pts[i - 1]), Vector(pts[(i + 1) % len(pts)])
        s, t = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        out += [tuple(s * (1 - k / n) ** 2 + p * 2 * (k / n) * (1 - k / n) + t * (k / n) ** 2) for k in range(n + 1)]
    return out


def warn():
    e, dark = empty((-4, 8, 20)), mat('#5B3A00', .4)
    plate(e, (0, 0, -.1), rounded([(-1.55, -1.15), (1.55, -1.15), (0, 1.55)], .5), .55, mat('#FFC21F', .28), .16)
    slab(e, (0, -.34, .02), .28, .8, .16, .13, dark, .05)
    ball(e, (0, -.36, -.68), .17, dark, (1, .6, 1))


def crown():
    gold, deep, red, blue = mat('#FFC21F', .22, .25), mat('#EE9A12', .28, .2), mat('#E93F62', .15), mat('#2F8FEA', .15)
    e = empty((12, 0, 14))
    seg, n = 160, 8
    prof, vs = [], []
    for z in range(9):
        for i in range(seg):
            a = 2 * math.pi * i / seg
            wave = abs(((i * n / seg) % 1) - .5) * 2
            h = -.85 + z / 8 * (.75 + 1.15 * wave ** 1.3)
            r = 1.12 + .16 * (h + .85) / 1.9
            vs.append((r * math.sin(a), -r * math.cos(a), h))
    fs = [(k*seg+i, k*seg+(i+1) % seg, (k+1)*seg+(i+1) % seg, (k+1)*seg+i) for k in range(8) for i in range(seg)]
    me = bpy.data.meshes.new('crown')
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('crown', me)
    bpy.context.collection.objects.link(o)
    so = o.modifiers.new('s', 'SOLIDIFY')
    so.thickness = .16
    bv = o.modifiers.new('b', 'BEVEL')
    bv.width, bv.segments = .05, 4
    finish(o, gold, 0, e)
    torus(e, (0, 0, -.82), 1.12, .17, deep)
    for i in range(n):
        a = 2 * math.pi * i / n
        ball(e, (1.3 * math.sin(a), -1.3 * math.cos(a), 1.12), .19, gold)
        a += math.pi / n
        ball(e, (1.2 * math.sin(a), -1.2 * math.cos(a), -.42), .15, red if i % 2 else blue)


def shield():
    pts = []
    for i in range(41):
        t = i / 40
        pts.append((1.2 * (1 - t ** 2.6), .85 - 2.25 * t))
    pts = pts[:-1] + [(-x, z) for x, z in reversed(pts)]
    top = [(-1.2, .95), (-.6, 1.02), (0, 1.3), (.6, 1.02)]
    e = empty((-4, 8, 20))
    plate(e, (0, 0, .05), pts + top, .5, mat('#0E8C74', .3), .14)
    plate(e, (0, -.24, .06), [(x * .76, z * .76) for x, z in pts + top], .16, mat('#35C39C', .3), .05)
    check(e, 0, -.4, .02, 1.3, mat('#FFFFFF', .35), .17)


def lupa():
    ring, glass, grip, gold = mat('#2F7FE0', .28), mat('#CDEBFF', .08), mat('#1B4F9C', .4), mat('#FFC21F', .28)
    e = empty((-4, 8, 18), (.12, 0, .16))
    torus(e, (-.25, 0, .3), .98, .19, ring, (math.pi / 2, 0, 0))
    cyl(e, (-.25, 0, .3), .95, .14, glass, .05, (math.pi / 2, 0, 0))
    ball(e, (-.6, -.12, .68), .17, mat('#FFFFFF', .3), (1.3, .3, .8))
    box(e, (.62, 0, -.57), (.24, .24, .4), gold, .07, (0, math.radians(-45), 0))
    box(e, (1.02, 0, -.97), (.4, .4, .95), grip, .17, (0, math.radians(-45), 0))


def pin():
    e = empty((4, 6, 18))
    prof = [(.001, -1.42), (.12, -1.3), (.4, -.75), (.78, -.1), (.98, .35)]
    prof += [(1.02 * math.cos(math.radians(a)), .55 + 1.02 * math.sin(math.radians(a))) for a in range(0, 90, 9)] + [(.001, 1.57)]
    lathe(e, prof, mat('#E93F62', .24))
    ball(e, (0, -.86, .62), .42, mat('#FFFFFF', .35), (1, .5, 1))
    torus(e, (0, 0, -1.4), .72, .07, mat('#0E8C74', .4))


def home():
    wall, roof, door, win, white = mat('#FFF1D6', .5), mat('#E8562F', .4), mat('#0E8C74', .4), mat('#FFC93C', .3), mat('#FFFFFF', .5)
    e = empty((4, 0, 28))
    box(e, (0, 0, -.5), (1.9, 1.7, 1.5), wall, .07)
    plate(e, (0, 0, .22), [(-.95, 0), (.95, 0), (0, .95)], 1.7, wall, .04)
    for sx in (-1, 1):
        box(e, (sx * .62, 0, .74), (1.72, 2.12, .2), roof, .07, (0, sx * math.radians(45), 0))
    box(e, (.62, .3, 1.02), (.36, .36, .8), white, .06)
    slab(e, (-.4, -.88, -.78), .56, .94, .14, .14, door, .04)
    ball(e, (-.22, -.98, -.78), .06, win)
    slab(e, (.46, -.88, -.45), .56, .56, .12, .1, win, .03)
    cyl(e, (0, -.88, .52), .2, .12, win, .03, (math.pi / 2, 0, 0))


def clock():
    e, dark, red = empty((-4, 8, 20)), mat('#23405E', .4), mat('#E8622C', .35)
    cyl(e, (0, 0, 0), 1.36, .5, mat('#2F7FE0', .28), .16, (math.pi / 2, 0, 0))
    cyl(e, (0, -.2, 0), 1.08, .2, mat('#FFFFFF', .4), .05, (math.pi / 2, 0, 0))
    for i in range(12):
        a = math.pi * i / 6
        ball(e, (.86 * math.sin(a), -.31, .86 * math.cos(a)), .07 if i % 3 else .11, dark, (1, .5, 1))
    box(e, (0, -.38, .28), (.15, .1, .72), dark, .045)
    box(e, (.2, -.4, -.12), (.13, .1, .56), red, .045, (0, math.radians(118), 0))
    cyl(e, (0, -.42, 0), .14, .16, dark, .04, (math.pi / 2, 0, 0))


def doc():
    paper, line, green, gold, white = (mat('#FFFFFF', .5), mat('#BFE6D8', .5), mat('#0E8C74', .4), mat('#FFC21F', .28), mat('#FFFFFF', .4))
    e = empty((-4, 7, 20))
    slab(e, (0, 0, 0), 2.0, 2.56, .22, .24, paper, .06)
    slab(e, (-.3, -.14, .88), .98, .22, .1, .1, green, .03)
    for i, w in enumerate((1.5, 1.3, 1.5)):
        slab(e, (-.75 + w / 2, -.14, .42 - i * .32), w, .14, .1, .06, line, .03)
    c = empty((0, 0, 0), (.62, -.28, -.78))
    c.parent = e
    cyl(c, (0, 0, 0), .52, .2, gold, .06, (math.pi / 2, 0, 0))
    check(c, 0, -.13, 0, .84, white, .15)


def talk():
    blue, yellow, white = mat('#2F7FE0', .3), mat('#FFC93C', .3), mat('#FFFFFF', .4)
    e = empty((-3, 6, 18))
    slab(e, (.35, .3, .5), 1.9, 1.3, .4, .42, yellow, .12)
    plate(e, (.9, .3, -.2), [(-.3, .2), (.3, .2), (.42, -.42)], .34, yellow, .08)
    slab(e, (-.3, -.2, -.25), 2.1, 1.45, .42, .46, blue, .13)
    plate(e, (-.85, -.2, -1.05), [(-.32, .25), (.36, .25), (-.44, -.46)], .36, blue, .08)
    for x in (-.55, 0, .55):
        ball(e, (-.3 + x, -.44, -.25), .17, white, (1, .55, 1))


def coin():
    gold, gold2, white = mat('#FFC21F', .24, .15), mat('#F0A51F', .28, .15), mat('#FFFFFF', .35)
    e = empty((0, 0, 10))
    for i in range(4):
        cyl(e, (.5 + (.05 if i % 2 else -.04), .2, -1.05 + i * .24), .84, .22, gold if i % 2 == 0 else gold2, .06)
    c = empty((4, -10, 14), (-.42, -.85, .02))
    c.parent = e
    cyl(c, (0, 0, 0), 1.0, .3, gold, .08, (math.pi / 2, 0, 0))
    torus(c, (0, -.15, 0), .77, .05, gold2, (math.pi / 2, 0, 0))
    # літера K з галочкою: крона
    box(c, (-.2, -.18, -.08), (.17, .12, .84), white, .05)
    box(c, (.08, -.18, .13), (.15, .12, .56), white, .05, (0, math.radians(42), 0))
    box(c, (.1, -.18, -.27), (.15, .12, .56), white, .05, (0, math.radians(-42), 0))


def chart():
    """Стовпчики зарплат: найвищий жовтий, зверху монета."""
    base, blue, green, gold, gold2, white = (mat('#FFFFFF', .45), mat('#2F9BE0', .3), mat('#12A47E', .3),
                                             mat('#FFC21F', .24, .1), mat('#F0A51F', .28, .15), mat('#FFFFFF', .35))
    e = empty((2, 0, 24))
    box(e, (0, 0, -1.24), (3.0, 1.35, .24), base, .1)
    for x, h, m in ((-.92, .85, blue), (0, 1.45, green), (.92, 2.0, gold)):
        box(e, (x, 0, -1.12 + h / 2), (.7, .8, h), m, .14)
    c = empty((4, -8, -8), (-.62, -.1, .72))
    c.parent = e
    cyl(c, (0, 0, 0), .6, .22, gold, .07, (math.pi / 2, 0, 0))
    torus(c, (0, -.11, 0), .45, .035, gold2, (math.pi / 2, 0, 0))
    box(c, (-.12, -.13, 0), (.11, .08, .5), white, .035)
    box(c, (.05, -.13, .12), (.1, .08, .34), white, .035, (0, math.radians(42), 0))
    box(c, (.06, -.13, -.12), (.1, .08, .34), white, .035, (0, math.radians(-42), 0))


def ask():
    """Хмарка зі знаком питання."""
    green, yellow, white = mat('#0E9C7C', .3), mat('#FFC93C', .3), mat('#FFFFFF', .35)
    e = empty((-3, 6, 18))
    slab(e, (.55, .34, -.42), 1.7, 1.25, .4, .42, yellow, .12)
    plate(e, (1.0, .34, -1.1), [(-.36, .25), (.3, .25), (.42, -.42)], .34, yellow, .08)
    slab(e, (-.2, -.2, .28), 2.2, 1.95, .46, .6, green, .14)
    plate(e, (-.75, -.2, -.78), [(-.32, .25), (.4, .25), (-.42, -.5)], .38, green, .08)
    cu = bpy.data.curves.new('q', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', .125, 8
    cu.use_fill_caps = True
    pts = [(.4 * math.cos(math.radians(a)), .62 + .36 * math.sin(math.radians(a))) for a in range(172, -50, -12)]
    pts += [(.1, .2), (.02, .08), (0, -.06)]
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for q, (x, z) in zip(sp.points, pts):
        q.co = (x - .2, -.52, z, 1)
    o = bpy.data.objects.new('q', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(white)
    o.parent = e
    for x, z in (pts[0], pts[-1]):
        ball(e, (x - .2, -.52, z), .125, white)
    ball(e, (-.2, -.52, -.34), .155, white)


def rules():
    """Планшет зі списком: два пункти можна, один не можна."""
    board, paper, line, ok_, no_, clip, white = (mat('#0E8C74', .32), mat('#FFFFFF', .5), mat('#BFE6D8', .5), mat('#1DB386', .35),
                                                 mat('#E93F62', .3), mat('#FFC21F', .25), mat('#FFFFFF', .4))
    e = empty((-4, 7, 20))
    slab(e, (0, .06, -.08), 2.2, 2.66, .26, .32, board, .08)
    slab(e, (0, -.14, -.16), 1.8, 2.2, .14, .18, paper, .04)
    slab(e, (0, -.2, 1.2), .96, .4, .3, .16, clip, .08)
    ball(e, (0, -.2, 1.46), .2, clip, (1, .7, 1))
    for i, m in enumerate((ok_, ok_, no_)):
        z = .52 - i * .66
        cyl(e, (-.5, -.27, z), .26, .16, m, .05, (math.pi / 2, 0, 0))
        if m is ok_:
            check(e, -.5, -.36, z, .44, white, .17)
        else:
            for a in (45, -45):
                box(e, (-.5, -.37, z), (.3, .06, .08), white, .025, (0, math.radians(a), 0))
        slab(e, (.3, -.24, z), .84 if i != 1 else .7, .16, .1, .07, line, .03)


def lock():
    gold, gold2, steel = mat('#FFC21F', .26), mat('#0B7A63', .4), mat('#B9CBD6', .25, .5)
    e = empty((-3, 7, 20))
    slab(e, (0, 0, -.42), 2.0, 1.65, .8, .42, gold, .16)
    cu = bpy.data.curves.new('bow', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', .17, 8
    pts = [(-.6, .2)] + [(-.6 * math.cos(math.radians(a)), .72 + .6 * math.sin(math.radians(a))) for a in range(0, 181, 9)] + [(.6, .2)]
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for q, (x, z) in zip(sp.points, pts):
        q.co = (x, 0, z, 1)
    o = bpy.data.objects.new('bow', cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(steel)
    o.parent = e
    cyl(e, (0, -.4, -.3), .24, .12, gold2, .04, (math.pi / 2, 0, 0))
    box(e, (0, -.4, -.62), (.2, .1, .5), gold2, .05)


def cookie():
    dough, rim, choc = mat('#E9B36A', .6), mat('#D99A4C', .6), mat('#5B3420', .35)
    e = empty((-4, 8, 22))
    cyl(e, (0, 0, 0), 1.36, .5, dough, .2, (math.pi / 2, 0, 0))
    for x, z, r in ((-.62, .55, .2), (.1, .28, .22), (-.25, -.35, .2), (.62, -.4, .21), (-.85, -.3, .15), (.1, -.92, .17),
                    (-.2, .98, .15), (.8, .3, .16)):
        ball(e, (x, -.26, z), r, choc, (1, .5, 1))
    torus(e, (0, -.06, 0), 1.24, .16, rim, (math.pi / 2, 0, 0))


def gear():
    teal, dark, gold = mat('#1FA883', .32), mat('#0B7A63', .4), mat('#FFC21F', .28)
    e = empty((-6, 10, 24))
    pts, teeth = [], 8
    for i in range(teeth):
        for a, r in ((-.5, 1.06), (-.32, 1.42), (.32, 1.42), (.5, 1.06)):
            t = 2 * math.pi * (i + a * .5) / teeth
            pts.append((r * math.sin(t), r * math.cos(t)))
    plate(e, (0, 0, 0), pts, .62, teal, .12)
    cyl(e, (0, -.3, 0), .72, .2, dark, .08, (math.pi / 2, 0, 0))
    cyl(e, (0, -.42, 0), .4, .24, gold, .1, (math.pi / 2, 0, 0))


def help():
    """Навушники підтримки з мікрофоном."""
    teal, dark, gold = mat('#1FA883', .3), mat('#0B7A63', .38), mat('#FFC21F', .28)
    e = empty((-4, 8, 22))
    def pipe(pts, r, m):
        cu = bpy.data.curves.new('pipe', 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, 8, True
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for q, (x, y, z) in zip(sp.points, pts):
            q.co = (x, y, z, 1)
        o = bpy.data.objects.new('pipe', cu)
        bpy.context.collection.objects.link(o)
        cu.materials.append(m)
        o.parent = e
    arc = [math.radians(a) for a in range(0, 181, 6)]
    pipe([(-1.12, 0, -.2)] + [(-1.12 * math.cos(a), 0, .1 + 1.12 * math.sin(a)) for a in arc] + [(1.12, 0, -.2)], .17, teal)
    for x in (-1, 1):
        cyl(e, (x * 1.08, 0, -.36), .56, .46, dark, .16, (0, math.pi / 2, 0))
        cyl(e, (x * .82, 0, -.36), .5, .3, gold, .14, (0, math.pi / 2, 0))
    pipe([(1.12 - .9 * (1 - math.cos(a)), -.1 - .55 * math.sin(a), -.72 - .5 * math.sin(a)) for a in [math.radians(d) for d in range(0, 91, 6)]], .08, teal)
    ball(e, (.16, -.66, -1.22), .22, gold, (1.35, 1, 1))


def star():
    pts = []
    for i in range(10):
        a, r = math.pi / 2 + i * math.pi / 5, 1.5 if i % 2 == 0 else .74
        pts.append((r * math.cos(a), r * math.sin(a)))
    e = empty((-4, 8, 20))
    plate(e, (0, 0, -.1), rounded(pts, .3), .7, mat('#FFC21F', .24, .1), .24)


def rocket():
    white, red, glass, flame, core = (mat('#FFFFFF', .3), mat('#E93F62', .3), mat('#2F8FEA', .15), mat('#FF9A2E', .4), mat('#FFD75E', .4))
    e = empty((10, 34, 10), (.1, 0, .1))
    lathe(e, [(.001, -.75), (.42, -.75), (.62, -.3), (.68, .15), (.6, .7), (.4, 1.15), (.001, 1.62)], white)
    lathe(e, [(.615, .66), (.41, 1.14), (.2, 1.46), (.001, 1.66)], red)
    cyl(e, (0, 0, -.8), .4, .2, red, .05)
    for i in range(3):
        a = 2 * math.pi * i / 3 - math.pi / 2 + .5
        f = empty((0, 0, math.degrees(a)))
        f.parent = e
        plate(f, (0, .06, 0), rounded([(.5, .05), (1.12, -.55), (1.08, -1.05), (.44, -.6)], .1), .18, red, .05)
    cyl(e, (0, -.62, .3), .27, .22, red, .05, (math.pi / 2, 0, 0))
    ball(e, (0, -.7, .3), .2, glass, (1, .5, 1))
    lathe(e, [(.001, -1.75), (.2, -1.35), (.32, -1.05), (.26, -.86), (.001, -.84)], flame)
    lathe(e, [(.001, -1.42), (.12, -1.2), (.18, -1.02), (.001, -.86)], core).location = (0, -.2, 0)


def eye():
    white, iris, dark = mat('#FFFFFF', .25), mat('#2F8FEA', .2), mat('#12324F', .25)
    e = empty((-4, 8, 16))
    pts = [(1.55 * math.cos(t), .98 * math.sin(t) * abs(math.sin(t)) ** .35) for t in [2 * math.pi * i / 80 for i in range(80)]]
    plate(e, (0, .1, 0), pts, .5, mat('#0E8C74', .35), .16)
    plate(e, (0, -.12, 0), [(x * .84, z * .8) for x, z in pts], .3, white, .1)
    ball(e, (0, -.3, 0), .56, iris, (1, .42, 1))
    ball(e, (0, -.47, 0), .29, dark, (1, .42, 1))
    ball(e, (.16, -.58, .17), .1, white)


def flake():
    ice, pale = mat('#7CC9F5', .2), mat('#D9F2FF', .25)
    e = empty((-4, 10, 18))
    for i in range(6):
        a = i * 60
        r = empty((0, a, 0))
        r.parent = e
        box(r, (0, 0, .72), (.24, .26, 1.44), ice, .1)
        ball(r, (0, 0, 1.46), .19, pale)
        for sx in (-1, 1):
            box(r, (sx * .24, 0, 1.0), (.18, .22, .62), ice, .08, (0, math.radians(sx * 52), 0))
    ball(e, (0, 0, 0), .36, pale, (1, .8, 1))


def hat():
    red, white = mat('#E5304F', .5), mat('#FFFFFF', .8)
    e = empty((6, 0, 10))
    prof = [(1.12, 0, 0), (1.05, .45, .02), (.88, .9, .1), (.64, 1.28, .28), (.42, 1.5, .55), (.28, 1.5, .85), (.2, 1.32, 1.12), (.14, 1.08, 1.3)]
    vs, seg = [], 48
    for i, (r, z, x) in enumerate(prof):
        tilt = math.radians((0, 4, 14, 34, 62, 95, 125, 140)[i])
        for k in range(seg):
            a = 2 * math.pi * k / seg
            vs.append((x + r * math.cos(a) * math.cos(tilt), r * math.sin(a), z - r * math.cos(a) * math.sin(tilt)))
    fs = [(k*seg+i, k*seg+(i+1) % seg, (k+1)*seg+(i+1) % seg, (k+1)*seg+i) for k in range(len(prof) - 1) for i in range(seg)]
    me = bpy.data.meshes.new('hat')
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('hat', me)
    bpy.context.collection.objects.link(o)
    ss = o.modifiers.new('ss', 'SUBSURF')
    ss.levels = ss.render_levels = 2
    finish(o, red, 0, e).location = (-.2, 0, -.7)
    torus(e, (-.2, 0, -.72), 1.1, .29, white)
    ball(e, (1.16, 0, .22), .3, white)


def drift():
    """Кучугура, що лежить на краю шапки сайту. Низ рівний."""
    import random
    rnd = random.Random(4)
    mb = bpy.data.metaballs.new('snow')
    mb.resolution, mb.render_resolution, mb.threshold = .1, .035, .35
    o = bpy.data.objects.new('snow', mb)
    bpy.context.collection.objects.link(o)
    for i in range(60):
        x = -4.3 + 8.6 * i / 59
        env = max(.1, 1 - abs(x / 4.5) ** 2.4) * (.66 + .34 * math.sin(x * 1.7 + .7))
        el = mb.elements.new()
        el.co, el.radius = (x, rnd.uniform(-.25, .25), .22 * env), .4 + .62 * env * rnd.uniform(.88, 1.08)
    # краплі звисають донизу
    for x, z, r in ((-3.3, -.2, .5), (-2.35, -.34, .62), (-1.2, -.24, .5), (.2, -.36, .6), (1.0, -.5, .66),
                    (2.2, -.3, .56), (3.2, -.2, .5)):
        el = mb.elements.new()
        el.co, el.radius = (x, -.45, z), r
    mb.materials.append(mat('#E6F1FB', .85))


def area(loc, size, power, col):
    l = bpy.data.lights.new('a', 'AREA')
    l.size, l.energy, l.color = size, power, lin(col)[:3]
    o = bpy.data.objects.new('a', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()


ICONS = (helmet, cv, gig, zavod, sklad, budivn, pryb, vodiy, kuhnia, it, office, med, education, work,
         heart, letter, people, tg, ok, alert, no, info, warn, crown, shield, lupa, pin, home, clock, doc, talk,
         coin, chart, ask, rules, lock, cookie, gear, help, star, rocket, eye, flake, hat, drift)
for build in ICONS:
    name = build.__name__
    if ONLY and name not in ONLY:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    build()
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = lin('#DDF6F0')
    w.node_tree.nodes['Background'].inputs[1].default_value = .62
    area((-3.6, -4.4, 5), 3, 420, '#FFF3DC')
    area((4.6, -3, 1.6), 4, 120, '#D8F5FF')
    area((1.5, 4, 4), 3, 260, '#FFE6B8')
    cam = bpy.data.cameras.new('c')
    cam.lens = 85 if build in (helmet, cv, gig) else 74
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    target = Vector((0, 0, {'helmet': .32, 'zavod': .45}.get(name, 0)))
    co.location = target + Vector((0, -9.6, 2.5))
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    if build is drift:
        cam.type, cam.ortho_scale = 'ORTHO', 9.6
        sc.render.resolution_x, sc.render.resolution_y = SIZE * 4, SIZE
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
