"""Texturas de tinta del menú: borde de neumático, brochas, banda y salpicaduras.

Solo usa numpy. Se puede correr con el Python que trae Blender:
    .../Blender.app/Contents/Resources/5.2/python/bin/python3.13 -I tools/menu-art/ink.py salida [pieza ...]

Las medidas están en píxeles de la referencia (2000 x 1125) multiplicados por S.
"""
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

S = 1.6
RED = np.array((226, 27, 34)) / 255
BLACK = np.array((11, 11, 13)) / 255


# --- Herramientas ---------------------------------------------------------
def save(path, rgba):
    a = (np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8)
    h, w, c = a.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, w * c)], 1).tobytes()
    chunk = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, {3: 2, 4: 6}[c], 0, 0, 0))
                     + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))
    print(path.name, w, h)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fractal(shape, seed, beta=1.8, stretch=(1, 1), low=0):
    """Ruido 1/f por síntesis espectral, media 0 y desviación 1. stretch=(y, x)."""
    h, w = shape
    rng = np.random.default_rng(seed)
    H, W = int(h * 1.15) + 8, int(w * 1.15) + 8  # el margen evita ver la repetición
    fy = np.fft.fftfreq(H)[:, None] * H / max(h, w) * stretch[0]
    fx = np.fft.rfftfreq(W)[None] * W / max(h, w) * stretch[1]
    f = np.hypot(fy, fx)
    f[0, 0] = 1
    amp = f ** (-beta / 2 - .5)
    amp[f < low] = 0
    amp[0, 0] = 0
    spec = amp * np.exp(2j * np.pi * rng.random(amp.shape))
    n = np.fft.irfft2(spec, (H, W))[:h, :w]
    return (n - n.mean()) / n.std()


def blur(a, r):
    if r < .5:
        return a
    m = int(r * 3) + 2                                # sin margen, un borde se cuela por el opuesto
    a = np.pad(a, m, mode='edge')
    H, W = a.shape
    fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (fy ** 2 + fx ** 2)), (H, W))[m:-m, m:-m]


def grid(w, h):
    """Coordenadas en píxeles de la referencia."""
    y, x = np.mgrid[0:round(h * S), 0:round(w * S)].astype(np.float32)
    return x / S, y / S


def wear(shape, seed, amount=.5):
    """Máscara de tinta gastada: 1 cubre, 0 se cayó."""
    n = fractal(shape, seed, 1.0) * .62 + fractal(shape, seed + 1, 2.4) * .55
    return smooth(n, amount - 1.72, amount - 1.42)


def lugs(t, s, period, gap, seed, skew=0.0, reach=14, deep=60):
    """Tacos de un neumático a lo largo de t. s<0 es el interior de la banda.

    Devuelve (cubierta, surco): la silueta mordida del borde y la línea entre tacos."""
    rng = np.random.default_rng(seed)
    u = (t + s * skew) / period
    k = np.floor(u).astype(int)
    f = (u - k) * period
    n = int(k.max() - k.min()) + 2
    k = k - k.min()
    ext = (reach * (rng.random(n) - .35))[k]
    notch = (rng.random(n) * period * .7 + period * .15)[k]
    nd = (rng.random(n) * reach * .9)[k]
    end = ext - np.where(np.abs(f - notch) < period * .09, nd, 0)
    groove = np.minimum(f, period - f) < gap / 2
    cover = (s < end) & ~(groove & (s > -deep * (.75 + .5 * rng.random(n)[k])))
    return cover.astype(np.float32), groove.astype(np.float32)


def rough(mask, seed, px=1.2, amount=1.5, beta=1.3):
    """Rompe un contorno: desenfoca y vuelve a cortar con ruido."""
    edge = blur(mask, 7 * S)
    near = smooth(edge, .01, .22) * (.42 + .58 * smooth(edge, 1.0, .82))  # lejos del borde casi no hay desgaste
    return smooth(blur(mask, px * S) + fractal(mask.shape, seed, beta) * .13 * amount * near, .42, .58)


def dots(shape, seed, count, size, where=None):
    """Salpicaduras: gotas pequeñas e irregulares."""
    rng = np.random.default_rng(seed)
    h, w = shape
    out = np.zeros(shape, np.float32)
    for _ in range(count):
        cx, cy = (rng.random() * w, rng.random() * h) if where is None else where(rng)
        r = size * S * (.35 + rng.random() ** 3 * 1.9)
        a, e = rng.random() * np.pi, 1 + rng.random() * 1.6
        R = int(r * e) + 2
        x0, x1, y0, y1 = int(max(0, cx - R)), int(min(w, cx + R)), int(max(0, cy - R)), int(min(h, cy + R))
        if x1 <= x0 or y1 <= y0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        dx, dy = xx - cx, yy - cy
        p, q = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
        ang = np.arctan2(q, p)
        wob = 1 + .28 * np.sin(ang * 3 + rng.random() * 6) + .18 * np.sin(ang * 7 + rng.random() * 6)
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], smooth(np.hypot(p / e, q) / (r * wob), 1.15, .8))
    return out


