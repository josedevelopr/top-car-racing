"""Piloto del garaje: cuerpo Rocketbox (MIT) con mono, guantes y casco propios.

    blender -b --factory-startup --python tools/driver/build.py -- src=temp/pilot-src out=public/driver

`src` lleva Construction_Male_05.fbx (m.fbx) y sus texturas body_*.tga; no se
versionan. Salen `driver.bin` (malla con una pose por carrocería) y dos
texturas PNG que `cwebp` comprime después (ver README).
"""
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
tail = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = dict(a.split('=', 1) for a in tail if '=' in a)
SRC = Path(opt.get('src', ROOT / 'temp/pilot-src')).resolve()
OUT = Path(opt.get('out', ROOT / 'public/driver')).resolve()
RAW = Path(opt.get('raw', ROOT / 'temp/driver')).resolve()
SIZE = 1024
# Punto del techo donde se apoya la mano, por carrocería (x hacia el piloto, y arriba).
ROOF = [(.60, 1.285), (.60, 1.205), (.60, 1.238)]
STAND = Vector((1.235, .02, 0))  # pies: a la derecha del auto, junto a la puerta
TURN = 14  # grados que el cuerpo gira hacia el auto

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(SRC / 'm.fbx'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.data.objects if o.type == 'MESH')
scene = bpy.context.scene
me = body.data
W = body.matrix_world.copy()
rest = np.array([W @ v.co for v in me.vertices])
# El faldón de la chaqueta se ciñe para que parezca un mono de una pieza.
trunk_only = {g.index for g in body.vertex_groups if any(k in g.name for k in ('Spine', 'Pelvis'))}
for v in me.vertices:
    p = rest[v.index]
    if .88 < p[2] < 1.10 and v.groups and max(v.groups, key=lambda g: g.weight).group in trunk_only:
        t = min(1, (1.10 - p[2]) / .09)
        q = Vector((p[0] * (1 - .085 * t), (p[1] - .005) * (1 - .10 * t) + .005, p[2]))
        v.co = W.inverted() @ q
nv = len(me.vertices)

# ---- Partes por peso de hueso -------------------------------------------------
names = {g.index: g.name for g in body.vertex_groups}
kind_of = {'UpperArm': 1, 'Forearm': 2, 'Hand': 3, 'Finger': 3, 'Thigh': 4, 'Calf': 5, 'Foot': 6, 'Toe': 6}
kind = np.zeros(nv, int)
for v in me.vertices:
    if v.groups:
        g = max(v.groups, key=lambda g: g.weight)
        kind[v.index] = next((k for s, k in kind_of.items() if s in names[g.group]), 0)
slots = [m.name for m in me.materials]
cloth = next(i for i, n in enumerate(slots) if 'body' in n)
face = next(i for i, n in enumerate(slots) if 'head' in n)

# ---- Textura del mono: se pinta en espacio del cuerpo -------------------------
def load(name):
    im = bpy.data.images.load(str(SRC / name))
    im.colorspace_settings.name = 'Non-Color'
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., :3]
    k = w // SIZE
    return a.reshape(SIZE, k, SIZE, k, 3).mean((1, 3))


colour, normal = load('body_color.tga'), load('body_normal.tga')
uv = np.empty(len(me.loops) * 2, np.float32)
me.uv_layers.active.data.foreach_get('uv', uv)
uv = uv.reshape(-1, 2)
P = np.zeros((SIZE, SIZE, 3), np.float32)
K = np.full((SIZE, SIZE), -1, int)
me.calc_loop_triangles()
for t in me.loop_triangles:
    if t.material_index != cloth:
        continue
    q = uv[list(t.loops)] * SIZE - .5
    p = rest[list(t.vertices)]
    lo = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0)
    hi = np.minimum(np.ceil(q.max(0)).astype(int) + 2, SIZE)
    if (hi <= lo).any():
        continue
    x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    a, b, c = q
    det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(det) < 1e-9:
        continue
    u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det
    v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det
    m = (u > -.06) & (v > -.06) & (u + v < 1.06)
    P[y[m], x[m]] = p[0] + u[m][:, None] * (p[1] - p[0]) + v[m][:, None] * (p[2] - p[0])
    k = kind[list(t.vertices)]
    K[y[m], x[m]] = np.bincount(k).argmax()

