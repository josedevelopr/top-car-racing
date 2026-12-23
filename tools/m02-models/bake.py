"""Hornea los escaneos CC0 del cañón a `public/assets/m02/models/`.

Uso (desde la raíz del repo, con los glTF de Poly Haven en <origen>/<id>/):
  blender -b --factory-startup --python-exit-code 1 \
    --python tools/m02-models/bake.py -- <origen> <salida>

Reduce cada malla, hornea en su normal el relieve que se pierde, tiñe las fotos
con la arenisca del cañón y lo junta todo en `pack.bin` (formato TCRM1, el que
lee `src/circuit/models.js`), `atlas.webp` (color) y `normal.webp`, cuyo canal
alfa es el recorte de las hojas (el color queda opaco para no perderse al
comprimir).
"""
import json
import os
import random
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector

SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
W, H = 2048, 1024
# Casillas del atlas (x, y, lado), con el origen abajo a la izquierda como los UV.
TILE = {'cliff': (0, 0, 1024), 'boulder_a': (1024, 512, 512), 'boulder_b': (1536, 512, 512),
        'rocks': (1024, 0, 512), 'bush': (1536, 0, 512)}
ROCK_TONE = np.array([.57, .31, .20])
BUSH_TONE = np.array([.50, .46, .28])
LUMA = np.array([.299, .587, .114])
BARK_U = .645  # a partir de aquí la textura del matorral es corteza, sin recorte


def pixels(path, size):
    image = bpy.data.images.load(path)
    image.colorspace_settings.name = 'Non-Color'
    if image.size[0] != size:
        image.scale(size, size)
    data = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    return data.reshape(size, size, 4)[..., :3].copy()


def photo(model, kind, size):
    return pixels(f'{SRC}/{model}/textures/{model}_{kind}_1k.jpg', size)


def grade(rgb, target, amount, solid=None):
    """Lleva el color de la foto al del cañón conservando su claroscuro."""
    lum = rgb @ LUMA
    mean = lum[lum > .02 if solid is None else solid].mean()
    toned = target * np.power(lum / mean, .9)[..., None]
    return np.clip(rgb * (1 - amount) + toned * amount, 0, 1)


def shaded_color(model, size, target, amount, occlusion):
    color = grade(photo(model, 'diff', size), target, amount)
    ao = photo(model, 'arm', size)[..., 0]
    return color * (1 - occlusion * (1 - ao))[..., None]


def bleed(rgb, mask, steps=24):
    """Extiende el color a los texels recortados: sin cerco negro en los mipmaps."""
    rgb, mask = rgb.copy(), mask.copy()
    for _ in range(steps):
        total = np.zeros_like(rgb)
        count = np.zeros(mask.shape)
        for axis, shift in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(mask, shift, axis)
            total += np.roll(rgb, shift, axis) * near[..., None]
            count += near
        grow = ~mask & (count > 0)
        rgb[grow] = total[grow] / count[grow][:, None]
        mask |= grow
    rgb[~mask] = rgb[mask].mean(0)
    return rgb


def load(model):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{model}/{model}_1k.gltf')
    return sorted((o for o in bpy.context.scene.objects if o.type == 'MESH'), key=lambda o: o.name)


