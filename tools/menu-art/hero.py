"""Escena principal del menú: el Strale 82 derrapando en la tierra de Red Canyon.

    blender -b --factory-startup --python tools/menu-art/hero.py -- out=temp/menu/hero-photo.png w=2560 samples=110
    blender -b --factory-startup --python tools/menu-art/hero.py -- pass=grit out=temp/menu/hero-grit.png w=2560 samples=64

El segundo pase es solo la grava que salta delante del polvo, con alfa: dentro del
volumen no se ve. grade.py une los dos.
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector

from common import (CARS, ROOT, Nodes, cycles, duplicate, dusty, find, hdri, lamp, look, material,
                    open_cars, options, principled, render, repaint)

opt = options()
W = int(opt.get('w', 1000))
H = round(W * 9 / 16)
GRIT = opt.get('pass') == 'grit'
DUST = opt.get('dust', '1') == '1' and not GRIT
scene = open_cars()
cycles(scene, W, H, int(opt.get('samples', 64)))
TEX = ROOT / 'public/assets'
SPEED = 1.5  # metros que avanza el suelo con el obturador abierto


# --- Autos ---------------------------------------------------------------
def place(root, x, y, yaw, roll=0, pitch=0, steer=0, tilt=0):
    """tilt inclina todo el auto hacia su derecha, con esas ruedas apoyadas."""
    root.location = (x, y, .85 * math.sin(math.radians(abs(tilt))))
    root.rotation_euler = (0, math.radians(tilt), math.radians(yaw))
    body = find(root, 'Sprung body')
    if body:
        body.rotation_euler = (math.radians(pitch), math.radians(roll), 0)
    for side in ('Front L', 'Front R'):
        k = find(root, side + ' · Knuckle')
        if k:
            k.rotation_euler = (0, 0, math.radians(steer))
    for corner in ('Front L', 'Front R', 'Rear L', 'Rear R'):
        s = find(root, corner + ' · Spin')
        if s:
            s.rotation_mode = 'XYZ'
            for f, a in ((1, 0), (2, -SPEED * 1.35 / .31)):
                s.rotation_euler = (a, 0, 0)
                s.keyframe_insert('rotation_euler', frame=f)


hero = bpy.data.objects[CARS['strale']]
corsa = bpy.data.objects[CARS['corsa']]
falco = bpy.data.objects[CARS['falco']]
far = duplicate(corsa)
place(hero, 1.62, 0, -3, roll=3.2, pitch=1.4, steer=16, tilt=2.6)
place(corsa, -2.12, 1.75, -13, roll=-2, steer=5)
place(falco, -1.95, 17, -5, roll=2)
place(far, .15, 34, 14, roll=3, steer=-15)
repaint(hero, (.60, .020, .008), .12, .30)
repaint(corsa, (.62, .07, .03), .2, .32)
repaint(falco, (.75, .22, .04), .2, .32)
repaint(far, (.16, .36, .03), .2, .4)
dusty(hero, 1)
dusty(corsa, .8)


# --- Suelo de tierra con surcos ------------------------------------------
m, n, out = material('Tierra')
tc = n.add('ShaderNodeTexCoord')
p = tc.outputs['Object']
soil = TEX / 'm02/textures/red_laterite_soil_stones/red_laterite_soil_stones'
grit = TEX / 'm01/textures/sandy_gravel_02/sandy_gravel_02_1k'
uv = n.mapped(p, (.42, .42, .42))
uv2 = n.mapped(p, (.27, .27, .27), rot=(0, 0, .7))
patch = n.ramp(n.noise(n.mapped(p, (1, .16, 1)), .9, 8, .62), .38, .66)
tone = n.mix(patch, n.image(str(soil) + '_diff_1k.jpg', uv), n.image(str(grit) + '_diff.jpg', uv2))
tone = n.mix(.55, tone, (.33, .205, .118, 1))
xyz = n.add('ShaderNodeSeparateXYZ')
n.put(xyz.inputs[0], p)
wobble = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(n.mapped(p, (0, .09, 0)), 1, 3), .5), 1.1)
rut = None
for centre in (-4.5, -3.0, 1.3, 2.85, 5.6):
    d = n.math('ABSOLUTE', n.math('SUBTRACT', n.math('ADD', xyz.outputs[0], wobble), centre))
    r = n.ramp(d, .30, .07)
    rut = r if rut is None else n.math('MAXIMUM', rut, r)
streak = n.noise(n.mapped(p, (9, .35, 1)), 1, 8, .7)
tone = n.mix(n.math('MULTIPLY', rut, .60), tone, (.075, .045, .028, 1))
pits = n.noise(p, 7.5, 6, .6)
tone = n.mix(n.math('MULTIPLY', n.ramp(pits, .50, .34), .72), tone, (.055, .034, .022, 1))
tone = n.mix(n.math('MULTIPLY', n.ramp(streak, .50, .72), .85), tone, (.80, .60, .40, 1))
b = n.add('ShaderNodeBsdfPrincipled')
n.put(b.inputs['Base Color'], tone)
b.inputs['Roughness'].default_value = .93
bump = n.add('ShaderNodeBump')
bump.inputs['Strength'].default_value = .7
bump.inputs['Distance'].default_value = .09
height = n.math('ADD', n.math('MULTIPLY', n.noise(p, 2.6, 11, .7), .8), n.math('MULTIPLY', rut, -.7))
height = n.math('ADD', height, n.math('MULTIPLY', streak, .4))
n.put(bump.inputs['Height'], height)
n.put(b.inputs['Normal'], bump.outputs[0])
m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=1)
ground = bpy.context.object
ground.scale = (260, 420, 1)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
ground.data.materials.append(m)
for f, y in ((1, 0), (2, -SPEED)):
    ground.location = (0, 150 + y, 0)
    ground.keyframe_insert('location', frame=f)


# --- Mesas al fondo ------------------------------------------------------
rock, n, out = material('Mesa')
tc = n.add('ShaderNodeTexCoord')
b = n.add('ShaderNodeBsdfDiffuse')
band = n.noise(n.mapped(tc.outputs['Object'], (.02, .02, .55)), 1, 5)
n.put(b.inputs[0], n.mix(n.ramp(band, .4, .6), (.17, .075, .045, 1), (.33, .16, .09, 1)))
rock.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
rng = random.Random(7)


def mesa(x, y, radius, height):
    import bmesh
    bm = bmesh.new()
    rings, sides = 6, 40
    seed = rng.random() * 9
    rows = []
    for k in range(rings + 1):
        t = k / rings
        r = radius * (1.35 - .5 * t if k < 2 else 1 - .10 * t)
        rows.append([bm.verts.new((
            math.cos(a := i / sides * math.tau) * r * (1 + .16 * math.sin(a * 3 + seed) + .07 * math.sin(a * 11 + seed * 3)) * 1.5,
            math.sin(a) * r, height * t * (1 + .05 * math.sin(a * 5 + seed)))) for i in range(sides)])
    for k in range(rings):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i]))
    bm.faces.new(rows[-1])
    me = bpy.data.meshes.new('Mesa')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('Mesa', me)
    o.location = (x, y, -.4)
    me.materials.append(rock)
    scene.collection.objects.link(o)


for x, y, r, h in ((-95, 235, 26, 17), (-38, 262, 17, 11), (28, 300, 34, 12), (112, 265, 38, 23), (190, 285, 45, 17)):
    mesa(x, y, r, h)


# --- Piedras y terrones en el aire ---------------------------------------
stone = principled('Piedra', (.36, .23, .14), 0, .95)
base = []
for i in range(5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    o = bpy.context.object
    for v in o.data.vertices:
        v.co *= .72 + .5 * rng.random()
    o.data.materials.append(stone)
    base.append(o.data)
    bpy.data.objects.remove(o)


def clod(pos, size, drift):
    o = bpy.data.objects.new('Terrón', rng.choice(base))
    o.scale = [size * (.7 + .6 * rng.random()) for _ in range(3)]
    o.rotation_euler = [rng.random() * 6.3 for _ in range(3)]
    scene.collection.objects.link(o)
    for f, k in ((1, -.5), (2, .5)):
        o.location = Vector(pos) + Vector(drift) * k
        o.keyframe_insert('location', frame=f)


def spray(count, origin, angles, reach, size, streak, lift=.95):
    """Abanico que sale de una rueda; streak es cuánto avanza cada trozo durante la foto."""
    for _ in range(count):
        a = rng.uniform(*angles)
        r = abs(rng.gauss(0, reach)) + .12
        out = Vector((math.cos(a), rng.uniform(-.5, .15), math.sin(a) * lift))
        pos = Vector(origin) + Vector((out.x * r, -rng.random() * .9, out.z * r))
        clod(pos, rng.uniform(*size), out * streak * rng.uniform(.5, 1.3))


RIGHT, LEFT = (2.75, -1.75, .12), (.70, -1.75, .10)
if not GRIT:
    spray(90, RIGHT, (.10, 1.20), .85, (.008, .026), .07)
    spray(9, RIGHT, (.15, .95), 1.0, (.030, .046), .05)
    spray(420, RIGHT, (.05, 1.30), .62, (.004, .011), .20)
    spray(45, LEFT, (1.75, 3.0), .50, (.007, .020), .08)
    spray(900, LEFT, (1.35, 3.05), .52, (.004, .011), .30)


# --- Polvo volumétrico ---------------------------------------------------
if DUST:
    bpy.ops.mesh.primitive_cube_add(size=1)
    box = bpy.context.object
    box.scale = (26, 58, 9)
    box.location = (1, 24.4, 4.45)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    m, n, out = material('Polvo')
    geo = n.add('ShaderNodeNewGeometry')
    p = geo.outputs['Position']
    warp = n.add('ShaderNodeVectorMath', operation='ADD')
    wn = n.add('ShaderNodeTexNoise')
    n.put(wn.inputs['Vector'], p)
    wn.inputs['Scale'].default_value = .34
    wn.inputs['Detail'].default_value = 3
    push = n.add('ShaderNodeVectorMath', operation='SCALE')
    centred = n.add('ShaderNodeVectorMath', operation='SUBTRACT')
    n.put(centred.inputs[0], wn.outputs[1])
    centred.inputs[1].default_value = (.5, .5, .5)
    n.put(push.inputs[0], centred.outputs[0])
    push.inputs[3].default_value = 1.7
    n.put(warp.inputs[0], p)
    n.put(warp.inputs[1], push.outputs[0])
    q = warp.outputs[0]

    def plume(centre, radii, gain):
        s = n.add('ShaderNodeVectorMath', operation='SUBTRACT')
        n.put(s.inputs[0], q)
        s.inputs[1].default_value = centre
        d = n.add('ShaderNodeVectorMath', operation='DIVIDE')
        n.put(d.inputs[0], s.outputs[0])
        d.inputs[1].default_value = radii
        l = n.add('ShaderNodeVectorMath', operation='LENGTH')
        n.put(l.inputs[0], d.outputs[0])
        return n.math('MULTIPLY', n.ramp(l.outputs[1], 1.0, .12), gain)

    shapes = [plume(*a) for a in (
        ((3.9, .6, .45), (1.9, 3.2, 1.35), .95),
        ((6.6, 6.5, 1.3), (3.8, 6.0, 2.7), .95),
        ((2.3, 8.0, 1.7), (4.2, 5.5, 2.9), .95),
        ((.25, .2, .30), (.95, 1.9, .85), .8),
        ((-.9, 6.5, .8), (2.3, 4.6, 1.5), .55),
        ((-3.6, 7.5, .8), (2.6, 5.5, 1.5), .5),
        ((.6, 31, 1.2), (5.0, 9.0, 2.7), .75),
    )]
    total = shapes[0]
    for s in shapes[1:]:
        total = n.math('MAXIMUM', total, s)
    puff = n.noise(q, .95, 9, .61)
    dens = n.math('ADD', total, n.math('MULTIPLY', n.math('SUBTRACT', puff, .52), 2.1))
    dens = n.math('MULTIPLY', n.ramp(dens, .30, 1.15), n.ramp(total, .01, .22))
    xyz = n.add('ShaderNodeSeparateXYZ')
    n.put(xyz.inputs[0], p)
    haze = n.math('MULTIPLY', n.ramp(xyz.outputs[2], 3.6, 0), .011)
    haze = n.math('MULTIPLY', haze, n.ramp(xyz.outputs[1], 1, 12))
    v = n.add('ShaderNodeVolumePrincipled')
    v.inputs['Color'].default_value = (.74, .62, .52, 1)
    v.inputs['Anisotropy'].default_value = .25
    n.put(v.inputs['Density'], n.math('ADD', n.math('MULTIPLY', dens, 1.15), haze))
    m.node_tree.links.new(v.outputs[0], out.inputs['Volume'])
    box.data.materials.clear()
    box.data.materials.append(m)


# --- Cielo, luz y cámara -------------------------------------------------
def sky(n, d):
    xyz = n.add('ShaderNodeSeparateXYZ')
    n.put(xyz.inputs[0], d)
    up = xyz.outputs[2]
    base = n.mix(n.ramp(up, -.02, .22), (.120, .082, .060, 1), (.040, .036, .041, 1))
    base = n.mix(n.ramp(up, .14, .48), base, (.0150, .0172, .0262, 1))
    lay = n.noise(n.mapped(d, (2.2, 2.2, 13), rot=(0, .10, 0)), 1.5, 9, .58, .5)
    fine = n.noise(n.mapped(d, (3.4, 3.4, 26), rot=(0, .10, 0)), 2.2, 9, .62, .8)
    cloud = n.math('MULTIPLY', n.ramp(lay, .42, .74), n.ramp(fine, .30, .72, .45, 1))
    return n.mix(n.math('MULTIPLY', cloud, .80), base, n.mix(n.ramp(up, .10, .45), (.125, .090, .072, 1), (.046, .048, .060, 1)))


hdri(scene, float(opt.get('env', .30)), float(opt.get('turn', 150)), sky)
lamp('SUN', 'Sol bajo', 3.4, (1, .80, .62), (-9, -9, 5.2), (0, 0, 0), .05)
lamp('AREA', 'Contraluz', 760, (1, .74, .54), (8.5, 9, 4.2), (2.4, 0, .9), 3.5)
lamp('AREA', 'Relleno', 90, (.72, .80, 1), (4, -8, 4), (2, 0, .7), 5)

data = bpy.data.cameras.new('Cámara')
cam = bpy.data.objects.new('Cámara', data)
scene.collection.objects.link(cam)
scene.camera = cam
data.lens = 32.5
cam.location = (.27, -7.05, .53)
look(cam, (.21, 10, 1.36), roll=5.4)
data.dof.use_dof = True
data.dof.focus_distance = 5.2
data.dof.aperture_fstop = 3.2


# --- Pase de grava: colocada sobre el encuadre, tapada por los autos -------
if GRIT:
    for o in scene.objects:
        if o.type == 'MESH':
            o.is_holdout = True
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    bpy.context.view_layer.update()
    view, span = cam.matrix_world.copy(), data.sensor_width / data.lens
    rng = random.Random(23)
    for me in base:
        for v in me.vertices:
            v.co *= .78 + .44 * rng.random()
    glint = principled('Grava encendida', (.95, .60, .32), 0, .8)
    shader = next(k for k in glint.node_tree.nodes if k.type == 'BSDF_PRINCIPLED')
    shader.inputs['Emission Color'].default_value = (1, .56, .24, 1)
    shader.inputs['Emission Strength'].default_value = .55
    clay = principled('Terrón oscuro', (.105, .062, .038), 0, .95)

    def dressed(skin):
        out = [me.copy() for me in base]
        for me in out:
            me.materials.clear()
            me.materials.append(skin)
        return out

    def throw(u, v, depth, size, heading, streak, kinds):
        """u, v: posición en la foto (0–1, desde arriba a la izquierda); heading, hacia dónde sale."""
        pos = view @ Vector(((u - .5) * span * depth, (.5 - v) * span * depth * 9 / 16, -depth))
        way = view.to_3x3() @ Vector((math.cos(heading), math.sin(heading), 0))
        base[:] = kinds
        clod(pos, size, way * streak)

    lit, dark = dressed(glint), dressed(clay)
    for _ in range(210):
        a, r = rng.uniform(-.10, 1.75), abs(rng.gauss(0, .092)) + .012
        big = rng.random() ** 4
        throw(.898 + math.cos(a) * r, .800 - math.sin(a) * r * 1.95, rng.uniform(4.3, 5.6), .005 + .030 * big, a, .02 + .05 * rng.random(), dark)
    for _ in range(900):
        a, r = rng.gauss(2.40, .55), abs(rng.gauss(0, .070)) + .008
        throw(.572 + math.cos(a) * r, .705 - math.sin(a) * r * 1.78, rng.uniform(4.5, 5.4), rng.uniform(.0025, .0085), a, .06 + r * rng.uniform(.8, 3.0), lit)
    for _ in range(46):
        a, r = rng.uniform(1.3, 3.1), abs(rng.gauss(0, .055)) + .02
        throw(.572 + math.cos(a) * r, .705 - math.sin(a) * r * 1.78, rng.uniform(4.4, 5.4), rng.uniform(.006, .017), a, .06, dark)

scene.frame_set(1)
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 1.0
scene.render.motion_blur_position = 'START'
for action in bpy.data.actions:
    try:
        curves = action.fcurves
    except AttributeError:
        curves = [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
    for c in curves:
        for k in c.keyframe_points:
            k.interpolation = 'LINEAR'
        c.extrapolation = 'LINEAR'
if 'blend' in opt:
    bpy.ops.wm.save_as_mainfile(filepath=opt['blend'])
render(scene, opt.get('out', ROOT / f'temp/menu/hero-{"grit" if GRIT else "photo"}.png'))
