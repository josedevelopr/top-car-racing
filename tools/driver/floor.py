"""Suelo del garaje: grano del asfalto (tesela) y marcas de neumático, grietas y polvo.

    .../Blender.app/Contents/Resources/5.2/python/bin/python3.13 -I tools/driver/floor.py temp/driver

`asphalt.png`: R tono, GB normal. Sale de worn_asphalt (Poly Haven, CC0).
`marks.png`: R goma de neumático, G desgaste de la pintura, B manchas; cubre 20 x 20 m.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / 'menu-art'))
from ink import blur, dots, fractal, save, smooth

ROOT = HERE.parents[2]
OUT = Path(sys.argv[1])
N = 2048
METRES = 20.0
PX = N / METRES


def read(path, n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vf', f'scale={n}:{n}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(n, n, 3) / 255


src = ROOT / 'public/assets/m01/textures/worn_asphalt'
tone = read(src / 'worn_asphalt_1k_diff.jpg', 1024).mean(2)
low = np.fft.irfft2(np.fft.rfft2(tone) * np.exp(-(np.fft.fftfreq(1024)[:, None] ** 2 + np.fft.rfftfreq(1024)[None] ** 2) * 60000), (1024, 1024))
tone = np.clip(.5 + (tone - low) * 2.4, 0, 1)
nor = read(src / 'worn_asphalt_1k_nor_gl.jpg', 1024)
save(OUT / 'asphalt.png', np.dstack([tone, nor[..., 0], nor[..., 1]]))

y, x = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = x / PX - METRES / 2, y / PX - METRES / 2
rubber = np.zeros((N, N), np.float32)


def tread(along, across, width, seed, strength):
    """Huella: tres nervios y tacos inclinados en los hombros."""
    a = np.abs(across) / (width / 2)
    ribs = (np.abs(across % (width / 5) - width / 10) < width / 13)
    shoulder = a > .52
    lug = ((along / .062 + a * .9 * np.sign(across)) % 1) < .62
    mid = ((along / .10 + across * 3.2) % 1) < .84
    body = np.where(shoulder, lug, ribs & mid) * (a < 1)
    fade = smooth(fractal((N, N), seed, 1.6, (1, 1)), -1.25, .5)
    return body * fade * strength * smooth(a, 1.02, .97)


def arc(cx, cy, r, a0, a1, seed, strength=.8, width=.235, track=0):
    global rubber
    for off in ((0,) if not track else (0, track)):
        ang = np.arctan2(y - cy, x - cx)
        rel = (ang - a0) % (2 * np.pi)
        span = a1 - a0
        ends = smooth(rel, 0, .10) * smooth(rel, span, span - .16) * (rel < span)
        d = np.hypot(x - cx, y - cy) - r - off
        near = np.abs(d) < width
        t = tread(rel * r, np.where(near, d, 9), width, seed + int(off * 10), strength)
        rubber = np.maximum(rubber, t * ends)


arc(-1.6, 1.0, 4.2, 3.3, 6.0, 11, .85, track=1.45)
arc(3.6, -.6, 3.1, 4.3, 7.4, 21, .8)
arc(6.4, -5.2, 6.8, 1.9, 3.5, 31, .9, track=1.5)
arc(-7.5, 3.8, 6.6, 5.3, 6.9, 41, .75, track=1.4)
arc(2.2, 7.6, 5.1, 3.5, 5.9, 51, .85)
arc(-3.0, -8.4, 5.6, .5, 2.4, 61, .7, track=1.5)
arc(1.0, 1.2, 7.6, .1, 1.5, 71, .7)
rubber = blur(rubber, .7)

# Grietas: líneas de nivel de un ruido, quebradas por otro, más desconchones.
cracks = np.zeros((N, N), np.float32)
for seed, w in ((5, .010), (9, .007)):
    n = fractal((N, N), seed, 2.3, low=.0012) + fractal((N, N), seed + 50, 1.3) * .055
    g = np.hypot(*np.gradient(n)) + 1e-4
    line = smooth(np.abs(n - .35) / g, 1.9, .5)
    cracks = np.maximum(cracks, line * smooth(fractal((N, N), seed + 80, 2.0), .1, .75))
chips = smooth(fractal((N, N), 77, 1.15), 1.55, 1.85) * smooth(fractal((N, N), 78, 2.2), -.4, .9)
fine = smooth(fractal((N, N), 79, .7), 2.15, 2.5) * .8
damage = np.clip(np.maximum(np.maximum(cracks, chips), fine), 0, 1)
damage = np.maximum(damage, dots((N, N), 6, 260, 1.7) * .9)
stain = np.clip(.5 + .17 * fractal((N, N), 91, 2.4) + .07 * fractal((N, N), 92, 1.2), 0, 1)
save(OUT / 'marks.png', np.dstack([rubber, damage, stain]))
