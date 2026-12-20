"""Hot Hatch #7 Sunagakure — construcción con base técnica Strada.

Método adaptado de STRADA — Passo Sera (Leon Lin, MIT; ver CREDITS.md):
carrocería analítica por curvas longitudinales + superficie superior coronada
+ flancos con crease/labio de arco, estaciones con arcos teardrop, fairing
limitado de la piel, glasshouse por secciones, detalle como parches
paramétricos ajustados a la piel, bevel + weighted normals, AO por vértice.
Diseño, cotas y librea: spec-de-desarrollo.md + brief-completo-diseno-exacto.md
(brief escrito manda). Sin marcas reales.

Blender 4.0.2 (Strada usa 5.2; se evitan APIs nuevas):
  blender -b --factory-startup --python build_hot_hatch.py -- [--render]
Espacio de construcción: metros, X transversal (izquierda +X), morro -Y,
Z arriba, asfalto Z=0. El export GLB lo deja con frente +Z, Y arriba.
"""
import math
import sys
from pathlib import Path
from math import sin, cos, pi, tau, sqrt, exp

import bpy
from mathutils import Vector, Matrix
import numpy as np

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[1]
DECALS = ROOT / 'decals'
OUT_GLB = REPO / 'public/assets/vehicles/hot-hatch-strada.glb'
RENDER_DIR = REPO / 'docs/autos/hot-hatch/referencia'
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.name = 'Hot Hatch Strada'

# --- cotas cerradas (brief) -------------------------------------------------
NOSE, TAIL = -1.9975, 1.9975          # largo 3.995
AXLE_F, AXLE_R = -1.2775, 1.2825      # batalla 2.560, voladizos 720/715
TRACK = 1.594                          # vía; ruedas x ±0.797
WHEEL_R, TYRE_W = 0.330, 0.245         # rueda 660x245
ARCH_R = 0.380                         # radio de arco (50 mm holgura)
ROOF_Z, TOTAL_Z = 1.465, 1.590         # techo / alto con endplates

# --- materiales (slots tipo Strada, valores de la spec) ---------------------
def srgb(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)

def material(name, rgb, metal=0.0, rough=0.4, coat=0.0, alpha=1.0, emission=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, alpha)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, alpha)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if coat:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = 0.08
    if alpha < 1:
        bsdf.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.shadow_method = 'NONE'
    if emission:
        bsdf.inputs['Emission Color'].default_value = (*emission[0], 1)
        bsdf.inputs['Emission Strength'].default_value = emission[1]
    return m

def image_material(name, path, rough=0.35):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Coat Weight'].default_value = 0.5
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(path))
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    m.blend_method = 'BLEND'
    m.shadow_method = 'NONE'
    return m

M = {
    'paint':  material('Paint arena Sunagakure', srgb('#D8C39E'), .05, .20, coat=.8),
    'olive':  material('Paint olive stripe', srgb('#173528'), .05, .35, coat=.5),
    'matte':  material('Matte black panel', srgb('#1E1E1E'), .05, .75),
    'piano':  material('Piano black trim', (.008, .009, .012), .35, .30, coat=.65),
    'carbon': material('Carbon composite', (.012, .012, .013), .1, .45),
    'red':    material('Competition red', srgb('#C8232C'), 0, .35, coat=.4),
    'glass':  material('Smoked glazing', srgb('#141c24'), .35, .06, coat=.65, alpha=.86),
    'tyre':   material('Tyre rubber', (.006, .006, .007), .05, .82),
    'dark':   material('Dark polymer', (.01, .01, .012), .1, .7),
    'rim':    material('Rally white rim', srgb('#F4F4F4'), .15, .35, coat=.4),
    'chrome': material('Chrome reflector', (.72, .72, .72), 1, .12),
    'alloy':  material('Brake alloy', (.4, .42, .45), .92, .3),
    'steel':  material('Exhaust steel', (.35, .34, .33), .9, .3),
    'led':    material('LED projector', (.9, .93, 1), .1, .15, emission=((.84, .94, 1), 2.0)),
    'lens':   material('Smoked lamp lens', (.05, .06, .07), .3, .12, coat=.65, alpha=.55),
    'tail':   material('Red tail lens', (.3, .005, .01), .3, .18, coat=.65,
                       emission=((1, .02, .005), .8)),
    'seat':   material('Bucket seat', (.015, .015, .02), 0, .65),
    'floor':  material('Interior floor', (.02, .02, .022), 0, .85),
    'gap':    material('Panel gap', (.005, .005, .006), 0, .6),
    'mirror': material('Mirror glass', (.6, .65, .7), 1, .05),
}
for key, f in [('decal_dorsal', 'dorsal.png'), ('decal_roof', 'dorsal-techo.png'),
               ('decal_emblem', 'emblema.png'), ('decal_banner', 'banner.png'),
               ('decal_kazekage', 'kazekage.png'), ('decal_lumen', 'suna-lumen.png'),
               ('decal_kaze', 'kaze-tires.png'), ('decal_sabaku', 'sabaku.png'),
               ('decal_shinobi', 'shinobi.png')]:
    M[key] = image_material('Decal ' + key, DECALS / f)

# --- primitivas paramétricas (adaptadas de Strada) --------------------------
COL = bpy.data.collections.new('body')
scene.collection.children.link(COL)
PARTS = {'body': [], 'wheel_FL': [], 'wheel_FR': [], 'wheel_RL': [],
         'wheel_RR': [], 'steering_wheel': []}
CURRENT = ['body']

def clamp(x, a=0, b=1): return min(b, max(a, x))
def mix(a, b, t): return a + (b - a) * t
def smooth(a, b, t):
    f = clamp((t - a) / (b - a))
    return f * f * (3 - 2 * f)
def seq(a, b, n): return [mix(a, b, i / n) for i in range(n + 1)]

def curve(x, keys):
    """Interpolación tipo Catmull-Rom de Strada sobre claves (x, valor)."""
    if x <= keys[0][0]: return keys[0][1]
    if x >= keys[-1][0]: return keys[-1][1]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(keys, keys[1:])):
        if x0 <= x <= x1:
            xa, ya = keys[max(i - 1, 0)]
            xb, yb = keys[min(i + 2, len(keys) - 1)]
            d = x1 - x0
            t = (x - x0) / d
            m0 = (y1 - ya) / (x1 - xa) * d
            m1 = (yb - y0) / (xb - x0) * d
            return mix(y0, y1, t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m0 - t * m1)

