"""Une la foto de portada con la grava y la etalona.

    blender -b --factory-startup --python tools/menu-art/grade.py -- photo=… grit=… out=…

El polvo del render sale claro y liso: aquí baja, gana cuerpo y se enfría, y los
surcos del suelo ganan contraste para que se note la velocidad.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
import numpy as np

from common import ROOT, options

opt = options()


def load(path):
    """Alto × ancho × RGBA, de 0 a 1 y con la primera fila arriba."""
    image = bpy.data.images.load(str(path))
    w, h = image.size
    a = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(a)
    return a.reshape(h, w, 4)[::-1]


def save(path, rgb):
    h, w, _ = rgb.shape
    image = bpy.data.images.new('Portada', w, h, alpha=False)
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = np.clip(rgb, 0, 1)
    image.pixels.foreach_set(a[::-1].ravel())
    image.filepath_raw = str(path)
    image.file_format = 'PNG'
    image.save()


def blur(a, r):
    """Tres pasadas de caja: casi una gaussiana."""
    for axis in (0, 1) * 3:
        pad = [(0, 0)] * a.ndim
        pad[axis] = (r + 1, r)
        c = np.cumsum(np.pad(a, pad, mode='edge'), axis=axis, dtype=np.float64)
        n = a.shape[axis]
        a = ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis) - np.take(c, range(n), axis)) / (2 * r + 1)).astype(np.float32)
    return a


def step(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


photo = load(opt.get('photo', ROOT / 'temp/menu/hero-photo.png'))[..., :3].copy()
H, W, _ = photo.shape
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
y, x = y / H, x / W
px = W / 2560

light = photo.max(2)
grey = 1 - (light - photo.min(2)) / np.maximum(light, 1e-3)
lum = photo @ np.array((.2126, .7152, .0722), np.float32)

# Polvo: lo claro y poco saturado por encima del suelo.
dust = blur(step(lum, .17, .40) * step(grey, .40, .58), round(9 * px)) * (1 - step(y, .60, .78))
body = lum - blur(lum, round(70 * px))
photo *= (1 + dust * (-.38 + 1.7 * body))[..., None]
photo *= 1 + dust[..., None] * np.array((-.02, -.02, .03), np.float32)

# Suelo: contraste fino en los surcos, sin tocar la carrocería.
floor = blur(step(y, .60, .72) * step(grey, .22, .34), round(4 * px))
grain = lum - blur(lum, round(16 * px))
photo *= (1 + floor * (4.2 * grain - .04))[..., None]

grit = load(opt.get('grit', ROOT / 'temp/menu/hero-grit.png'))
if grit.shape[:2] == photo.shape[:2]:
    a = grit[..., 3:]
    photo = photo * (1 - a) + grit[..., :3] * a

photo *= (1 - .30 * step(np.hypot((x - .56) * 1.05, (y - .52) * 1.1), .42, .86))[..., None]
save(opt.get('out', ROOT / 'temp/menu/hero.png'), photo)
print('GRADE', W, H, 'polvo', round(float(dust.mean()), 3), 'suelo', round(float(floor.mean()), 3))
