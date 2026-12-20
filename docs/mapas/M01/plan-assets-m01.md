# Plan de assets externos — Mapa 01 Pacific Coast

Estado: **lote 1 descargado** (2026-12-20, 34 archivos, 45,9 MB, md5 verificado;
registro en `public/assets/CREDITS.md`). Falta convertir a KTX2 e integrar. Dueño: mapas. Cubre la
opción B del debate de estilo: lograr el semi realismo de las referencias
con assets gratuitos de licencia verificable (D-03, D-08). Se apoya en
`plan-desarrollo-m01.md` §3 (referencias por zona) y §5 (WP6–WP9).

## 1. Criterios

- **Licencia:** solo CC0 (o MIT para código). Nada con CC-BY, "royalty
  free" de marketplace ni "free" sin licencia explícita. Cada asset se
  registra en `public/assets/CREDITS.md` con fuente, URL, licencia y fecha.
- **Presupuesto** (arquitectura §14): texturas ≤ 160 MB en GPU, ≤ 300 draw
  calls, 60 FPS. Por eso: texturas 1K (2K solo para la calzada), KTX2 con
  compresión, geometría decimada y `InstancedMesh`.
- **Sin marcas reales:** las referencias muestran logos; los banners y
  patrocinadores son ficticios y se generan por código.
- **Descarga:** cada archivo se pide con nombre, fuente y tamaño; no se
  baja nada sin visto bueno.

## 2. Fuentes y qué cubren

