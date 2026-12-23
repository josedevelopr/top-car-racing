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
| 2026-12-19 | Flota de 6 autos según la biblia de diseño, en vez de los 4 vehículos iniciales del MVP | Documento maestro, secciones 3.1, 3.2 y 17 |
| 2026-12-19 | Paleta del Hot Hatch: manda la biblia (blanco, verde esmeralda, rojo vivo); el plano arena/verde es solo referencia de silueta | Documento maestro, sección 17 |
| 2026-12-20 | D-01: cámara de persecución híbrida (lectura clásica con comportamiento dinámico), sin vista de cabina en el MVP | GDD §5 |
| 2026-12-20 | D-02 (revisada): flota del MVP de **6 autos** de la biblia, **los 6 disponibles desde el inicio**. Sustituye a la versión de 4 autos aprobada ese mismo día y confirma la decisión del director del 2026-12-19; las clases quedan como perfiles de atributos | GDD §7, docs/vehiculos-y-balance.md |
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
| 2026-12-20 | D-04: paleta del Hot Hatch según la biblia; el plano arena/verde es solo referencia de silueta. Equipo y patrocinadores ficticios quedan para el diseñador | GDD §16, ficha técnica |
| 2026-12-20 | D-05: teclado como control del MVP, con abstracción de mando desde el día 1 | GDD §16 |
| 2026-12-20 | D-07: equipo de referencia portátil de gama media con GPU integrada, 1080p, Chrome estable | GDD §16 |
| 2026-12-20 | D-09: Hot Hatch de clase Compact | GDD §16, vehiculos-y-balance |
| 2026-12-20 | La carrera del MVP es de 6 participantes; los 12 autos de la ficha técnica son envolvente geométrica futura, no alcance. Los números y la paleta de cada auto viven en vehiculos-y-balance.md | Ficha técnica, GDD §2 |
| 2026-12-20 | M01 Pacific Coast Blueprint B: el texto de la especificación y las vistas de sector mandan sobre las flechas y numeración del plano en cuanto al sentido de la vuelta (S1 → Curva de Playa a la izquierda → S2 → S3 → S4 a la derecha → meta); el plano es referencia de topología y proporciones | docs/mapas/M01/plan-desarrollo-m01.md |
| 2026-12-20 | Contrato de pista ampliado para el M01: ancho variable, peralte, pendiente, ramas con progreso equivalente, bermas con muro derivado y superficie por franja lateral; sin cambios en la simulación de vehículos | docs/mapas/M01/plan-desarrollo-m01.md §2 |
| 2026-12-20 | Cotas reales del M01 registradas en circuitos.md y el GDD (ancho 15–20 m, horquilla 13 m, pendientes 10–11 %) | docs/circuitos.md |
| 2026-12-20 | M01: hero assets obligatorios (arco de roca, pérgola, mirador, pórtico de meta); boxes y gradas simples en el MVP | docs/mapas/M01/plan-desarrollo-m01.md §7 |
| 2026-12-20 | Hot Hatch: Jose adopta el modelo base Strada ronda 2 (`hot-hatch-strada.glb`) como modelo por defecto del juego y aprueba sus desviaciones blandas de cotas (techo 1445, largo de techo 1440, cintura trasera 965); sube a master junto al M01 Pacific Coast | docs/autos/hot-hatch/strada-base-tecnica.md |
| 2026-12-22 | El juego se replantea partiendo del código de Strada (MIT), con autos y mapas modulares. Sustituye como base al código anterior, que queda en `legacy/` | Director | docs/replanteamiento-strada.md |
| 2026-12-23 | El menú principal sigue la imagen de referencia de Jose: rodadura roja, brochazos negros, iconos en placa y foto de derrape. El mismo estilo se aplica a carga, pausa, garaje, parrilla y resultados | Director | docs/arte-audio-ui.md |
| 2026-12-23 | El auto se elige antes de cada carrera, en un garaje propio según la imagen de referencia de Jose: suelo rojo con el nombre del jugador pintado y un piloto al azar. El nombre se pide al iniciar, se guarda y se puede cambiar | Director | docs/arte-audio-ui.md |
| 2026-12-23 | Los resultados de carrera siguen la imagen de referencia de Jose, en rojo y negro: una banda por piloto con su auto visto desde arriba | Director | docs/arte-audio-ui.md |
