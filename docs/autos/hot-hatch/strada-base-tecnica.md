# Base técnica Strada para el Hot Hatch (2026-12-20)

Jose ordenó tomar como base **STRADA — Passo Sera** de Leon Lin (@LexnLin),
repo público MIT <https://github.com/Leonxlnx/Strada>, para diseñar y construir
una nueva versión del Hot Hatch #7. Este documento es el único dueño de la
auditoría y de las decisiones de adaptación; la spec y el brief siguen mandando
en medidas y librea.

## Licencia y atribución

- Código, assets originales, generadores procedurales y escenas Blender bajo
  **MIT** (`Copyright (c) 2026 Leonxlnx and Strada contributors`). Reutilizar
  exige conservar el aviso de copyright y de permiso: ver
  `assets-source/hot-hatch-strada/CREDITS.md`.
- La música de Strada tiene licencia aparte y **no se usa**.
- No se copiaron assets ni el diseño de los autos Verona: se adaptó el
  **método** de generación a nuestra spec/brief. Donde el script nuevo sigue
  de cerca una técnica de Strada, el propio código lo comenta.

## Qué hace Strada (auditoría de `art/coachwork.py`, 3.285 líneas)

Los 3 autos (Corsa 6S, Falco R, Strale 82) se generan con scripts Python en
Blender 5.2, en metros, X transversal / +Y frente / Z arriba:

1. **Carrocería analítica, no malla esculpida.** Curvas longitudinales
   (ancho, cintura, capó, hombro, radio de rollo) interpoladas con una
   función tipo Catmull-Rom (`curve()`). La superficie superior (`top()`)
   tiene corona central, línea de carácter sobre el guardabarros y rollo
   hacia la cintura; el flanco (`sideX()`) tiene corona de puerta, crease,
   rocker y labio de arco — el Strale 82 incluso resuelve el *box flare*
   clásico con esa misma función.
2. **Estaciones con arcos teardrop** (`bodyStations()`): el borde inferior
   de la piel sigue el círculo del paso de rueda con retorno enrollado,
   liner y pared interior; los extremos se cierran con tapas soldadas para
   que el highlight no se corte en las esquinas.
3. **Fairing de la piel** (`bodySkin()`): suavizado laplaciano ponderado por
   longitud de arista, con desplazamiento limitado y bordes congelados, más
   mezcla de normales. Es lo que hace que los paneles se lean estampados y
   no facetados.
4. **Glasshouse por secciones** independiente del flanco: parabrisas, techo,
   luneta y cristales laterales como parches paramétricos (`grid()`), con
   banda cerámica negra, sellos y brightwork.
5. **Detalle como parches paramétricos ajustados a la piel** (`onSide`,
   `onTop`, `againstSkin` con BVH): faros como cartuchos con ópticas
   internas, parrilla honeycomb, difusor, escapes con borde enrollado,
   espejos, calipers. Todo pieza pequeña lleva modificador Bevel (3 seg.) +
   Weighted Normal.
6. **Materiales por slots fijos** con Principled: pintura y cristal con
   Coat 0.65 / Coat Roughness 0.115, emisivos para ópticas.
7. **Rueda completa**: neumático por lathe con canales de agua, sipes y
   leyenda moldeada; disco perforado, caliper, llanta forjada de radios
   continuos, buje y tornillería. El caliper va en el knuckle (no gira),
   el resto en el pivot de giro.
8. **AO horneado por vértice** (`bake_shading()`): visibilidad hemisférica
   con BVH, radio finito, suavizado que preserva creases. En el juego viaja
   como atributo de color.
9. **Export propio `.car`** (cuantizado, con LOD "lite"), no GLB. El interior
   (`art/cockpit.py`, 1.648 líneas) usa las mismas primitivas: parches
   paramétricos, tubos, lathe, tapicería por filas.

## Adaptación a Top Car Racing

- Mismo método analítico, curvas derivadas de las **15 estaciones del brief**
  y cotas cerradas (batalla 2.560, vía 1.594, rueda 660×245, ancho 1.875,
  techo 1.465, alto total 1.590 con endplates).
