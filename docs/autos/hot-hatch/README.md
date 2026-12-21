# Vehículo 01 — El Hot Hatch #7

Compacto rally AWD, clase **Compact** (D-09), auto inicial equilibrado.
Estilo: Retro-Modern Rally (Grupo B / Grupo A), semi realista PBR (D-03).

![Plano de referencia](referencia/plano-hot-hatch.png)

## Referencia visual

- [`referencia/plano-hot-hatch.png`](referencia/plano-hot-hatch.png) —
  hoja de diseño del director: vistas superior, lateral, frontal,
  trasera y 3/4. Es la referencia de **silueta, proporciones y
  equipamiento** para lograr el estilo realista del auto.
- La especificación de producción
  [`spec-de-desarrollo.md`](spec-de-desarrollo.md) manda para este
  auto: **librea principal Sunagakure** (arena `#D8C39E`, verde oliva
  `#2F5241`, techo/capó negro mate `#1E1E1E`, acentos `#C8232C`) y
  **alternativa tricolor** de la biblia (D-04), seleccionable con
  `?livery=tricolor` en la vista de diseño.

## Medidas (fuente: vehiculos-y-balance.md)

| Medida | Valor |
|---|---|
| Largo / ancho / alto | 3995 / 1875 / 1465 mm |
| Batalla | 2560 mm |
| Voladizos delantero / trasero | 720 / 715 mm |
| Despeje | 140 mm |
| Rueda | 660 × 245 mm |

## Rasgos a reproducir del plano

- Pasos de rueda ensanchados tipo caja (box flares) en las 4 ruedas.
- Pod de 4 faros auxiliares sobre el paragolpes delantero.
- Toma de aire en el techo y alerón trasero de doble plano con
  placas laterales.
- Faldones guardabarros de goma en rojo, rines multipalo blancos.
- Cabina hatchback con luneta inclinada, pilares en color carrocería
  y cristal oscuro; interior solo como silueta (sin cabina en el MVP).
- Splitter delantero, canards, difusor trasero con aletas y doble
  escape; dorsal blanco #7 en puertas y cola.

## Modelado procedural

Implementación en `src/vehicles/view/buildVehicleMesh.js`: carrocería
y cabina por **loft de estaciones** (secciones transversales a lo
largo del auto, proporciones tomadas del plano), pintura con barniz
(clearcoat), cristal PBR y detalle de paneles/ADN encima. La misma
función genera los otros 5 autos desde su `VehicleDef`; las estaciones
específicas por auto se ajustan cuando cada uno tenga su referencia.

Presupuesto: LOD0 del jugador ≤ 40k triángulos (arquitectura §14);
la malla actual queda muy por debajo, verificado en
`tests/vehicle-mesh.test.js`.

## Vista de diseño y renders

`preview.html?car=hot-hatch&view=hero|front|side|rear|top|chase`
(+ `&livery=tricolor`) monta el auto en estudio para comparar contra
el plano. Renders de la iteración actual en `referencia/render-*.png`.

## Pendiente

- LOD1/LOD2 para rivales y máscara RGB si se quieren más libreas.
- Revisión visual del director en movimiento, desde la cámara de
  persecución real, antes de cerrar la v1.

## Modelo base de tienda (2026-12-20)

