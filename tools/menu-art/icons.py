"""Iconos del menú con fondo transparente (Blender, Cycles).

    blender -b --factory-startup --python tools/menu-art/icons.py -- out=temp/menu/icons only=tyre,gear size=384
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from common import (CARS, ROOT, Nodes, children, cycles, find, hdri, lamp, look, material, open_cars,
                    options, principled, render, repaint)

opt = options()
SIZE = int(opt.get('size', 384))
OUT = Path(opt.get('out', ROOT / 'temp/menu/icons'))
scene = open_cars()
cycles(scene, SIZE, SIZE, int(opt.get('samples', 96)))
scene.render.film_transparent = True
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.look = 'AgX - High Contrast'
hdri(scene, .55, 40)
lamp('AREA', 'Clave', 620, (1, .95, .88), (-4.5, -5, 5.5), (0, 0, 0), 2.2)
lamp('AREA', 'Canto', 520, (1, .74, .46), (5.5, 2.2, 3.2), (0, 0, 0), 1.6)
lamp('AREA', 'Frente', 90, (.75, .84, 1), (1.5, -7, -1.5), (0, 0, 0), 4)
cam = bpy.data.objects.new('Cámara', bpy.data.cameras.new('Cámara'))
cam.data.lens = 85
scene.collection.objects.link(cam)
scene.camera = cam

GOLD = principled('Oro', (.92, .50, .13), 1, .24)
STEEL = principled('Acero', (.62, .62, .64), 1, .30)
DARK = principled('Hierro', (.10, .10, .11), 1, .42)
BLACK = principled('Negro', (.012, .012, .014), 0, .38)
WHITE = principled('Blanco', (.86, .86, .86), 0, .35, .4)
RED = principled('Rojo', (.62, .012, .012), 0, .3, 1)
for o in list(scene.objects):  # los autos solo se muestran en sus iconos
    if o.type == 'MESH':
        o.hide_render = True
made = []


def add(o):
    scene.collection.objects.link(o)
    made.append(o)
    return o


def mesh(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    me.materials.append(mat)
    return add(bpy.data.objects.new(name, me))


def cast(name, colour, rough=.46):
    """Metal fundido: grano y manchas suaves."""
    m, n, out = material(name)
    tc = n.add('ShaderNodeTexCoord')
    p = tc.outputs['Object']
    b = n.add('ShaderNodeBsdfPrincipled')
    b.inputs['Metallic'].default_value = 1
    v = n.noise(p, 3.2, 8, .65)
    n.put(b.inputs['Base Color'], n.mix(n.ramp(v, .35, .68), (*(c * .45 for c in colour), 1), (*colour, 1)))
    n.put(b.inputs['Roughness'], n.ramp(v, .3, .7, rough + .12, rough - .10))
    bump = n.add('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .22
    bump.inputs['Distance'].default_value = .02
    n.put(bump.inputs['Height'], n.noise(p, 34, 5, .6))
    n.put(b.inputs['Normal'], bump.outputs[0])
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    return m


ALU = cast('Aluminio', (.60, .60, .62))
IRON = cast('Fundición', (.20, .19, .19), .5)


def lathe(name, profile, mat, sides=96, axis='Z', at=(0, 0, 0), cap=True):
    """Revoluciona (radio, altura)."""
    bm = bmesh.new()
    rows = []
    for r, z in profile:
        rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (i / sides * math.tau for i in range(sides))])
    for a, b in zip(rows, rows[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for ring, flip in ((rows[0], True), (rows[-1], False)):
        if cap and math.hypot(*ring[0].co.xy) > 1e-4:
            bm.faces.new(ring[::-1] if flip else ring)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    o = mesh(name, bm, mat)
    mod = o.modifiers.new('Aristas', 'EDGE_SPLIT')
    mod.split_angle = math.radians(38)
    if axis == 'Y':
        o.rotation_euler = (math.radians(90), 0, 0)
    elif axis == 'X':
        o.rotation_euler = (0, math.radians(90), 0)
    o.location = at
    return o


def tube(name, points, radius, mat, closed=False, resolution=6):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 1
    cu.bevel_resolution = resolution
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for i, q in enumerate(points):
        sp.points[i].co = (*q, 1)
        sp.points[i].radius = radius[i] if hasattr(radius, '__len__') else radius
    sp.use_cyclic_u = closed
    sp.use_smooth = True
    cu.materials.append(mat)
    return add(bpy.data.objects.new(name, cu))


def plate(name, loops, depth, bevel, mat):
    """Silueta plana con agujeros, extruida en Y."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = depth
    cu.bevel_depth = bevel
    cu.bevel_resolution = 3
    for loop in loops:
        sp = cu.splines.new('POLY')
        sp.points.add(len(loop) - 1)
        for i, (x, y) in enumerate(loop):
            sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    cu.materials.append(mat)
    o = add(bpy.data.objects.new(name, cu))
    o.rotation_euler = (math.radians(90), 0, 0)
    return o