- Blender local es **4.0.2** (Strada usa 5.2): se evitan APIs nuevas
  (`corner_normals`, `surface_render_method`); Coat Weight y Weighted
  Normal existen en 4.0. El export es **GLB estándar** con nodos
  `body / wheel_FL/FR/RL/RR / steering_wheel` y pivotes de la spec, no el
  formato `.car` de Strada.
- Fuente reproducible en `assets-source/hot-hatch-strada/` (script + decals
  propios + créditos). Salida: `public/assets/vehicles/hot-hatch-strada.glb`.
  Se compara en `preview.html` con `?model=glb&file=hot-hatch-strada`.
  **Adoptado por Jose el 2026-12-20 como modelo por defecto del juego**
  (ronda 2, ver abajo): `src/app/Game.js` carga
  `/assets/vehicles/hot-hatch-strada.glb` para el Hot Hatch, sin
  superponer librea ni decals (ya los trae). La versión cutter
  (`hot-hatch-carkit.glb`) y el GLB de tienda (`hot-hatch.glb`) quedan
  en el repo como referencia/comparación en el preview.
- Presupuesto ≤60k triángulos: se recorta el detalle de rueda (sin leyenda
  moldeada ni sipes individuales densos) y el bevel a 2 segmentos.

## Ronda 2: cabina y paneles (2026-12-20, orden de Jose)

Jose eligió seguir puliendo esta versión: cabina y paneles.

- **Greenhouse rediseñado contra la lámina lateral:** parabrisas con más rake
  (base y=-0,92 → cima y=-0,24 en espacio Blender), techo más corto y con
  caída, cristal trasero lateral en cuña, pilar C inclinado y esculpido que
  baja en diagonal hasta el haunch, cintura wedge y hombro trasero abultado
  (haunch) con la puerta recogida para contraste. Cola más recogida.
- **Paneles separados con retorno** (lección de la cutter sobre la piel
  Strada): puerta, capó y portón como receso oscuro de gap + piel de panel
  desplazada + borde enrollado; shutlines de guardafangos/cuarto con receso
  y retorno. Compromiso: no son paneles con espesor real de chapa ni
  bisagras modeladas; es el punto medio que conserva la superficie continua.
- **Librea continua por segmentos:** la franja diagonal y el rocker se
  dibujan en tres segmentos alineados (guardafangos/puerta/cuarto) sobre
  cada panel; los decals laterales, banner, emblema de capó y dorsal de
  techo son parches curvos con UV que siguen la piel, sin placas flotantes.
  No es todavía un atlas UV único de carrocería.
- **Color:** el oliva del script era `#173528`, más oscuro que la spec;
  corregido a `#2F5241`. Renders en AgX (antes Filmic Medium High Contrast,
  que lavaba el arena) y preview Three con exposición 0,95 y sol 2,6
  (antes 1,05/3) para leer el arena `#D8C39E` más fiel bajo ACES.

### Desviaciones blandas del brief (aprobadas por Jose el 2026-12-20 al adoptar el modelo)

El perfil esbelto de la lámina no sale con las cotas exactas del brief; se
aplicó la desviación mínima; Jose la aprobó el 2026-12-20 al ordenar subir el modelo a master y usarlo en el mapa:

| Cota | Brief | Ronda 1 | Ronda 2 |
| :--- | ---: | ---: | ---: |
| Cima del techo | 1465 mm | 1465 mm | **1445 mm** (-20) |
| Largo del techo | 1600 mm (1720→3320) | 1620 mm | **1440 mm** (-160) |
| Fin del techo | 1410 mm @3320 | 1410 mm | **1368 mm @3200** |
| Cintura en eje trasero | 930 mm | 930 mm | **965 mm** (+35) |
| Cintura en eje delantero | 860 mm | 855 mm | 855 mm |

Medidas duras intactas: batalla 2560, vía 1594, rueda 660×245, ancho
1875/2075 con espejos, alto total 1590 con endplates, pivotes de la spec.
