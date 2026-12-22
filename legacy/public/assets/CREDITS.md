# Procedencia de assets de terceros

Política (D-08): solo licencia **CC0** o MIT (código). Cada archivo externo
se registra aquí con fuente, licencia y fecha. Poly Haven publica todo
su contenido bajo CC0 1.0 (https://docs.polyhaven.com/en/faq): uso
comercial permitido, sin atribución obligatoria; no se puede reclamar
autoría ni relicenciar. Los archivos no se modifican al descargarlos
(md5 y tamaño verificados contra la API de Poly Haven).

Descarga: 2026-12-20, desde `dl.polyhaven.org`, por la API pública.

## Mapa 01 — lote 1 (`public/assets/m01/`)

Cada textura son tres JPG: `_diff` (color, sRGB), `_arm` (R=oclusión,
G=rugosidad, B=metal) y `_nor_gl` (normal OpenGL).

| Asset | Res. | Autor/es | Fuente | Licencia | Uso |
|---|---|---|---|---|---|
| `textures/asphalt_track/` | 2K | Dimitrios Savva | https://polyhaven.com/a/asphalt_track | CC0 | Calzada principal |
| `textures/worn_asphalt/` | 1K | Amal Kumar | https://polyhaven.com/a/worn_asphalt | CC0 | Asfalto costero de la Ruta B |
| `textures/coast_sand_04/` | 1K | Rob Tuytel, Dario Barresi | https://polyhaven.com/a/coast_sand_04 | CC0 | Playa y arena de escape |
| `textures/coast_sand_rocks_02/` | 1K | Rob Tuytel | https://polyhaven.com/a/coast_sand_rocks_02 | CC0 | Orilla: arena con rocas |
| `textures/cliff_side/` | 1K | James Ray Cock, Jenelle van Heerden, Dario Barresi | https://polyhaven.com/a/cliff_side | CC0 | Acantilado y arco de roca |
| `textures/rock_face/` | 1K | Greg Zaal, Dario Barresi | https://polyhaven.com/a/rock_face | CC0 | Variación de roca |
| `textures/sandy_gravel_02/` | 1K | Dario Barresi | https://polyhaven.com/a/sandy_gravel_02 | CC0 | Grava de escape (S3) |
| `textures/aerial_grass_rock/` | 1K | Rob Tuytel | https://polyhaven.com/a/aerial_grass_rock | CC0 | Terreno césped/roca |
| `textures/rough_concrete/` | 1K | Dimitrios Savva | https://polyhaven.com/a/rough_concrete | CC0 | Muros, pórticos, boxes |
| `textures/rubber_tiles/` | 1K | Amal Kumar | https://polyhaven.com/a/rubber_tiles | CC0 | Neumáticos |
| `textures/palm_tree_bark/` | 1K | Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/palm_tree_bark | CC0 | Tronco de palmeras |
| `hdri/victoria_sunset_2k.hdr` | 2K | Greg Zaal | https://polyhaven.com/a/victoria_sunset | CC0 | Cielo, luz de tarde e iluminación de entorno |

## Código de terceros

- three.js (`three`, incluidos `Sky`, `Water`, `GLTFLoader`, `KTX2Loader`, pases de
  post-proceso): MIT.

## Vehículos

- Hot Hatch por defecto (`vehicles/hot-hatch-strada.glb`): modelo propio de
  Top Car Racing; su pipeline de generación adapta técnicas de
  **STRADA — Passo Sera** de Leon Lin (@LexnLin),
  https://github.com/Leonxlnx/Strada, licencia MIT (Copyright (c) 2026
  Leonxlnx and Strada contributors). Texto completo de la licencia en
  `assets-source/hot-hatch-strada/CREDITS.md`. Sin assets ni música de Strada.
- `vehicles/hot-hatch.glb` (referencia, no es el modelo por defecto):
  "Rally Hatchback" by vinish.dev (https://vinish.dev/free-3d-models/),
  CC BY 4.0, modificado.
