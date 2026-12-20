# Plan de desarrollo — Mapa 01 Pacific Coast (Blueprint B)

**Rama:** `feat/m01-pacific-coast` (desde `master`, commit `661aac0`)
**Fuentes:** [especificación técnica del M01](M01_track_spec_pacific_coast_blueprint_b.md),
plano y vista aérea en [`../referencia/`](../referencia/), cuatro vistas
por sector (`sector-01` a `sector-04`), [ficha técnica](../../ficha-tecnica-vehiculos-y-pista.md),
[circuitos.md](../../circuitos.md), [handoff de mapas](../../../ai-workspace/handoffs/antigravity-mapas.md)
y el código de la base (`src/tracks/`, `src/data/tracks/test-track.js`).

**Regla de precedencia:** la tabla numérica de la especificación manda
sobre cualquier medida tomada de las imágenes. Plano y vistas son
imágenes ilustrativas (generadas), válidas para topología, proporciones
y ambiente, no para cotas.

## 1. Tamaño y escala

| Dato | Valor | Fuente |
|---|---|---|
| Escala del motor | 1 unidad = 1 m | Spec §2 |
| Longitud de vuelta (Ruta A) | ~2 520 m; tolerancia de aceptación ±5 % | Spec; ±10 % es el límite de `circuitos.md` |
| Vueltas / duración | 3 vueltas, 3–5 min; vuelta objetivo ~70 s | GDD §4.3 |
| Escala del plano | ~3,6 px/m (los 135 m de la recta ocupan ~483 px) | Medido en el plano |
| Tamaño del plano | ~720 × 405 m | 2 576 × 1 449 px a esa escala |
| Caja del trazado (estimada) | ~650 × 330 m | Lectura del plano, a verificar con el script |
| Terreno (península) | ~900 × 600 m alrededor del trazado | Propuesta |
| Mar | Plano hasta ≥ 1 500 m, con niebla; `far` de cámara ~2 000 m | Propuesta |
| Parrilla | 3 × 4, separación 4,5 m lateral y 8,5 m longitudinal, ~34 m; el MVP usa las 6 primeras plazas | Spec, ficha, decisión 6 vs 12 |

Anchos (spec §2): recta de salida 20 m reduciéndose a 16 m al entrar en
la Curva de Playa; Ruta A 15 m; Ruta B 10,5 m; horquilla 11,5 m;
bermas y pianos 2,0–2,5 m por lado antes del muro. Radios: Curva de
Playa ≈ 34 m, horquilla 13 m, curva final ≈ 48 m. Pendientes: bajada
10 %, subida 11 %; peralte 8–10 % en S4; gálibo de la pérgola ≥ 6 m.

**Discrepancias entre imagen y tabla** (manda la tabla): el dibujo da
una recta de ~24 m de ancho frente a los 20 m de la tabla y una
horquilla de radio visiblemente mayor que 13 m; además repite etiquetas
(`CP2` y `CP8` aparecen dos veces). Y el plano contradice a la
especificación en un punto de fondo, ver 6.1.

## 2. Qué soporta hoy la base y qué falta

La base (`TrackDef` → `bakeTrack` → `Track`) soporta una spline
cerrada con **ancho constante**, superficie por fracción de vuelta,
puertas por fracción, parrilla de filas × columnas, señalización y
props por fracción + offset. El mapa necesita más:

| Necesidad del M01 | Estado en la base | Cambio necesario |
|---|---|---|
| Ancho variable (20 → 16 → 15 → 10,5 → 11,5 m) | `def.width` único; `halfWidth = width / 2` en cada muestra | `widthProfile` por muestra |
| Peralte 8–10 % en S4 | No existe | `banking` por muestra (visual y de adherencia) |
| Pendientes 10–11 % | La `y` de los puntos de control llega a `pointAt`; la pendiente no se expone | Exponer `slope` por muestra |
| Bifurcación Ruta A / Ruta B con empalme | Solo un bucle | `branches` con spline propia, `splitU`/`mergeU` y progreso equivalente |
| Checkpoint condicional (CP4 solo en Ruta B) y 10 puertas | Puertas simples ordenadas | Puertas por ramal, vuelta válida con una de las dos rutas |
| Bermas de 2–2,5 m con grip 0,70 antes del muro | `offTrack` si `\|d\| > halfWidth`; no hay franja lateral | `shoulder` y `wallOffset` por muestra; superficie por franja lateral |
| Pianos con grip 0,90 en curvas | `curb` existe pero por fracción de toda la calzada | Superficie por franja lateral (borde) |
| Asfalto costero (grip 0,95) | No existe | Añadir superficie en `surfaces.js` |
| Muros suaves que deslizan | Solo `clampToTrack` | Muro derivado de `halfWidth + shoulder` |
| Gálibo de la pérgola para la cámara | No existe | Marca `covered`/`clearance` por muestra que lee `CameraRig` |

