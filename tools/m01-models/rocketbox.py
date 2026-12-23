"""Hornea personas cercanas Microsoft Rocketbox para el pack M01.

Uso (solo archivos de avatar/textura/animación; no se ejecuta ningún script
del repositorio de Microsoft):

  git clone --depth=1 --filter=blob:none --no-checkout \
    https://github.com/microsoft/Microsoft-Rocketbox.git /tmp/rocketbox-official
  # sparse-checkout de los FBX/TGA listados en VARIANTS + animaciones
  ROCKETBOX_ROOT=/tmp/rocketbox-official \
    blender -b --python tools/m01-models/rocketbox.py
  python3 tools/m01-models/append_rocketbox.py

Fuente oficial fijada: commit 0943055db6ec570bcef9f2c8b41c9e5467c808f9,
licencia MIT (ver public/assets/CREDITS.md). Los originales no se versionan;
este script + append_rocketbox.py regeneran las variantes y las añaden al
pack/atlas existente sin necesitar los originales de los demás modelos.
"""
import bpy
import json
import os
from mathutils import Matrix, Vector

ROOT = os.environ.get('ROCKETBOX_ROOT', '/tmp/rocketbox-official')
OUT = os.environ.get('ROCKETBOX_BAKED', '/tmp/m01-rocketbox-baked')
ANIM = 'Assets/Animations/all_animations_max_motextr_static'

# nombre en pack, carpeta del avatar, FBX, animación, tris objetivo,
# altura objetivo (m, pose incluida), fracción del clip para la pose.
VARIANTS = [
    ('rb-mechanic-a', 'Assets/Avatars/Professions/Construction_Male_01',
     'Construction_Male_01.fbx', 'm_crouch_idle.max.fbx', 1800, 1.30, .55),
    ('rb-mechanic-b', 'Assets/Avatars/Professions/Construction_Female_01',
     'Construction_Female_01.fbx', 'f_work_mid.max.fbx', 1800, 1.50, .50),
    ('rb-mechanic-c', 'Assets/Avatars/Professions/Construction_Male_02',
     'Construction_Male_02.fbx', 'm_work_mid.max.fbx', 1800, 1.52, .50),
    ('rb-marshal-a', 'Assets/Avatars/Professions/Construction_Male_03',
     'Construction_Male_03.fbx', 'm_idle_look_around_01.max.fbx', 1800, 1.76, .50),
    ('rb-marshal-b', 'Assets/Avatars/Professions/Construction_Female_01',
     'Construction_Female_01.fbx', 'f_gestic_presentation_right_01.max.fbx', 1800, 1.70, .50),
    ('rb-fan-sit-a', 'Assets/Avatars/Adults/Female_Adult_01',
     'Female_Adult_01.fbx', 'f_sit_chair_idle_neutral_01.max.fbx', 1600, 1.42, .50),
    ('rb-fan-sit-b', 'Assets/Avatars/Adults/Male_Adult_03',
     'Male_Adult_03.fbx', 'm_sit_chair_idle_neutral_01.max.fbx', 1600, 1.46, .50),
    ('rb-fan-sit-c', 'Assets/Avatars/Adults/Female_Adult_03',
     'Female_Adult_03.fbx', 'f_sit_chair_idle_neutral_01.max.fbx', 1600, 1.42, .50),
    ('rb-fan-stand-a', 'Assets/Avatars/Adults/Female_Adult_05',
     'Female_Adult_05.fbx', 'f_cheer_01.max.fbx', 1700, 1.92, .55),
    ('rb-fan-stand-b', 'Assets/Avatars/Adults/Male_Adult_04',
     'Male_Adult_04.fbx', 'm_wave_01.max.fbx', 1700, 1.86, .50),
    ('rb-fan-stand-c', 'Assets/Avatars/Adults/Male_Adult_05',
     'Male_Adult_05.fbx', 'm_idle_look_around_01.max.fbx', 1700, 1.74, .50),
]

meta = {}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH']


def tris():
    n = 0
    for o in meshes():
        o.data.calc_loop_triangles()
        n += len(o.data.loop_triangles)
    return n