X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
A = np.abs(X)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
line = lambda d, w: np.clip(1 - np.abs(d) / w, 0, 1)
saw = lambda v, s: (np.abs(((v / s) % 1) - .5)) * s  # distancia a la costura más próxima, desplazada
ARM = (Vector((.21, .03, 1.43)), Vector((.59, -.08, 1.05)))
axis = np.array((ARM[1] - ARM[0]).normalized())
along = (A - ARM[0].x) * axis[0] + (Y - ARM[0].y) * axis[1] + (Z - ARM[0].z) * axis[2]
arm, fore, hand = K == 1, K == 2, K == 3
limb = arm | fore
leg, calf, foot = K == 4, K == 5, K == 6
trunk = (K == 0)
back = Y > .02

height = np.zeros((SIZE, SIZE), np.float32)  # metros
# Acolchado en rombos: espalda alta, hombros, parte alta del brazo y riñones.
quilt = (trunk & (Z > 1.23)) | (arm & (along < .20)) | (trunk & (Z > 1.075) & (Z < 1.16))
s1 = np.where(limb, along + np.arctan2(Y, Z - 1.3) * .06, Z + A * .85)
s2 = np.where(limb, along - np.arctan2(Y, Z - 1.3) * .06, Z - A * .85)
puff = np.minimum(saw(s1, .046), saw(s2, .046))
height += quilt * np.sqrt(np.clip(puff / .023, 0, 1)) * .0034
# Acordeón en codos, riñones y rodillas.
flex = (limb & (along > .215) & (along < .33)) | (trunk & (Z > 1.16) & (Z < 1.23) & back) | ((leg | calf) & (Z > .47) & (Z < .60))
height += flex * np.sqrt(np.clip(saw(np.where(limb, along, Z), .017) / .0085, 0, 1)) * .0026
# Costuras de los paneles.
seams = np.zeros_like(height)
for d in (np.where(trunk, Z - 1.23, 9), np.where(trunk, A - .118 - (Z - 1.05) * .10, 9), np.where(arm, along - .20, 9),
          np.where(fore, along - .345, 9), np.where(leg, Z - .60, 9), np.where(leg | calf, Y - .012, 9), np.where(calf, Z - .47, 9)):
    seams = np.maximum(seams, line(d, .0035))
height -= seams * .0026
belt = trunk & (Z > .985) & (Z < 1.055)
height += belt * .004
cuff = fore & (along > .485)
height += cuff * .003
boot = foot | (calf & (Z < .25))
height += boot * .003 + (boot & (Z > .05)) * np.sqrt(np.clip(saw(Z, .034) / .017, 0, 1)) * .0016
pads = hand & (Y < 9)
height += pads * line(saw(along, .03), .004) * -.001

# Acento de color: hombreras, franja del brazo, costado de la pierna y botas.
accent = np.zeros_like(height)
accent = np.maximum(accent, arm * smooth(.002, .0, np.abs(along - .118) - .013))
accent = np.maximum(accent, arm * smooth(.002, .0, np.abs(along - .160) - .005))
accent = np.maximum(accent, trunk * (Z > 1.23) * smooth(.002, 0, np.abs(A - .150 - (Z - 1.23) * .10) - .005))
accent = np.maximum(accent, fore * smooth(.002, 0, np.abs(along - .470) - .008))
accent = np.maximum(accent, (leg | calf) * smooth(.002, 0, np.abs(Y - .012) - .011) * (A > .12) * (Z > .27) * (Z < .92))
accent = np.maximum(accent, boot * smooth(.002, 0, np.abs(Z - .225) - .010))

# Metros por texel, para pasar la altura a pendiente.
gx = np.linalg.norm(np.gradient(P, axis=1), axis=2)
gy = np.linalg.norm(np.gradient(P, axis=0), axis=2)
mpt = np.clip(np.maximum(np.median(gx[K >= 0]), 1e-4) * np.ones_like(gx), 1e-4, 1)
hx, hy = np.gradient(height, axis=1) / mpt, np.gradient(height, axis=0) / mpt
n = normal * 2 - 1
flat = np.where(quilt | belt | boot, .55, 1.0)[..., None]
n[..., :2] *= 1.15 * flat
n[..., 0] -= np.clip(hx, -1.2, 1.2)
n[..., 1] -= np.clip(hy, -1.2, 1.2)
n[..., 2] = np.maximum(n[..., 2], .35)
n /= np.linalg.norm(n, axis=2, keepdims=True)

