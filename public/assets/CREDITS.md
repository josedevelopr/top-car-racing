# Procedencia de assets de terceros

Política (D-08): licencia **CC0** o MIT (código); desde el 2026-12-22 Jose
aprobó además **CC BY 4.0** para los modelos de fondo del M01, con el
crédito de esta página reproducido también en la descripción del stream.
Cada archivo externo se registra aquí con fuente, licencia y fecha. Poly Haven publica todo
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

## Mapa 01 — modelos de fondo (`public/assets/m01/models/`)

Pack horneado el 2026-12-22 (`pack.bin` + `atlas.webp`, pipeline en
`tools/m01-models/`): los modelos se diezmaron a presupuesto de fondo, se
fusionaron por material en un atlas compartido, se les retiraron placas y
marcas, y la librea/pintura se aplica por color de instancia. Las personas
llevan la pose horneada y se instancian. Descargados de la fuente oficial
de cada autor; licencia verificada en la página de descarga.

### vinish.dev — CC BY 4.0

Crédito exigido por el autor, con modificaciones indicadas:

- "Dry Van Trailer" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, librea propia, sin placa).
- "Curtainside Trailer" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, librea propia, sin placa).
- "Luton Van" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, sin interior ni placa, librea propia).
- "Executive Sedan" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, recoloreado, sin interior ni placa).
- "Boxy Off-Roader" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, recoloreado, sin interior ni placa).
- "Retro City Car" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (diezmado, recoloreado, sin interior ni placa).
- "Covered Race Grandstand" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (sin suelo ni valla, re-material con hormigón CC0 de Poly Haven).
- "Pit Garage Block" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (recortado a la bahía de boxes, sin coches ni muros de neumáticos, re-material con hormigón CC0 de Poly Haven).
- "Pop-Up Canopy Tent" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (recoloreada por equipo).
- "Timber Pergola" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado (escalada).

### Poly Haven — CC0

| Asset | Autor/es | Fuente | Uso |
|---|---|---|---|
| Covered Car | MP | https://polyhaven.com/a/covered_car | Coche bajo lona junto a boxes (diezmado, textura 1K en el atlas) |
| Barrel_01 | Jorge Camacho | https://polyhaven.com/a/Barrel_01 | Bidones instanciados (variante gris óxido sin marca de peligro, teñidos) |
| Old Tyre | MP | https://polyhaven.com/a/old_tyre | Pilas de neumáticos instanciadas (diezmado) |

### kkyqr — CC0