def tint(mask, colour):
    return np.dstack([np.full(mask.shape, c) for c in colour] + [mask])


def over(top, under):
    a, b = top[..., 3:], under[..., 3:]
    out = a + b * (1 - a)
    rgb = (top[..., :3] * a + under[..., :3] * b * (1 - a)) / np.maximum(out, 1e-5)
    return np.dstack([rgb, out])


# --- Panel rojo -----------------------------------------------------------
EDGE = (612.0, .418)  # x del borde en y=0 y cuánto avanza por píxel de alto
BROW = (74.0, .13)    # lo mismo para la versión vertical, con el borde arriba


def panel(tall=False):
    w, h = (820, 1250) if tall else (1150, 1125)
    x, y = grid(w, h)
    a, b, (at, lean) = (y, x, BROW) if tall else (x, y, EDGE)
    k, out = np.hypot(1, lean), -1 if tall else 1
    s = out * (a - at - lean * b) / k            # distancia al borde, positiva hacia fuera
    t = (b + (a - at) * lean) / k                # avance a lo largo del borde
    wob = blur(fractal(x.shape, 3, 2.6), 8) * 5
    body, groove = lugs(t, s + wob, 44, 7, 11, -.16, 26, 46)
    small, _ = lugs(t, s + wob - 3, 13, 3, 12, -.2, 15, 7)
    shape = np.maximum(body * np.maximum(small, s < -9), s < -44)
    shape = rough(shape.astype(np.float32), 13, 1.0, 2.1, .9)
    # Mordidas de pintura cerca del borde y gotas sueltas por fuera.
    bite = smooth(fractal(x.shape, 14, 1.25), 1.15, 1.5) * smooth(s, -70, -4)
    alpha = shape * (1 - .9 * bite)

    def spill(rng):
        along = rng.random() * (w if tall else h)
        far = at + lean * along + out * (abs(rng.normal(0, 26)) + 4)
        return (along * S, far * S) if tall else (far * S, along * S)
    alpha = np.maximum(alpha, dots(x.shape, 15, 520, 1.6, spill))

    # Color: rojo con manchas; en hard-light, <0.5 oscurece y >0.5 aclara.
    cloud = fractal(x.shape, 21, 2.5)
    grain = fractal(x.shape, 22, .55)
    mott = fractal(x.shape, 23, 1.35)
    lum = 1 + cloud * .085 + mott * .045 + grain * .028
    # Más vivo a la izquierda y apagado detrás de las filas, para que resalten.
    if tall:
        lum *= .80 + .16 * smooth(y, 640, 1130)
    else:
        lum *= .75 + .25 * smooth(x, 470, 110) + .10 * smooth(y, 760, 980) - .05 * smooth(y, 200, 0)
    rgb = np.dstack([.735 * lum, .195 * lum, .165 * lum])

    # Dibujo del neumático por dentro del borde, cada vez más tenue.
    fade = smooth(s, -150, -30)
    lines = groove * smooth(s, -112, -92) * wear(x.shape, 31, .55) * .55
    for at, wide, gain in ((-116, 6, .55), (-134, 3.2, .42), (-98, 2.6, .30), (-158, 8, .20)):
        lines = np.maximum(lines, smooth(np.abs(s - at + wob * .3), wide, wide * .45) * gain * wear(x.shape, 32 + int(-at), .42))
    ink = lines * (.35 + .65 * fade)

    # Malla hexagonal en las esquinas, como estampada con aerosol.
    r = 21.0
    qx, qy = x / (r * 1.5), y / (r * np.sqrt(3))
    best = np.full(x.shape, 9e9, np.float32)
    cell = np.zeros(x.shape, np.float32)
    for ox in (-1, 0, 1):
        for oy in (-1, 0, 1):
            cx = np.round(qx) + ox
            cy = np.round(qy - .5 * (cx % 2)) + oy
            dx, dy = x - cx * r * 1.5, y - (cy + .5 * (cx % 2)) * r * np.sqrt(3)
            d = np.maximum(np.abs(dy), np.abs(dx) * .866 + np.abs(dy) * .5)
            near = d < best
            best = np.where(near, d, best)
            cell = np.where(near, np.sin(cx * 12.9 + cy * 78.2) * .5 + .5, cell)
    hexes = smooth(best, r * .80, r * .70)
    zone = np.zeros(x.shape)
    patches = (((770, 420, 150, 200, 1), (30, 860, 170, 260, 1), (640, 1150, 230, 130, .8)) if tall else
               ((30, 215, 120, 150, 1), (40, 735, 215, 210, 1), (585, 8, 90, 70, .9), (215, 905, 150, 80, .6)))
    for cx, cy, rx, ry, g in patches:
        zone = np.maximum(zone, g * smooth(np.hypot((x - cx) / rx, (y - cy) / ry), 1.05, .25))
    ink = np.maximum(ink, hexes * zone * (.30 + .40 * cell) * wear(x.shape, 41, .30))

    # Rayones secos y polvo claro.
    scr = smooth(fractal(x.shape, 51, 1.0, (.18, 5.5)), 2.45, 3.1) * .16
    rgb = rgb * (1 - ink[..., None] * np.array((.62, .80, .80)))
    rgb = rgb + scr[..., None] * np.array((.35, .22, .20))
    speck = dots(x.shape, 52, 260, .55)
    rgb = rgb * (1 - speck[..., None] * .75) + np.array((.95, .82, .78)) * speck[..., None] * .75
    # Tinta negra que muerde el margen izquierdo.
    grime = smooth(fractal(x.shape, 53, 1.55) + smooth(x, 95, -40) * 2.5 - .3, 1.75, 2.5) * .55
    rgb = rgb * (1 - grime[..., None] * .8)
    return np.dstack([rgb, alpha * .97])