def tris(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def decimate(obj, target):
    if tris(obj) <= target:
        return
    activate(obj)
    modifier = obj.modifiers.new('reducir', 'DECIMATE')
    modifier.ratio = target / tris(obj)
    modifier.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def smooth(obj):
    me = obj.data
    if 'custom_normal' in me.attributes:
        me.attributes.remove(me.attributes['custom_normal'])
    for polygon in me.polygons:
        polygon.use_smooth = True
    me.update()


def lowpoly(obj, target):
    low = obj.copy()
    low.data = obj.data.copy()
    bpy.context.scene.collection.objects.link(low)
    decimate(low, target)
    smooth(low)
    return low


def bake_normal(high, low, image, clear):
    """Relieve del escaneo (geometría y mapa propio) sobre la malla reducida."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    material = bpy.data.materials.new('hornear')
    material.use_nodes = True
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    material.node_tree.nodes.active = node
    low.data.materials.clear()
    low.data.materials.append(material)
    for polygon in low.data.polygons:
        polygon.material_index = 0
    activate(low)
    high.select_set(True)
    size = max(low.dimensions)
    bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=size * .02,
                        max_ray_distance=size * .06, normal_space='TANGENT', margin=8,
                        use_clear=clear)


def bake_image(size):
    image = bpy.data.images.new('normal', size, size, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    return image


def read(image):
    size = image.size[0]
    data = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    # En las grietas el rayo puede dar en la otra pared: se limita la inclinación.
    normal = data.reshape(size, size, 4)[..., :3] * 2 - 1
    normal[..., 2] = np.maximum(normal[..., 2], .5)
    normal /= np.linalg.norm(normal, axis=2)[..., None]
    return normal * .5 + .5


def corners(obj):
    """Posición, normal y UV por esquina, en los ejes de three (Y arriba)."""
    me = obj.data
    me.calc_loop_triangles()
    world = obj.matrix_world
    turn = world.to_3x3().inverted().transposed()
    uvs = me.uv_layers.active.data
    normals = [(turn @ Vector(n.vector)).normalized() for n in me.vertex_normals]
    points = [world @ v.co for v in me.vertices]
    pos, nor, uv, mat = [], [], [], []
    for tri in me.loop_triangles:
        material = me.materials[tri.material_index]
        name = material.name if material else ''
        for loop, vertex in zip(tri.loops, tri.vertices):
            p, n = points[vertex], normals[vertex]
            pos.append((p.x, p.z, -p.y))
            nor.append((n.x, n.z, -n.y))
            uv.append(tuple(uvs[loop].uv))
            mat.append(name)
    return (np.array(pos, np.float32), np.array(nor, np.float32),
            np.array(uv, np.float32), np.array(mat))


def stand(pos, front=False):
    """Centra en planta y apoya en y=0; `front` deja la cara delantera en z=0."""
    lo, hi = pos.min(0), pos.max(0)
    pos[:, 0] -= (lo[0] + hi[0]) / 2
    pos[:, 1] -= lo[1]
    pos[:, 2] -= hi[2] if front else (lo[2] + hi[2]) / 2
    return pos


def in_tile(uv, tile):
    x, y, side = TILE[tile]
    out = np.empty_like(uv)
    out[:, 0] = (x + np.clip(uv[:, 0], 0, 1) * side) / W
    out[:, 1] = (y + np.clip(uv[:, 1], 0, 1) * side) / H
    return out


def place(atlas, tile, data):
    x, y, side = TILE[tile]
    atlas[y:y + side, x:x + side] = data


models = {}
color_atlas = np.full((H, W, 4), .5, np.float32)
color_atlas[..., 3] = 1
normal_atlas = np.zeros((H, W, 4), np.float32)
normal_atlas[:] = (.5, .5, 1, 1)

# ----- Pared y peñascos: malla reducida con su relieve horneado -----
for name, model, target, tone in (('cliff', 'namaqualand_cliff_02', 8000, ROCK_TONE),
                                  ('boulder_a', 'namaqualand_boulder_03', 1100, ROCK_TONE * 1.04),
                                  ('boulder_b', 'namaqualand_boulder_04', 1100, ROCK_TONE * .96)):
    high = load(model)[0]
    low = lowpoly(high, target)
    side = TILE[name][2]
    image = bake_image(side)
    bake_normal(high, low, image, True)
    pos, nor, uv, _ = corners(low)
    models[name] = (stand(pos, front=name == 'cliff'), nor, in_tile(uv, name))
    place(color_atlas[..., :3], name, shaded_color(model, side, tone, .82, .6))
    place(normal_atlas[..., :3], name, read(image))

# La pared tiene una copia ligera para los bancos que se ven de lejos; usa la
# misma foto y el mismo relieve.
low = lowpoly(load('namaqualand_cliff_02')[0], 2400)
pos, nor, uv, _ = corners(low)
models['cliff_lod'] = (stand(pos, front=True), nor, in_tile(uv, 'cliff'))

# ----- Piedra suelta: dos cantos que comparten textura (más variantes suben las
# llamadas de dibujo y a ras de suelo no se distinguen) -----
highs = load('namaqualand_rocks_01')
image = bake_image(TILE['rocks'][2])
for index, high in enumerate(highs[:2]):
    low = lowpoly(high, 140)
    bake_normal(high, low, image, index == 0)
    pos, nor, uv, _ = corners(low)
    models['rock_' + 'abcd'[index]] = (stand(pos), nor, in_tile(uv, 'rocks'))
place(color_atlas[..., :3], 'rocks',
      shaded_color('namaqualand_rocks_01', TILE['rocks'][2], ROCK_TONE, .8, .6))
place(normal_atlas[..., :3], 'rocks', read(image))

# ----- Matorral rooibos: tarjetas recortadas, con normales de mata -----
bushes = {o.name.rsplit('_', 1)[-1]: o for o in load('wild_rooibos_bush')}
rng = random.Random(7)
for letter, keep, bark in (('d', .8, 420), ('e', 1, 484)):
    obj = bushes[letter]
    activate(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='MATERIAL')
    bpy.ops.object.mode_set(mode='OBJECT')
    parts = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    chunks = []
    for part in parts:
        used = part.data.materials[part.data.polygons[0].material_index].name
        if used == 'wild_rooibos_bush':  # corteza: se puede reducir sin romper tarjetas
            decimate(part, bark)
        chunks.append(corners(part))
    pos, nor, uv, mat = (np.concatenate([c[i] for c in chunks]) for i in range(4))
    # Se quitan manojos de hojas enteros para aligerar las matas grandes.
    if keep < 1:
        parent = {}

        def find(a):
            while parent.setdefault(a, a) != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a

        keys = [tuple(np.round(p, 4)) for p in pos]
        for t in range(0, len(pos), 3):
            if mat[t] == 'wild_rooibos_bush_leaves':
                a = find(keys[t])
                for k in (1, 2):
                    parent[find(keys[t + k])] = a
        drop = {}
        mask = np.ones(len(pos), bool)
        for t in range(0, len(pos), 3):
            if mat[t] == 'wild_rooibos_bush_leaves':
                root = find(keys[t])
                if root not in drop:
                    drop[root] = rng.random() > keep
                if drop[root]:
                    mask[t:t + 3] = False
        pos, nor, uv, mat = pos[mask], nor[mask], uv[mask], mat[mask]
    pos = stand(pos)
    # Normal desde el corazón de la mata: se sombrea como un volumen, no como
    # tarjetas sueltas.
    heart = np.array([0, pos[:, 1].max() * .42, 0], np.float32)
    round_ = pos - heart
    round_ /= np.maximum(np.linalg.norm(round_, axis=1), 1e-4)[:, None]
    round_[:, 1] += .35
    round_ /= np.linalg.norm(round_, axis=1)[:, None]
    foliage = mat != 'wild_rooibos_bush'
    nor[foliage] = round_[foliage]
    models['bush_' + letter] = (pos, nor, in_tile(uv, 'bush'))

side = TILE['bush'][2]
raw = photo('wild_rooibos_bush', 'diff', side)
alpha = np.clip((raw.max(axis=2) - .012) / .05, 0, 1)
alpha[:, int(BARK_U * side):] = 1
# El color sale solo del interior de hojas y ramas: el borde de la foto está
# mezclado con el negro del fondo.
solid = (raw.max(axis=2) > .11) | (alpha == 1) & (np.arange(side) >= BARK_U * side)[None, :]
color = bleed(grade(raw, BUSH_TONE, .55, solid), solid, 48)
place(color_atlas[..., :3], 'bush', color)
place(normal_atlas[..., 3], 'bush', np.clip(alpha * 1.25, 0, 1))


def save(path, rgba, quality):
    image = bpy.data.images.new('salida', rgba.shape[1], rgba.shape[0], alpha=True)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(np.ascontiguousarray(rgba, np.float32).ravel())
    image.file_format = 'WEBP'
    image.save(filepath=path, quality=quality)
    bpy.data.images.remove(image)


os.makedirs(OUT, exist_ok=True)
save(f'{OUT}/atlas.webp', color_atlas, 90)
save(f'{OUT}/normal.webp', normal_atlas, 92)

# ----- pack.bin: pos u16x3, nor i8x3, uv u16x2, tono, tinte y brillo -----
header = {'version': 1, 'atlas': [W, H], 'models': {}}
blobs, offset = [], 0
for name, (pos, nor, uv) in models.items():
    key = np.concatenate([np.round(pos * 2000), np.round(nor * 120), np.round(uv * 8000)], axis=1)
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)
    remap = np.empty(len(first), dtype=np.int64)
    remap[order] = np.arange(len(first))
    verts = first[order]
    index = remap[inverse.ravel()]
    assert len(verts) < 65536, (name, len(verts))
    lo, hi = pos[verts].min(0), pos[verts].max(0)
    span = np.maximum(hi - lo, 1e-6)
    blob = np.zeros((len(verts), 24), dtype=np.uint8)
    blob[:, 0:6] = np.round((pos[verts] - lo) / span * 65535).astype('<u2').view(np.uint8).reshape(-1, 6)
    blob[:, 6:9] = np.round(np.clip(nor[verts], -1, 1) * 127).astype(np.int8).view(np.uint8)
    blob[:, 10:14] = np.round(np.clip(uv[verts], 0, 1) * 65535).astype('<u2').view(np.uint8).reshape(-1, 4)
    blob[:, 14:18] = 255  # tono blanco y teñido por la instancia
    blob[:, 18] = 20
    indices = index.astype('<u2').tobytes()
    header['models'][name] = {'bbox': [lo.tolist(), hi.tolist()], 'offset': offset,
                              'verts': int(len(verts)), 'indexOffset': offset + blob.nbytes,
                              'indexCount': int(len(index)), 'tris': int(len(index) // 3)}
    blobs += [blob.tobytes(), indices]
    offset += blob.nbytes + len(indices)
    print('MODELO', name, 'tris', len(index) // 3, 'verts', len(verts),
          'caja', np.round(lo, 2).tolist(), np.round(hi, 2).tolist())
encoded = json.dumps(header).encode()
if len(encoded) % 2 == 0:  # los índices u16 deben caer en posición par
    encoded += b' '
with open(f'{OUT}/pack.bin', 'wb') as out:
    out.write(b'TCRM1' + struct.pack('<I', len(encoded)) + encoded + b''.join(blobs))
print('TAMAÑOS', {f: os.path.getsize(f'{OUT}/{f}') for f in ('pack.bin', 'atlas.webp', 'normal.webp')})