def mesh(name, verts, faces, mat, smooth_shade=True, bevel=0.0, uvs=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(v) for v in verts], [], faces)
    data.update()
    if uvs:
        layer = data.uv_layers.new(name='UVMap')
        for poly in data.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uvs[data.loops[li].vertex_index]
    obj = bpy.data.objects.new(name, data)
    COL.objects.link(obj)
    data.materials.append(M[mat] if isinstance(mat, str) else mat)
    for p in data.polygons:
        p.use_smooth = smooth_shade
    if bevel:
        mod = obj.modifiers.new('Rolled edge', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.harden_normals = True
        mod.limit_method = 'ANGLE'
        mod.angle_limit = 0.46
        wn = obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
        wn.keep_sharp = True
    PARTS[CURRENT[0]].append(obj)
    return obj

def grid(name, U, V, fn, mat, rev=False, bevel=0.0):
    """Parche paramétrico U×V -> (x,y,z), como el grid() de Strada."""
    verts = [fn(u, v) for v in V for u in U]
    faces = []
    for j in range(len(V) - 1):
        for i in range(len(U) - 1):
            a = j * len(U) + i
            f = (a, a + 1, a + len(U) + 1, a + len(U))
            faces.append(f[::-1] if rev else f)
    return mesh(name, verts, faces, mat, bevel=bevel)

def tube(name, pts, r, mat, sides=8, closed=False):
    """Tubo por transporte paralelo simplificado (trim/jaula de Strada)."""
    pts = [Vector(p) for p in pts]
    if closed:
        pts = pts + [pts[0]]
    verts, faces = [], []
    up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i + 1] - pts[i - 1]).normalized()
        side = tang.cross(up)
        if side.length < 1e-4:
            side = tang.cross(Vector((1, 0, 0)))
        side.normalize()
        norm = side.cross(tang).normalized()
        for k in range(sides):
            a = k / sides * tau
            verts.append(p + r * (cos(a) * side + sin(a) * norm))
    for i in range(len(pts) - 1):
        for k in range(sides):
            a = i * sides + k
            b = i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    return mesh(name, verts, faces, mat)

def lathe(name, origin, axis, profile, mat, n=40, rev=False):
    """Perfil (axial, radio) girado sobre un eje, como el lathe() de Strada."""
    o = Vector(origin)
    ax = Vector(axis).normalized()
    ref = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
    u = ax.cross(ref).normalized()
    v = ax.cross(u).normalized()
    verts, faces = [], []
    for i in range(n + 1):
        a = i / n * tau
        dirv = cos(a) * u + sin(a) * v
        for axial, rad in profile:
            verts.append(o + ax * axial + dirv * rad)
    m = len(profile)
    for i in range(n):
        for j in range(m - 1):
            a = i * m + j
            f = (a, a + m, a + m + 1, a + 1)
            faces.append(f[::-1] if rev else f)
    return mesh(name, verts, faces, mat)

def block(name, center, size, mat, bevel=0.01, rot=None):
    """Caja biselada (block() de Strada) con rotación opcional (eje, rad)."""
    cx, cy, cz = center
    sx, sy, sz = (s / 2 for s in size)
    verts = [(cx + dx, cy + dy, cz + dz)
             for dz in (-sz, sz) for dy in (-sy, sy) for dx in (-sx, sx)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1),
             (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    if rot:
        axis, ang = rot
        Mx = (Matrix.Translation(center) @ Matrix.Rotation(ang, 4, axis)
              @ Matrix.Translation(-Vector(center)))
        verts = [Mx @ Vector(v) for v in verts]
    return mesh(name, verts, faces, mat, smooth_shade=False, bevel=bevel)

def ellipsoid(name, center, radii, mat, n=24, rings=12, rot=None):
    verts, faces = [], []
    for j in range(rings + 1):
        phi = j / rings * pi
        for i in range(n + 1):
            th = i / n * tau
            p = Vector((center[0] + radii[0] * sin(phi) * cos(th),
                        center[1] + radii[1] * sin(phi) * sin(th),
                        center[2] + radii[2] * cos(phi)))
            if rot:
                axis, ang = rot
                Mx = (Matrix.Translation(center) @ Matrix.Rotation(ang, 4, axis)
                      @ Matrix.Translation(-Vector(center)))
                p = Mx @ p
            verts.append(p)
    for j in range(rings):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    return mesh(name, verts, faces, mat)

def plate(name, center, normal, size, mat, up=(0, 0, 1)):
    """Calcomanía plana con UV 0..1 orientada por normal/up."""
    n = Vector(normal).normalized()
    u = Vector(up).cross(n).normalized()
    v = n.cross(u).normalized()
    c = Vector(center)
    w, h = size[0] / 2, size[1] / 2
    verts = [c - u * w - v * h, c + u * w - v * h, c + u * w + v * h, c - u * w + v * h]
    return mesh(name, verts, [(0, 1, 2, 3)], mat, smooth_shade=False,
                uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])

# --- curvas longitudinales desde las 15 estaciones del brief ----------------
# y = estación/1000 - 1.9975 (morro -Y). Ancho en ejes 0.925 + labio de arco
# 0.0125 = 0.9375 (ancho total 1.875); puerta 0.875 -> flare +62.5 mm.
WIDTH = [(-1.9975, .78), (-1.84, .835), (-1.58, .895), (AXLE_F, .925),
         (-.88, .905), (-.55, .88), (0, .875), (.65, .912), (1.0, .932),
         (AXLE_R, .925), (1.58, .902), (1.82, .84), (1.9975, .76)]
WAIST = [(-1.9975, .52), (-1.84, .66), (-1.58, .79), (AXLE_F, .855),
         (-.88, .90), (0, .905), (.65, .922), (AXLE_R, .93),
         (1.58, .95), (1.82, .96), (1.9975, .90)]
TOPC = [(-1.9975, .52), (-1.84, .67), (-1.58, .82), (AXLE_F, .885),
        (-.88, .94), (-.3, .925), (.6, .93), (1.32, .96),
        (1.76, .99), (1.9975, .90)]          # centro capó/deck (cabina oculta)
ROLL = [(-1.9975, .10), (-1.58, .075), (AXLE_F, .06), (0, .065),
        (AXLE_R, .06), (1.9975, .09)]        # radio de hombro

def arch_dist(y, z):
    axle = AXLE_F if y < 0 else AXLE_R
    return math.hypot(y - axle, max(0.0, z - WHEEL_R)) - ARCH_R