# --- Brochas --------------------------------------------------------------
def stroke(w, h, seed, pad=(6, 40), bristle=70, tooth=4.5):
    """Silueta de una pasada de brocha seca con la punta deshilachada a la derecha."""
    x, y = grid(w, h)
    shape = x.shape
    rng = np.random.default_rng(seed)
    row = lambda sd, beta: fractal((shape[0], 8), sd, beta)[:, :1]
    col = lambda sd, beta: fractal((8, shape[1]), sd, beta)[:1]
    top = 10 + col(seed, 1.5) * 1.6 + np.abs(col(seed + 1, .3)) * tooth * .55
    bot = h - 10 + col(seed + 2, 1.5) * 1.6 + np.abs(col(seed + 3, .3)) * tooth * .75
    taper = smooth(x, w * .72, w) * 7
    inside = smooth(y - top - taper, -1.2, 1.2) * smooth(bot - taper - y, -1.2, 1.2)
    end = w - pad[1] - bristle * .5 + row(seed + 4, .9) * bristle * .30 + row(seed + 5, 1.9) * bristle * .20
    start = pad[0] + np.abs(row(seed + 6, .7)) * 5
    inside *= smooth(end - x, -2, 2) * smooth(x - start, -2, 2)
    dry = fractal(shape, seed + 7, 1.05, (.30, 6.5))
    hold = smooth(x, w * .50, w - pad[1] * .5)
    inside *= smooth(dry + 2.55 - hold * 3.0, -.3, .3)
    inside = np.maximum(inside * smooth(fractal(shape, seed + 8, .9) + 3.0, 0, .7), 0)

    def spray(r):
        return ((w - pad[1] - bristle * .6 + abs(r.normal(0, bristle * .62))) * S, (h / 2 + r.normal(0, h * .27)) * S)
    return x, y, np.maximum(inside, dots(shape, seed + 9, 46, 1.2, spray) * .95)


def ripple(x, y, x0, x1, base, step=9.5, tall=6, line=1.7):
    """Zigzag fino, como el taco lateral de una cubierta."""
    tri = np.abs(((x / step) % 1) - .5) * 2 * tall
    return smooth(np.abs(y - base - tri), line, line * .4) * smooth(x, x0, x0 + 18) * smooth(x, x1, x1 - 22)


def brush_dark(seed):
    w, h = 460, 92
    x, y, a = stroke(w, h, seed)
    smoke = blur(np.clip(fractal(x.shape, seed + 20, 2.0), 0, 3), 1.5)
    fine = fractal(x.shape, seed + 21, .8)
    lum = .043 + smoke * .040 * smooth(x, w * .95, w * .1) + fine * .006
    rgb = np.dstack([lum * .98, lum, lum * 1.05])
    a = a * (1 - .75 * ripple(x, y, w * .50, w * .84, h - 21))
    return np.dstack([rgb, a * .985])