def circle(x, y, r, n=48, start=0, sweep=math.tau):
    end = n if sweep >= math.tau else n + 1
    return [(x + r * math.cos(start + sweep * i / n), y + r * math.sin(start + sweep * i / n)) for i in range(end)]


def group(parts, rot=(0, 0, 0), loc=(0, 0, 0), scale=1):
    e = add(bpy.data.objects.new('Grupo', None))
    for o in parts:
        if o.parent is None:
            o.parent = e
    e.rotation_euler = [math.radians(a) for a in rot]
    e.location = loc
    e.scale = (scale,) * 3
    return e


def aim(distance, height=0, target=(0, 0, 0), roll=0, x=0):
    cam.location = (x, -distance, height)
    look(cam, target, roll)


# --- Piezas ---------------------------------------------------------------
def tyre():
    root = bpy.data.objects[CARS['strale']]
    spin = find(root, 'Rear L · Spin')
    parts = [o for o in children(spin) if o.type == 'MESH']
    deps = bpy.context.evaluated_depsgraph_get()
    centre = spin.matrix_world.translation.copy()
    out = []
    for o in parts:
        c = bpy.data.objects.new('Llanta', bpy.data.meshes.new_from_object(o.evaluated_get(deps)))
        c.matrix_world = Matrix.Translation(-centre) @ o.matrix_world
        add(c)
        out.append(c)
    group(out, (0, 0, 50), scale=3.95)
    aim(9.4, 3.0, roll=-4)


def cloth(at, size, folds, seed, tilt):
    """Bandera a cuadros ondeando."""
    m, n, out = material('Cuadros')
    uv = n.add('ShaderNodeUVMap')
    ch = n.add('ShaderNodeTexChecker')
    n.put(ch.inputs['Vector'], uv.outputs[0])
    ch.inputs['Scale'].default_value = 6
    ch.inputs['Color1'].default_value = (.82, .82, .80, 1)
    ch.inputs['Color2'].default_value = (.008, .008, .010, 1)
    b = n.add('ShaderNodeBsdfPrincipled')
    n.put(b.inputs['Base Color'], ch.outputs[0])
    b.inputs['Roughness'].default_value = .5
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    N = 48
    bm = bmesh.new()
    layer = bm.loops.layers.uv.new('UVMap')
    grid = [[bm.verts.new((u * size[0], math.sin(u * folds + v * 1.3 + seed) * .13 * (.25 + u), v * size[1] - .10 * math.sin(u * 3.1 + seed) * u))
             for u in (i / N for i in range(N + 1))] for v in (j / N for j in range(N + 1))]
    for j in range(N):
        for i in range(N):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for l, (a, b2) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[layer].uv = (a / N, b2 / N)
    flag = mesh('Bandera', bm, m)
    pole = tube('Asta', [(0, 0, -size[1] * .95), (0, 0, size[1] * 1.12)], .035, STEEL)
    return group([flag, pole], (0, tilt, 0), at)