`Track.js`, `bakeTrack` y `race/` son territorio de jugabilidad
(handoff): **estos cambios se proponen antes de implementarlos**. La
decisión pendiente está en la sección 7.

## 3. Referencias visuales por zona

Las cuatro vistas de sector, la vista aérea real y el plano se
traducen a especificaciones de vista (`src/tracks/view/`). Todo prop
repetido va en `InstancedMesh`; marcas, patrocinadores y banners son
**ficticios** (se leen marcas reales en varias vistas: no pasan).

| Zona | Qué muestra la referencia | Elementos a construir | Colores / materiales |
|---|---|---|---|
| **S1 Salida y recta** (`sector-01`) | Recta ancha con cajones de parrilla blancos y marcas de goma; pared de boxes baja con puertas enrollables y techo claro, carpas y pilas de neumáticos; muro de concreto rojo/blanco con neumáticos; grada cubierta con banderas junto a la meta; pórtico START/FINISH con semáforo; reja y quitamiedos con espectadores en el lado derecho; playa y mar al fondo izquierdo; palmeras altas y roca con selva | Pared de boxes, grada cubierta, pórtico de meta, parrilla 3 × 4 pintada, muro de pits, pilas de neumáticos, quitamiedos y reja, palmeras de hilera, farolas cada 25–30 m | Asfalto `#2C3035`, hormigón claro, rojo/blanco en pianos |
| **S2 Bifurcación** (`sector-02`) | Gore en V con chevrones pintados y flechas de suelo; barriles amarillos en la punta; dos pórticos «RUTA A – PRINCIPAL» y «RUTA B – ATAJO GÁLIBO 6,0 m»; carteles marrones en la punta; acantilado de caliza con selva entre las dos rutas; **arco natural de roca sobre el mar** junto a la Ruta B; quitamiedos al borde del acantilado; arena de escape en el exterior de la Ruta A | Separador con barriles instanciados, chevrones y flechas como decals, pórticos, **arco de roca (hero asset)**, acantilado modular, quitamiedos de acantilado, mirador | Roca `#A89F8D` con vetas `#7D7465`, asfalto costero `#464B4F`, amarillo de barriles |
| **S3 Frenada y horquilla** (`sector-03`) | Horquilla ancha con isla central de roca y césped rodeada de quitamiedos y comisarios; muros de neumáticos rojo/blanco en el exterior con gran zona de grava y huellas; carteles de chevrón rojo/blanco en la roca; **carteles de distancia 130 m / 100 m / 10 m** antes de la curva; mirador con público sobre el acantilado; mar a la derecha; muro de concreto y reja en el interior | Muro de neumáticos instanciado, zona de recuperación en grava/arena compactada, carteles de frenada, isla con quitamiedos, mirador, rocas de orilla | Grava `#BFA582`, rojo/blanco, roca estratificada |
| **S4 Curva final peraltada** (`sector-04`) | Curva a la derecha con peralte, piano rojo/blanco interior, quitamiedos y reja exterior con pila de neumáticos y playa/mar a la izquierda; flechas pintadas `>>>` marcando la trazada; grada y pórtico de meta visibles al fondo; ladera de roca con reja y espectadores a la derecha; luz de tarde (sombras largas y cálidas) | Calzada con `banking`, flechas de suelo, quitamiedos, gradas pequeñas, ladera de roca, farolas | Arena `#E5CFA3`, césped `#3B5E2B`/`#4A6B33`, rojo/blanco |
| **Conjunto** (vista aérea real y plano) | Península con playa a ambos lados, agua turquesa, rompientes con espuma, parking y camiones dentro del bucle, selva interior entre rutas, zonas de arena de escape, accesos exteriores (no se modelan) | Terreno único con mezcla de 3 texturas, mar con degradado y espuma, playa con transición húmeda, relleno de selva entre rutas | Turquesa `#4AC3C8` → `#1A8FA3` → `#0E4B68` |

**Iluminación y cámara:** una luz solar direccional baja-media con tono
cálido (la vista de S4 es de tarde), sombras solo del sol, entorno
IBL tropical, tone mapping fílmico. Las capturas de aceptación se
toman con la cámara de persecución real, no desde arriba.

## 4. Trazado: digitalización

1. Calibrar el plano con la recta de 135 m (`~3,6 px/m`) y extraer la
   línea central de Ruta A y de Ruta B, más sus puntos de unión.
2. Ajustar los puntos de control hasta que un script (`tools/`) mida
   sobre la spline horneada: longitud, radio mínimo de cada sector,
   pendientes, tramos rectos y anchos contra la tabla de la sección 1.