def tread_print(x, y, x0, x1, mid, tall, seed):
    """Huella de neumático en fuga: nervio central y tacos en espiga."""
    f = np.clip((x - x0) / (x1 - x0), 0, 1)
    v = (y - mid) / (tall * (.62 + .38 * f))
    u = (x - x0) / 15.5
    herring = ((u + np.abs(v) * 1.55) % 1)
    block = smooth(np.abs(herring - .5), .37, .30) * smooth(np.abs(v), 1.0, .93) * smooth(np.abs(v), .10, .17)
    rib = smooth(np.abs(np.abs(v) - .50), .035, .055)
    return block * rib * smooth(x, x0 - 4, x0 + 22) * smooth(x, x1 + 4, x1 - 14)


def brush_red():
    w, h = 460, 92
    x, y, a = stroke(w, h, 610, bristle=84)
    heat = fractal(x.shape, 630, 1.9)
    fine = fractal(x.shape, 631, .8)
    lum = 1 + heat * .055 + fine * .03
    bright = smooth(x, w * .34, w * .62)
    rgb = np.dstack([(.80 + .15 * bright) * lum, (.075 + .035 * bright) * lum, (.095 + .045 * bright) * lum])
    pr = tread_print(x, y, w * .44, w * .90, h * .5, 27, 1) * wear(x.shape, 640, .20)
    rgb = rgb * (1 - pr[..., None] * np.array((.36, .62, .60)))
    return np.dstack([rgb, a])


# --- Huella y salpicadura detrás del logo ----------------------------------
def blocks(x, y, x0, x1, rows, seed, pitch=26, slant=.55):
    """Filas de tacos sueltos, como la huella que deja una rueda con barro."""
    rng = np.random.default_rng(seed)
    out = np.zeros(x.shape, np.float32)
    for r, (mid, tall) in enumerate(rows):
        u = (x - x0 + (y - mid) * slant + r * 9) / pitch
        k = np.floor(u).astype(int)
        f = (u - k) * pitch
        k = np.clip(k - k.min(), 0, 999)
        g = rng.random(1000)
        out = np.maximum(out, (f > 5 + g[k] * 5) * (np.abs(y - mid) < tall * (.40 + .16 * g[(k * 7 + 3) % 1000])) * (g[(k * 3 + 1) % 1000] > .07))
    return out * (x > x0 + fractal((x.shape[0], 8), seed + 1, 1)[:, :1] * 9) * (x < x1)


def splash():
    w, h = 900, 320
    x, y = grid(w, h)
    tilt = (x - w / 2) * .045
    v = y + tilt
    a = blocks(x, v, 34, 330, ((102, 19), (124, 21), (150, 24), (178, 20), (200, 16)), 71)
    a = rough(a, 72, .8, 1.9, .9) * wear(x.shape, 73, .10)
    # Masa negra que sostiene el logo y se deshace en brochazos hacia la derecha.
    n = fractal(x.shape, 74, 1.5, (1.5, .55))
    d = np.hypot((x - 470) / 330, (v - 150) / 78)
    mass = smooth(1.05 - d + n * .16, -.04, .06)
    row = fractal((x.shape[0], 8), 75, .8)[:, :1]
    reach = 795 + row * 46 - np.abs(v - 140) * .45
    dry = smooth(fractal(x.shape, 76, 1.0, (.32, 6)) + 2.1 - smooth(x, 640, 850) * 3.0, -.2, .3)
    fan = smooth(reach - x, -3, 3) * smooth(np.abs(v - 135), 92, 70) * smooth(x, 520, 600) * dry
    low = smooth(1 - np.hypot((x - 560) / 75, (v - 228) / 24) + fractal(x.shape, 77, 1.1) * .22, 0, .15) * .85
    a = np.maximum.reduce([a, mass, fan, low])

    def spray(r):
        return ((700 + abs(r.normal(0, 85))) * S, (135 + r.normal(0, 62)) * S)
    a = np.maximum(a, dots(x.shape, 78, 330, 1.4, spray))
    ink = tint(a, BLACK)
    # Trama de puntos roja.
    p = 7.4
    gx, gy = (x + y) / (p * 1.414), (x - y) / (p * 1.414)
    dd = np.hypot(gx - np.round(gx), gy - np.round(gy))
    size = .47 * smooth(np.hypot((x - 742) / 66, (v - 142) / 74), 1.0, .30)
    tone = smooth(dd - size, .05, -.05) * (size > .06) * wear(x.shape, 79, .05)
    return over(tint(tone, RED * 1.04), ink)