def keep_one_lod():
    """Rocketbox trae LODs solapados; se queda el intermedio si existe."""
    groups = {}
    for o in meshes():
        low = o.name.lower()
        for tag in ('ultralowpoly', 'lowpoly', 'midpoly', 'hipoly'):
            if tag in low:
                groups.setdefault(tag, []).append(o)
                break
    if len(groups) < 2:
        return
    keep = next((t for t in ('midpoly', 'lowpoly', 'hipoly', 'ultralowpoly')
                 if t in groups), None)
    for tag, objs in groups.items():
        if tag == keep:
            continue
        for o in objs:
            bpy.data.objects.remove(o, do_unlink=True)
    print('LOD elegido:', keep, 'de', sorted(groups))


def decimate(target):
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = meshes()[0]
    if len(meshes()) > 1:
        bpy.ops.object.join()
    o = meshes()[0]
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.separate(type='MATERIAL')
    bpy.ops.object.mode_set(mode='OBJECT')
    parts = []
    for p in meshes():
        p.data.calc_loop_triangles()
        parts.append((p, len(p.data.loop_triangles)))
    total = sum(n for _, n in parts)
    if total <= target:
        return total
    light = sum(n for _, n in parts if n <= 90)
    heavy = [(p, n) for p, n in parts if n > 90]
    budget = max(0, target - light)
    wsum = sum(n ** 0.5 for _, n in heavy)
    for p, n in heavy:
        share = max(35, int(budget * (n ** 0.5) / wsum))
        if share >= n:
            continue
        bpy.context.view_layer.objects.active = p
        p.select_set(True)
        mod = p.modifiers.new('dec', 'DECIMATE')
        mod.ratio = share / n
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        p.select_set(False)
    return tris()