def trophy():
    bowl = [(.0, .02), (.16, .05), (.20, .14), (.34, .24), (.52, .44), (.64, .72), (.70, 1.06), (.72, 1.30), (.755, 1.33), (.755, 1.38),
            (.70, 1.39), (.66, 1.30), (.60, .86), (.44, .50), (.0, .40)]
    stem = [(.0, -.62), (.42, -.62), (.42, -.50), (.30, -.44), (.15, -.36), (.10, -.24), (.17, -.16), (.17, -.11), (.10, -.05), (.12, .04), (.0, .06)]
    base = [(.0, -.98), (.56, -.98), (.56, -.92), (.50, -.88), (.50, -.66), (.46, -.62), (.0, -.62)]
    parts = [lathe('Copa', bowl, GOLD), lathe('Pie', stem, GOLD), lathe('Base', base, BLACK, 4 * 16)]
    for side in (-1, 1):
        pts, rad = [], []
        for i in range(33):
            t = i / 32
            a = math.radians(128 - 236 * t)
            pts.append((side * (.62 + .40 * math.cos(a) * (1.05 - .30 * t) + .06), 0, .86 + .44 * math.sin(a) - .10 * t))
            rad.append(.055 + .030 * math.sin(t * math.pi))
        parts.append(tube('Asa', pts, rad, GOLD))
    group(parts, (0, 11, -18), (.30, 0, -.20), 1.12)
    cloth((-.62, .95, -.55), (-1.50, 1.12), 6.5, .4, -26)
    cloth((.18, 1.25, .05), (-1.35, 1.0), 6, 2.2, 14)
    aim(11.2, .9, (-.18, 0, .12), roll=0)


def scroll(mat, ring, big, small, turns=335, start=-90, exit_length=.85, flat=1.0):
    """Caracol de turbo: tubo que crece alrededor del eje Y y sale por la tangente."""
    pts, rad = [], []
    n = 72
    for i in range(n + 1):
        t = i / n
        a = math.radians(start + turns * t)
        r = small + (big - small) * t
        R = ring + r * .55
        pts.append((R * math.cos(a), 0, R * math.sin(a)))
        rad.append(r)
    a = math.radians(start + turns)
    d = Vector((-math.sin(a), 0, math.cos(a)))
    end = Vector(pts[-1])
    for k in range(1, 9):
        pts.append(tuple(end + d * exit_length * k / 8))
        rad.append(big * (1 + .02 * k))
    o = tube('Caracol', pts, rad, mat, resolution=10)
    o.scale = (1, flat, 1)
    tip = end + d * exit_length
    return o, tip, d


def bolt(at, r, mat, turn=0):
    o = lathe('Perno', [(0, -.05), (r, -.05), (r, .03), (r * .86, .055), (0, .055)], mat, 6, 'Y', at)
    o.rotation_euler.y = turn
    return o