# --- Banda de novedades ----------------------------------------------------
def feed():
    w, h = 1130, 345
    x, y = grid(w, h)                                 # el lienzo empieza en y=780 de la referencia
    wob = blur(fractal(x.shape, 81, 2.4), 6) * 2.4
    top = y + x * .068 - 92 + wob                     # distancia al borde de arriba y al de abajo
    low = y + x * .138 - 379 + wob
    # Huella roja, en hileras de tacos inclinados.
    big = np.zeros(x.shape, np.float32)
    for j, (mid, tall, pitch, slant) in enumerate(((36, 54, 40, .35), (98, 58, 44, -.30), (165, 64, 48, .30), (238, 70, 52, -.3))):
        u = (x + (low - mid) * slant + j * 17) / pitch
        f = (u - np.floor(u)) * pitch
        cut = np.abs((u % 2) - 1) * 10
        big = np.maximum(big, (f > 6.5) * (np.abs(low - mid) < tall / 2 - 4 + cut * .25))
    red = rough(big, 82, .8, 1.7, .9)
    side = x - 968 - (y - 150) * .60                  # borde derecho, en diagonal como el panel
    under = smooth(low, -2, 6) * smooth(-side + fractal(x.shape, 83, 1.2) * 7, -3, 5)
    edge, _ = lugs(y, side + wob, 30, 6, 84, .2, 26, 20)
    under *= rough(edge, 85, .9, 2.0, .9)
    under *= 1 - .9 * smooth(fractal(x.shape, 86, 1.2), 1.55, 1.9)
    tone = 1 + fractal(x.shape, 87, 1.7) * .06
    base = np.dstack([(.60 + .32 * red) * tone, (.055 + .055 * red) * tone, (.065 + .065 * red) * tone, under])
    # Banda negra con tacos por arriba y por abajo.
    up, _ = lugs(x - y * .1, -top - 6, 30, 7, 88, .12, 24, 17)
    dn, _ = lugs(x + y * .2, low - 6, 34, 8, 89, -.3, 20, 24)
    reach = smooth(944 + fractal((x.shape[0], 8), 90, 1.1)[:, :1] * 6 - x, -3, 4)
    band = rough(up * dn * reach, 91, .9, 1.9, .9)
    band *= 1 - .85 * smooth(fractal(x.shape, 92, 1.0) + smooth(top, 26, -10) * .8 + smooth(low, -26, 10) * .7, 1.9, 2.25)

    def spray(r):
        xx = r.random() * 960
        return (xx * S, (84 - xx * .068 - abs(r.normal(0, 10))) * S)
    band = np.maximum(band, dots(x.shape, 93, 260, 1.7, spray))
    lum = .038 + np.clip(fractal(x.shape, 94, 1.9), 0, 3) * .017
    return over(np.dstack([lum, lum * .94, lum * .97, band * .985]), base)


# --- Placa de los iconos y marco de las tarjetas ----------------------------
def plate():
    """Paralelogramo negro con filo dorado y huella a la izquierda."""
    w, h = 170, 124
    x, y = grid(w, h)
    x0, y0, ww, hh, lean = 50, 26, 67, 76, .32       # esquina superior izquierda sin inclinar
    skew = x - (y0 + hh - y) * lean
    left, right, topd, bot = skew - x0, x0 + ww - skew, y - y0, y0 + hh - y
    n = fractal(x.shape, 201, 1.0) * .9
    inside = smooth(np.minimum(np.minimum(left, right), np.minimum(topd, bot)) + n * .5, -.6, .8)
    ink = tint(inside, BLACK)
    worn = wear(x.shape, 202, .25)
    line = np.maximum(smooth(np.abs(right - .8), 2.1, 1.2) * (topd > -4) * (bot > -1.5),
                      smooth(np.abs(bot - .8), 2.1, 1.2) * (left > -2) * (right > -1.5))
    corner = smooth(np.abs(topd - 9), 3.4, 2.4) * smooth(np.abs(right - 11), 8, 7)   # marca dorada de la esquina
    gold = np.maximum(line, corner * .95) * worn
    shade = 1 + fractal(x.shape, 203, 1.2) * .07
    g = np.dstack([.925 * shade, .60 * shade, .175 * shade, gold])
    marks = blocks(x, y, 22, 74, ((50, 7), (62, 9), (76, 9), (89, 7)), 204, 13, .5)
    marks = rough(marks, 205, .6, 1.9, .9) * wear(x.shape, 206, .05)
    marks = np.maximum(marks, dots(x.shape, 207, 26, .8, lambda r: ((18 + r.random() * 50) * S, (66 + r.normal(0, 22)) * S)))
    return over(g, over(ink, tint(marks, BLACK)))