def side_x(y, z):
    """Flanco analítico tipo sideX() de Strada: corona de puerta, crease,
    rocker y labio de box flare cerca del arco."""
    W = curve(y, WIDTH)
    B = curve(y, WAIST)
    t = max(0.0, B - z)
    d = arch_dist(y, z)
    between = smooth(AXLE_F + .45, AXLE_F + .8, y) * smooth(AXLE_R - .45, AXLE_R - .8, y)
    taper = smooth(0, .65, t) * (.105 - .03 * between)     # entra hacia el zócalo
    crease = .020 * smooth(.10, .30, t) * smooth(.55, .40, t) * between
    rocker = .012 * smooth(.28, .16, z) * between
    flare = .0125 * smooth(.10, .015, d) * smooth(0, .05, t)  # labio del flare
    return W - (taper + crease - rocker) * smooth(.02, .20, d) + flare

def top_point(y, a):
    """Superficie superior coronada tipo top() de Strada. a: -1..1."""
    W, B, H, rx = curve(y, WIDTH), curve(y, WAIST), curve(y, TOPC), curve(y, ROLL)
    k = abs(a)
    if k <= .7:
        u = k / .7
        f = smooth(.42, 1, u)
        crown = .022 * u * u * (1 - f)
        x = (W - rx) * u
        z = mix(H, B + .045, f) - crown
        # línea de carácter sobre el guardabarros delantero
        ridge = smooth(-1.75, -1.3, y) * smooth(-.75, -1.05, y)
        z += ridge * .014 * exp(-((u - .72) / .09) ** 2)
    else:
        t = (k - .7) / .3 * pi * .5
        x = W - rx + rx * sin(t)
        z = B + .045 * cos(t)
    return (x if a >= 0 else -x), y, z

def on_side(s, y, z, d=0.0):
    return (s * (side_x(y, z) + d), y, z)

def on_top(x, y, d=0.0):
    # altura de la superficie superior para un x dado (inversa aproximada)
    W, rx = curve(y, WIDTH), curve(y, ROLL)
    a = clamp(abs(x) / max(W - rx, 1e-6), 0, 1) * .7
    return (x, y, top_point(y, a)[2] + d)

def body_stations():
    """Estaciones con arcos teardrop, como bodyStations() de Strada."""
    ys = []
    w = NOSE + .03
    for axle in (AXLE_F, AXLE_R):
        start = axle - ARCH_R - .03
        ys += [(y, .14) for y in seq(w, start, 14)[:-1]]
        ys += [(axle - ARCH_R - .03 * t * t, mix(WHEEL_R, .14, t))
               for t in seq(1, 0, 5)[:-1]]
        ys += [(axle + ARCH_R * sin(a), WHEEL_R + ARCH_R * cos(a))
               for a in seq(-pi * .5, pi * .5, 22)]
        ys += [(axle + ARCH_R + .03 * t * t, mix(WHEEL_R, .14, t))
               for t in seq(0, 1, 5)[1:-1]]
        w = axle + ARCH_R + .03
    ys += [(y, .14) for y in seq(w, TAIL - .03, 12)]
    return ys

def fair(verts, faces):
    """Fairing limitado de la piel, simplificado de bodySkin() de Strada."""
    original = np.asarray(verts, dtype=np.float64)
    quads = np.asarray(faces, dtype=np.int32)
    a = quads.ravel()
    b = np.roll(quads, -1, axis=1).ravel()
    ends = np.unique(np.sort(np.stack([a, b], axis=1), axis=1), axis=0, return_counts=True)
    strength = np.full(len(original), .30)
    strength[np.unique(ends[0][ends[1] == 1])] = 0
    v = original.copy()
    for _ in range(6):
        d = np.linalg.norm(v[a] - v[b], axis=1)
        w = 1.0 / np.maximum(d, .0015)
        den = np.bincount(a, weights=w, minlength=len(v))
        avg = np.stack([np.bincount(a, weights=w * v[b][:, k], minlength=len(v))
                        for k in range(3)], axis=1) / np.maximum(den, 1e-10)[:, None]
        v += strength[:, None] * (avg - v)
        offset = v - original
        dist = np.linalg.norm(offset, axis=1)[:, None]
        v = original + offset * np.minimum(1.0, .004 / np.maximum(dist, 1e-10))
    return [tuple(p) for p in v]

def shell():
    stations = body_stations()
    half = seq(0, .7, 15)[:-1] + seq(.7, 1, 7)
    U = [-x for x in half[:0:-1]] + half
    side_rows = 9
    verts, faces = [], []
    for y, z0 in stations:
        B = curve(y, WAIST)
        ring = []
        for i in range(side_rows):                    # flanco izquierdo, abajo->cintura
            t = i / side_rows
            t = t * (.25 + .75 * t)                   # fila extra cerca del labio
            z = mix(z0, B, t)
            ring.append((-side_x(y, z), y, z))
        ring += [top_point(y, a) for a in U]          # superficie superior
        for i in range(side_rows - 1, -1, -1):        # flanco derecho, cintura->abajo
            t = i / side_rows
            t = t * (.25 + .75 * t)
            z = mix(z0, B, t)
            ring.append((side_x(y, z), y, z))
        verts += ring
    n = len(U) + 2 * side_rows
    for j in range(len(stations) - 1):
        for i in range(n - 1):
            t = j * n + i
            faces.append((t, t + 1, t + n + 1, t + n))
    mesh('Body shell', fair(verts, faces), faces, 'paint')
    # tapas frontales/traseras soldadas al anillo extremo
    for e, y_ring, y_face in ((-1, NOSE + .03, NOSE), (1, TAIL - .03, TAIL)):
        B = curve(y_ring, WAIST)
        def cap(u, v, e=e, y_ring=y_ring, y_face=y_face, B=B):
            z = mix(.14, B + .02, v)
            hw = side_x(y_ring, min(z, B)) * (1 - .18 * smooth(.75, 1, v))
            y = mix(y_ring, y_face, .25 + .75 * (1 - u * u) * smooth(.1, .55, v))
            return (u * hw, y, z)
        grid('Front fascia' if e < 0 else 'Rear fascia',
             seq(-1, 1, 18), seq(0, 1, 10), cap, 'paint', rev=e > 0)
    # retorno del arco + liner + piso
    for s in (-1, 1):
        for axle in (AXLE_F, AXLE_R):
            arc = [(s * (side_x(axle + ARCH_R * sin(a), WHEEL_R + ARCH_R * cos(a)) + .002),
                    axle + (ARCH_R + .004) * sin(a), WHEEL_R + (ARCH_R + .004) * cos(a))
                   for a in seq(-pi * .52, pi * .52, 20)]
            tube('Arch lip', arc, .011, 'paint', sides=8)
            liner = [(s * .60, axle + (ARCH_R - .005) * sin(a),
                      WHEEL_R + (ARCH_R - .005) * cos(a))
                     for a in seq(-pi * .5, pi * .5, 16)]
            grid('Arch liner', seq(0, 1, 3), list(range(len(liner))),
                 lambda u, i, liner=liner, s=s: (mix(s * .93, liner[int(i)][0], u),
                                                 liner[int(i)][1], liner[int(i)][2]),
                 'dark', rev=s < 0)
            for a in seq(-pi * .42, pi * .42, 7):     # remaches del flare
                y = axle + (ARCH_R + .035) * sin(a)
                z = WHEEL_R + (ARCH_R + .035) * cos(a)
                block('Flare rivet', (s * (side_x(y, z) + .004), y, z),
                      (.014, .02, .02), 'piano', bevel=.005)
    block('Undertray', (0, 0, .115), (1.35, 3.7, .05), 'dark', bevel=.02)