def turbo():
    parts = []
    comp, tip, d = scroll(ALU, .50, .37, .13, 330, -118, .78)
    parts.append(comp)
    # Boca de admisión con rueda compresora.
    parts.append(lathe('Boca', [(.44, .0), (.50, .10), (.50, .62), (.55, .64), (.55, .74), (.47, .75), (.42, .62), (.37, .30), (.36, .05)], ALU, 96, 'Y'))
    parts.append(lathe('Fondo', [(0, .02), (.44, .02)], DARK, 64, 'Y'))
    for k in range(12):
        a = k / 12 * math.tau
        bm = bmesh.new()
        rows = []
        for j in range(7):
            t = j / 6
            tw = a + .85 * t
            y = -.52 + .38 * t
            rows.append([bm.verts.new((q * math.cos(tw), y, q * math.sin(tw))) for q in (.08, .20 + .05 * t, .345)])
        for r1, r2 in zip(rows, rows[1:]):
            for i in range(2):
                bm.faces.new((r1[i], r1[i + 1], r2[i + 1], r2[i]))
        o = mesh('Álabe', bm, STEEL)
        o.modifiers.new('Grosor', 'SOLIDIFY').thickness = .022
        parts.append(o)
    parts.append(lathe('Tuerca', [(0, .56), (.05, .55), (.09, .50), (.10, .30), (.12, .05), (0, .05)], GOLD, 32, 'Y'))
    # Brida de salida.
    ang = math.atan2(d.z, d.x)
    fl = lathe('Brida', [(0, -.05), (.50, -.05), (.52, -.03), (.52, .05), (.50, .07), (.40, .07), (.36, .02), (0, .02)], STEEL, 64)
    fl.rotation_euler = (0, math.pi / 2 - ang, 0)
    fl.location = tip
    parts.append(fl)
    # Turbina detrás y abrazadera.
    hot, tip2, _ = scroll(IRON, .42, .30, .15, 320, 60, .55)
    hot.location.y = 1.12
    parts.append(hot)
    parts.append(lathe('Cuerpo', [(.30, -1.3), (.34, -1.2), (.34, -.95), (.26, -.85), (.26, -.40), (.46, -.32), (.46, -.20), (.30, -.10)], IRON, 64, 'Y'))
    parts.append(lathe('Abrazadera', [(.44, -.38), (.52, -.36), (.52, -.24), (.44, -.22)], STEEL, 64, 'Y'))
    for k in range(6):
        a = k / 6 * math.tau + .3
        parts.append(bolt((.60 * math.cos(a), -.18, .60 * math.sin(a)), .06, STEEL))
    # Actuador y tubo de presión.
    parts.append(lathe('Actuador', [(0, -.16), (.24, -.16), (.29, -.10), (.29, .04), (.24, .10), (.10, .13), (0, .13)], DARK, 48, 'X', (-.95, .25, .74)))
    parts.append(tube('Varilla', [(-.80, .25, .74), (-.30, .55, .62), (.15, .85, .45)], .028, STEEL))
    parts.append(tube('Manguera', [(-1.02 + .02 * k, .25 - .09 * k * .4, .74 - .10 * k - .012 * k * k) for k in range(9)], .055, BLACK))
    group(parts, (0, 0, -33), (.10, 0, -.06), 1.52)
    aim(11.6, 2.6, (.02, 0, .04), roll=-6)


def gear():
    teeth = 30
    loop = []
    for k in range(teeth):
        a = k / teeth * math.tau
        w = math.tau / teeth
        for f, r in ((-.42, 1.20), (-.30, 1.215), (-.17, 1.40), (-.08, 1.435), (.08, 1.435), (.17, 1.40), (.30, 1.215), (.42, 1.20)):
            loop.append((r * math.cos(a + w * f), r * math.sin(a + w * f)))
    holes = [circle(.82 * math.cos(a), .82 * math.sin(a), .165, 32) for a in (k / 8 * math.tau for k in range(8))]
    body = plate('Piñón', [loop, *holes, circle(0, 0, .42)], .10, .022, ALU)
    hub = plate('Cubo', [circle(0, 0, .58, 64), circle(0, 0, .40, 64)], .19, .03, STEEL)
    lip = plate('Aro', [circle(0, 0, 1.14, 96), circle(0, 0, 1.06, 96)], .13, .015, ALU)
    group([body, hub, lip], (-20, 6, -28), scale=1.12)
    aim(11.2, 1.6)


def power():
    ring = lathe('Aro', [(1.06, -.10), (1.08, .10), (1.13, .19), (1.38, .19), (1.45, .12), (1.45, -.18), (1.38, -.22), (1.06, -.22)], ALU, 128, 'Y')
    dish = lathe('Plato', [(0, .03), (.80, .03), (.98, .055), (1.05, .10), (1.10, .10), (1.10, -.1), (0, -.1)], BLACK, 128, 'Y')
    parts = [ring, dish]
    a0, sweep = math.radians(90 + 38), math.radians(360 - 76)
    outer = circle(0, 0, .70, 72, a0, sweep)
    inner = circle(0, 0, .50, 72, a0, sweep)[::-1]
    glow = principled('Símbolo', (.78, .78, .80), .75, .25)
    arc = plate('Arco', [outer + inner], .05, .018, glow)
    bar = plate('Barra', [[(-.10, .18), (.10, .18), (.10, .86), (-.10, .86)]], .05, .018, glow)
    arc.location.y = bar.location.y = -.10
    parts += [arc, bar]
    for k in range(6):
        a = k / 6 * math.tau + .26
        parts.append(bolt((1.26 * math.cos(a), -.18, 1.26 * math.sin(a)), .065, DARK))
    group(parts, (-8, 4, -18), scale=1.10)
    aim(11.2, .8)


