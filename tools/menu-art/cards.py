"""Fotos de novedades y miniaturas de autos del menú (Blender, Cycles).

    blender -b --factory-startup --python tools/menu-art/cards.py -- out=temp/menu/cards only=falco,drift,thumbs
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
import numpy as np
from mathutils import Vector

from common import (CARS, ROOT, Nodes, children, cycles, dusty, find, hdri, lamp, look, material, open_cars,
                    options, principled, render, repaint)

opt = options()
OUT = Path(opt.get('out', ROOT / 'temp/menu/cards'))
SAMPLES = int(opt.get('samples', 96))
SCALE = float(opt.get('scale', 1))
rng = random.Random(4)


def stage(name, w, h):
    scene = open_cars()
    cycles(scene, round(w * SCALE), round(h * SCALE), SAMPLES)
    for key, label in CARS.items():
        for o in children(bpy.data.objects[label]):
            if o.type == 'MESH':
                o.hide_render = key != name
    root = bpy.data.objects[CARS[name]]
    root.location = (0, 0, 0)
    cam = bpy.data.objects.new('Cámara', bpy.data.cameras.new('Cámara'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    return scene, root, cam


def steer(root, angle):
    for side in ('Front L', 'Front R'):
        o = find(root, side + ' · Knuckle')
        if o:
            o.rotation_euler = (0, 0, math.radians(angle))


def ground(texture, scale, tint, factor, rough=.75):
    m, n, out = material('Suelo')
    tc = n.add('ShaderNodeTexCoord')
    p = tc.outputs['Object']
    col = n.mix(factor, n.image(ROOT / 'public/assets' / texture, n.mapped(p, (scale,) * 3)), (*tint, 1))
    col = n.mix(n.ramp(n.noise(p, .6, 8, .6), .42, .62), col, n.mix(.5, col, (.03, .03, .03, 1)))
    b = n.add('ShaderNodeBsdfPrincipled')
    n.put(b.inputs['Base Color'], col)
    b.inputs['Roughness'].default_value = rough
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.scale = (160, 160, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    return o


def box(size, at, turn, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, math.radians(turn)))
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('Canto', 'BEVEL')
    b.width = .03
    o.data.materials.append(mat)
    return o


def container(at, turn, colour):
    """Contenedor de chapa ondulada."""
    m, n, out = material('Contenedor')
    tc = n.add('ShaderNodeTexCoord')
    p = tc.outputs['Object']
    b = n.add('ShaderNodeBsdfPrincipled')
    n.put(b.inputs['Base Color'], n.mix(n.ramp(n.noise(p, 1.6, 9, .7), .56, .72), (*colour, 1), tuple(c * .4 for c in colour) + (1,)))
    b.inputs['Roughness'].default_value = .5
    wave = n.add('ShaderNodeTexWave')
    n.put(wave.inputs['Vector'], p)
    wave.inputs['Scale'].default_value = 1.15
    bump = n.add('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .06
    n.put(bump.inputs['Height'], n.ramp(wave.outputs[1], .3, .7))
    n.put(b.inputs['Normal'], bump.outputs[0])
    m.node_tree.links.new(b.outputs[0], out.inputs['Surface'])
    return box((6.1, 2.4, 2.6), (at[0], at[1], at[2] + 1.3), turn, m)


def falco():
    scene, root, cam = stage('falco', 1056, 492)
    root.rotation_euler = (0, 0, math.radians(180 + 47))
    steer(root, 12)
    repaint(root, (.50, .003, .006), .15, .20)
    ground('m01/textures/rough_concrete/rough_concrete_1k_diff.jpg', .16, (.23, .215, .20), .45, .55)
    paints = ((.62, .05, .02), (.04, .16, .42), (.70, .42, .03), (.05, .30, .26), (.70, .70, .68), (.55, .16, .02))
    for i in range(7):
        container((-15 + i * 5.6, 9.5 + (i % 3) * 1.3, 0), rng.uniform(-9, 9), paints[i % 6])
        if i % 2:
            container((-14 + i * 5.6, 10.6, 2.62), rng.uniform(-6, 6), paints[(i + 3) % 6])
    red, white = principled('Rojo', (.60, .02, .02), 0, .5), principled('Blanco', (.8, .8, .8), 0, .5)
    for i in range(14):
        box((1.45, .45, .75), (-10 + i * 1.5, 5.6, .37), 0, red if i % 2 else white)
    hdri(scene, .38, 70)
    lamp('SUN', 'Sol', 2.5, (1, .93, .82), (-6, -7, 9), (0, 0, 0), .02)
    lamp('AREA', 'Cielo', 120, (.80, .88, 1), (3, -6, 6), (0, 0, .4), 6)
    cam.data.lens = 56
    cam.location = (.6, -7.2, 1.45)
    look(cam, (.16, 0, .50), roll=-3)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 6.4
    cam.data.dof.aperture_fstop = 2.8
    render(scene, OUT / 'news-falco.png')


def drift():
    scene, root, cam = stage('corsa', 1056, 492)
    root.rotation_euler = (0, math.radians(2), math.radians(180 + 40))
    steer(root, -22)
    repaint(root, (.78, .78, .76), .05, .3)
    dusty(root, .75)
    ground('m02/textures/red_laterite_soil_stones/red_laterite_soil_stones_diff_1k.jpg', .30, (.20, .13, .08), .5, .95)
    hdri(scene, .12, 200)
    lamp('SUN', 'Luna', 1.1, (.85, .80, .75), (-7, -4, 5), (0, 0, 0), .1)
    lamp('AREA', 'Contraluz', 900, (1, .70, .42), (6, 7, 3.2), (0, 0, .6), 2.5)
    for x in (-.62, .62):
        lamp('AREA', 'Faro', 30, (1, .95, .85), root.matrix_world @ Vector((x, 2.25, .62)), root.matrix_world @ Vector((x * 1.4, 9, .1)), .16)
    cam.data.lens = 50
    cam.location = (1.0, -7.2, 1.25)
    look(cam, (-.35, 0, .55), roll=3)
    render(scene, OUT / 'news-drift.png')


def tops():
    """Autos vistos desde arriba, con el morro a la derecha, para los resultados."""
    thumbs(True)


def thumbs(above=False):
    """Dos capas por carrocería: `-base` con pintura negra y `-tint`, lo que suma la pintura blanca.

    En CSS, color final = base + tint * color, así una sola foto sirve para todas las pinturas."""
    kind = 'top' if above else 'car'
    for key in CARS:
        shots = []
        for paint in ((1, 1, 1), (0, 0, 0)):
            scene, root, cam = stage(key, *((760, 360) if above else (640, 288)))
            scene.view_settings.view_transform = 'Standard'
            scene.view_settings.look = 'None'
            scene.render.film_transparent = True
            scene.render.image_settings.color_mode = 'RGBA'
            root.rotation_euler = (0, 0, math.radians(-90 if above else 180 + 58))
            steer(root, 0 if above else 12)
            repaint(root, tuple(c * .82 for c in paint), 0, .34)
            hdri(scene, .75, 70)
            lamp('AREA', 'Clave', 640, (1, .97, .92), (-3.5, -5, 6), (0, 0, .4), 3.5)
            lamp('AREA', 'Canto', 520, (1, .80, .62), (5.5, 4, 3), (0, 0, .6), 2)
            cam.data.lens = 85
            cam.location = (0, -13.4, 2.6)
            look(cam, (0, 0, .56))
            if above:
                cam.data.type = 'ORTHO'
                cam.data.ortho_scale = 5.0
                cam.location, cam.rotation_euler = (0, 0, 9), (0, 0, 0)
                lamp('AREA', 'Techo', 300, (1, 1, 1), (-1.5, 2.6, 5), (0, 0, .6), 1.6)
            path = OUT / f'_{key}.png'
            render(scene, path)
            img = bpy.data.images.load(str(path), check_existing=False)
            shots.append(np.array(img.pixels[:], dtype=np.float32).reshape(img.size[1], img.size[0], 4))
            bpy.data.images.remove(img)
            path.unlink()
        white, black = shots
        tint = np.clip(white - black, 0, 1)
        tint[..., :3] *= white[..., 3:]
        tint[..., 3] = 1
        for name, px in ((f'{kind}-{key}-base', black), (f'{kind}-{key}-tint', tint)):
            img = bpy.data.images.new(name, px.shape[1], px.shape[0], alpha=True)
            img.pixels = px.ravel()
            img.filepath_raw = str(OUT / (name + '.png'))
            img.file_format = 'PNG'
            img.save()
            print('RENDER', img.filepath_raw)


for name in opt.get('only', 'falco,drift,thumbs,tops').split(','):
    globals()[name]()