# --- glasshouse por secciones ------------------------------------------------
ROOF_Y0, ROOF_Y1 = -.30, 1.32
def roof_z(y):
    return curve(y, [(ROOF_Y0, 1.435), (.2, 1.462), (.68, ROOF_Z), (ROOF_Y1, 1.41)])
def belt_z(y):
    return curve(y, [(-.75, .905), (0, .915), (.8, .935), (1.3, .945)])
def glass_x(y, z):
    t = clamp((z - belt_z(y)) / max(roof_z(min(max(y, ROOF_Y0), ROOF_Y1)) - belt_z(y), .01))
    return mix(.858, .585, t ** .8) - .02 * smooth(1.0, 1.32, y)

def glasshouse():
    # parabrisas con corona y banda cerámica
    def shield(u, v):
        y = mix(-.88, ROOF_Y0, v) - .035 * (1 - u * u) * sin(v * pi)
        z = mix(.94, 1.435, v ** .92)
        return (u * mix(.685, .54, v), y, z)
    grid('Windscreen', seq(-1, 1, 16), seq(0, 1, 8), shield, 'glass')
    grid('Windscreen ceramic band', seq(-1, 1, 16), seq(0, .09, 2),
         lambda u, v: tuple(Vector(shield(u, v)) + Vector((0, -.004, .002))), 'piano')
    # techo mate con corona
    grid('Roof matte', seq(-1, 1, 14), seq(ROOF_Y0, ROOF_Y1, 12),
         lambda u, y: (u * .575, y, roof_z(y) + .030 * (1 - u * u)), 'matte')
    # luneta del portón
    def rear_glass(u, v):
        y = mix(ROOF_Y1, 1.76, v) + .02 * (1 - u * u) * sin(v * pi)
        z = mix(1.41, .99, v ** 1.05)
        return (u * mix(.56, .63, v), y, z)
    grid('Rear window', seq(-1, 1, 16), seq(0, 1, 8), rear_glass, 'glass')
    grid('Rear ceramic band', seq(-1, 1, 16), seq(.9, 1, 2),
         lambda u, v: tuple(Vector(rear_glass(u, v)) + Vector((0, .004, .002))), 'piano')
    for s in (-1, 1):
        # cristales laterales delantero/trasero con pilar B
        for name, y0, y1 in (('Front side glass', -.72, .30), ('Rear side glass', .40, 1.26)):
            def side_glass(u, v, s=s, y0=y0, y1=y1):
                y = mix(y0, y1, u)
                top = roof_z(min(max(y, ROOF_Y0), ROOF_Y1)) - .035
                if y < ROOF_Y0:
                    top = mix(1.02, 1.40, smooth(-.72, ROOF_Y0, y))
                z = mix(belt_z(y) + .015, top, v)
                return (s * glass_x(y, z), y, z)
            grid(name, seq(0, 1, 12), seq(0, 1, 6), side_glass, 'glass', rev=s < 0)
            border = [side_glass(u, 0) for u in seq(0, 1, 8)] + \
                     [side_glass(1, v) for v in seq(0, 1, 4)] + \
                     [side_glass(u, 1) for u in seq(1, 0, 8)] + \
                     [side_glass(0, v) for v in seq(1, 0, 4)]
            tube(name + ' seal', border, .0075, 'piano', sides=6, closed=True)
        # pilar A en color carrocería, B negro, C ancho pintado
        tube('A pillar', [(s * .685, -.86, .96), (s * .63, -.58, 1.20),
                          (s * .555, -.32, 1.425)], .022, 'paint', sides=8)
        block('B pillar', (s * .735, .35, 1.16), (.05, .075, .52), 'piano',
              bevel=.012, rot=('Y', s * .30))
        grid('C pillar', seq(0, 1, 6), seq(0, 1, 6),
             lambda u, v, s=s: (s * mix(glass_x(1.26, mix(.95, 1.36, v)),
                                        side_x(1.62, mix(.95, 1.30, v)) - .01, u),
                                mix(1.26, 1.66, u), mix(.95, 1.36 - .06 * u, v)),
             'paint', rev=s < 0)
        tube('Roof rail', [(s * .60, ROOF_Y0, 1.44), (s * .605, .5, 1.465),
                           (s * .59, ROOF_Y1, 1.42)], .02, 'matte', sides=8)