def solid(name, field, bounds, step, mat):
    """Malla a partir de un campo de distancia muestreado en una rejilla."""
    import openvdb as vdb
    lo, hi = np.array(bounds[0], float), np.array(bounds[1], float)
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + step * np.arange(n[i]) for i in range(3)]
    f = field(*np.meshgrid(*ax, indexing='ij')).astype(np.float32)
    grid = vdb.FloatGrid(4 * step)
    grid.copyFromArray(np.clip(f, -4 * step, 4 * step))
    pts, tris, quads = grid.convertToPolygons(isovalue=0, adaptivity=0)
    me = bpy.data.meshes.new(name)
    me.from_pydata((pts * step + lo).tolist(), [], [t[::-1].tolist() for t in tris] + [q[::-1].tolist() for q in quads])
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    o = add(bpy.data.objects.new(name, me))
    m = o.modifiers.new('Suave', 'SMOOTH')
    m.iterations = 4
    return o


def helmet():
    ell = lambda x, y, z, c, r: (np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2) - 1) * min(r)

    def join(a, b, k):
        h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
        return b * (1 - h) + a * h - k * h * (1 - h)

    def shape(x, y, z):
        skull = ell(x, y, z, (0, .10, .22), (.86, 1.08, .90))
        chin = ell(x, y, z, (0, -.36, -.34), (.66, .84, .52))
        jaw = ell(x, y, z, (0, .16, -.34), (.76, .86, .62))
        s = join(join(skull, jaw, .32), chin, .30)
        return np.maximum(s, -(z + .74))

    def window(x, y, z):
        """Hueco del visor: banda al frente que se afina hacia los lados."""
        a = np.abs(np.arctan2(x, -(y - .15)))
        top = .47 - .10 * a ** 2
        low = -.10 + .10 * a ** 2
        return np.maximum(np.maximum(z - top, low - z), (a - 1.28) * .8)

    shell = solid('Casco', lambda x, y, z: np.maximum(shape(x, y, z), -np.maximum(window(x, y, z), -(shape(x, y, z) + .085))),
                  ((-1.1, -1.4, -.95), (1.1, 1.4, 1.3)), .022, livery())
    visor = solid('Visor', lambda x, y, z: np.maximum(np.maximum(shape(x, y, z) + .030, -(shape(x, y, z) + .075)), window(x, y, z) + .012),
                  ((-1.1, -1.4, -.4), (1.1, .6, .75)), .022, principled('Mica', (.010, .012, .020), 0, .06, 1))
    trim = solid('Junta', lambda x, y, z: np.maximum(np.abs(shape(x, y, z) + .004) - .022, np.abs(window(x, y, z) - .012) - .022),
                 ((-1.1, -1.4, -.4), (1.1, .6, .75)), .020, BLACK)
    parts = [shell, visor, trim]
    parts.append(lathe('Pivote', [(0, .10), (.11, .10), (.14, .05), (.14, -.05), (0, -.05)], STEEL, 40, 'X', (-.83, .06, .12)))
    for x in (-.17, .17):
        parts.append(solid('Toma', lambda X, Y, Z, x=x: np.maximum(np.abs(shape(X, Y, Z)) - .030, np.maximum(np.abs(X - x) - .10, np.abs(Z + .43) - .055)),
                           ((-.4, -1.4, -.6), (.4, -.6, -.25)), .014, BLACK))
    group(parts, (0, 0, -34), (0, 0, -.08), 1.62)
    aim(11.2, 1.5, roll=-3)