lum = colour @ np.array([.2, .5, .3])
ref = np.zeros_like(lum)
for k in range(-1, 7):
    if (K == k).any():
        ref[K == k] = np.median(lum[K == k])
fold = np.clip(lum / np.maximum(ref, .02), .35, 1.8)
fold = np.where(hand, np.clip(fold, .7, 1.25), fold)
rng = np.random.default_rng(7)
g = rng.random((SIZE, SIZE)).astype(np.float32)
for _ in range(2):
    g = (g + np.roll(g, 1, 0) + np.roll(g, 1, 1) + np.roll(g, (1, 1), (0, 1))) / 4
wear = np.sqrt(np.clip(puff / .023, 0, 1)) * quilt
tone = .40 * fold + .10 * wear - .20 * seams + (g - .5) * .16
tone = np.where(belt, .26 + (g - .5) * .2, tone)
tone = np.where(boot, .30 * fold + (g - .5) * .1, tone)
gloss = np.where(quilt, .62, .5) + .18 * wear - .3 * seams + (g - .5) * .3
gloss = np.where(hand, .34, gloss)
gloss = np.where(belt, .22, gloss)
gloss = np.where(boot, .66, gloss)


def bleed(a, m, steps=10):
    a, m = a.copy(), m.copy()
    for _ in range(steps):
        acc, cnt = np.zeros_like(a), np.zeros(m.shape, np.float32)
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = np.roll(m, d, (0, 1))
            acc += np.roll(a, d, (0, 1)) * q[..., None]
            cnt += q
        new = ~m & (cnt > 0)
        a[new] = acc[new] / cnt[new][:, None]
        m |= new
    return a


def save(a, name):
    RAW.mkdir(parents=True, exist_ok=True)
    im = bpy.data.images.new(name, SIZE, SIZE, alpha=False)
    im.colorspace_settings.name = 'Non-Color'
    px = np.ones((SIZE, SIZE, 4), np.float32)
    px[..., :3] = np.clip(a, 0, 1)
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw = str(RAW / name)
    im.file_format = 'PNG'
    im.save()


seen = K >= 0
save(bleed(np.stack([tone, accent, gloss], 2), seen), 'suit.png')
save(bleed(n * .5 + .5, seen), 'folds.png')

# ---- Pose ----------------------------------------------------------------------
bones = rig.pose.bones
RW = rig.matrix_world


def update():
    bpy.context.view_layer.update()


def head(name):
    return RW @ bones['Bip01 ' + name].head


def spin(name, rot):
    """Gira un hueso sobre su cabeza; `rot` es una matriz 3x3 en el mundo."""
    b = bones['Bip01 ' + name]
    m = RW @ b.matrix
    pivot = m.translation.copy()
    b.matrix = RW.inverted() @ (Matrix.Translation(pivot) @ rot.to_4x4() @ Matrix.Translation(-pivot) @ m)
    update()


def turn(name, axis, deg):
    spin(name, Matrix.Rotation(math.radians(deg), 3, axis))


def aim(name, child, target):
    p = head(name)
    a, b = (head(child) - p).normalized(), (Vector(target) - p).normalized()
    spin(name, a.rotation_difference(b).to_matrix())


def reach(side, target, pole):
    up, low, end = side + ' UpperArm', side + ' Forearm', side + ' Hand'
    s, e, w = head(up), head(low), head(end)
    a, b = (e - s).length, (w - e).length
    d = Vector(target) - s
    dist = min(d.length, (a + b) * .996)
    d.normalize()
    x = (a * a - b * b + dist * dist) / (2 * dist)
    side_dir = Vector(pole) - d * Vector(pole).dot(d)
    elbow = s + d * x + side_dir.normalized() * math.sqrt(max(0, a * a - x * x))
    aim(up, side + ' Forearm', elbow)
    aim(low, end, s + d * dist)


def orient(side, fingers, palm):
    """Orienta la mano: dirección de los dedos y hacia dónde mira la palma."""
    h, f = head(side + ' Hand'), head(side + ' Finger2')
    i, l = head(side + ' Finger1'), head(side + ' Finger4')
    d = (f - h).normalized()
    across = (i - l).normalized()
    p = d.cross(across) if side == 'R' else across.cross(d)  # normal de la palma
    now = Matrix((d, p.normalized(), d.cross(p).normalized())).transposed()
    F = Vector(fingers).normalized()
    Q = Vector(palm)
    Q = (Q - F * Q.dot(F)).normalized()
    then = Matrix((F, Q, F.cross(Q))).transposed()
    spin(side + ' Hand', then @ now.transposed())