def interior():
    block('Floor', (0, .15, .22), (1.42, 2.7, .06), 'floor', bevel=.02)
    block('Dashboard', (0, -.72, .90), (1.34, .30, .20), 'dark', bevel=.05)
    block('Dash top pad', (0, -.70, 1.005), (1.30, .34, .035), 'matte', bevel=.015)
    block('Console', (0, -.15, .48), (.30, .95, .22), 'dark', bevel=.04)
    block('Rear bench delete panel', (0, 1.05, .55), (1.30, .08, .65), 'floor', bevel=.03)
    for s in (-1, 1):
        cx = s * .36
        # bucket: base + respaldo con alas (tapicería por filas, idea cockpit.py)
        grid('Bucket base', seq(-1, 1, 10), seq(0, 1, 8),
             lambda u, v, cx=cx: (cx + u * .26, mix(-.28, .30, v),
                                   .40 + .10 * abs(u) ** 2.2 + .05 * smooth(.7, 1, v)),
             'seat')
        grid('Bucket back', seq(-1, 1, 10), seq(0, 1, 10),
             lambda u, v, cx=cx: (cx + u * mix(.27, .21, v), mix(.30, .52, v)
                                   - .09 * abs(u) ** 2 * (1 - v),
                                   mix(.42, 1.22, v)),
             'seat')
        block('Headrest wings', (cx, .50, 1.16), (.44, .09, .20), 'seat', bevel=.035)
        for dx in (-.09, .09):                        # arneses rojos
            tube('Harness', [(cx + dx, .47, 1.12), (cx + dx * .7, .18, .72),
                             (cx + dx * .5, -.05, .48)], .021, 'red', sides=6)
        block('Door card', (s * .73, -.05, .62), (.04, 1.25, .48), 'dark', bevel=.02)
    # jaula roja
    for yy in (-.30, .58):
        tube('Roll cage hoop', [(-.60, yy, .26), (-.62, yy, .95), (-.47, yy, 1.33),
                                (0, yy, 1.395), (.47, yy, 1.33), (.62, yy, .95),
                                (.60, yy, .26)], .021, 'red', sides=8)
    for s in (-1, 1):
        tube('Cage roof bar', [(s * .47, -.30, 1.33), (s * .47, .58, 1.33)], .019, 'red', sides=8)
        tube('Cage door bar', [(s * .615, -.30, .64), (s * .615, .58, .64)], .019, 'red', sides=8)
        tube('Cage rear stay', [(s * .47, .58, 1.33), (s * .55, 1.48, .48)], .019, 'red', sides=8)
    tube('Cage dash bar', [(-.60, -.30, .98), (.60, -.30, .98)], .019, 'red', sides=8)
    # volante (pivot propio)
    CURRENT[0] = 'steering_wheel'
    hub = Vector((.36, -.48, .94))
    tilt = Matrix.Rotation(-.42, 4, 'X')
    rim = [hub + tilt @ Vector((.175 * cos(a), 0, .175 * sin(a)))
           for a in seq(0, tau, 28)[:-1]]
    tube('Steering rim', rim, .019, 'dark', sides=8, closed=True)
    for a in (pi * .5, pi * 1.18, pi * 1.82):
        tube('Steering spoke', [hub, hub + tilt @ Vector((.16 * cos(a), 0, .16 * sin(a)))],
             .016, 'dark', sides=6)
    ellipsoid('Steering hub', hub, (.055, .04, .055), 'dark')
    CURRENT[0] = 'body'
    tube('Steering column', [(.36, -.66, .88), hub], .022, 'dark', sides=8)

# --- detalle exterior ---------------------------------------------------------
def round_lamp(name, center, r, depth=.07):
    """Cartucho de faro redondo tipo lampCartridge de Strada: aro, reflector
    cónico, proyector LED y lente. Mira hacia -Y."""
    cx, cy, cz = center
    lathe(name + ' bezel', center, (0, -1, 0),
          [(0, r * 1.06), (depth * .55, r * 1.04), (depth, r * .97)], 'piano', n=28)
    lathe(name + ' reflector', center, (0, -1, 0),
          [(.005, r * .30), (depth * .7, r * .88)], 'chrome', n=28, rev=True)
    lathe(name + ' projector', (cx, cy - depth * .35, cz), (0, -1, 0),
          [(0, r * .34), (depth * .3, r * .30), (depth * .42, r * .16)], 'led', n=20)
    lathe(name + ' lens', (cx, cy - depth, cz), (0, -1, 0),
          [(0, r * .95), (.012, r * .80), (.02, r * .4), (.024, 0)], 'lens', n=28)

def front():
    # parrilla inferior 1040x300 con intercooler y lamas
    block('Grille recess', (0, -1.975, .34), (1.04, .04, .34), 'piano', bevel=.03)
    block('Intercooler', (0, -1.99, .325), (.92, .02, .24), 'alloy', bevel=.01)
    for i in range(5):
        block('Grille slat', (0, -2.0, .225 + i * .05), (.96, .015, .016),
              'piano', bevel=.004)
    for s in (-1, 1):
        block('Brake duct', (s * .685, -1.96, .32), (.21, .07, .24), 'piano', bevel=.025)
        block('Duct blade', (s * .685, -1.99, .32), (.19, .02, .03), 'carbon', bevel=.006)
        # faro principal 320x135 con 3 proyectores y DRL
        block('Headlamp housing', (s * .67, -1.885, .677), (.345, .07, .155),
              'piano', bevel=.04, rot=('Z', -s * .16))
        for dx in (-.095, 0, .095):
            lathe('LED projector', (s * .67 + dx, -1.945, .672), (0, -1, 0),
                  [(0, .034), (.025, .032), (.04, .018)], 'led', n=18)
            lathe('Projector ring', (s * .67 + dx, -1.94, .672), (0, -1, 0),
                  [(0, .042), (.018, .040)], 'chrome', n=18)
        block('DRL strip', (s * .67, -1.955, .738), (.29, .014, .018), 'led',
              bevel=.006, rot=('Z', -s * .16))
        block('Hood pin', (s * .42, -1.76, on_top(s * .42, -1.76)[2] + .004),
              (.095, .045, .012), 'piano', bevel=.005)
        plate('Decal SUNA LUMEN front', (s * .73, -1.985, .53), (0, -1, 0),
              (.19, .055), 'decal_lumen')
        # canard
        block('Canard', (s * .86, -1.86, .30), (.20, .16, .012), 'carbon',
              bevel=.004, rot=('Z', s * .35))
    # splitter 1820 + filete rojo + tirantes
    block('Front splitter', (0, -1.80, .152), (1.82, .38, .025), 'carbon', bevel=.008)
    block('Splitter red filete', (0, -1.988, .152), (1.72, .014, .018), 'red', bevel=.004)
    for s in (-1, 1):
        tube('Splitter tie rod', [(s * .55, -1.97, .16), (s * .55, -1.93, .34)],
             .006, 'steel', sides=6)
    hook = [(-.46 + .0325 * cos(a), -1.985, .28 + .0325 * sin(a))
            for a in seq(0, tau, 20)[:-1]]
    tube('Tow hook', hook, .009, 'red', sides=8, closed=True)
    # light pod 820, 4 ópticas Ø165 sobre el primer tercio del capó
    pod_y, pod_z = -1.66, .845
    ellipsoid('Light pod housing', (0, pod_y, pod_z), (.43, .16, .105), 'matte',
              rot=('X', -.16))
    for x in (-.285, -.095, .095, .285):
        round_lamp('Pod lamp', (x, pod_y - .10, pod_z + .015), .0825, depth=.075)