- "Low Poly Characters: 55 Rigged & Animated 3D People" by kkyqr
  (https://kkyqr.itch.io/low-poly-characters-rigged-animated), CC0 1.0.
  Público sentado/de pie/animando, comisarios con chaleco y mecánicos:
  poses `sentar`/`parado`/`torcer` horneadas y diezmadas a 340–500 tris.

### Microsoft Rocketbox — MIT

- Avatar Male_Adult_01 sentado (animación m_sit_chair_idle_neutral_01)
  junto a los boxes, diezmado, como prueba de estilo realista.
- Personas cercanas (ronda 3, 2026-12-22, commit oficial
  0943055db6ec570bcef9f2c8b41c9e5467c808f9): Construction_Male_01/02/03 y
  Construction_Female_01 como mecánicos y comisarios; Female_Adult_01/03/05
  y Male_Adult_03/04/05 como espectadores cercanos. Poses horneadas desde
  animaciones oficiales Rocketbox (crouch/work/idle/presentation/sit/cheer/
  wave), diezmados a presupuesto cercano y fusionados en el atlas M01.
  https://github.com/microsoft/Microsoft-Rocketbox
- Piloto del garaje (2026-12-23): Construction_Male_05, con el mono, los
  guantes y las botas repintados, casco propio y poses nuevas
  (`tools/driver`, resultado en `public/driver/`).

  MIT License — Copyright (c) 2020 Microsoft. Permission is hereby granted,
  free of charge, to any person obtaining a copy of this software and
  associated documentation files (the "Software"), to deal in the Software
  without restriction, including without limitation the rights to use, copy,
  modify, merge, publish, distribute, sublicense, and/or sell copies of the
  Software, and to permit persons to whom the Software is furnished to do
  so, subject to the following conditions: the above copyright notice and
  this permission notice shall be included in all copies or substantial
  portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT
  WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
  THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
  NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
  LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
  CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH
  THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Mapa 02 — lote de la fase 2 (`public/assets/m02/`)

Descarga: 2026-12-22, desde `dl.polyhaven.org` (34 archivos, 29,5 MB; md5 y
tamaño verificados). Todo CC0.

Las tres texturas van tal cual (`_diff`, `_arm`, `_nor_gl`). Los cinco modelos
**no** se guardan en el repositorio: `tools/m02-models/bake.py` los reduce,
hornea su relieve, tiñe sus fotos con la arenisca del cañón, saca el recorte de
las hojas del fondo negro y los reúne en `models/` (`pack.bin`, `atlas.webp` y
`normal.webp`).

| Asset | Tipo | Autor/es | Fuente | Licencia | Uso |
|---|---|---|---|---|---|
| `models/` ← `namaqualand_cliff_02` | Modelo | Dario Barresi, Rico Cilliers | https://polyhaven.com/a/namaqualand_cliff_02 | CC0 | Pared de bloques en las bocas y al pie de los paredones |
| `models/` ← `namaqualand_boulder_03` | Modelo | Jenelle van Heerden, Dario Barresi | https://polyhaven.com/a/namaqualand_boulder_03 | CC0 | Peñascos |
| `models/` ← `namaqualand_boulder_04` | Modelo | Jenelle van Heerden | https://polyhaven.com/a/namaqualand_boulder_04 | CC0 | Peñascos |
| `models/` ← `namaqualand_rocks_01` | Modelo | Greg Zaal, Jenelle van Heerden | https://polyhaven.com/a/namaqualand_rocks_01 | CC0 | Piedra suelta |
| `models/` ← `wild_rooibos_bush` | Modelo | James Ray Cock, Jenelle van Heerden | https://polyhaven.com/a/wild_rooibos_bush | CC0 | Matorral seco |
| `textures/red_laterite_soil_stones/` | Textura 1K | Amal Kumar | https://polyhaven.com/a/red_laterite_soil_stones | CC0 | Grano de la tierra roja |
| `textures/weathered_planks/` | Textura 1K | Dario Barresi, Dimitrios Savva | https://polyhaven.com/a/weathered_planks | CC0 | Portal de madera |
| `textures/rusty_metal_02/` | Textura 1K | Rob Tuytel | https://polyhaven.com/a/rusty_metal_02 | CC0 | Chapas, silos y depósitos |

## Menú (`public/menu/`, `public/fonts/`)

Todas las imágenes de `public/menu/` son propias: texturas y renders generados
con `tools/menu-art/` a partir de los autos de Strada, y capturas del juego para
las pistas. El suelo de la portada usa `red_laterite_soil_stones` y
`sandy_gravel_02` (Poly Haven, CC0).

- `public/fonts/noto-sans.woff2`: Noto Sans Khmer variable, © 2022 The Noto
  Project Authors, SIL Open Font License 1.1 (texto en `public/fonts/OFL-1.1.txt`).
  Es la copia que distribuye Blender 5.2, sin cambios; el juego usa sus letras latinas.

## Nitro (`public/assets/nitro/`)

- `flame-atlas.webp`: atlas 4×2 armado el 2026-12-23 con las máscaras
  `flame_01`–`flame_06`, `fire_01` y `fire_02` del Particle Pack 1.1 de
  Kenney Vleugels (https://kenney.nl/assets/particle-pack), CC0 1.0 según el
  `License.txt` del pack; reescaladas a 256 px por cuadro y reunidas en un
  solo atlas. Es la llama del turbo en los circuitos.

## Código de terceros

- three.js (`three`, incluidos `Sky`, `Water`, `GLTFLoader`, `KTX2Loader`, pases de
  post-proceso): MIT.