def curl(side, deg):
    for k in range(1, 5):
        for s in ('', '1', '2'):
            n = f'{side} Finger{k}{s}'
            h, f = head(side + ' Hand'), head(side + ' Finger2')
            axis = (head(side + ' Finger1') - head(side + ' Finger4')).normalized()
            turn(n, axis, deg[0 if s == '' else 1] * (1 if side == 'L' else -1))


rest_pose = {b.name: b.matrix_basis.copy() for b in bones}
# El marco de Blender es (x, -z, y) del juego. El personaje mira a -Y; girado
# media vuelta mira a +Y, que es el morro del auto (-z).
BASE = rig.matrix_world.copy()


def pose(shell):
    for b in bones:
        b.matrix_basis = rest_pose[b.name]
    rig.matrix_world = Matrix.Translation((STAND.x, -STAND.y, 0)) @ Matrix.Rotation(math.radians(180 + TURN), 4, 'Z') @ BASE
    global RW
    RW = rig.matrix_world
    update()
    fwd = Vector((-math.sin(math.radians(TURN)), math.cos(math.radians(TURN)), 0))
    left = Vector((-fwd.y, fwd.x, 0))
    # Peso sobre la pierna derecha, tronco apenas inclinado hacia el auto.
    turn('L Thigh', left, -7)
    turn('L Thigh', fwd, 5)
    turn('L Calf', left, 13)
    turn('L Foot', left, -6)
    turn('R Thigh', fwd, -2)
    turn('Spine', fwd, -3)
    turn('Spine1', left, 4)
    turn('Spine1', Vector((0, 0, 1)), 5)
    turn('Spine2', Vector((0, 0, 1)), 4)
    turn('Neck', Vector((0, 0, 1)), 12)
    turn('Head', Vector((0, 0, 1)), 16)
    turn('Head', left, 9)
    turn('L Clavicle', fwd, 4)
    # Mano izquierda abierta sobre el techo: la muñeca queda algo más alta.
    x, y = ROOF[shell]
    reach('L', (x + .115, .155, y + .040), (.15, -.5, .1))
    orient('L', (-.97, .22, -.10), (.05, 0, -1))
    curl('L', (3, 7))
    # Brazo derecho doblado, puño a la altura de la cadera.
    hip = head('R Thigh')
    reach('R', hip + Vector((.150, .070, .110)), (.6, -1, .1))
    arm = (head('R Hand') - head('R Forearm')).normalized()
    orient('R', arm + Vector((-.12, 0, -.12)), Vector((-1, -.1, .1)))
    curl('R', (34, 42))
    update()


# ---- Casco (campo de distancia, mismo diseño que el icono del menú) -------------
def solid(field, lo, hi, step):
    import openvdb as vdb
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + step * np.arange(n[i]) for i in range(3)]
    f = field(*np.meshgrid(*ax, indexing='ij')).astype(np.float32)
    grid = vdb.FloatGrid(4 * step)
    grid.copyFromArray(np.clip(f, -4 * step, 4 * step))
    pts, tris, quads = grid.convertToPolygons(isovalue=0, adaptivity=0)
    m = bpy.data.meshes.new('campo')
    m.from_pydata((pts * step + lo).tolist(), [], [t[::-1].tolist() for t in tris] + [q[::-1].tolist() for q in quads])
    m.update()
    return m


ell = lambda x, y, z, c, r: (np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2) - 1) * min(r)


