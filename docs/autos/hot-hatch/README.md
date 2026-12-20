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