3. Distribuir las 10 puertas (`CP1`–`CP10`) y los puntos de
   potenciador (2 nitros y 1 escudo en Ruta A, 1 nitro a la salida de
   S4).
4. La altura se modela con la `y` de los puntos de control para la
   bajada del 10 % y la subida del 11 %.

## 5. Paquetes de trabajo

| # | Paquete | Entrega | Depende de |
|---|---|---|---|
| WP1 ✅ | Digitalizar el trazado y verificarlo | `src/data/tracks/pacific-coast.js` (borrador de spline) y `tools/` con mediciones contra la tabla | Rama (hecho) |
| WP2 ✅ | Ampliar el contrato del mapa | Propuesta de cambio a `TrackDef` y `bakeTrack` (sección 2) | Decisión 7.2 |
| WP3 ✅ | `TrackDef` completo + validación + pruebas | Datos, esquema, pruebas de longitud, puertas y parrilla | WP1, WP2 |
| WP4 ✅ | Selección de mapa en la composición | `?track=pacific-coast` en `Game.js` | WP3 |
| WP5 ✅ (base) | Calzada, pianos, bermas, marcas, muros | Malla de pista con perfil de ancho y peralte | WP2, WP3 |
| WP6 | Terreno, mar, playa | Malla única, shader ligero de agua, espuma | WP3 |
| WP7 | Vegetación, rocas, props de seguridad | `InstancedMesh` por familia | WP5 |
| WP8 | Estructuras | Boxes, gradas, pórtico, pérgola, mirador, arco de roca | WP5 |
| WP9 | Señalización sutil 16.2, potenciadores y obstáculos | Datos y vista: flechas, marcas, carteles de frenada, balizas | WP3, WP5 |
| WP10 | Verificación | Vuelta completa del auto de la base, simulación de 6 IA en Node, capturas con cámara de persecución, presupuesto | Todos |

## 5.1 Estado de implementación (rama `feat/m01-pacific-coast`)

**Hecho (WP1–WP9, primera pasada de arte):**

- **Contrato** (`bakeTrack`, `Track`, `schemas`, `contracts`): `widthProfile`,
  `bankingProfile`, `shoulder`, `curbs`, `escapes`, `branches` (Ruta B con
  progreso equivalente e histéresis), `terrain` (`cell`, `margin`,
  `seaLevel`), `zones`; superficies `coastal` y `shoulder`; `Collision`
  coloca el muro tras la berma de cada lado.
- **Trazado sobre el plano:** `tools/m01-layout.js` recorre los vértices
  del plano (píxeles, espejados para que la recta salga al este y los
  boxes queden a la izquierda) con empalmes circulares de radio exacto
  (Playa 34 m, final 48 m, horquilla 13 m). Escala 2,05 px/m para respetar
  la longitud de la especificación (a 3,6 px/m el dibujo mide 1 540 m).
  `tools/gen-m01.js` genera `src/data/tracks/pacific-coast.js` (cota,
  ancho, peralte según el sentido de cada curva, pianos, escapes, CP1–CP10,
  props, zonas y señalización); no se edita a mano: `npm run gen-m01`.
- **Medidas logradas:** longitud 2 515,8 m; radio mínimo 12,8 m; pendiente
  ≤ 11,5 %; peralte 8–9 %; ancho 20 → 16 → 15 → 11,5 → 20 m; Ruta B 10,5 m
  y ≈ 45 m más corta que la A (472 m entre bifurcación y convergencia).
- **Entorno (WP6):** HDRI `victoria_sunset` (iluminación de entorno, cielo,
  dirección del sol y color de niebla sacados del propio HDRI), tone
  mapping ACES, isla de costa irregular con acantilados y playa, mezcla
  hierba/roca/arena en shader (roca triplanar), mar con color por
  profundidad, espuma de orilla y oleaje por normal map procedural.
- **Calzada y bordes:** asfalto PBR (`asphalt_track`, `worn_asphalt` en la
  Ruta B), pianos y barreras de hormigón, bermas de grava; UV en metros.
- **Props (WP7):** muros de neumáticos rojo/blanco en horquilla, curva de
  S4 y curva peraltada; barriles en la punta de la bifurcación; palmeras
  (tronco con corteza PBR y hojas con alfa) y selva instanciadas; rocas
  costeras; farolas en la recta de meta.
- **Estructuras (WP8):** pórtico de meta, pórtico de bifurcación (rótulos
  Ruta A / Ruta B ATAJO 6,0 m), pérgola sobre la Ruta B (gálibo ≥ 6 m),
  arco de roca sobre la Ruta B, boxes, gradas con público, carpas y
  miradores. El terreno se aplana bajo las estructuras grandes.