def finish(name, target, source):
    for o in meshes():
        o.vertex_groups.clear()
        if o.data.shape_keys:
            o.shape_key_clear()
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in meshes():
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as e:
                print('mod fail', o.name, m.name, e)
    before = tris()
    after = decimate(target)
    if after > target * 1.2:
        after = decimate(target)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = meshes()[0]
    if len(meshes()) > 1:
        bpy.ops.object.join()
    o = meshes()[0]
    me = o.data
    me.calc_loop_triangles()
    import numpy as np
    nv = len(me.vertices)
    co = np.empty(nv * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    pos_g = np.stack([co[:, 0], co[:, 2], -co[:, 1]], axis=1)
    nt = len(me.loop_triangles)
    lv = np.empty(nt * 3, dtype=np.int32)
    me.loop_triangles.foreach_get('vertices', lv)
    lv = lv.reshape(-1, 3)
    lp = np.empty(nt * 3, dtype=np.int32)
    me.loop_triangles.foreach_get('loops', lp)
    lp = lp.reshape(-1, 3)
    pidx = np.empty(nt, dtype=np.int32)
    me.loop_triangles.foreach_get('polygon_index', pidx)
    pmat = np.empty(len(me.polygons), dtype=np.int32)
    me.polygons.foreach_get('material_index', pmat)
    mat = pmat[pidx]
    try:
        cn = np.empty(len(me.loops) * 3, dtype=np.float32)
        me.corner_normals.foreach_get('vector', cn)
        cn = cn.reshape(-1, 3)
    except Exception:
        cn = np.zeros((len(me.loops), 3), dtype=np.float32)
        vn = np.empty(nv * 3, dtype=np.float32)
        me.vertices.foreach_get('normal', vn)
        vn = vn.reshape(-1, 3)
        loopv = np.empty(len(me.loops), dtype=np.int32)
        me.loops.foreach_get('vertex_index', loopv)
        cn = vn[loopv]
    nor_g = np.stack([cn[:, 0], cn[:, 2], -cn[:, 1]], axis=1)
    uv = np.zeros((len(me.loops), 2), dtype=np.float32)
    if me.uv_layers:
        me.uv_layers.active.data.foreach_get('uv', uv.ravel())
    corners_pos = pos_g[lv].reshape(-1, 3)
    corners_nor = nor_g[lp].reshape(-1, 3)
    corners_uv = uv[lp].reshape(-1, 2)
    corners_mat = np.repeat(mat, 3)
    idx = np.arange(len(corners_pos)).reshape(-1, 3)[:, ::-1].ravel()
    corners_pos = corners_pos[idx]
    corners_nor = corners_nor[idx]
    corners_uv = corners_uv[idx]
    corners_mat = corners_mat[idx]
    mats = []
    for m in me.materials:
        info = {'name': m.name if m else 'mat', 'color': [1, 1, 1, 1],
                'rough': 0.85, 'metal': 0.0, 'image': None}
        if m and m.use_nodes:
            for node in m.node_tree.nodes:
                if node.type != 'BSDF_PRINCIPLED':
                    continue
                info['color'] = list(node.inputs['Base Color'].default_value)
                info['rough'] = float(node.inputs['Roughness'].default_value)
                info['metal'] = float(node.inputs['Metallic'].default_value)
                for link in m.node_tree.links:
                    if (link.to_node == node
                            and link.to_socket.name == 'Base Color'
                            and link.from_node.type == 'TEX_IMAGE'
                            and link.from_node.image):
                        info['image'] = link.from_node.image.filepath
        mats.append(info)
    os.makedirs(OUT, exist_ok=True)
    np.savez_compressed(f'{OUT}/{name}.npz', pos=corners_pos, nor=corners_nor,
                        uv=corners_uv, mat=corners_mat)
    bb = [[float(corners_pos[:, i].min()), float(corners_pos[:, i].max())]
          for i in range(3)]
    gbb = [[bb[0][0], bb[1][0], bb[2][0]], [bb[0][1], bb[1][1], bb[2][1]]]
    meta[name] = {'tris_before': before, 'tris': int(nt), 'bbox_gltf': gbb,
                  'materials': mats, 'source': source}
    print('BAKED', name, before, '->', nt, 'bbox',
          [[round(x, 2) for x in r] for r in gbb], flush=True)


def bake(name, folder, fbx, anim, target, height, fraction):
    reset()
    avatar_path = f'{ROOT}/{folder}/Export/{fbx}'
    bpy.ops.import_scene.fbx(filepath=avatar_path)
    keep_one_lod()
    avatar_arm = [o for o in bpy.context.scene.objects
                  if o.type == 'ARMATURE'][0]
    avatar_arm.animation_data_clear()
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.fbx(filepath=f'{ROOT}/{ANIM}/{anim}')
    new = [o for o in bpy.context.scene.objects if o not in before]
    anim_arm = [o for o in new if o.type == 'ARMATURE'][0]
    action = anim_arm.animation_data.action if anim_arm.animation_data else None
    if action:
        start, end = action.frame_range
        frame = int(start + (end - start) * fraction)
    else:
        frame = int(bpy.context.scene.frame_end * fraction)
    bpy.context.scene.frame_set(frame)
    for pb in avatar_arm.pose.bones:
        if anim_arm.pose.bones.get(pb.name):
            c = pb.constraints.new('COPY_TRANSFORMS')
            c.target = anim_arm
            c.subtarget = pb.name
            c.target_space = 'WORLD'
            c.owner_space = 'WORLD'
    bpy.context.view_layer.update()
    # Texturas de color del avatar por nombre de material (m111_body ->
    # m111_body_color.tga). Solo *_color.tga: normal/specular no viajan al
    # atlas compartido, igual que en la ronda 2.
    tex_dir = f'{ROOT}/{folder}/Textures'
    for m in bpy.data.materials:
        key = m.name.split('.')[0]
        path = f'{tex_dir}/{key}_color.tga'
        if not os.path.exists(path):
            continue
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
        tx = nt.nodes.new('ShaderNodeTexImage')
        tx.image = bpy.data.images.load(path)
        nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
        if key.endswith('_opacity'):
            nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
            m.blend_method = 'CLIP'
        nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    for o in meshes():
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        for mod in list(o.modifiers):
            if mod.type == 'ARMATURE':
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except Exception as e:
                    print('armature apply fail', o.name, e)
        o.select_set(False)
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    # Escala a la altura objetivo de la pose y pies a z=0 (Blender), centro x.
    corners = [o.matrix_world @ Vector(c) for o in meshes()
               for c in o.bound_box]
    minx = min(c.x for c in corners)
    maxx = max(c.x for c in corners)
    minz = min(c.z for c in corners)
    maxz = max(c.z for c in corners)
    factor = height / max(maxz - minz, 1e-6)
    shift = Matrix.Translation((-(minx + maxx) / 2 * factor, 0, -minz * factor))
    scale = Matrix.Scale(factor, 4)
    for o in meshes():
        o.matrix_world = shift @ scale @ o.matrix_world
    bpy.context.view_layer.update()
    finish(name, target, {'avatar': f'{folder}/Export/{fbx}',
                          'animation': f'{ANIM}/{anim}', 'frame': frame})


for variant in VARIANTS:
    bake(*variant)

os.makedirs(OUT, exist_ok=True)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
print('DONE', len(meta), 'variantes en', OUT)
