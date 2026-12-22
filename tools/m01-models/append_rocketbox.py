"""Añade las variantes Rocketbox horneadas al pack/atlas M01 existente.

El atlas crece de 2048x2048 a 2048x4096: la mitad superior conserva las
texturas de la ronda 2 (sus UV se reescalan en v) y la inferior aloja las
texturas de las personas cercanas. Así no hacen falta los originales de
los demás modelos para regenerar el pack completo.

Uso: python3 tools/m01-models/append_rocketbox.py
Entradas: ROCKETBOX_BAKED (def. /tmp/m01-rocketbox-baked) con meta.json+npz
de rocketbox.py. Salida: public/assets/m01/models/{pack.bin,atlas.webp}.
"""
import json
import os
import struct

import numpy as np
from PIL import Image

BAKED = os.environ.get('ROCKETBOX_BAKED', '/tmp/m01-rocketbox-baked')
REPO = os.environ.get(
    'TCR_REPO',
    os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(REPO, 'public/assets/m01/models')
ATLAS_W, ATLAS_H, PAD = 2048, 4096, 6
VERTEX = 24


def decode_pack(path):
    data = open(path, 'rb').read()
    assert data[:5] == b'TCRM1', 'pack no reconocido'
    hlen = struct.unpack('<I', data[5:9])[0]
    header = json.loads(data[9:9 + hlen])
    base = 9 + hlen
    models = {}
    for name, info in header['models'].items():
        verts, bbox = info['verts'], info['bbox']
        raw = np.frombuffer(data, dtype=np.uint8,
                            count=verts * VERTEX,
                            offset=base + info['offset']).reshape(verts, VERTEX)
        qpos = raw[:, 0:6].copy().view(np.uint16).reshape(verts, 3)
        mn, mx = np.array(bbox[0]), np.array(bbox[1])
        pos = mn + qpos / 65535 * (mx - mn)
        nor = raw[:, 6:9].copy().view(np.int8).astype(np.float32) / 127
        uv = raw[:, 10:14].copy().view(np.uint16).reshape(verts, 2) / 65535
        tone = raw[:, 14:17].astype(np.float32) / 255
        tint = raw[:, 17].astype(np.float32) / 255
        gloss = raw[:, 18].astype(np.float32) / 255
        index = np.frombuffer(data, dtype=np.uint16,
                              count=info['indexCount'],
                              offset=base + info['indexOffset']).copy()
        models[name] = {'pos': pos.astype(np.float32), 'nor': nor,
                        'uv': uv.astype(np.float32), 'tone': tone,
                        'tint': tint, 'gloss': gloss, 'index': index,
                        'bbox': bbox}
    return header, models


def encode_model(model):
    pos, nor, uv = model['pos'], model['nor'], model['uv']
    tone, tint, gloss, index = (model['tone'], model['tint'],
                                model['gloss'], model['index'])
    mn, mx = pos.min(0), pos.max(0)
    span = np.maximum(mx - mn, 1e-6)
    qpos = np.round((pos - mn) / span * 65535).astype(np.uint16)
    qnor = np.round(np.clip(nor, -1, 1) * 127).astype(np.int8)
    quv = np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)
    qtone = np.round(np.clip(tone, 0, 1) * 255).astype(np.uint8)
    blob = np.zeros((len(pos), VERTEX), dtype=np.uint8)
    blob[:, 0:6] = qpos.view(np.uint8).reshape(len(pos), 6)
    blob[:, 6:9] = qnor.view(np.uint8)
    blob[:, 10:14] = quv.view(np.uint8).reshape(len(pos), 4)
    blob[:, 14:17] = qtone
    blob[:, 17] = np.round(np.clip(tint, 0, 1) * 255).astype(np.uint8)
    blob[:, 18] = np.round(np.clip(gloss, 0, 1) * 255).astype(np.uint8)
    return blob.tobytes(), index.astype(np.uint16).tobytes(), [mn.tolist(),
                                                               mx.tolist()]


def srgb(c):
    return tuple(min(1.0, max(0.0, v)) ** (1 / 2.2) for v in c)