def rear():
    # alerón doble plano (ancho 1460, endplates hasta 1590)
    for name, y, z, w, chord, tilt in (('Wing lower', 1.70, 1.435, 1.42, .24, .10),
                                       ('Wing upper', 1.80, 1.545, 1.46, .28, .15)):
        grid(name, seq(-1, 1, 14), seq(0, 1, 5),
             lambda u, v, y=y, z=z, w=w, chord=chord, tilt=tilt:
             (u * w / 2, y + (v - .5) * chord,
              z + tilt * (v - .5) * chord + .012 * sin(v * pi) - .02 * u * u),
             'carbon', bevel=.004)
    for s in (-1, 1):
        block('Wing endplate', (s * .73, 1.75, 1.485), (.012, .44, .21),
              'carbon', bevel=.006)
        block('Wing support', (s * .34, 1.66, 1.34), (.05, .34, .36),
              'carbon', bevel=.01, rot=('X', -.28))
        # luz trasera 380x130 con barra LED
        block('Tail lamp housing', (s * .60, 1.94, .885), (.32, .07, .145),
              'piano', bevel=.03, rot=('Z', s * .10))
        block('Tail lamp lens', (s * .60, 1.968, .885), (.30, .025, .13),
              'tail', bevel=.025, rot=('Z', s * .10))
        block('Tail LED bar', (s * .60, 1.982, .905), (.27, .012, .022),
              'led', bevel=.005, rot=('Z', s * .10))
        lathe('Exhaust tip', (s * .46, 1.95, .25), (0, 1, 0),
              [(-.06, .0525), (.05, .0525), (.075, .047), (.075, .042), (.02, .042)],
              'steel', n=22)
        plate('Decal SUNA LUMEN rear', (s * .73, 1.99, .53), (0, 1, 0),
              (.19, .055), 'decal_lumen')
    block('Rear diffuser', (0, 1.85, .235), (1.24, .28, .17), 'carbon',
          bevel=.02, rot=('X', -.20))
    for x in (-.39, -.13, .13, .39):
        block('Diffuser fin', (x, 1.87, .22), (.015, .26, .155), 'carbon',
              bevel=.004, rot=('X', -.20))

def livery_and_trim():
    # capó central mate + franjas oliva (parches sobre la superficie superior)
    grid('Matte hood panel', seq(-1, 1, 12), seq(-1.86, -.90, 12),
         lambda u, y: on_top(u * mix(.34, .46, smooth(-1.86, -.90, y)), y, .0035),
         'matte')
    for s in (-1, 1):
        grid('Olive hood stripe', seq(0, 1, 3), seq(-1.84, -.92, 12),
             lambda t, y, s=s: on_top(s * (mix(.475, .585, smooth(-1.84, -.92, y))
                                            + t * .075), y, .0035), 'olive')
        # franja diagonal oliva lateral ajustada al flanco
        def stripe(u, v, s=s):
            y = mix(-.82, 1.32, u)
            z = mix(.22, .94, u) + (v - .5) * .155
            return on_side(s, y, z, .0035)
        grid('Olive side stripe', seq(0, 1, 16), seq(0, 1, 3), stripe, 'olive', rev=s < 0)
        grid('Olive rocker', seq(-.84, .90, 16), seq(0, 1, 2),
             lambda y, v, s=s: on_side(s, y, mix(.155, .24, v), .003), 'olive', rev=s < 0)
        # shutlines: puerta, capó, portón (tubos finos sobre la piel)
        door = [(-.62, .30), (.48, .30), (.52, .62), (.50, .885), (-.58, .885), (-.63, .60)]
        tube('Door shutline', [on_side(s, y, z, .0015) for y, z in door],
             .0035, 'gap', sides=6, closed=True)
        block('Door handle', on_side(s, .30, .845, .008), (.022, .15, .028),
              'piano', bevel=.008)
        # espejo rally (ancho total 2075)
        block('Mirror arm', (s * .905, -0.62, .93), (.12, .03, .03), 'matte', bevel=.01)
        block('Mirror housing', (s * .97, -0.62, .955), (.135, .11, .085),
              'matte', bevel=.028)
        plate('Mirror glass', (s * .97, -0.562, .955), (0, 1, 0), (.11, .065), 'mirror')
        # mudflaps rojos detrás de cada rueda
        for axle in (AXLE_F, AXLE_R):
            block('Mudflap', (s * .80, axle + .415, .185), (.275, .007, .26),
                  'red', bevel=.008)
        # decals laterales
        plate('Decal dorsal door', (s * .888, -.02, .60), (s, 0, 0), (.46, .42),
              'decal_dorsal')
        plate('Decal KAZEKAGE', (s * .945, 1.22, .94), (s, 0, 0), (.58, .105),
              'decal_kazekage')
        plate('Decal KAZE TIRES', (s * .905, -1.04, .72), (s, 0, 0), (.19, .045),
              'decal_kaze')
        plate('Decal SABAKU', (s * .888, -.34, .335), (s, 0, 0), (.17, .05),
              'decal_sabaku')
        plate('Decal SHINOBI', (s * .888, .16, .335), (s, 0, 0), (.17, .05),
              'decal_shinobi')
    tube('Hood shutline', [on_top(x, y, .0015) for x, y in
                           [(-.64, -1.84), (.64, -1.84), (.66, -.92), (-.66, -.92)]],
         .0035, 'gap', sides=6, closed=True)
    # toma de techo 460x260 h80 con boca
    ellipsoid('Roof scoop', (0, .02, 1.50), (.135, .24, .048), 'matte')
    block('Roof scoop mouth', (0, -.205, 1.492), (.22, .035, .055), 'piano', bevel=.01)
    # decals superiores/traseros/banner/emblema
    plate('Decal dorsal roof', (0, .68, roof_z(.68) + .042), (0, 0, 1),
          (.52, .48), 'decal_roof', up=(0, -1, 0))
    plate('Decal dorsal rear', (0, 2.006, .645), (0, 1, 0), (.26, .17), 'decal_roof')
    plate('Decal emblem rear', (-.32, 2.0, .645), (0, 1, 0), (.11, .15), 'decal_emblem')
    plate('Decal banner', (0, -.455, 1.34), (0, -.62, .78), (1.10, .13), 'decal_banner')
    plate('Decal emblem hood', (0, -1.40, on_top(0, -1.40)[2] + .006),
          (0, -.18, .98), (.34, .44), 'decal_emblem', up=(0, 1, 0))

