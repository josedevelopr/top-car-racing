# Escaneos del M02 (Red Canyon)

`bake.py` convierte los cinco modelos CC0 de Poly Haven en el pack que carga el
juego (`public/assets/m02/models/`). Autores y licencias en
`public/assets/CREDITS.md`.

## Regenerar

1. Descargar cada modelo en glTF 1k (con sus texturas) en una carpeta por id,
   fuera de `public/`; por ejemplo `temp/m02-src/<id>/`: `namaqualand_cliff_02`,
   `namaqualand_boulder_03`, `namaqualand_boulder_04`, `namaqualand_rocks_01` y
   `wild_rooibos_bush`.
2. Desde la raíz del repositorio (probado con Blender 5.2):

```bash
blender -b --factory-startup --python-exit-code 1 --python tools/m02-models/bake.py -- "$PWD/temp/m02-src" "$PWD/public/assets/m02/models"
```

## Salida

| Archivo | Contenido |
|---|---|
| `pack.bin` | Mallas en formato `TCRM1` (el que lee `src/circuit/models.js`) |
| `atlas.webp` | Color de todos los modelos, 2048×1024 |
| `normal.webp` | Normales horneadas; el canal alfa recorta las hojas |

Los modelos salen con la base en `y=0`. La pared (`cliff`, y su copia ligera
`cliff_lod`) tiene la cara delantera en `z=0` y crece hacia `-z`.

Dónde se coloca cada uno: `src/circuit/canyon/scans.js` (bifurcación y
paredones) y `src/circuit/canyon/tunnel.js` (bocas). La prueba
`tests/red-canyon-clearance.test.js` comprueba que ninguno invada la pista.
