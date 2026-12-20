# Decision log

Cada decisión cerrada se anota aquí con fecha. Lo que no está aquí ni
en el documento dueño del tema todavía es una propuesta.

| Fecha | Decisión | Dónde vive el detalle |
|---|---|---|
| 2026-12-19 | Nombre provisional «nascar-top»; repo `josedevelopr/top-car-racing` (reemplazado el 2026-12-20, ver abajo) | README |
| 2026-12-19 | Documento maestro MVP 0.1 como pauta de alcance y proceso | docs/00-documento-maestro.md |
| 2026-12-19 | Las 10 ideas del hilo de r/gamedev quedan como features a considerar, no como alcance aprobado | Documento maestro, sección 16 |
| 2026-12-19 | La documentación vive en el repo, en `docs/`, versionada con git | README |
| 2026-12-19 | Rama principal: `master`, siempre en estado válido | README |
| 2026-12-19 | Vehículos modelados de forma procedural en Three.js desde tablas de dimensiones propias, método de la skill model-procedural-3d-cars (MIT) recortado a alcance arcade | Documento maestro, sección 17 |
| 2026-12-19 | Vehículo 01 «El Hot Hatch» como primer auto, desde plano borrador del director; marcas y franquicias ajenas del borrador no entran al juego | Documento maestro, sección 17 |
| 2026-12-20 | D-01: cámara de persecución híbrida (lectura clásica con comportamiento dinámico), sin vista de cabina en el MVP | GDD §5 |
| 2026-12-20 | D-02: flota del MVP de 4 autos: Hot Hatch (Compact), Coupé Ligero (Sport), Sedán Turbo AWD (Rally) y Muscle Car (Muscle); GT Europeo y Superauto en cuña quedan para v0.2 o desbloqueables | GDD §7, docs/vehiculos-y-balance.md |
| 2026-12-20 | D-10: el nombre del juego es **Top Car Racing**; sustituye a «nascar-top» y elimina el riesgo de marca. «NASCAR Rumble» sigue citado solo como referencia de diseño | README, GDD §1 |
| 2026-12-20 | D-03: estilo artístico **semi realista** (iluminación PBR, proporciones y materiales creíbles, pintura sólida con barniz, sin texturas fotográficas ni suciedad pesada en el MVP). La conducción sigue siendo arcade. Nivel exacto de detalle por confirmar en el vertical slice (G5) | GDD §13, docs/arte-audio-ui.md |
| 2026-12-20 | Estructura de `src/` aprobada, incluida la adición de `src/render/` y las subcarpetas `*/view/` (T-01) | docs/arquitectura-tecnica.md §3 |
| 2026-12-20 | T-02: simulación a paso fijo de 120 Hz, hasta 8 pasos por frame | docs/arquitectura-tecnica.md §4 |
| 2026-12-20 | T-03: física 2D propia con altura tomada de la pista; sin motor físico externo en el MVP (Rapier solo si la Fase 3 lo exige) | docs/arquitectura-tecnica.md §6.1, §8 |
| 2026-12-20 | T-04: contratos en JSDoc con `tsc --noEmit` como verificación; el código sigue siendo JavaScript | docs/arquitectura-tecnica.md §7 |
| 2026-12-20 | T-05: pista en coordenadas `(s, d)` con bake a arreglos tipados | docs/arquitectura-tecnica.md §6 |
| 2026-12-20 | T-06: librea por máscara RGB con paleta como uniformes, sobre material PBR | docs/arquitectura-tecnica.md §10.1 |
| 2026-12-20 | T-07: dependencias con versión exacta y `package-lock.json` versionado | docs/arquitectura-tecnica.md §17 |
| 2026-12-20 | T-08: pruebas automáticas de arquitectura (imports permitidos, sin ciclos, sin `Math.random` en la simulación) | docs/arquitectura-tecnica.md §13 |