# --- rueda (lathe de neumático tipo Strada + 15 radios) ----------------------
def wheel(key, side, axle):
    CURRENT[0] = key
    center = (side * TRACK / 2, axle, WHEEL_R)
    w = TYRE_W / 2
    rim_r = .2285
    # perfil con canales circunferenciales, adaptado de tyre() de Strada
    prof = [(-w * .84, rim_r), (-w * .97, rim_r + .02), (-w, WHEEL_R - .031),
            (-w * .96, WHEEL_R - .014), (-w * .88, WHEEL_R - .004)]
    for k in (-.52, -.17, .17, .52):
        prof += [(w * k - .006, WHEEL_R - .001), (w * k - .003, WHEEL_R - .007),
                 (w * k + .003, WHEEL_R - .007), (w * k + .006, WHEEL_R - .001)]
    prof += [(w * .88, WHEEL_R - .004), (w * .96, WHEEL_R - .014),
             (w, WHEEL_R - .031), (w * .97, rim_r + .02), (w * .84, rim_r)]
    lathe('Tyre', center, (side, 0, 0), prof, 'tyre', n=44)
    lathe('Sidewall ring', center, (side, 0, 0),
          [(w * .985, rim_r + .045), (w * .995, rim_r + .055),
           (w * .985, rim_r + .065)], 'dark', n=44)
    lathe('Rim barrel', center, (side, 0, 0),
          [(-w * .8, rim_r - .012), (w * .72, rim_r - .012),
           (w * .86, rim_r + .002), (w * .92, rim_r - .008)], 'rim', n=36, rev=True)
    lathe('Brake disc', center, (side, 0, 0),
          [(.01, .055), (.01, .1775), (.035, .1775), (.035, .055)], 'alloy', n=32)
    for i in range(12):                               # perforaciones del disco
        a = i / 12 * tau
        lathe('Disc hole', (center[0] + side * .036, axle + .145 * cos(a),
                            WHEEL_R + .145 * sin(a)), (side, 0, 0),
              [(0, .009), (.004, .009)], 'dark', n=8)
    block('Brake caliper', (center[0] + side * .02, axle - .13, WHEEL_R + .10),
          (.055, .075, .135), 'red', bevel=.014)
    for i in range(15):                               # radios rectos rally
        a = i / 15 * tau
        spoke = block('Rim spoke', (center[0] + side * .072, axle, WHEEL_R + .122),
                      (.038, .030, .205), 'rim', bevel=.007)
        Mx = (Matrix.Translation(center) @ Matrix.Rotation(a, 4, 'X')
              @ Matrix.Translation(-Vector(center)))
        spoke.data.transform(Matrix.Translation(spoke.location))
        spoke.location = (0, 0, 0)
        spoke.data.transform(Mx)
        spoke.data.update()
    lathe('Hub', center, (side, 0, 0),
          [(.02, .058), (.075, .058), (.105, .048), (.115, .02), (.115, 0)],
          'rim', n=20)
    lathe('Centre nut', center, (side, 0, 0),
          [(.10, .026), (.125, .026), (.13, .012)], 'red', n=6)
    CURRENT[0] = 'body'

# --- AO por vértice (simplificado de bake_shading de Strada) -----------------
def bake_ao(objects):
    from mathutils.bvhtree import BVHTree
    deps = bpy.context.evaluated_depsgraph_get()
    pos_all, idx_all, spans = [], [], []
    offset = 0
    interior = ('Floor', 'Dashboard', 'Dash', 'Console', 'Bucket', 'Headrest',
                'Harness', 'Door card', 'Roll cage', 'Cage', 'Rear bench',
                'Steering column')
    for ob in objects:
        ev = ob.evaluated_get(deps)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        pos = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', pos)
        pos = pos.reshape(-1, 3) + np.array(ob.location, np.float32)
        tris = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('vertices', tris)
        spans.append((ob, me, offset, len(pos)))
        pos_all.append(pos)
        if not ob.name.startswith(interior):
            idx_all.append(tris.reshape(-1, 3) + offset)
        offset += len(pos)
    pos = np.vstack(pos_all)
    idx = np.vstack(idx_all)
    tree = BVHTree.FromPolygons(pos.tolist(), idx.tolist(), all_triangles=True)
    rays = []
    total = 20
    for i in range(total):
        h = 2 * (i + .5) / total - 1
        a = 2.39996323 * i
        rays.append(Vector((sqrt(1 - h * h) * cos(a), sqrt(1 - h * h) * sin(a), h)))
    # normales por vértice desde la malla evaluada
    norms = np.zeros_like(pos)
    for ob, me, off, count in spans:
        n = np.empty(count * 3, np.float32)
        me.vertices.foreach_get('normal', n)
        norms[off:off + count] = n.reshape(-1, 3)
    ao = np.ones(len(pos), np.float32)
    for i, (p, n) in enumerate(zip(pos.tolist(), norms.tolist())):
        nv = Vector(n)
        if nv.length < 1e-6:
            continue
        nv.normalize()
        origin = Vector(p) + nv * .002
        ocl = 0.0
        for ray in rays:
            dp = nv.dot(ray)
            if dp <= 0:
                continue
            hit = tree.ray_cast(origin, ray, .32)[3]
            if hit is not None and hit > .004:
                ocl += dp * min(1.0, 1.05 - hit * 3.2)
        ao[i] = clamp(1 - ocl * 3.4 / total, .78, 1.0)
    for ob, me, off, count in spans:
        layer = me.color_attributes.new(name='AO', type='FLOAT_COLOR', domain='POINT')
        for i in range(count):
            v = float(ao[off + i])
            layer.data[i].color = (v, v, v, 1)
        # pasar el atributo a la malla original si coincide el conteo
        if len(ob.data.vertices) == count:
            dst = ob.data.color_attributes.new(name='AO', type='FLOAT_COLOR', domain='POINT')
            for i in range(count):
                v = float(ao[off + i])
                dst.data[i].color = (v, v, v, 1)
        ob.evaluated_get(deps).to_mesh_clear()

def merge_parts():
    """Fusiona por material dentro de cada nodo (draw calls: ~350 -> ~30).
    Aplica modificadores vía malla evaluada y conserva UV + color AO."""
    deps = bpy.context.evaluated_depsgraph_get()
    for key, objects in PARTS.items():
        CURRENT[0] = key
        groups = {}
        for ob in objects:
            if ob.type != 'MESH':
                continue
            mat = ob.data.materials[0].name if ob.data.materials else 'none'
            groups.setdefault(mat, []).append(ob)
        merged = []
        for mat, group in groups.items():
            if len(group) == 1:
                merged.append(group[0])
                continue
            verts, faces, uvs, colors = [], [], [], []
            has_uv = has_color = True
            for ob in group:
                ev = ob.evaluated_get(deps)
                me = ev.to_mesh()
                me.calc_loop_triangles()
                base = len(verts)
                verts += [tuple(v.co) for v in me.vertices]
                uv_layer = me.uv_layers.active
                col_layer = me.color_attributes.get('AO')
                has_uv = has_uv and uv_layer is not None
                has_color = has_color and col_layer is not None
                if uv_layer:
                    uvs += [(0, 0)] * len(me.vertices)
                    for poly in me.polygons:
                        for li in poly.loop_indices:
                            uvs[base + me.loops[li].vertex_index] = tuple(uv_layer.data[li].uv)
                if col_layer:
                    colors += [tuple(col_layer.data[i].color) for i in range(len(me.vertices))]
                faces += [tuple(base + i for i in tri.vertices)
                          for tri in me.loop_triangles]
                ev.to_mesh_clear()
            obj = mesh(f'{key} · {mat}', verts, faces,
                       bpy.data.materials[mat], uvs=uvs if has_uv else None)
            if has_color and len(colors) == len(verts):
                layer = obj.data.color_attributes.new(
                    name='AO', type='FLOAT_COLOR', domain='POINT')
                for i, c in enumerate(colors):
                    layer.data[i].color = c
            merged.append(obj)
            for ob in group:
                bpy.data.objects.remove(ob, do_unlink=True)
        PARTS[key] = merged