def card():
    """Marco rojo gastado; por dentro, brochazos negros que comen la foto."""
    w, h = 352, 164
    x, y = grid(w, h)
    d = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y))
    n = fractal(x.shape, 301, 1.25)
    m = fractal(x.shape, 302, 1.0, (.4, 3.2))
    corner = np.maximum(smooth(np.hypot(x / 60, (h - y) / 46), 1.1, .25), smooth(np.hypot((w - x) / 74, (h - y) / 40), 1.1, .25))
    eat = 11 + n * 6.5 + m * 3.2 + corner * 24 + smooth(y, 34, 6) * 5
    black = smooth(eat - d, -1.6, 1.6)
    out = tint(black * .97, BLACK * 1.1)
    # Pinceladas grises junto a las esquinas de abajo.
    grey = smooth(m + corner * 2.4, 2.15, 2.6) * smooth(d, 8, 14) * .55
    out = over(tint(grey, (.62, .61, .60)), out)
    frame = smooth(np.abs(d - 2.6), 2.9, 2.0) * wear(x.shape, 303, .33)
    shade = 1 + n * .05
    return over(np.dstack([.90 * shade, .10 * shade, .13 * shade, frame]), out)


# --- Papel gastado para toda la pantalla ------------------------------------
def flecks():
    w, h = 2000, 1125
    global S
    keep, S = S, 1.0
    x, y = grid(w, h)
    rng = np.random.default_rng(101)
    out = np.zeros((*x.shape, 4), np.float32)

    def curl(r):
        """Trazo corto y curvo, como una fibra de pintura."""
        cx, cy = 640 + r.random() * 1360, r.random() * h
        n, a, step = r.integers(4, 20), r.random() * 6.3, 1.5
        bend = r.normal(0, .055)
        wide = .55 + r.random() ** 2.6 * 1.9
        m = np.zeros(x.shape, np.float32)
        for i in range(n):
            a += bend + r.normal(0, .10)
            cx += np.cos(a) * step
            cy += np.sin(a) * step
            rr = wide * (1 - abs(i / n - .45) * .9)
            x0, y0 = int(cx) - 5, int(cy) - 5
            if x0 < 0 or y0 < 0 or x0 + 11 > w or y0 + 11 > h:
                continue
            yy, xx = np.mgrid[y0:y0 + 11, x0:x0 + 11]
            m[y0:y0 + 11, x0:x0 + 11] = np.maximum(m[y0:y0 + 11, x0:x0 + 11], smooth(np.hypot(xx - cx, yy - cy), rr + .7, rr - .4))
        return m
    m = np.zeros(x.shape, np.float32)
    for _ in range(46):
        m = np.maximum(m, curl(rng))

    def where(r):
        return (600 + r.random() * 1400, r.random() * h)
    m = np.maximum(m, dots(x.shape, 102, 150, 1.1, where))
    out = over(tint(m * .92, RED * 1.02), out)
    white = dots(x.shape, 103, 620, .5) * .5
    white = np.maximum(white, dots(x.shape, 104, 300, .75, lambda r: (1240 + r.normal(0, 130), 60 + abs(r.normal(0, 120)))) * .55)
    # Pliegue del papel: quebrado, a trozos y con desconchones; recto y limpio parece un fallo.
    fold = 655 + fractal((8, w), 105, 1.1)[:1] * 2.4
    worn = smooth(fractal((8, w), 106, 1.0)[:1], -.5, 1.4)
    broken = smooth(fractal(x.shape, 107, .35), .1, 1.2)
    crease = smooth(np.abs(y - fold), 1.5, .2) * worn * broken * .5
    chips = dots(x.shape, 108, 900, .62, lambda r: (r.random() * w, 655 + r.normal(0, 3.4))) * worn * .3
    white = np.maximum(white, np.maximum(crease, chips))
    out = over(tint(white, (.93, .90, .86)), out)
    S = keep
    return out


def grain():
    """Grano de película, en un mosaico que se repite sin costura."""
    rng = np.random.default_rng(401)
    n = 256
    f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None])
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((n, n))) * np.exp(-(f / .33) ** 2), (n, n))
    v = .5 + a / a.std() * .17
    return np.dstack([v, v, v])


def tread():
    """Tira de rodadura en espiga que se repite; el CSS la usa de máscara."""
    w, h = 460, 40
    x, y = grid(w, h)
    v = np.abs(y - h / 2) / (h / 2)
    u = x / 23
    block = np.abs(((u + v * .95) % 1) - .5) < .34
    a = (block * (v < .93) * (v > .10)).astype(np.float32)
    chip = smooth(fractal(x.shape, 701, 1.2), 1.35, 1.05)
    a = smooth(blur(a, 1.0) + fractal(x.shape, 702, 1.0) * .07, .42, .58) * chip
    return tint(a, (1, 1, 1))