def main():
    header, models = decode_pack(os.path.join(OUT, 'pack.bin'))
    old_atlas = Image.open(os.path.join(OUT, 'atlas.webp')).convert('RGBA')
    already = header.get('atlas', [2048, 2048])[1] >= ATLAS_H
    atlas = Image.new('RGBA', (ATLAS_W, ATLAS_H), (255, 255, 255, 255))
    atlas.paste(old_atlas.crop((0, 0, ATLAS_W, 2048)), (0, 0))
    # Fuera variantes Rocketbox previas: se regeneran desde el horneado.
    models = {k: v for k, v in models.items() if not k.startswith('rb-')}
    if not already:
        for model in models.values():
            model['uv'][:, 1] *= 0.5

    meta = json.load(open(os.path.join(BAKED, 'meta.json')))
    # Texturas únicas por ruta; cuerpo 448, resto 224 en el atlas.
    images = {}
    for info in meta.values():
        for m in info['materials']:
            path = m.get('image')
            if path and os.path.exists(path) and path not in images:
                size = 448 if m['name'].endswith('_body') else 224
                im = Image.open(path).convert('RGBA')
                im.thumbnail((size, size), Image.LANCZOS)
                images[path] = im
    cells = {}
    x, y, shelf_h = PAD, 2048 + PAD, 0
    for path, im in sorted(images.items(), key=lambda kv: -kv[1].height):
        w, h = im.size
        if x + w + PAD > ATLAS_W:
            x = PAD
            y += shelf_h + PAD
            shelf_h = 0
        if y + h + PAD > ATLAS_H:
            raise SystemExit(f'atlas overflow en {path} y={y}')
        ext = Image.new('RGBA', (w + 2 * PAD, h + 2 * PAD))
        ext.paste(im, (PAD, PAD))
        for dx, dy, box in [(0, PAD, (0, 0, 1, h)),
                            (w + PAD, PAD, (w - 1, 0, w, h)),
                            (PAD, 0, (0, 0, w, 1)),
                            (PAD, h + PAD, (0, h - 1, w, h))]:
            strip = im.crop(box)
            strip = strip.resize((PAD, h) if dy == PAD else (w, PAD))
            ext.paste(strip, (dx, dy))
        atlas.paste(ext, (x - PAD, y - PAD))
        cells[path] = (x, y, w, h)
        x += w + PAD * 2
        shelf_h = max(shelf_h, h + PAD)
    print('atlas', atlas.size, 'texturas Rocketbox', len(cells),
          'usado hasta y=', y + shelf_h)

    for name, info in meta.items():
        d = np.load(os.path.join(BAKED, name + '.npz'))
        pos, nor, uv, mat = d['pos'], d['nor'], d['uv'], d['mat']
        tone = np.ones((len(pos), 3), dtype=np.float32)
        tint = np.zeros(len(pos), dtype=np.float32)
        gloss = np.full(len(pos), 0.12, dtype=np.float32)
        auv = np.tile([2 / ATLAS_W, 2 / ATLAS_H], (len(pos), 1)).astype(np.float32)
        for i, m in enumerate(info['materials']):
            sel = mat == i
            if not sel.any():
                continue
            gloss[sel] = min(1.0, max(0.0, (1 - m['rough']) * 0.5))
            cell = cells.get(m.get('image') or '')
            if cell:
                cx, cy, w, h = cell
                auv[sel, 0] = (cx + np.mod(uv[sel, 0], 1.0) * w) / ATLAS_W
                auv[sel, 1] = 1 - (cy + (1 - np.mod(uv[sel, 1], 1.0)) * h) / ATLAS_H
            else:
                tone[sel] = srgb(m['color'][:3])
        key = np.concatenate([
            np.round(pos * 2000), np.round(nor * 200),
            np.round(auv * 8000), np.round(tone * 255),
            np.round(gloss[:, None] * 255)], axis=1)
        _, first, inverse = np.unique(key, axis=0, return_index=True,
                                       return_inverse=True)
        order = np.argsort(first)
        remap = np.empty(len(first), dtype=np.int32)
        remap[order] = np.arange(len(first))
        verts = first[order]
        assert len(verts) < 65536, (name, len(verts))
        models[name] = {
            'pos': pos[verts], 'nor': nor[verts], 'uv': auv[verts],
            'tone': tone[verts], 'tint': tint[verts], 'gloss': gloss[verts],
            'index': remap[inverse].astype(np.uint16)}
        print(name, 'tris', len(models[name]['index']) // 3,
              'verts', len(verts))

    header = {'version': 1, 'atlas': [ATLAS_W, ATLAS_H], 'models': {}}
    blobs, offset = [], 0
    for name, model in models.items():
        blob, index, bbox = encode_model(model)
        header['models'][name] = {
            'bbox': bbox, 'offset': offset, 'verts': int(len(model['pos'])),
            'indexOffset': offset + len(blob),
            'indexCount': int(len(model['index'])),
            'tris': int(len(model['index']) // 3)}
        blobs += [blob, index]
        offset += len(blob) + len(index)
    hj = json.dumps(header).encode()
    if len(hj) % 2 == 0:
        hj += b' '
    with open(os.path.join(OUT, 'pack.bin'), 'wb') as f:
        f.write(b'TCRM1')
        f.write(struct.pack('<I', len(hj)))
        f.write(hj)
        for b in blobs:
            f.write(b)
    atlas.save(os.path.join(OUT, 'atlas.webp'), quality=88, method=6)
    print('pack.bin', os.path.getsize(os.path.join(OUT, 'pack.bin')),
          'atlas.webp', os.path.getsize(os.path.join(OUT, 'atlas.webp')),
          'modelos', len(models))


if __name__ == '__main__':
    main()