# --- jerarquía, export y render ----------------------------------------------
PIVOTS = {'body': (0, 0, 0),
          'wheel_FL': (TRACK / 2, AXLE_F, WHEEL_R),
          'wheel_FR': (-TRACK / 2, AXLE_F, WHEEL_R),
          'wheel_RL': (TRACK / 2, AXLE_R, WHEEL_R),
          'wheel_RR': (-TRACK / 2, AXLE_R, WHEEL_R),
          'steering_wheel': (.36, -.48, .94)}

def assemble():
    root = bpy.data.objects.new('veh_01_hothatch', None)
    COL.objects.link(root)
    for key, pivot in PIVOTS.items():
        node = bpy.data.objects.new(key, None)
        COL.objects.link(node)
        node.parent = root
        node.location = pivot
        for ob in PARTS[key]:
            ob.parent = node
            ob.location = -Vector(pivot)
    return root

def stats():
    deps = bpy.context.evaluated_depsgraph_get()
    tris = 0
    mins = Vector((1e9,) * 3)
    maxs = Vector((-1e9,) * 3)
    for ob in COL.objects:
        if ob.type != 'MESH':
            continue
        ev = ob.evaluated_get(deps)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        for v in me.vertices:
            p = v.co + Vector(ob.location) + (Vector(ob.parent.location) if ob.parent else Vector())
            mins = Vector(map(min, mins, p))
            maxs = Vector(map(max, maxs, p))
        ev.to_mesh_clear()
    size = maxs - mins
    print(f'STATS tris={tris} size=({size.x:.3f},{size.y:.3f},{size.z:.3f}) '
          f'min=({mins.x:.3f},{mins.y:.3f},{mins.z:.3f}) '
          f'max=({maxs.x:.3f},{maxs.y:.3f},{maxs.z:.3f})')
    return tris, size

def export_glb():
    bpy.ops.object.select_all(action='SELECT')
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT_GLB), export_format='GLB',
                              export_apply=True, export_yup=True)
    print('GLB', OUT_GLB, OUT_GLB.stat().st_size)

def render_views():
    """Renders EEVEE: estudio oscuro tipo Gemini + vistas estándar claras.
    Frente del auto hacia -Y en espacio Blender."""
    sc = scene
    # EEVEE no corre en esta VM (sin libEGL): Cycles CPU con pocas muestras.
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 32
    sc.cycles.use_denoising = False
    sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = 768, 480
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.look = 'Medium High Contrast'
    world = bpy.data.worlds.new('World')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    cam_data = bpy.data.cameras.new('Cam')
    cam_data.lens = 42
    cam = bpy.data.objects.new('Cam', cam_data)
    COL.objects.link(cam)
    sc.camera = cam
    # piso
    bpy.ops.mesh.primitive_circle_add(radius=9, vertices=48, fill_type='NGON')
    ground = bpy.context.object
    ground.data.materials.append(material('Ground', (.55, .57, .60), 0, .95))
    PARTS['body'].remove(ground) if ground in PARTS['body'] else None
    def light(name, loc, energy, size=4, color=(1, .97, .92)):
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.shape, data.size = energy, 'RECTANGLE', size
        data.size_y = size * .18
        data.color = color
        ob = bpy.data.objects.new(name, data)
        COL.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, 0, .6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return ob
    bars = [light('Bar L', (-4.5, -1, 3.2), 550), light('Bar R', (4.5, 1, 3.2), 550),
            light('Bar top', (0, 0, 5.5), 420), light('Fill', (0, -6, 2), 220)]
    views = {
        'hero':   ((4.4, -4.9, 1.9), (0, 0, .55)),
        'front':  ((0, -7.4, 1.0), (0, 0, .65)),
        'side':   ((7.6, 0, 1.0), (0, 0, .6)),
        'rear':   ((-4.2, 5.2, 2.0), (0, 0, .6)),
        'top':    ((0.01, 0.01, 9.8), (0, 0, 0)),
        'chase':  ((1.7, 6.6, 2.5), (0, -1.5, .7)),
    }
    for style in ('studio', 'standard'):
        if style == 'studio':
            bg.inputs[0].default_value = (.012, .013, .016, 1)
            bg.inputs[1].default_value = .55
            ground.data.materials[0] = material('Ground dark', (.03, .032, .036), .1, .35)
            for b in bars:
                b.data.energy *= 1.6
        else:
            bg.inputs[0].default_value = (.75, .80, .85, 1)
            bg.inputs[1].default_value = .9
            ground.data.materials[0] = material('Ground light', (.62, .65, .68), 0, .95)
            for b in bars:
                b.data.energy /= 1.6
        for name, (pos, look) in views.items():
            if style == 'studio' and name not in ('hero', 'side', 'chase'):
                continue
            only = [a.split('=', 1)[1] for a in ARGS if a.startswith('--only=')]
            if only and name not in only[0].split(','):
                continue
            cam.location = pos
            cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = str(RENDER_DIR / f'render-strada-{style}-{name}.png')
            bpy.ops.render.render(write_still=True)
            print('RENDER', sc.render.filepath)

def main():
    shell()
    glasshouse()
    interior()
    front()
    rear()
    livery_and_trim()
    wheel('wheel_FL', 1, AXLE_F)
    wheel('wheel_FR', -1, AXLE_F)
    wheel('wheel_RL', 1, AXLE_R)
    wheel('wheel_RR', -1, AXLE_R)
    bake_ao([o for o in PARTS['body'] if o.type == 'MESH'])
    merge_parts()
    assemble()
    stats()
    export_glb()
    if '--render' in ARGS:
        render_views()

main()