| Fuente | Licencia | Cubre | Notas |
|---|---|---|---|
| [Poly Haven](https://polyhaven.com) | CC0 (FAQ oficial) | HDRI de cielo/entorno, texturas PBR (arena, roca, grava), modelos escaneados (rocas, acantilados), API gratuita | Candidatos vistos: `coastal_cliff_01`, `coastal_cliff_02`, `cliff_side`, `rock_face_01`, `rock_face_03`, `coast_sand_04`, `coast_sand_rocks_02` |
| [ambientCG](https://ambientcg.com) | CC0 1.0 | Materiales PBR: asfalto, hormigón, césped, grava, caucho, metal, pintura | A elegir al navegar; hasta 8K, usaremos 1K–2K |
| three.js (ya instalado, MIT) | MIT | `Sky`, `Water`/`Water2`, `GLTFLoader`, `KTX2Loader`, `DRACOLoader`, `UnrealBloomPass`, `GTAOPass`, `OutputPass` | Sin descarga: viene en `node_modules/three` |
| [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) | CC0, glTF | Árboles, plantas, rocas | **Estilizado**, no realista; útil solo de relleno lejano |
| [Kenney Racing Kit](https://www.kenney.nl/assets/racing-kit) | CC0, glTF | Pista, vallas, carpas, boxes, banderas, vallas publicitarias | **Low-poly cartoon**; choca con D-03. No recomendado salvo referencia de modularidad |

## 3. Cobertura por elemento de las referencias

| Elemento | Cómo se resuelve | Cobertura | Riesgo |
|---|---|---|---|
| Asfalto, pianos, líneas, huellas | Texturas CC0 de asfalto + decals generados por código | Alta | Bajo |
| Arena, grava, césped, roca (terreno) | Texturas CC0 mezcladas por splat en el shader del terreno | Alta | Bajo |
| Cielo, luz de tarde, reflejos | HDRI CC0 + `Sky` de three | Alta | Bajo |
| Mar turquesa con espuma y rompientes | `Water` de three + shader propio de espuma/degradado | Media-alta | Rendimiento en GPU integrada |
| Acantilados y rocas de orilla | Escaneos Poly Haven decimados + textura de roca | Media-alta | Peso de malla: hay que decimar |
| **Arco natural de roca (hero)** | Malla procedural (superficie implícita con ruido, sin repetir) y textura de roca CC0 triplanar con normal; vetas y AO por vértice | Media-alta | Lo más difícil de lograr por código; se valida con la cámara de persecución antes de escalar |
| Quitamiedos, barriles, conos, muros de hormigón | Geometría paramétrica propia + texturas PBR CC0 | Alta | Bajo |
| Pilas y muros de neumáticos | Neumático procedural instanciado + textura de caucho CC0 | Alta | Bajo |
| Pórtico START/FINISH, pórticos de ruta, pérgola | Estructura paramétrica + texturas CC0 + cartelería ficticia | Media | Calidad de "hero" limitada |
| Boxes, gradas, carpas, mirador | Volúmenes paramétricos con textura; público como puntos instanciados | Media | No llegará al detalle de las referencias |
| **Palmeras y selva** | Palmera procedural (tronco curvo con anillos, hojas como láminas curvas con alfa) instanciada con variación; relleno de selva con tarjetas cruzadas y textura de hoja | Media-alta | Se ve bien a distancia de carrera; de cerca pierde frente a un modelo artístico |
| Banderas, banners, patrocinadores ficticios | Generados por código (canvas) | Alta | Bajo |

## 4. Estrategia: código + revestimiento

Los modelos gratuitos realistas de **elementos de circuito y de
vegetación** casi no existen con licencia CC0; lo que hay es estilizado
o de pago. Por eso la regla es la misma que con los muros de neumáticos:
**la forma se genera por código (paramétrica y instanciada) y el
realismo lo da el revestimiento PBR CC0**, la iluminación y el entorno.
Esto además reduce el riesgo de licencias a un único tipo de descarga
(texturas y HDRI) y mantiene el presupuesto de draw calls y memoria.

Quedan dos límites asumidos:

1. **Mirada de cerca:** palmeras y arco de roca procedurales no igualan a
   un modelo hecho por un artista visto a pocos metros; con la cámara
   de persecución y la velocidad del juego, el efecto es aceptable. Se
   comprueba con capturas en el vertical slice.
2. **Textura de hoja:** se genera por canvas o se toma de una fuente CC0
   verificada; si no queda convincente, es la única pieza donde
   compensaría comprar o encargar un asset.

## 5. Primer lote (listo para aprobar)

Todo **CC0**, de [Poly Haven](https://polyhaven.com), consultado por su
API pública (nombres, autores y tamaños reales; **no se ha descargado
nada**). Cada textura son 3 JPG: color (`diff`), mapa empaquetado
AO/rugosidad/metal (`arm`) y normal (`nor_gl`). Rutas destino:
`public/assets/m01/textures/<id>/` y `public/assets/m01/hdri/`.

| # | Asset (id Poly Haven) | Autor/es | Res. | Descarga | Uso en el M01 |
|---|---|---|---|---|---|
| 1 | `asphalt_track` | Dimitrios Savva | 2K | 9,94 MB | Calzada principal (la única en 2K) |
| 2 | `worn_asphalt` | Amal Kumar | 1K | 3,60 MB | Asfalto costero de la Ruta B |
| 3 | `coast_sand_04` | Rob Tuytel, Dario Barresi | 1K | 3,23 MB | Playa y arena de escape |
| 4 | `coast_sand_rocks_02` | Rob Tuytel | 1K | 2,97 MB | Orilla: arena con rocas |
| 5 | `cliff_side` | J. R. Cock, J. van Heerden, D. Barresi | 1K | 2,42 MB | Acantilado y arco de roca (triplanar) |
| 6 | `rock_face` | Greg Zaal, Dario Barresi | 1K | 2,33 MB | Segunda roca, para variar vetas |
| 7 | `sandy_gravel_02` | Dario Barresi | 1K | 2,95 MB | Grava de escape en la horquilla (S3) |
| 8 | `aerial_grass_rock` | Rob Tuytel | 1K | 1,79 MB | Terreno: césped/roca a escala |
| 9 | `rough_concrete` | Dimitrios Savva | 1K | 3,39 MB | Muros, pórticos, boxes, pérgola |
| 10 | `rubber_tiles` | Amal Kumar | 1K | 1,47 MB | Neumáticos y marcas de goma |
| 11 | `palm_tree_bark` | D. Savva, Rico Cilliers | 1K | 5,13 MB | Tronco de las palmeras procedurales |
| 12 | HDRI `victoria_sunset` | Greg Zaal | 2K `.hdr` | 6,70 MB | Cielo, luz de tarde e IBL (costa, carretera, océano) |
| | **Total** | | | **≈ 45,9 MB** | 34 archivos |

Alternativas de HDRI si `victoria_sunset` no convence con la luz de
tarde de S4: `umhlanga_sunrise` (playa y oleaje, 6,2 MB) o `cape_hill`
(colina sobre el océano, 6,4 MB). Opcional, no incluido: `asphalt_pit_lane`
(1K, 2,74 MB) para los boxes de S1.

**Memoria en GPU:** los 45,9 MB son de descarga (JPG). En GPU, sin
compresión, 10 materiales de 1K más la calzada en 2K superarían el tope
de 160 MB. Por eso el pipeline convierte a KTX2 (compresión GPU, ≈ ¼ del
tamaño) y limita las texturas de cada zona; el cargador `KTX2Loader` ya
está en three.js. Tarea técnica incluida en el vertical slice.

## 6. Registro de procedencia (formato)

`public/assets/CREDITS.md`, una fila por archivo:

`archivo | fuente | URL | licencia | fecha de descarga | uso en el juego`

## 7. Decisiones pendientes del director

1. Aprobar **CC0 como única licencia admitida** (cierra D-08).
2. Aprobar el **primer lote** de la sección 5 para descargarlo.
3. Aprobar **código + revestimiento** para palmeras, selva y arco de
   roca, dejando la compra o el encargo solo como plan B si el vertical
   slice no alcanza la calidad de las referencias.

**Estado de integración (2026-12-20):** el lote 1 está cableado en el mapa: `src/render/Assets.js` carga las texturas con reducción por canvas y color plano de respaldo; `src/render/Environment.js` carga el HDRI; los materiales están en `src/tracks/view/materials.js`. Pendiente: KTX2 y el lote 2 (si hace falta).