- **Señalización (WP9):** carteles 130/100/10 m, flechas de bifurcación,
  chevrones del gore, flechas pintadas de S4, marcas de frenada,
  casillas de parrilla, línea de meta a damero, banners de patrocinadores
  ficticios y potenciadores (2 nitro + 1 escudo en la Ruta A y 1 nitro a
  la salida de S4, solo visuales).
- **Presupuesto medido:** ≈ 100–115 draw calls y ≈ 450–520 k triángulos
  (presupuesto 300 draw calls y 600 k). Los mapas se reducen al cargar
  (canvas) para respetar los 160 MB de texturas en GPU; la conversión a
  KTX2 queda pendiente.
- **Comprobación:** `tests/m01.test.js` (especificación),
  `tests/m01-drive.test.js` y `npm run drive-lap`: la flota de 6 autos da
  la vuelta por la Ruta A y el Hot Hatch también por la B (A ≈ 87 s,
  B ≈ 85 s). Con `?debug=1` queda `__game.teleport(s,d,ramal)`.

**Desviaciones respecto a la especificación / el plano:**

- El bounding box del circuito es ≈ 915 × 480 m (el plano a su escala
  nominal sugiere ≈ 650 × 330 m con 1 540 m de longitud). Se escaló el
  plano para cumplir la longitud de la especificación; la topología y el
  orden de zonas son los del plano. Radios y anchos van en metros.
- La Ruta B es el arco corto por el lado de los acantilados y la A el
  desvío interior; la diferencia de tiempo (≈ 2,5 s) deja la B como
  atajo con riesgo, a validar en el balance de Fase 4.
- Los binarios de `public/assets/m01/` (≈ 46 MB) no están en el
  repositorio todavía: sin ellos el mapa cae a colores planos (ver
  `public/assets/CREDITS.md` y `plan-assets-m01.md` para re-descargarlos).

**Pendiente:** conversión a KTX2, LOD de árboles, estudio de aspecto de
palmeras y árboles (hoy son formas estilizadas), pit lane y parking
interior, aviso de gálibo, WP10 con 6 IA y CP en `RaceManager` (los datos
CP1–CP10 y CP4 en la Ruta B ya están en el `TrackDef`).

## 6. Aceptación

Cubre la sección 10 de la especificación y el handoff:

- [x] `npm run validate-data` y `npm test` en verde con M01 incluido.
- [x] Longitud dentro de ±5 % de 2 520 m; radios, pendientes y anchos
      dentro de la tabla.
- [x] Parrilla 3 × 4 sin colisiones; 6 plazas del MVP dentro del asfalto.
- [x] Ruta A y Ruta B transitables sin saltos en el conteo de vueltas ni
      en la posición al converger.
- [ ] Cámara de persecución sin cortes bajo la pérgola (gálibo ≥ 6 m).
- [x] Muros suaves: se desliza sin quedar atrapado (0 toques de muro con el piloto; atasco no reproducido en la flota).
- [ ] 6 IA completan 3 vueltas sin atascarse en la horquilla ni en la
      convergencia.
- [ ] Presupuesto: ≤ 120–150 draw calls en la vista del mapa (spec §9.7)
      dentro del tope global de 300; 60 FPS en el equipo de referencia.
- [ ] Todo prop repetido en `InstancedMesh`; sin texturas fotográficas;
      `dispose()` al salir de la escena.

## 7. Decisiones que necesito del director

1. **Sentido de la vuelta.** La especificación (S1 recta → Curva de
   Playa a la izquierda → S2 → S3 → S4 a la derecha → meta) y la vista
   `sector-01` (curva a la izquierda tras la recta) apuntan a un
   sentido; las flechas y numeración `CP` del plano pueden leerse en el
   contrario. Recomendación: **seguir el texto de la especificación y
   las vistas de sector**, usando el plano solo para topología y
   proporciones.
2. **Extensión del contrato** (sección 2). Recomendación: aprobar
   `widthProfile`, `banking`, `slope`, `branches`, `shoulder`/muro
   derivado y superficies por franja lateral, ejecutados por quien
   lleva `Track.js`, `bake/` y `race/`, con pruebas, sin cambiar la
   simulación de vehículos.
3. **Actualizar `circuitos.md` y el GDD** con las cotas reales del M01
   (ancho 15–20 m, horquilla 13 m, pendientes 10–11 %), que hoy dicen
   14 m, 30–50 m y ≤ 8 %. Recomendación: sí, el M01 es la medida
   registrada.
4. **Alcance de estructuras.** Hero assets (arco de roca, pérgola,
   mirador, pórtico) obligatorios; boxes y gradas simples en el MVP,
   detalle de público como textura o puntos instanciados.