def join(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def shape(x, y, z):
    skull = ell(x, y, z, (0, .10, .22), (.86, 1.08, .90))
    chin = ell(x, y, z, (0, -.36, -.34), (.66, .84, .52))
    jaw = ell(x, y, z, (0, .16, -.34), (.76, .86, .62))
    s = join(join(skull, jaw, .32), chin, .30)
    s = join(s, ell(x, y, z, (0, .86, .50), (.42, .42, .12)), .16)  # alerón trasero
    return np.maximum(s, -(z + .74))


def window(x, y, z):
    a = np.abs(np.arctan2(x, -(y - .15)))
    return np.maximum(np.maximum(z - (.47 - .10 * a ** 2), (-.10 + .10 * a ** 2) - z), (a - 1.28) * .8)


ridge = lambda x, y, z: .014 * np.exp(-((np.abs(x) - .30 - .10 * y) / .035) ** 2) * (z > .45)
STEP = float(opt.get('step', .036))
parts = [
    (1, lambda x, y, z: np.maximum(shape(x, y, z) - ridge(x, y, z), -np.maximum(window(x, y, z), -(shape(x, y, z) + .09))), ((-1.1, -1.4, -.95), (1.1, 1.5, 1.3))),
    (2, lambda x, y, z: np.maximum(np.maximum(shape(x, y, z) + .020, -(shape(x, y, z) + .10)), window(x, y, z) + .008), ((-1.1, -1.4, -.4), (1.1, .6, .75))),
    (3, lambda x, y, z: np.maximum(np.abs(shape(x, y, z) + .002) - .030, np.abs(window(x, y, z) - .012) - .030), ((-1.1, -1.4, -.4), (1.1, .6, .75))),
]
hv, hn, hk, hf = [], [], [], []
count = 0
for tag, f, (lo, hi) in parts:
    m = solid(f, lo, hi, STEP)
    o = bpy.data.objects.new('parte', m)
    scene.collection.objects.link(o)
    s = o.modifiers.new('s', 'SMOOTH')
    s.iterations = 3
    d = o.modifiers.new('d', 'DECIMATE')
    d.ratio = .42 if tag == 1 else .5
    t = o.modifiers.new('t', 'TRIANGULATE')
    update()
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    v = np.array([p.co for p in e.vertices])
    # Normales del campo: más limpias que las de la malla reducida.
    g = np.stack([(shape(*(v + d_).T) - shape(*(v - d_).T)) for d_ in np.eye(3) * .02], 1)
    g /= np.linalg.norm(g, axis=1, keepdims=True)
    vn = np.array([p.normal for p in e.vertices])
    near = np.abs(shape(*v.T)) < .03
    use = near & ((g * vn).sum(1) > .75)
    vn = np.where(use[:, None], g, vn)
    hv.append(v); hn.append(vn); hk.append(np.full(len(v), tag))
    hf.append(np.array([list(p.vertices) for p in e.polygons]) + count)
    count += len(v)
    bpy.data.objects.remove(o)
hv, hn, hk, hf = np.concatenate(hv), np.concatenate(hn), np.concatenate(hk), np.concatenate(hf)
SCALE = .152
HELMET = Matrix.Translation((0, -.016, 1.668)) @ Matrix.Scale(SCALE, 4)
HEAD_REST = (BASE @ rig.data.bones['Bip01 Head'].matrix_local).copy()

# ---- Malla final ---------------------------------------------------------------
keep = [t for t in me.loop_triangles if t.material_index == cloth or
        (t.material_index == face and max(rest[i][2] for i in t.vertices) < 1.63)]
key, order, index = {}, [], []
for t in keep:
    for v, l in zip(t.vertices, t.loops):
        k = (v, round(float(uv[l][0]), 4), round(float(uv[l][1]), 4), t.material_index)
        if k not in key:
            key[k] = len(order)
            order.append(k)
        index.append(key[k])
vi = np.array([k[0] for k in order])
part = np.concatenate([np.array([0 if k[3] == cloth else 4 for k in order]), hk]).astype(np.uint8)
tex = np.concatenate([np.array([[k[1], k[2]] for k in order]), hv[:, 1:3] * .3 + .5]).astype(np.float32)
side = np.concatenate([np.zeros(len(order)), hv[:, 0]]).astype(np.float32)
index = np.concatenate([np.array(index), hf.ravel() + len(order)]).astype(np.uint32)

poses = []
for shell in range(len(ROOF)):
    pose(shell)
    e = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    M = np.array(body.matrix_world)
    v = np.array([p.co for p in e.vertices]) @ M[:3, :3].T + M[:3, 3]
    vn = np.array([p.normal for p in e.vertices]) @ np.linalg.inv(M[:3, :3])
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    H = np.array(RW @ bones['Bip01 Head'].matrix @ HEAD_REST.inverted() @ HELMET)
    p = np.concatenate([v[vi], hv @ H[:3, :3].T + H[:3, 3]])
    q = np.concatenate([vn[vi], hn @ H[:3, :3].T / SCALE])
    flip = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    poses.append((flip(p), flip(q)))
    print('POSE', shell, 'mano', [round(x, 3) for x in head('L Finger2')], 'pie', round(p[:, 2].min(), 3), 'alto', round(p[:, 2].max(), 3))

OUT.mkdir(parents=True, exist_ok=True)
floor = min(p[:, 1].min() for p, _ in poses)
blobs = [index.tobytes(), (np.clip(tex, 0, 1) * 65535).astype(np.uint16).tobytes(), side.tobytes(), part.tobytes()]
blobs[-1] += b'\0' * (-len(blobs[-1]) % 4)
for p, q in poses:
    p = p - [0, floor, 0]
    q = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)
    b = np.round(p * 10000).astype(np.int16).tobytes()
    blobs.append(b + b'\0' * (-len(b) % 4))
    b = np.round(q * 127).astype(np.int8).tobytes()
    blobs.append(b + b'\0' * (-len(b) % 4))
