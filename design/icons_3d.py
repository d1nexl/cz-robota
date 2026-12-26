# 3D-іконки сайту: вікно «Дати оголошення», галузі, меню профілю, Telegram.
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


def area(loc, size, power, col):
    l = bpy.data.lights.new('a', 'AREA')
    l.size, l.energy, l.color = size, power, lin(col)[:3]
    o = bpy.data.objects.new('a', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()


ICONS = (helmet, cv, gig, zavod, sklad, budivn, pryb, vodiy, kuhnia, it, office, med, education, work,
         heart, letter, people, tg)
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
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
