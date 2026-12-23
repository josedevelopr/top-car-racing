"""Utilidades compartidas por los renders del menú (Blender 5.2, Cycles)."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
CARS = {'corsa': 'Verona Corsa 6S', 'falco': 'Verona Falco R', 'strale': 'Verona Strale 82'}


def options():
    """Pares clave=valor escritos después de `--`."""
    tail = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return dict(a.split('=', 1) for a in tail if '=' in a)


def open_cars():
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'art' / 'Verona.blend'))
    for o in list(bpy.data.objects):
        if o.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(o)
    return bpy.context.scene


def cycles(scene, width, height, samples):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'GPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.volume_bounces = 2
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'


def children(root):
    out, stack = [], [root]
    while stack:
        o = stack.pop()
        out.append(o)
        stack.extend(o.children)
    return out


def duplicate(root):
    """Copia la jerarquía compartiendo mallas."""
    copies = {}
    for o in children(root):
        c = o.copy()
        copies[o] = c
        bpy.context.scene.collection.objects.link(c)
    for o, c in copies.items():
        if o.parent in copies:
            c.parent = copies[o.parent]
            c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    return copies[root]


def find(root, part):
    return next((o for o in children(root) if part in o.name and o.type == 'EMPTY'), None)


def look(camera, target, roll=0):
    d = Vector(target) - camera.location
    camera.rotation_euler = (d.to_track_quat('-Z', 'Y').to_matrix().to_4x4()
                             @ Matrix.Rotation(math.radians(roll), 4, 'Z')).to_euler()


def lamp(kind, name, energy, colour, location=(0, 0, 0), target=(0, 0, 0), size=1):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = colour
    if kind == 'SUN':
        data.angle = size
    elif kind == 'AREA':
        data.size = size
    o = bpy.data.objects.new(name, data)
    o.location = location
    o.rotation_euler = (Vector(target) - Vector(location)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


class Nodes:
    """Atajos para escribir árboles de nodos como expresiones."""

    def __init__(self, tree):
        self.t = tree

    def add(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def put(self, socket, value):
        if hasattr(value, 'links') or isinstance(value, bpy.types.NodeSocket):
            self.t.links.new(value, socket)
        else:
            socket.default_value = value

    def math(self, op, a, b=0.0, c=None, clamp=False):
        n = self.add('ShaderNodeMath', operation=op, use_clamp=clamp)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        if c is not None:
            self.put(n.inputs[2], c)
        return n.outputs[0]

    def ramp(self, v, lo, hi, a=0.0, b=1.0):
        n = self.add('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for i, x in enumerate((v, lo, hi, a, b)):
            self.put(n.inputs[i], x)
        return n.outputs[0]

    def noise(self, vec, scale, detail=6, rough=.55, warp=0.0):
        n = self.add('ShaderNodeTexNoise')
        self.put(n.inputs['Vector'], vec)
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        n.inputs['Distortion'].default_value = warp
        return n.outputs[0]

    def mapped(self, vec, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0)):
        n = self.add('ShaderNodeMapping')
        self.put(n.inputs['Vector'], vec)
        n.inputs['Scale'].default_value = scale
        n.inputs['Location'].default_value = loc
        n.inputs['Rotation'].default_value = rot
        return n.outputs[0]

    def mix(self, f, a, b):
        n = self.add('ShaderNodeMix', data_type='RGBA')
        self.put(n.inputs[0], f)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def image(self, path, vec=None, colour=True, projection='FLAT'):
        n = self.add('ShaderNodeTexImage', projection=projection)
        n.image = bpy.data.images.load(str(path), check_existing=True)
        if not colour:
            n.image.colorspace_settings.name = 'Non-Color'
        if projection == 'BOX':
            n.projection_blend = .3
        if vec is not None:
            self.put(n.inputs['Vector'], vec)
        return n.outputs[0]


def material(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    n = Nodes(m.node_tree)
    out = n.add('ShaderNodeOutputMaterial')
    return m, n, out


def principled(name, colour, metal=0, rough=.5, coat=0, **extra):
    m, n, out = material(name)
    b = n.add('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*colour, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .06
    for k, v in extra.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    return m


def repaint(root, colour, metal=.25, rough=.3):
    """Pintura propia para una copia del auto; el resto de materiales se comparte."""
    paint = principled('Pintura ' + root.name, colour, metal, rough, 1)
    for o in children(root):
        if o.type != 'MESH':
            continue
        for slot in o.material_slots:
            if slot.material and slot.material.name.startswith('00 '):
                slot.link = 'OBJECT'
                slot.material = paint
    return paint


def dusty(root, amount=1.0, colour=(.30, .19, .115)):
    """Capa de polvo por altura y ruido sobre todos los materiales del auto."""
    done = {}
    for o in children(root):
        if o.type != 'MESH':
            continue
        for slot in o.material_slots:
            src = slot.material
            if not src or not src.node_tree:
                continue
            if src not in done:
                m = src.copy()
                done[src] = m
                n = Nodes(m.node_tree)
                out = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL')
                clean = out.inputs['Surface'].links[0].from_socket
                tc = n.add('ShaderNodeTexCoord')
                tc.object = root
                p = tc.outputs['Object']
                xyz = n.add('ShaderNodeSeparateXYZ')
                n.put(xyz.inputs[0], p)
                low = n.ramp(xyz.outputs[2], 1.0, .12)
                blot = n.noise(p, 3.1, 9, .68)
                fine = n.noise(n.mapped(p, (6, 1.3, 9)), 4, 8, .7)
                tail = n.ramp(xyz.outputs[1], -1.2, -2.3, .55, 1)
                cover = n.math('ADD', n.math('MULTIPLY', low, 1.15), n.math('MULTIPLY', n.math('SUBTRACT', blot, .5), 1.5))
                cover = n.math('ADD', cover, n.math('MULTIPLY', n.math('SUBTRACT', fine, .5), .55))
                cover = n.math('MULTIPLY', n.ramp(cover, .34, 1.12), n.math('MULTIPLY', tail, .86 * amount), clamp=True)
                d = n.add('ShaderNodeBsdfDiffuse')
                n.put(d.inputs['Color'], n.mix(fine, (*(c * .72 for c in colour), 1), (*(min(1, c * 1.35) for c in colour), 1)))
                mix = n.add('ShaderNodeMixShader')
                n.put(mix.inputs[0], cover)
                n.put(mix.inputs[1], clean)
                n.put(mix.inputs[2], d.outputs[0])
                m.node_tree.links.new(mix.outputs[0], out.inputs['Surface'])
            slot.link = 'OBJECT'
            slot.material = done[src]


def hdri(scene, strength, turn=0, sky=None):
    """HDRI para la luz; `sky(n, dir)` pinta lo que ve la cámara."""
    w = bpy.data.worlds.new('Menú')
    scene.world = w
    w.use_nodes = True
    w.node_tree.nodes.clear()
    n = Nodes(w.node_tree)
    tc = n.add('ShaderNodeTexCoord')
    env = n.add('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(str(ROOT / 'public/assets/m01/hdri/victoria_sunset_2k.hdr'), check_existing=True)
    n.put(env.inputs[0], n.mapped(tc.outputs['Generated'], rot=(0, 0, math.radians(turn))))
    light = n.add('ShaderNodeBackground')
    n.put(light.inputs[0], env.outputs[0])
    light.inputs[1].default_value = strength
    out = n.add('ShaderNodeOutputWorld')
    if sky is None:
        w.node_tree.links.new(light.outputs[0], out.inputs[0])
        return w
    seen = n.add('ShaderNodeBackground')
    n.put(seen.inputs[0], sky(n, tc.outputs['Generated']))
    path = n.add('ShaderNodeLightPath')
    mix = n.add('ShaderNodeMixShader')
    n.put(mix.inputs[0], path.outputs['Is Camera Ray'])
    n.put(mix.inputs[1], light.outputs[0])
    n.put(mix.inputs[2], seen.outputs[0])
    w.node_tree.links.new(mix.outputs[0], out.inputs[0])
    return w


def render(scene, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print('RENDER', path)
