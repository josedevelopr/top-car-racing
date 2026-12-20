# Estrategia para el estilo realista de los autos

Análisis del 2026-12-20 tras la iteración procedural del Hot Hatch.
Conclusión: el builder procedural por loft tiene un techo de
"semi realista estilizado"; el realismo que busca el juego exige
malla autorada con subdivisión, UVs y texturas PBR, exportada a GLB
(como ya anticipa la spec de producción del Hot Hatch).

## De qué se compone el realismo (en orden de impacto)

1. **Geometría (40%)**: superficies de clase A con curvatura continua,
   paneles con biseles, pasos de rueda recortados de verdad, shutlines.
   Un loft de 10 estaciones no puede dar esto; una malla con
   subdivisión (SubD) modelada sobre el plano, sí.
2. **Materiales y texturas (25%)**: UVs + mapas de color/normal/
   roughness/AO horneados, librea como textura 60-30-10, suciedad
   sutil. Hoy la librea son calcomanías planas sin normal ni AO.
3. **Luz y entorno (20%)**: HDRI real (Poly Haven) en vez de
   RoomEnvironment, sombras suaves, exposición ACES.
4. **Postproceso (10%)**: GTAO/SSAO, bloom contenido, SMAA/TAA,
   viñeta y grano sutiles.
5. **Movimiento (5%)**: suspensión visible, balanceo, polvo/humo.

## Opciones evaluadas

| Ruta | Calidad techo | Control del diseño | Costo/licencia | Riesgo principal |
|---|---|---|---|---|
| A. Procedural Three.js mejorado (skill model-procedural-3d-cars completa) | Semi realista estilizado | Total, paramétrico | Gratis | Techo visual; cada detalle es código |
| B. Blender autorado (humano o script bpy) + GLB | Realista de juego | Total, sobre el plano | Gratis (Blender) | Tiempo de modelado por auto |
| C. Generación IA 3D (Meshy/Tripo/Rodin/Hunyuan3D) desde el plano | Alto en forma, irregular en topología | Bajo: aproxima, no obedece medidas | Suscripción; licencia según plan | Retopología, UVs y pivotes a rehacer; parecido a marcas |
| D. Modelo de tienda (Sketchfab/TurboSquid) adaptado | Alto | Bajo: no es nuestro diseño | Pago por auto; licencia a revisar | No coincide con biblia/spec; dependencia externa |
| E. Híbrida B+A: carrocería GLB autorada + kit común procedural/GLB + librea por textura | Realista de juego | Total | Gratis | Pipeline a construir una vez |

## Recomendación: ruta E, con B como núcleo

- **Blender** (instalable en esta VM, candidato 4.0.2) como taller:
  modelado SubD con espejo sobre las vistas del plano, biseles,
  recorte real de pasos de rueda, UVs y horneado AO/normal.
  El trabajo se versiona: `.blend` en `assets-source/autos/<auto>/`
  y script `bpy` reproducible cuando el paso sea automatizable.
- **Exportación GLB** con la jerarquía y pivotes de la spec
  (`chassis_body`, `wheel_FL`…), optimizado con `gltf-transform`
  (meshopt/Draco + KTX2) y presupuestos LOD0/1/2 de la arquitectura.
- **Three.js** carga el GLB (`GLTFLoader` + decodificadores) y el
  builder procedural queda como fallback y para LOD lejano.
- **Librea por textura** 60-30-10 (máscara RGB) generada desde
  plantillas canvas/Krita: Sunagakure y tricolor sin remodellar.
- **Entorno HDRI** de Poly Haven por circuito + postproceso
  (GTAO, bloom, SMAA) con presupuesto de 60 FPS.
- La **IA 3D (ruta C)** solo como blockout de referencia si un auto
  se atasca; nunca como malla final sin retopología en Blender.

## Skills a crear (custom, en ~/workspace/custom-skills)

1. `blender-vehicle-pipeline`: modelado SubD por script bpy desde
   estaciones/plano, jerarquía y pivotes de la spec, export GLB,
   validación de medidas y presupuestos.
2. `vehicle-livery-textures`: UVs, máscara RGB 60-30-10, decals,
   horneado AO/normal, KTX2.
3. `render-validation`: renders de estudio (Eevee/Three) en las 6
   vistas del plano y comparación lado a lado antes de entregar.

La skill externa `model-procedural-3d-cars` (MengTo, MIT) se adopta
como método de estaciones/puntos duros dentro de la skill 1, no como
ruta de producción final.

## Prueba de concepto propuesta (Hot Hatch)

1. Instalar Blender headless en la VM y crear la skill 1.
2. Blockout SubD del Hot Hatch desde las estaciones actuales,
   render Eevee en hero/lateral/frontal contra el plano.
3. Export GLB con jerarquía de la spec y cargarlo en `preview.html`
   junto al procedural para comparar.
4. Si la silueta convence: UVs + librea Sunagakure/tricolor +
   horneado, y recién ahí repetir el pipeline en los otros 5 autos.