def livery():
    """Casco propio: franjas blancas, azules y rojas."""
    m, n, out = material('Casco')
    tc = n.add('ShaderNodeTexCoord')
    xyz = n.add('ShaderNodeSeparateXYZ')
    n.put(xyz.inputs[0], tc.outputs['Object'])
    x, y, z = xyz.outputs
    ax = n.math('ABSOLUTE', x)
    edge = lambda v, at: n.ramp(v, at - .006, at + .006)
    col = n.mix(edge(n.math('SUBTRACT', z, n.math('MULTIPLY', y, .42)), .52), (.80, .80, .82, 1), (.018, .055, .30, 1))
    band = n.math('SUBTRACT', z, n.math('MULTIPLY', y, .42))
    col = n.mix(n.math('MULTIPLY', edge(band, .40), n.math('SUBTRACT', 1, edge(band, .52))), col, (.70, .012, .015, 1))
    col = n.mix(n.math('SUBTRACT', 1, edge(ax, .11)), col, (.86, .86, .86, 1))
    col = n.mix(n.math('MULTIPLY', edge(ax, .11), n.math('SUBTRACT', 1, edge(ax, .17))), col, (.85, .42, .03, 1))
    low = n.math('ADD', z, n.math('MULTIPLY', y, .30))
    col = n.mix(n.math('SUBTRACT', 1, edge(low, -.52)), col, (.70, .012, .015, 1))
    b = n.add('ShaderNodeBsdfPrincipled')
    n.put(b.inputs['Base Color'], col)
    b.inputs['Roughness'].default_value = .28
    b.inputs['Coat Weight'].default_value = 1
    b.inputs['Coat Roughness'].default_value = .05
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def car():
    root = bpy.data.objects[CARS['falco']]
    root.location = (0, 0, 0)
    root.rotation_euler = (0, 0, math.radians(180 + 34))
    k = [find(root, s + ' · Knuckle') for s in ('Front L', 'Front R')]
    for o in k:
        if o:
            o.rotation_euler = (0, 0, math.radians(14))
    repaint(root, (.62, .010, .012), .12, .26)
    for o in children(root):
        if o.type == 'MESH':
            o.hide_render = False
    cam.data.lens = 62
    aim(7.6, 1.75, (.02, 0, .52), roll=-3)


def stopwatch():
    case = lathe('Caja', [(1.02, .06), (1.05, .16), (1.16, .20), (1.26, .13), (1.30, 0), (1.26, -.14), (1.12, -.2), (0, -.2)], ALU, 128, 'Y', cap=False)
    face = lathe('Esfera', [(0, .05), (1.06, .05), (1.06, -.05), (0, -.05)], WHITE, 96, 'Y')
    parts = [case, face]
    for k in range(60):
        a = k / 60 * math.tau
        big = k % 5 == 0
        r0, r1, w = (.78 if big else .88), .97, (.026 if big else .010)
        t = Vector((-math.sin(a), 0, math.cos(a)))
        q = [Vector((math.cos(a), 0, math.sin(a))) * r + t * s for r, s in ((r0, -w), (r1, -w), (r1, w), (r0, w))]
        bm = bmesh.new()
        bm.faces.new([bm.verts.new((v.x, -.056, v.z)) for v in q])
        parts.append(mesh('Marca', bm, BLACK, False))
    a = math.radians(38)
    hand = plate('Aguja', [[(-.05, -.24), (.05, -.24), (.022, .84), (-.022, .84)]], .012, .004, RED)
    hand.rotation_euler = (math.radians(90), math.radians(38), 0)
    hand.location.y = -.10
    parts.append(hand)
    parts.append(lathe('Eje', [(0, .16), (.07, .15), (.09, .05), (0, .05)], STEEL, 32, 'Y'))
    for ang, r, l in ((0, .13, .34), (-40, .10, .24), (40, .10, .24)):
        c = lathe('Corona', [(0, 1.26), (r * .55, 1.26), (r * .55, 1.38), (r, 1.38), (r, 1.38 + l * .6), (r * .85, 1.38 + l * .7), (0, 1.38 + l * .7)], STEEL if ang else GOLD, 24)
        c.rotation_euler = (0, math.radians(ang), 0)
        parts.append(c)
    group(parts, (-6, 0, -26), (0, 0, -.14), .98)
    aim(11.4, 1.1)


