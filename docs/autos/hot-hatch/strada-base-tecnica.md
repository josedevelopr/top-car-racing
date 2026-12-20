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
  No reemplaza el modelo por defecto: se compara en `preview.html` con
  `?model=glb&file=hot-hatch-strada`.
- Presupuesto ≤60k triángulos: se recorta el detalle de rueda (sin leyenda
  moldeada ni sipes individuales densos) y el bevel a 2 segmentos.