head_json = json.dumps({'vertices': len(part), 'indices': len(index), 'poses': len(poses)}).encode()
head_json += b' ' * (-len(head_json) % 4)
with open(OUT / 'driver.bin', 'wb') as f:
    f.write(b'TCD1' + np.uint32(len(head_json)).tobytes() + head_json + b''.join(blobs))
print('PILOTO', len(part), 'vértices', len(index) // 3, 'triángulos', sum(map(len, blobs)) // 1024, 'KB')

# ---- Prueba visual opcional ------------------------------------------------------
if 'test' in opt:
    p, q = poses[0]
    m = bpy.data.meshes.new('t')
    m.from_pydata([(a, -c, b) for a, b, c in p], [], index.reshape(-1, 3).tolist())
    layer = m.uv_layers.new()
    layer.data.foreach_set('uv', tex[index].ravel())
    for poly in m.polygons:
        poly.use_smooth = True
    body.hide_render = True
    o = bpy.data.objects.new('t', m)
    scene.collection.objects.link(o)
    mats = []
    for k, (c, r) in enumerate([(None, .5), ((.012, .012, .014), .22), ((.05, .004, .004), .05), ((.01, .01, .01), .5), ((.01, .01, .01), .8)]):
        a = bpy.data.materials.new(str(k))
        a.use_nodes = True
        b = a.node_tree.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = r
        if c:
            b.inputs['Base Color'].default_value = (*c, 1)
        else:
            nt = a.node_tree
            i = nt.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images['suit.png']
            s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(i.outputs[0], s.inputs[0])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
            nt.links.new(s.outputs[1], mx.inputs[0]); mx.inputs[7].default_value = (.5, .01, .015, 1)
            cc = nt.nodes.new('ShaderNodeCombineColor')
            mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = .09
            nt.links.new(s.outputs[0], mm.inputs[0])
            for z in range(3): nt.links.new(mm.outputs[0], cc.inputs[z])
            nt.links.new(cc.outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
            j = nt.nodes.new('ShaderNodeTexImage'); j.image = bpy.data.images['folds.png']
            nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(j.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
        m.materials.append(a)
    fk = part[index.reshape(-1, 3)[:, 0]]
    m.polygons.foreach_set('material_index', fk.astype(np.int32))
    box = bpy.data.meshes.new('techo'); x, y = ROOF[0]
    box.from_pydata([(-1, -.9, y), (x + .1, -.9, y), (x + .1, .8, y), (-1, .8, y)], [], [(0, 1, 2, 3)])
    scene.collection.objects.link(bpy.data.objects.new('techo', box))
    g = bpy.data.meshes.new('s'); g.from_pydata([(-6, -6, floor), (6, -6, floor), (6, 6, floor), (-6, 6, floor)], [], [(0, 1, 2, 3)])
    scene.collection.objects.link(bpy.data.objects.new('s', g))
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .55, 1)
    L = bpy.data.lights.new('l', 'SUN'); L.energy = 5; L.angle = .02
    lo = bpy.data.objects.new('l', L); lo.rotation_euler = (math.radians(35), math.radians(-25), 0); scene.collection.objects.link(lo)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); scene.camera = cam
    cam.data.lens = 60
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.cycles.use_denoising = True
    scene.render.resolution_x = 620; scene.render.resolution_y = 800
    scene.view_settings.view_transform = 'Standard'
    for name, at in (('a', (-2.2, -3.0, 3.6)), ('b', (4.2, -2.2, 1.6)), ('c', (.2, 4.2, 1.9))):
        cam.location = at
        cam.rotation_euler = (Vector((1.05, 0, .95)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(RAW / f'test-{name}.png')
        bpy.ops.render.render(write_still=True)