def dusk():
    """Tinta morada del garaje: margen izquierdo, franja de arriba y tira de abajo."""
    w, h = 2000, 1125
    x, y = grid(w, h)
    cloud, mott, fine = fractal(x.shape, 711, 2.3), fractal(x.shape, 712, 1.35), fractal(x.shape, 713, .8)
    edge = 560 + 430 * smooth(y, 250, 30) + 420 * smooth(y, 800, 1010)
    a = smooth(edge - x + cloud * 62 + mott * 38 + fine * 10, -150, 190)
    a = np.maximum(a * .93, smooth(edge - 40 - x + mott * 60 + fine * 26, -6, 26) * .55)
    # Esquina superior derecha, cortada en diagonal y con la huella de una rueda.
    diag = (x - 1505) * .345 - y
    corner = rough((diag > 0).astype(np.float32), 714, 1.0, 2.2, .9)
    lug, groove = lugs(x, -diag, 46, 8, 715, .5, 16, 60)
    corner = np.maximum(corner, lug * (diag > -20) * wear(x.shape, 716, .35))
    cut = np.maximum(groove * (diag > 6) * (diag < 74), np.abs(diag - 84) < 3.5) * wear(x.shape, 717, .3)
    a = np.maximum(a, corner * .96)
    lum = 1 + cloud * .13 + mott * .08 + fine * .04
    rgb = np.dstack([.150 * lum, .098 * lum, .235 * lum])
    rgb = rgb * (1 - cut[..., None] * .0) + cut[..., None] * np.array((.62, .10, .13)) * .55
    # Huellas oscuras dentro de la tinta.
    for cx, cy, r, sd in ((-560, 610, 700, 1), (330, -520, 760, 2), (640, 1720, 860, 3)):
        d = np.hypot(x - cx, y - cy) - r
        t = np.arctan2(y - cy, x - cx) * r
        rows = np.abs(d) / 46
        print_ = (np.abs(((t / 30 + rows * .9) % 1) - .5) < .33) * (rows < 1) * (np.abs(rows - .5) > .05)
        rgb *= 1 - (blur(print_.astype(np.float32), .8) * wear(x.shape, 720 + sd, .12))[..., None] * .42
    # Rojo pulverizado y trama de puntos en las esquinas izquierdas.
    heat = np.maximum(smooth(np.hypot((x - 10) / 215, (y - 10) / 260) + mott * .10, 1.0, .25),
                      smooth(np.hypot((x + 10) / 330, (y - 905) / 215) + mott * .13, 1.0, .2))
    p = 10.5
    gx, gy = (x + y) / (p * 1.414), (x - y) / (p * 1.414)
    dd = np.hypot(gx - np.round(gx), gy - np.round(gy))
    tone = smooth(dd - .62 * heat, .06, -.06) * (heat > .05)
    red = np.maximum(tone * .9, smooth(heat, .62, .95) * .85) * wear(x.shape, 731, .18)
    speck = dots(x.shape, 732, 620, 1.5, lambda r: (abs(r.normal(0, 300)) * S, r.random() * h * S)) * .9
    red = np.maximum(red, speck)
    rgb = rgb * (1 - red[..., None]) + np.array((.86, .115, .15)) * red[..., None]
    a = np.maximum(a, red * .9)
    ink = dots(x.shape, 733, 420, 1.7, lambda r: ((1500 + r.random() * 500) * S, abs(r.normal(0, 190)) * S))
    ink = np.maximum(ink, dots(x.shape, 734, 260, 1.8, lambda r: ((620 + abs(r.normal(0, 260))) * S, r.random() * h * S)))
    rgb = rgb * (1 - ink[..., None]) + np.array((.11, .07, .16)) * ink[..., None]
    return np.dstack([rgb, np.maximum(a, ink * .9)])


def track(u, v, pitch=30):
    """Huella con dibujo: u a lo largo y v de -1 a 1 a lo ancho."""
    a = np.abs(v)
    block = np.abs(((u / pitch + a * .9) % 1) - .5) < .34
    return (block & (a < .96) & (np.abs(a - .52) > .045) & (a > .06)).astype(np.float32)


def halftone(x, y, heat, p=9.0):
    gx, gy = (x + y) / (p * 1.414), (x - y) / (p * 1.414)
    dd = np.hypot(gx - np.round(gx), gy - np.round(gy))
    return smooth(dd - .62 * heat, .06, -.06) * (heat > .05)


