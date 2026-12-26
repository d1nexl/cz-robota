# 3D-іконки для вікна «Дати оголошення»: каска, резюме, календар з монетами.
# blender -b -P design/post_icons.py -- <тека для png> <розмір> <семпли> [назви]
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


def helmet():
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


def area(loc, size, power, col):
    l = bpy.data.lights.new('a', 'AREA')
    l.size, l.energy, l.color = size, power, lin(col)[:3]
    o = bpy.data.objects.new('a', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()


for name, build in (('helmet', helmet), ('cv', cv), ('gig', gig)):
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
    cam.lens = 85
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    target = Vector((0, 0, .32 if name == 'helmet' else 0))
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
