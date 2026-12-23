# Plan de pulido realista — M01 y M02

Fecha: 2026-12-22. Base: `develop-integration/v2.1` (`15cb91f`, mismo código
que `feat/m02-red-canyon`). **Estado: fases 0 y 1 hechas en
`feat/realismo-mapas` (ver §6).**

## 1. Meta y cómo se mide

Acercar los mapas a las imágenes de `docs/mapas/referencia/` (M01) y
`docs/mapas/M02/referencia/` (M02) en composición, materiales, luz y densidad,
a 60 fps en el equipo de referencia (D-07: portátil de gama media con GPU
integrada, 1080p). Las referencias tienen calidad fotográfica; un navegador a
60 fps no las va a igualar píxel a píxel.

Cada fase se acepta comparando 8 vistas fijas, lado a lado con su referencia
(`?map=<id>&test=1`, `window.show(d, 'afternoon', 0, órbita)`):

| Vista | d | Órbita (azimuth, pitch, radius) |
|---|---|---|
| M01 S1 salida | 30 | 0 · 0,22 · 11 |
| M01 S2 bifurcación | 742 | 0 · 0,30 · 13 |
| M01 S3 horquilla | 1668 | −0,5 · 0,75 · 34 |
| M01 S4 curva final | 1895 | 0 · 0,24 · 12 |
| M02 S1 salida | 30 | 0 · 0,20 · 11 |
| M02 S2 bifurcación | 528 | 0 · 0,34 · 14 |
| M02 S3 horquilla | 1466 | −0,45 · 0,42 · 18 |
| M02 S4 puente | 2196 | 0 · 0,20 · 11 |

`/tools/realism/vistas.html` las genera junto a su referencia.

## 2. Diagnóstico

### Causas comunes (las de mayor impacto)

1. **Materiales y luz planos.** El decorado usa color difuso y una luz ambiente
   hemisférica simple. No hay rugosidad ni reflejo por material, ni oclusión
   ambiental general (solo manchas de contacto y algo horneado en rocas del
   M01). Los 11 mapas de oclusión/rugosidad (`_arm`) que descargamos no se
   cargan.
2. **Asfalto** con manchas de ruido, huellas que se cruzan y sin grietas.
   **Pianos** nuevos y muy saturados.
3. **Mallas** de protección que se ven como un velo blanco. **Neumáticos** que
   parecen aros.

### Por mapa

| Mapa | Hoy | En la referencia |
|---|---|---|
| M01 | Rocas facetadas, como papel arrugado | Caliza fracturada con vegetación |
| M01 | Mar plano, sin espuma | Rompiente contra las rocas |
| M01 | Boxes como cajas oscuras | Portones abiertos con interior |
| M01 | Mata en filas repetidas, palmeras oscuras | Selva densa y variada |
| M01 | Desde la salida no se ve el mar; desde la curva final, apenas | Mar y playa visibles |
| M02 | Paredes a franjas lisas | Arenisca en bloques, con repisas y sombras |
| M02 | Mina y silos de color plano | Chapa corrugada oxidada |
| M02 | Camiones que parecen de juguete | Maquinaria minera creíble |
| M02 | Suelo liso y casi sin matorral | Grava, piedras y matas |
| M02 | Silos a un lado; la boca del túnel no se ve desde la bifurcación | Silos al frente; túnel a la vista |

### Fuera de este plan

Los autos. Las referencias muestran un hatchback de rally; en el juego está el
Verona de Strada. El Hot Hatch está en `feat/car-pipeline`, sin integrar.

## 3. Qué necesitamos

### Decisiones

| # | Decisión | Recomendación | Estado |
|---|---|---|---|
| 1 | ¿Se puede cambiar la composición? | Mover decorado sí; trazado y física no | Aprobada |
| 2 | Licencias | CC0 y CC BY 4.0 (como en el M01), sin compras, permiso por lote | Aprobada |
| 3 | Rendimiento | 60 fps en el equipo de referencia con perfil Auto; High y Ultra añaden detalle | Propuesta |
| 4 | Reparto (el anotado en el M01 dice que Mell, de Muse, pule los mapas) | Claude: fases 1 a 3. Mell: M01 después | Aprobada |
| 5 | La regla «modelos gratuitos, no cajas por código» (fijada para el M01) | Aplicarla también al M02 | Propuesta |