def wheel():
    ring = tube('Aro', [(1.22 * math.cos(a), 0, 1.22 * math.sin(a) - (.10 if math.sin(a) < -.86 else 0)) for a in (i / 128 * math.tau for i in range(128))], .165, BLACK, True, 10)
    parts = [ring]
    for a in (0, 180, 270):
        r = math.radians(a)
        d, t = Vector((math.cos(r), 0, math.sin(r))), Vector((-math.sin(r), 0, math.cos(r)))
        q = [d * .22 + t * .20, d * 1.12 + t * .13, d * 1.12 - t * .13, d * .22 - t * .20]
        holes = [circle((d * m).x, (d * m).z, .062, 20) for m in (.56, .80)]
        spoke = plate('Radio', [[(v.x, v.z) for v in q][::-1], *holes], .028, .012, ALU)
        parts.append(spoke)
    parts.append(lathe('Maza', [(0, .20), (.20, .20), (.30, .14), (.34, .04), (.34, -.10), (0, -.10)], DARK, 64, 'Y'))
    parts.append(lathe('Emblema', [(0, .235), (.16, .225), (.19, .19), (0, .19)], RED, 48, 'Y'))
    mark = tube('Marca', [(1.22 * math.cos(a), 0, 1.22 * math.sin(a)) for a in (math.radians(84 + i) for i in range(13))], .170, RED, False, 10)
    parts.append(mark)
    group(parts, (-24, 0, -20), scale=1.12)
    aim(11.2, .6)


def pin():
    pts = [(0.0, -1.35), (.10, -1.12), (.30, -.66), (.56, -.18), (.78, .16), (.90, .48), (.90, .78), (.78, 1.06), (.56, 1.26), (.28, 1.37), (0, 1.40)]
    body = lathe('Pin', pts, RED, 96)
    sub = body.modifiers.new('Suave', 'SUBSURF')
    sub.levels = sub.render_levels = 2
    body.modifiers.move(1, 0)
    ring = lathe('Aro', [(.30, .80), (.34, .93), (.44, .97), (.52, .90), (.52, .70), (.30, .70)], GOLD, 64, 'Y', (0, 0, .62), cap=False)
    disc = lathe('Centro', [(0, .84), (.32, .84), (.32, .70), (0, .70)], WHITE, 64, 'Y', (0, 0, .62))
    halo = lathe('Base', [(.52, -1.40), (.56, -1.33), (.72, -1.33), (.76, -1.40)], GOLD, 96)
    group([body, ring, disc, halo], (0, 0, -14), (0, 0, .02), .98)
    aim(11.4, 2.6, (0, 0, .0), roll=-5)


def flags():
    cloth((-.95, .10, -.30), (1.85, 1.30), 6.0, .9, 24)
    cloth((1.05, .45, -.30), (-1.85, 1.30), 6.0, 2.3, -24)
    for g in list(made):
        if g.name.startswith('Asta'):
            g.data.splines[0].points[0].co.z -= .55
    aim(10.2, .8, (.02, 0, .22))


ICONS = {f.__name__: f for f in (tyre, trophy, turbo, gear, power, helmet, car, stopwatch, wheel, pin, flags)}
for name in (opt['only'].split(',') if 'only' in opt else ICONS):
    cam.data.lens = 85
    ICONS[name]()
    render(scene, OUT / (name + '.png'))
    for o in made:
        bpy.data.objects.remove(o)
    made.clear()
    for o in scene.objects:
        if o.type == 'MESH':
            o.hide_render = True