A pedido de Jose se buscó un modelo gratuito adaptable. El elegido es
**"Rally Hatchback" by vinish.dev** (https://vinish.dev/free-3d-models/),
**CC BY 4.0**: uso comercial y modificación permitidos con crédito.
Diseño original sin marcas, ruedas separadas `Wheel_FL/FR/RL/RR`,
interior completo y materiales de pintura nombrados.

- Archivo adaptado: `public/assets/vehicles/hot-hatch.glb`
  (simplificado con gltf-transform de 143.816 a ~43k triángulos).
- Adaptación en `src/vehicles/view/loadVehicleModel.js`: escala a las
  medidas de la spec, librea Sunagakure/tricolor por materiales,
  dorsal #7, KAZEKAGE, banner SUNAGAKURE RACING y alerón doble.
- Preview: `preview.html?model=glb` (sin el parámetro, procedural).
- Crédito obligatorio en créditos del juego: "Rally Hatchback" by
  vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0, modificado.
- Pendiente: LOD1/LOD2, box flares más marcados y emblemas de la spec
  en Blender si Jose aprueba esta base.

## Modelo exacto Blender/carKit (2026-12-20)

Modelado a medida en Blender 4.0.2 + carKit (MIT) desde el brief
completo del diseñador
([`brief-completo-diseno-exacto.md`](brief-completo-diseno-exacto.md),
autoridad de medidas; láminas en `referencia/diseno-exacto/`). Cuando
las láminas discrepan del brief (alerón 1620 vs 1460, pod 680/Ø135
vs 820/Ø165, toma 380 vs 260) manda el brief. Los logos Toyota y el
texto basura de IA de las láminas **no** se reprodujeron: solo marcas
ficticias del brief (SUNA LUMEN, KAZE TIRES, SABAKU BRAKES,
SHINOBI OIL).

- Fuente: `~/workspace/carkit/cars/hot-hatch/model.py` (loft desde
  las 15 estaciones del brief + kit completo en `dress()`).
- GLB: `public/assets/vehicles/hot-hatch-carkit.glb` (1,88 MB,
  **49.508 triángulos**, nodos `body`, `wheel_FL/FR/RL/RR`,
  `steering_wheel`). Preview:
  `preview.html?model=glb&file=hot-hatch-carkit`. El loader no le
  superpone la adaptación del modelo de tienda.
- Medidas logradas (asset.json) vs brief: largo 4,020 vs 3,995 m
  (+25 mm de splitter/difusor; el loader lo normaliza a 3,995),
  ancho con espejos 2,075 = brief (carrocería 1,875), alto total
  1,590 = brief (endplates; techo 1,465), batalla 2,560 exacta,
  suelo 0.
- Exactos: estaciones/semianchos, pasos de rueda r380, pod 820 con
  4 ópticas Ø165, alerón doble 1420@1435 / 1460@1545 con soportes
  ±340, toma de techo 460×260 h80, splitter 1820, difusor 1240 con
  4 aletas, escapes Ø105 en ±460, mudflaps rojos 275, rines blancos
  de 15 palos con disco 355 y pinza roja, librea Sunagakure 60-30-10,
  dorsales #7 (puertas/techo/portón), banner, KAZEKAGE, emblema
  reloj de arena y patrocinadores ficticios, jaula roja/buckets/
  arneses tras cristal tintado.
- Aproximados: superficies del loft suaves sin líneas de panel ni
  gaps (sin cutter), cristal opaco tintado en vez de transparente
  (interior como silueta), faros delanteros/traseros como bloques
  ahumados sin óptica interna, franja diagonal como cinta sobre la
  carrocería, sin AO horneado (el bake `--preview` falla en este
  Blender sin OpenImageDenoiser; se entrega el draft).
- Renders: `referencia/render-exacto-{hero,side,front,rear,chase}.png`.

## Pulido visual carKit (2026-12-20)

Pilares A/B/C en color carrocería separando techo negro mate de los
cristales, cristal tintado reflectivo con transparencia leve (se ve
jaula/buckets), líneas de panel (puertas, capó, portón, parachoques)
con manijas, faros con carcasa/reflector/3 proyectores LED/DRL,
box flares con labio plano y remaches, franja diagonal pegada al
flanco hasta la aleta trasera y KAZEKAGE más grande. 57.724
triángulos, medidas del brief intactas (4,020 × 2,075 × 1,590 m).
Sigue aproximado: superficies suaves sin quiebres de panel reales,
sin AO horneado y faros simplificados frente a la lámina.

## Salto a Body+cutter con UV (2026-12-20)

Jose eligió el salto tras el pulido (`ce988f4`). `model.py` se
reescribió con el enfoque Body+cutter de carKit: niveles horizontales
(outlines en planta) derivados de las 15 estaciones del brief
(semiancho/hombro/cintura/techo, con nivel extra en el quiebre de
hombro) y cutter que corta sobre la piel continua:

- Pasos de rueda r380, parabrisas/luneta/ventanillas inset con
  gaskets de goma, faros principales y traseros recortados en la
  superficie, parrilla inset, puertas/capó/portón como paneles
  separados con gap real de 5 mm y flange (nodos `front_left`,
  `front_right`, `hood`, `trunk` con pivotes de bisagra).
- Librea por UV: atlas `decals/livery-atlas.png` en espacio
  paramétrico (theta/t) aplicado a carrocería/puertas/capó/portón
  con capa UV `Decal` (la capa `AO` queda reservada para el bake);
  zonas mate/oliva/rocker como regiones del cutter y decals de texto
  como placas (dorsal #7, banner, KAZEKAGE, emblema, patrocinadores).
  Hoja combinada en `decals/decal-atlas.png`.
- Kit rally del brief intacto. **57.849 triángulos** (≤60k), GLB
  2,06 MB, medidas 4,020 × 2,075 × 1,590 m, batalla 2,560.
- Ganó vs `ce988f4`: quiebres de hombro/cintura y gaps reales en vez
  de tubos sobre loft suave, cristales con gasket, faros integrados
  en la piel y librea texturizada por UV continua entre paneles.
- Sigue aproximado: la silueta aún se lee más redondeada que las
  láminas (el cutter afina paneles, no la forma base), faros
  simplificados y sin AO horneado: el build final con bake AO de
  Cycles (2048, 96 samples, CPU) se intentó dos veces y no avanzó
  en ~8 min en este Blender 4.0.2, así que se entrega el draft.

## Versión base Strada (2026-12-20, rama `feature/hot-hatch-strada`)

Jose ordenó tomar de base STRADA — Passo Sera (Leon Lin, MIT) para
diseñar y construir el Hot Hatch. Auditoría y decisiones en
[`strada-base-tecnica.md`](strada-base-tecnica.md); créditos MIT en
`assets-source/hot-hatch-strada/CREDITS.md` (sin assets ni música de
Strada: se adaptó el método).

- Método: carrocería analítica por curvas longitudinales derivadas de
  las 15 estaciones del brief (ancho/cintura/capó/hombro), superficie
  superior coronada con línea de carácter, flancos con corona de
  puerta/crease/labio de box flare, estaciones con arcos teardrop
  r380 y liner, fairing limitado de la piel, glasshouse por secciones
  con banda cerámica y sellos, detalle como parches paramétricos
  (pod con cartuchos ópticos, parrilla con intercooler, difusor,
  escapes), bevel + weighted normals, AO horneado por vértice
  (sin depender del bake de Cycles), rueda con neumático por lathe
  con canales, disco perforado y pinza roja.
- Fuente reproducible en `assets-source/hot-hatch-strada/`
  (`build_hot_hatch.py` + decals propios), Blender 4.0.2.
  Salida `public/assets/vehicles/hot-hatch-strada.glb`:
  **55.450 triángulos**, 1,36 MB, 48 mallas fusionadas por material,
  nodos `body / wheel_FL/FR/RL/RR / steering_wheel` con pivotes
  exactos de la spec (ejes z +1,2775/−1,2825, ruedas x ±0,797,
  centro y 0,330). Medidas: 4,033 × 2,075 × 1,589 m (largo con
  splitter/escapes; el loader normaliza a 3,995), batalla 2,560.
- Comparación sin reemplazar el modelo por defecto:
  `preview.html?model=glb&file=hot-hatch-strada&view=hero|front|side|rear|top|chase`
  y estudio oscuro tipo Gemini con `&studio=1`.
- Renders Cycles: `referencia/render-strada-standard-{hero,front,side,rear,top,chase}.png`
  y `referencia/render-strada-studio-{hero,side,chase}.png`.
- Lectura honesta: gana vs la cutter en superficie continua con
  highlights estampados, ópticas con detalle interno, interior
  visible tras cristal transparente y AO; sigue aproximado en
  cabina alta/vertical y cuarto trasero tipo losa frente a las
  láminas (la forma base manda y el brief fija cintura/techo),
  gaps como tubos sobre la piel en vez de paneles separados, y
  librea por parches/placas en vez de atlas UV continuo.
  Decisión de Jose: adoptar como modelo del juego, seguir puliendo
  esta base o quedarse con la cutter.