El Mac de desarrollo (Apple M4) es más rápido que el equipo de referencia:
alguien tiene que probar en uno así antes de dar una fase por cerrada.

### Herramientas

- **Blender 5.2.3:** ya instalado.
- **Por instalar, con permiso:** `gltfpack` o `@gltf-transform/cli` (niveles de
  detalle y compresión) y KTX-Software (texturas KTX2).
- **Por crear:** un guion que genere las 8 vistas junto a su referencia.

### Assets candidatos

Poly Haven publica todo en CC0. Los nombres salen de su catálogo; peso y
calidad se revisan antes de pedir cada descarga.

| Para | Candidatos |
|---|---|
| Cañón | `namaqualand_cliff_01/02`, `namaqualand_boulder_02–06`, `namaqualand_rocks_01` |
| Costa | `coastal_cliff_01/02/04`, `coast_rocks_01/02/03/05` |
| Matorral | `wild_rooibos_bush`, `searsia_burchellii`, `shrub_01–04`, `grass_medium_01/02` |
| Tropical | `island_tree_01–03`, `fern_02` |
| Cierres | `concrete_road_barrier`, `modular_chainlink_fence` |
| Mina (texturas) | `corrugated_iron_03`, `rusty_corrugated_iron`, `rusty_metal_02`, `metal_grate_rusty` |
| Suelos (texturas) | `red_laterite_soil_stones`, `red_mud_stones`, `red_sand`, `sandstone_cracks`, asfaltos |

Sin candidato CC0 a la vista: camiones mineros y excavadora (buscar en
vinish.dev o Sketchfab con CC BY) y palmeras. El arco natural se ensambla con
las rocas escaneadas. Los modelos de Poly Haven son escaneos pesados: hay que
reducirlos en Blender.

## 4. Fases

| Fase | Contenido | Descargas | Tamaño | Se acepta cuando |
|---|---|---|---|---|
| 0 | Línea base: guion de vistas y medición de draw calls, triángulos y ms | No | Pequeño | Hay capturas y números de partida |
| 1 | Luz y materiales en ambos mapas: `_arm` y normales, luz de cielo, oclusión horneada, sol por mapa, asfalto, pianos, paso tierra-asfalto, mallas | No | Medio-grande | Las 8 vistas mejoran sin perder fps |
| 2 | Muestra: M02 sector 2 a calidad final (roca escaneada, portal, matorral, suelo) y cadena de reducción y compresión | Sí | Medio | Apruebas la vista y cumple fps |
| 3 | Resto del M02: cañón, mina, vehículos, paddock | Sí | Grande | Vistas M02 aprobadas |
| 4 | M01: roca costera, mar con rompiente, vegetación, neumáticos, boxes | Sí | Grande | Vistas M01 aprobadas |
| 5 | Humo, llamas y polvo; niveles de detalle finales; prueba en el equipo de referencia | No | Medio | 60 fps allí |

La fase 2 es la compuerta: si la muestra no convence o no cumple los fps, se
ajusta el enfoque antes de escalar.

## 5. Riesgos

- **Rendimiento:** el M01 ya pasa el presupuesto de la arquitectura (300
  llamadas de dibujo, 600 000 triángulos). Sin niveles de detalle, los modelos
  escaneados no caben.
- **Límite de 16 texturas por sombreador:** el suelo del M01 va en 15 y ya
  falló una vez. Sumar mapas de rugosidad exige agruparlos en arreglos de
  texturas.
- **Peso del repositorio:** ya hay más de 100 MB de binarios. Conviene decidir
  Git LFS antes de la fase 2.
- **Dos agentes en `src/circuit/`:** la fase 1 toca archivos que Muse también
  edita.

## 6. Resultados de las fases 0 y 1 (2026-12-22)

Láminas de antes, después y referencia: [M01](realismo/fase1-m01.jpg) y
[M02](realismo/fase1-m02.jpg).