def podium():
    """Fondo de los resultados: asfalto negro con rojo en las esquinas y huellas."""
    w, h = 2000, 1125
    x, y = grid(w, h)
    cloud, mott, fine = fractal(x.shape, 801, 2.3), fractal(x.shape, 802, 1.35), fractal(x.shape, 803, .8)
    lum = .052 * (1 + cloud * .16 + mott * .10 + fine * .07)
    rgb = np.dstack([lum * 1.12, lum * .97, lum])
    # Pasadas anchas de tinta roja oscura, en diagonal.
    across = (x * .5 + y)
    for at, wide, gain, sd in ((330, 170, .60, 1), (1640, 150, .42, 2), (1960, 210, .55, 3)):
        dry = smooth(fractal(x.shape, 810 + sd, 1.1, (.45, 3.2)) + 1.5, -.3, .9)
        band = smooth(np.abs(across - at + mott * 12), wide, wide * .72) * gain * dry
        rgb = rgb * (1 - band[..., None]) + np.array((.235, .028, .036)) * band[..., None]
    # Rojo vivo pulverizado en dos esquinas.
    heat = np.maximum(smooth(np.hypot((x + 20) / 620, (y + 20) / 420) + mott * .08, 1.0, .12),
                      smooth(np.hypot((x - 2030) / 560, (y - 1150) / 390) + mott * .08, 1.0, .15))
    red = np.maximum(halftone(x, y, heat) * .85, smooth(heat, .45, .95) * .9) * wear(x.shape, 821, .15)
    rgb = rgb * (1 - red[..., None]) + np.array((.80, .085, .095)) * red[..., None]
    # Huellas de neumático que cruzan las esquinas.
    for at, sd, dark in ((250, 1, 1), (430, 2, 0), (1755, 3, 0), (1905, 4, 1)):
        v = (across - at) / 1.118 / 38
        u = (x - y * .5) / 1.118
        t = blur(track(u, v), .8) * wear(x.shape, 830 + sd, .30)
        rgb = rgb * (1 - t[..., None] * (.72 if dark else .55)) + np.array((.30, .035, .045)) * (t * (0 if dark else .5))[..., None]
    scr = smooth(fractal(x.shape, 841, 1.0, (.18, 5.5)), 2.6, 3.2) * .10
    rgb = rgb + scr[..., None]
    drop = dots(x.shape, 842, 330, 1.5, lambda r: (abs(r.normal(0, 330)) * S, r.random() * h * S))
    drop = np.maximum(drop, dots(x.shape, 843, 330, 1.5, lambda r: ((w - abs(r.normal(0, 330))) * S, r.random() * h * S))) * .9
    return rgb * (1 - drop[..., None]) + np.array((.83, .10, .11)) * drop[..., None]


def band():
    """Desgaste negro sobre la banda de color de cada piloto."""
    w, h = 1200, 116
    x, y = grid(w, h)
    a = np.zeros(x.shape, np.float32)
    for at, lean, sd in ((8, .16, 1), (104, -.10, 2)):
        v = (y - at + (x - 60) * lean) / 21
        a = np.maximum(a, track(x, v, 25) * smooth(x, 470, 160) * wear(x.shape, 850 + sd, .35) * .42)
    heat = smooth(np.hypot((x - w - 20) / 330, (y - h - 10) / 130), 1.0, .1) * .8
    a = np.maximum(a, halftone(x, y, heat, 6.5) * .22)
    a = np.maximum(a, smooth(fractal(x.shape, 861, 1.0, (.25, 7)) + smooth(x, w * .66, w) * .9 + smooth(y, 40, 0) * .8, 2.5, 3.2) * .30)
    a = np.maximum(a, smooth(x, 420, 0) * .30)
    return tint(blur(a, .7), (.02, .01, .015))


def lane():
    """Rodada gris vertical que se repite por detrás de los autos."""
    w, h = 64, 240
    x, y = grid(w, h)
    return tint(blur(track(y, (x - w / 2) / 29, 24), .7) * .9, (.23, .215, .22))


def skid():
    """Estela de frenada, más tenue hacia la izquierda."""
    w, h = 380, 116
    x, y = grid(w, h)
    dry = smooth(fractal(x.shape, 871, 1.0, (.22, 9)) + smooth(x, 0, w * .8) * 2.4 - 1.0, -.3, .8)
    rows = np.maximum(smooth(np.abs(y - 27), 15, 11), smooth(np.abs(y - 89), 15, 11))
    return tint(rows * dry * smooth(x, 0, 90) * .75, (.30, .285, .29))


PIECES = {
    'podium': podium, 'band': band, 'lane': lane, 'skid': skid,
    'tread': tread, 'dusk': dusk,
    'grain': grain,
    'panel': panel, 'panel-tall': lambda: panel(True), 'plate': plate, 'card': card, 'brush-red': brush_red, 'splash': splash, 'feed': feed, 'flecks': flecks,
    'brush-1': lambda: brush_dark(410), 'brush-2': lambda: brush_dark(460), 'brush-3': lambda: brush_dark(510),
}

if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for name in sys.argv[2:] or PIECES:
        save(folder / (name + '.png'), PIECES[name]())