### Qué cambió

- **Texturas:** se cargan los mapas `_arm`. Relieve, rugosidad y oclusión van
  juntos en el hueco del mapa de normales, sin sumar texturas por sombreador.
- **Luz:** cielo, horizonte y rebote del suelo por mapa, brillo del sol en el
  asfalto y los pianos, y oclusión horneada en el terreno y al pie del decorado
  (`src/circuit/occlusion.js`).
- **Asfalto y pintura:** grano de la foto en lugar de manchas, grietas finas y
  pintura gastada. **Pianos:** desgastados, con desconchones, goma y polvo.
- **Cañón:** tierra más clara con surcos y piedrecillas, paso irregular del
  asfalto a la tierra y paredes en bloques con repisas. Sol más alto
  (elevación 0,74).
- **Mallas:** recorte de alambre fino en lugar de un velo blanco.
- El sol del M01 queda como estaba: bajarlo oscurecía el césped de la
  horquilla.

### Medición en el Mac de desarrollo (M4)

- Llamadas de dibujo y triángulos: sin cambios apreciables.
- Tiempo por cuadro (mediana de 120 cuadros quietos, alternando código anterior
  y nuevo): cerca de 1 ms más, con un ruido entre corridas de ±1 a 2 ms. M01
  de 6–13 a 7–13 ms; M02 de 6–10 a 7–10 ms.
- **No se probó en el equipo de referencia**, donde el coste puede ser mayor.

### Lo que sigue lejos de la referencia

Roca, vegetación, construcciones, vehículos, mar y composición: son las fases
2 a 4. Para la fase 5 queda el coste por cuadro.

## 7. Mejoras del M02 sin descargas (2026-12-22)

Lámina de antes y ahora: [bifurcación y horquilla](realismo/fase1b-m02.jpg).

- **Túnel a la vista:** la boca pasa de unos 450 m a unos 125 m de la
  bifurcación, con su loma de roca y matorral. El trazado no cambia; el tramo
  estrecho y el agarre de la galería se mueven con ella.
- **Roca:** las piezas apoyan en la malla que se dibuja (antes había hasta 3,8 m
  de diferencia), sin bloques en las paredes casi verticales y con derrubio al
  pie.
- **Arcenes:** más paja en corros y un arbusto seco.
- **Neumáticos:** pilas con banda de rodadura, juntas y hueco, con las mismas
  caras que antes.
- **Polvo:** nubes más claras y con textura, que se apartan junto a la cámara.

Frente a la fase 1, en las 4 vistas del M02: 13 a 16 llamadas de dibujo más por
cuadro, triángulos ±2 % y el mismo tiempo por cuadro dentro del ruido.

## 8. Lote de la fase 2 (descargado el 2026-12-22)

Muestra del M02 sector 2. Todo CC0, de `dl.polyhaven.org`, con tamaños según su
API el 2026-12-22: **34 archivos, 29,5 MB**.

| Asset | Formato | Archivos | MB | Uso | Autores |
|---|---|---|---|---|---|
| `namaqualand_cliff_02` | glTF 1k | 5 | 8,38 | Pared de la boca del túnel | Dario Barresi, Rico Cilliers |
| `namaqualand_boulder_03` | glTF 1k | 5 | 3,78 | Bloques | Jenelle van Heerden, Dario Barresi |
| `namaqualand_boulder_04` | glTF 1k | 5 | 3,72 | Bloques | Jenelle van Heerden |
| `namaqualand_rocks_01` | glTF 1k | 5 | 4,80 | Piedra suelta | Greg Zaal, Jenelle van Heerden |
| `wild_rooibos_bush` | glTF 1k | 5 | 2,46 | Matorral seco | James Ray Cock, Jenelle van Heerden |
| `red_laterite_soil_stones` | JPG 1k | 3 | 3,46 | Suelo rojo con piedras | Amal Kumar |
| `weathered_planks` | JPG 1k | 3 | 1,81 | Portal de madera | Dario Barresi, Dimitrios Savva |
| `rusty_metal_02` | JPG 1k | 3 | 1,12 | Chapas y herrajes | Rob Tuytel |

La reducción de las mallas se hace con Blender, ya instalado: esta muestra no
necesita instalar herramientas.

## 9. Fase 2: muestra del sector 2 (2026-12-22)

Lámina con la referencia, antes y ahora:
[bifurcación y boca del túnel](realismo/fase2-m02-sector2.jpg).

- **Roca:** pared de bloques escaneada en las dos bocas, entre las rutas y al
  pie de los paredones, con peñascos, cantos y matorral rooibos
  (`src/circuit/canyon/scans.js`).
- **Portal:** postes gemelos, tornapuntas y doble dintel de tablón, con chapas
  oxidadas en las uniones.
- **Mina:** silos, depósitos y aljibes en chapa oxidada.
- **Suelo:** la tierra roja toma el grano de una foto de laterita.
- **Pack:** `tools/m02-models/bake.py` deja los cinco modelos en 1,6 MB.

### Medición en el Mac de desarrollo (M4)

Frente al commit `f8f54df`, en las 4 vistas del M02 (`tools/realism/vistas.html`):

| Vista | Llamadas de dibujo | Triángulos | Tiempo por cuadro |
|---|---|---|---|
| S1 salida | 243 → 257 | 2,53 → 2,69 M | igual |
| S2 bifurcación | 295 → 346 | 2,64 → 3,21 M | igual |
| S3 horquilla | 198 → 200 | 1,90 → 1,92 M | igual |
| S4 puente | 307 → 315 | 3,05 → 3,11 M | igual |

«Igual» es dentro del ruido (±1 ms) con el panel del navegador oculto. El M01 no
cambia. **No se probó en el equipo de referencia.**

### Lo que sigue lejos de la referencia

- Las laderas lisas del terreno: falta una pared continua de estratos.
- La boca es un portal delante de la loma, no un hueco excavado en la roca, y el
  interior sigue siendo el de vigas.
- Poca vegetación en las laderas.
- Los autos y la composición (túnel a la derecha) no cambian.

## 10. Rocas: pared de estratos (2026-12-23)

![Antes y ahora](realismo/fase2b-m02-rocas.jpg)

### Qué cambió

- **Paredes:** `src/circuit/canyon/strata.js` sigue las curvas de nivel de las
  laderas empinadas. Las capas de más de 4 m salen como bancos de bloques y las
  demás como derrubio con cantos y matas escaneadas. Las capas son las mismas en
  todo el cañón, así que quedan horizontales.
- **Túnel:** las dos bocas tienen sillares a la cara de la roca y los bancos
  pasan por encima de la galería. Se quitaron las dos tandas de escaneos en arco.
- **Material:** vetas que cruzan de un bloque a otro, surcos entre lechos y menos
  facetado. Es un solo material, también para el derrubio.
- **Carga:** construir las paredes suma entre 0,3 y 0,5 s, medido en Node y no en
  el navegador. Son unos 285 mil triángulos en 33 mallas.

### Medición en el Mac de desarrollo (M4)

Frente al commit `37ed934`, en las 4 vistas del M02 (`tools/realism/vistas.html`):

| Vista | Llamadas de dibujo | Triángulos | Tiempo por cuadro |
|---|---|---|---|
| S1 salida | 257 → 280 | 2,69 → 2,85 M | igual |
| S2 bifurcación | 346 → 388 | 3,21 → 3,58 M | igual |
| S3 horquilla | 200 → 227 | 1,92 → 2,18 M | igual |
| S4 puente | 315 → 357 | 3,11 → 3,45 M | igual |

«Igual» es dentro del ruido (±1–2 ms) con el panel del navegador oculto. El M01
carga sin errores; lo nuevo del material compartido solo se compila para la roca
del cañón. **No se probó en el equipo de referencia.**

### Lo que sigue lejos de la referencia

- Los bloques aún se ven angulosos y parejos frente a la roca erosionada y
  redondeada de las imágenes. Donde más se nota es en la salida del túnel, que
  antes tenía un perfil más orgánico.
- Poca vegetación en las repisas y el derrubio apenas se distingue.
- De lejos, en el puente, las capas se leen algo regulares.

