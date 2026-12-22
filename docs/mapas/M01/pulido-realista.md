# M01 Pacific Coast — pulido hacia el estilo realista

Documento dueño de la lista de puntos a mejorar del mapa M01 y del estado de
cada ronda de pulido. Reparto vigente (Jose, 2026-12-22): Claude crea el mapa
base, Antigravity genera los autos con el pipeline y Mell pule el diseño de
ambos para darles el detalle realista. Este documento cubre solo el mapa; no
se tocan trazado, física, contratos de ruta, gálibo ni los autos.

Rama de trabajo: `feat/m01-pulido-realista` (desde `feat/base-strada`).

**Corrección de Jose (2026-12-22):** camiones/vehículos aparcados, personas,
tribunas y demás estructuras/props «cubo» **no se generan por código** si
pueden tomarse de modelos gratuitos con licencia clara; generarlos procedural
trae problemas de calidad que se quieren evitar. Esas categorías quedan en
pausa hasta validar candidatos (sección «Validación de modelos gratuitos») y
que Jose elija. Lo que sí sigue procedural sin ese riesgo: contacto/AO,
salpicaduras, bordes de calzada y grading/shaders.
La base ya es fuerte: terreno analítico, asfalto fotográfico con goma,
mar por shader, vegetación instanciada y la cadena Optics de Strada
(TAA/bloom/motion blur). Lo que falta para «foto» es acabado cercano:
contacto con el suelo, modelos que no se lean como cubos, personas creíbles
y cohesión de luz. Prioridades: **P0** = se ve en cada vuelta y rompe la
ilusión; **P1** = se ve al pasar cerca; **P2** = atmósfera y remate.

## P0 — Contacto y primer plano

| # | Punto | Qué se ve mal hoy | Cambio que lo acerca a foto | Costo | Estado |
|---|---|---|---|---|---|
| 1 | Contacto/AO al pie de estructuras y props | Boxes, tribunas, camiones, bidones y postes flotan: sin sombra de contacto ni salpicadura | Manchas de contacto (material `skid`) bajo garajes, carpas, camiones, coches, tribunas, miradores, comisarios, bidones, farolas, pérgola y postes de señal; zócalo salpicado en garajes y bloques | ~40 manchas, 1 draw call por sección | **Hecho (ronda 1)** |
| 2 | Contacto al pie de barreras | Guardarraíl, bloques, muros y neumáticos sin oscurecimiento en la base | Franja de contacto continua bajo cada cierre + banda de salpicadura en bloques/muros | 1 draw call por sección | **Hecho (ronda 1)** |
| 3 | Modelos «cubo»: aristas vivas de 90° | Toda pieza grande es una caja con cantos perfectos; ningún objeto real los tiene | Sustituir por modelos gratuitos validados (ver sección propia); no generar por código | Pack 1,84 MB + atlas 0,31 MB | **Hecho (ronda 2)** |
| 4 | Personas de cajas | Público de cajas con cabeza icosaédrica, estático y uniforme | Modelos gratuitos de personas con poses sentado/de pie, instanciados; no generar por código | Masa 340–500 y cercanas 1,6–1,8k tris/persona instanciada | **Hecho (rondas 2–3):** kkyqr masa lejana, Rocketbox primer plano |
| 5 | Bordes asfalto–piano–arcén | Corte limpio entre calzada y arcén | Gravilla/arena arrastrada, línea oscura de contacto y hierba asomando en el shader de calzada | Solo shader | **Hecho (ronda 1)** |
| 6 | Superficies planas perfectas | Hormigón y chapa sin relieve ni suciedad (el comentario de salpicaduras no se aplicaba) | Normal de hormigón perturbando el sólido, churretones verticales y polvo en caras horizontales | Solo shader | **Hecho (ronda 1)** |

## P1 — Detalle cercano por sistema

| # | Sistema | Punto a mejorar | Costo estimado | Estado |
|---|---|---|---|---|
| 7 | Boxes | Marco de boca, interior legible, reflejo en cristal, bajante, climatización | Modelo gratuito o híbrido | **Hecho (ronda 2):** Pit Garage Block vinish por bahías, re-material hormigón CC0 |
| 8 | Boxes | Persiana con lamas y guías laterales, juntas de chapa en fachada, números de box grandes | Bajo | Parcial (ronda 2): puertas/cristal del modelo y carteles de equipo; sin persiana |
| 9 | Tribunas | Asientos y cubierta creíbles | Modelo gratuito o híbrido (asientos instanciados) | **Hecho (ronda 2):** Covered Race Grandstand vinish híbrida; gradas pequeñas procedurales con público kkyqr |
| 10 | Tribunas | Escaleras con barandilla entre sectores, vomitorios, lonas laterales, pantalla con vuelta real | Medio | Pendiente (pasillo central libre de público en la principal) |
| 11 | Camiones | Semirremolque y cabina creíbles de fondo | Modelo gratuito | **Hecho (ronda 2):** Dry Van/Curtainside + Luton vinish con librea propia tras boxes |
| 12 | Coches aparcados | Coches genéricos creíbles de fondo | Modelo gratuito | **Hecho (ronda 2):** 3 coches vinish diezmados + Covered Car CC0 |
| 13 | Coches aparcados | Variedad de siluetas y colores sin marcas reales | Modelos gratuitos | **Hecho (ronda 2):** 4 siluetas, pintura por instancia, sin placas |
| 14 | Neumáticos | Perfil real (banda/hombro/flanco) | Modelo gratuito o híbrido | **Hecho (ronda 2)** en pilas de boxes/pit lane (Old Tyre CC0); muros de neumáticos de barrera siguen procedurales |
| 15 | Neumáticos | Pintura descascarada y variación por pila (hoy color uniforme por instancia) | Bajo: tono por vértice con ruido | Parcial (ronda 2): textura escaneada CC0 con desgaste; sin variación por pila |
| 16 | Guardarraíl | Reflectores rojo/blanco y tornillos en cada poste | Bajo; detalle menor sobre barrera existente | Pendiente |
| 17 | Guardarraíl | Óxido leve en postes, terminales de extremo creíbles, variación de zinc por tramo | Bajo | Pendiente |
| 18 | Señales | Marco perimetral, tornillos y suciedad en el atlas (el contacto en postes ya va en ronda 1) | Bajo | Pendiente |
| 19 | Señales | Retrorreflectancia sutil al pasar, tipografía de marca propia | Bajo (shader/atlas) | Pendiente |
| 20 | Mallas de protección | Revisar umbral alfa a distancia (riesgo de «velo») con capturas | Bajo | Pendiente |
| 21 | Público | Banderas en mano, sombrillas en grada, niños (escala), parejas con pose compartida | Medio | Pendiente (poses sentado/de pie/animando ya en ronda 2) |
| 22 | Comisarios | Chaleco con bandas reflectantes y bandera en mano | Bajo | Parcial (ronda 3): comisarios Rocketbox con chaleco de obra; sin bandera en mano |
| 23 | Vegetación | Especies tropicales: hoy 3 árboles templados teñidos; palmeras solo 3 variantes | Alto: pipeline de flora | Parcial (rondas 4–5): paleta costera profunda, agave/yuca, hoja ancha y helecho gigante instanciados en repisas/orla/miradores, palmeras 5 variantes; los 3 árboles de selva siguen siendo los de Strada teñidos |
| 24 | Vegetación | Transición LOD sin popping (dither/crossfade) y densidad por perfil gráfico | Medio | Parcial (ronda 5): densidad de flora cercana por perfil (Low ~0,76×, Auto 1×, High/Ultra 1,28× en conteo y radio); crossfade de LOD pendiente |
| 25 | Terreno | Microdetalle cercano: piedras, raíces, hojarasca, arena compactada; celda de 3,2 m se lee «inflada» en taludes | Medio-alto | Parcial (rondas 4 y 6): césped/arena/grava multi-escala con normales CC0, parches secos/tierra por pendiente y orientación, escapatorias con rastrillado/rodadas orientadas y guijarros instanciados; geometría de talud sin cambiar |
| 26 | Costa/mar | Precisión de rompiente junto a rocas y playas estrechas; espuma con deriva | Medio (shader) | Pendiente |
| 27 | Rocas | Más variantes cercanas y estratos coherentes con el acantilado | Medio | Parcial (rondas 4 y 6): caliza cálida, estratos/grietas/musgo/humedad, relieve y afloramientos instanciados en ladera abierta/moderada; variantes geométricas nuevas pendientes |

## P2 — Atmósfera, rendimiento y cohesión

| # | Punto | Nota | Estado |
|---|---|---|---|
| 28 | Grading por sector contra referencias `docs/mapas/referencia/sector-*.jpeg` | Necesita capturas fijas antes/después | Parcial (ronda 4): materiales naturales contra referencias de Jose, capturas antes/después en bifurcación, horquilla y detalle |
| 29 | Bruma marina y contraste de cabos lejanos | Shader de cielo/mar | Pendiente |
| 30 | Reflejo húmedo opcional en zonas concretas | Sin convertir el circuito en espejo | Pendiente |
| 31 | Perfiles gráficos con densidad real (flora, terreno, sombras, reflejos) | Hoy solo resolución/sombra/probe | Parcial (rondas 5–6): la flora cercana (incl. mata seca y guijarros) escala con el perfil vía `verge`; terreno/sombras/reflejos sin densidad propia |
| 32 | Medición de draw calls, tris por pase, carga y FPS por perfil | Ronda de evidencia | Pendiente |
| 33 | Carga por mapa y poda de assets de Passo Sera no usados en circuito | Peso de primera carga | Pendiente |
| 34 | Cohesión mapa+autos: misma exposición, contacto de neumático, reflejos cúbicos con paleta del circuito | Cuando entre la flota propia | Pendiente |
| 35 | Hora/clima variables | Solo tras cerrar el look seco | Pendiente |

## Validación de modelos gratuitos (2026-12-22)

Pedido de Jose: antes de generar por código camiones, personas, tribunas y
estructuras, validar si pueden tomarse de modelos gratuitos. Verificado en la
página de cada candidato. **Jose aprobó la alternativa recomendada por
categoría el 2026-12-22** y la ronda 2 la integró (ver «Rondas»): vehículos
vinish.dev CC BY + Covered Car CC0, masa de público kkyqr CC0 con un avatar
Rocketbox MIT sentado junto a boxes como prueba de estilo, tribuna/boxes
híbridos vinish con re-material de hormigón CC0, carpa/pérgola vinish,
bidones/neumáticos Poly Haven CC0 y guardarraíl/vallas procedurales.
Créditos completos en `public/assets/CREDITS.md`; pipeline reproducible en
`tools/m01-models/`.

Conclusión: sí hay modelos gratuitos utilizables, pero no existe un pack
CC0 realista y ligero que resuelva todo. La fuente dominante es
**vinish.dev (CC BY 4.0, GLB en metros, diseños genéricos sin marcas)** —la
misma del GLB «Rally Hatchback» ya en el repo—, con el coste de que sus
vehículos realistas pesan 100k–245k tris y hay que decimarlos para fondo.
**Poly Haven (CC0)** aporta props PBR escaneados excelentes. Kenney/Quaternius
son ligeros y CC0 pero low-poly/toy: chocan con el look realista de cerca.
Ojo licencias: Quaternius publicó en 2026 una licencia QAL que prohíbe
redistribuir los assets sueltos (problema en repo público) y Mixamo prohíbe
distribuir los ficheros crudos; CC BY exige crédito en el juego y en la
descripción del stream, indicando modificaciones.

### Camiones y vehículos aparcados

| Candidato | Licencia | Formato / tris | Estilo | Adaptación |
|---|---|---|---|---|
| [Dry Van / Curtainside Trailer](https://vinish.dev/free-3d-models/truck-trailers) | CC BY 4.0 | GLB, 33k–100k tris, 1,2–3,7 MB | Realista, remolque 13,6 m sobre patas | Decimar a 15–30k, simplificar ruedas, librea propia en el lateral |
| [Semi Trucks completos](https://vinish.dev/free-3d-models/semi-trucks) | CC BY 4.0 | GLB, 133k–245k tris | Realista, sin marcas | Solo 1–2 «héroe», sin interior, diezmados |
| [Panel/High-Roof/Luton Van](https://vinish.dev/free-3d-models/vans) | CC BY 4.0 | GLB, 104k–126k tris | Realista, sin logos | Quitar interior y rótulos, decimar a 15–25k |
| [Pickups y SUV](https://vinish.dev/free-3d-models/pickups-and-suvs) | CC BY 4.0 | GLB, 144k–164k tris | Realista | Ídem; Work Pickup encaja en paddock |
| [Realistic Cars](https://vinish.dev/free-3d-models/realistic-cars) | CC BY 4.0 | GLB, 115k–176k tris | Realista, interior completo | 2–3 diezmados y recoloreados cerca de boxes |
| [Covered Car](https://polyhaven.com/a/covered_car) | **CC0** | glTF/FBX, ~12,6k tris, PBR real | Coche bajo lona, realista | Usar 1K; perfecto junto a boxes, no repetir mucho |
| [Kenney Car Kit](https://kenney.nl/assets/car-kit) | **CC0** | GLB, ~2k tris | Low-poly toy | Solo fondo lejano/LOD |
| [Truck Trailer (Sketchfab)](https://sketchfab.com/3d-models/truck-trailer-cd9a5677626f4b648a4a3b1e0d9ca5b9) | CC BY (confirmar versión al descargar) | 7,6k tris | Game-ready PBR según ficha | Alternativa ligera; revisar logos |

**Decisión recomendada:** modelo gratuito. Remolque vinish.dev con librea
propia + furgoneta Luton + Covered Car CC0 + 2–3 coches vinish diezmados;
Kenney solo lejos. Riesgo procedural evitado; el trabajo es decimar/fusionar
por material e instanciar, no modelar.

### Personas: público sentado, de pie y comisarios

| Candidato | Licencia | Formato / tris | Rig/poses | Estilo |
|---|---|---|---|---|
| [kkyqr Low Poly Characters](https://kkyqr.itch.io/low-poly-characters-rigged-animated) | **CC0** | GLB, 1,1–1,8k tris | 55 personajes, clips `sentar`, `torcer` (animar), `acenar`, `apontar`; espectadores y marshals con chaleco+headset incluidos | Retro 32-bit, textura pixel |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT (conservar aviso) | FBX, 115 avatares con LOD | Rig + 417 animaciones (sentado, idle, saludar, animar) | Realista con texturas fotográficas |
| [Vinish People](https://vinish.dev/free-3d-models/people) | CC BY 4.0 | GLB, 13–16k tris, 8 personas | Rig 17 huesos, Idle/Walk/Run; obrero hi-vis = marshal | Realista |
| Quaternius modular/animados | CC0 histórico / **QAL 2026: no redistribuir sueltos** | FBX/glTF | Piezas intercambiables, 24 animaciones | Low-poly estilizado |
| [Kenney Mini Characters](https://kenney.nl/assets/mini-characters) | **CC0** | GLB, ~0,7–0,9k tris | `idle`, `sit`, emotes | Mini cabezón, flat |
| Mixamo | Royalty-free comercial/streaming, **prohibido distribuir ficheros crudos** | FBX | Mejor biblioteca de clips (Sitting Clapping, Cheering…) | Semirrealista fechado |

**Decisión recomendada:** prototipo inmediato con **kkyqr CC0** (sentado,
animar y marshals ya hechos, 1,4k tris, sin fricción de repo) para validar
densidad/escala/rendimiento horneando poses a `InstancedMesh`; en paralelo,
prueba de **un avatar Rocketbox diezmado** a ~1,5k sentado junto a un coche.
Si en captura el estilo retro canta contra el coche, la masa pasa a Rocketbox
reutilizando el mismo sistema de instancing. Comisarios cercanos: Vinish
Construction Worker o Rocketbox recoloreado a hi-vis. No mezclar dos estilos
en el mismo plano. Mixamo/Quaternius-QAL solo si los assets viven fuera del
repo público.

### Tribunas, boxes, estructuras y props

Tribunas y boxes completos gratuitos y realistas-PBR **escasean**: el asiento
de estadio realista de Sketchfab es CC BY-NC (no comercial), los garajes «F1»
son de marca, rips o de 859k tris. La excepción es vinish.dev (circuito por
piezas, CC BY 4.0, GLB en metros), pero sin PBR declarado: geometría buena,
acabado de color plano hasta inspeccionar.

| Subcategoría | Candidato | Licencia | Decisión recomendada |
|---|---|---|---|
| Tribuna cubierta | [Covered Race Grandstand](https://vinish.dev/free-3d-models/racing-game-worlds/race-circuit-pit-lane) / [Covered Grandstand](https://vinish.dev/free-3d-models/stadiums-and-arenas) | CC BY 4.0 | **Híbrido:** geometría vinish recortada/escalada + re-material PBR Poly Haven; o estructura propia simple + asientos instanciados |
| Boxes | Pit Garage Block (mismo pack) | CC BY 4.0 | **Híbrido:** una bahía repetida con libreas por equipo, sin los coches incluidos |
| Carpa/pérgola/gazebo | [Gazebos and Pergolas](https://vinish.dev/free-3d-models/gazebos-and-pergolas) (402–5,2k tris) | CC BY 4.0 | **Modelo gratuito** con recolor de equipo |
| Mirador/torre | Race Control Tower (pack circuito) | CC BY 4.0 | **Híbrido** vinish + re-material |
| Bidones | [Barrel_01 Poly Haven](https://polyhaven.com/a/Barrel_01) (~2,7k tris, PBR escaneado) | **CC0** | **Modelo gratuito** instanciado; repintar marca de peligro |
| Neumáticos | [Old Tyre Poly Haven](https://polyhaven.com/a/old_tyre) (~2,9k tris) + [Stacked Tires vinish](https://vinish.dev/free-3d-models/wheels-and-tires) | CC0 / CC BY 4.0 | **Híbrido:** Old Tyre instanciado para muros/pilas, pila vinish en paddock |
| Guardarraíl | [Modular Guardrail Sketchfab](https://sketchfab.com/3d-models/game-ready-modular-metal-guardrail-ac1f0c3b12f84b88a69e991ddfd4af71) (50k tris, PBR) | CC BY | **Procedural** siguiendo la spline (los modelos son rectos); referencia de material PBR |
| Farolas/mástiles | Stadium Floodlight vinish + [Flood Light Sketchfab](https://sketchfab.com/3d-models/flood-light-02-95ad365a60434015a8700efbdaa90893) + [Street Lamp 01 Poly Haven](https://polyhaven.com/a/street_lamp_01) | CC BY / CC0 | **Híbrido** |
| Vallas | — | — | **Procedural** postes + textura alpha (la malla modelada gratuita es low-poly o de millones de tris) |

Antes de incorporar cualquier candidato: confirmar `License.txt` en el zip
(Kenney), inspeccionar si los GLB de vinish traen texturas o color plano,
guardar atribuciones CC BY/MIT en un `CREDITS` del repo y en la descripción
del stream, y registrar fecha/fuente de descarga.

## Rondas

- **Ronda 1 (2026-12-22, esta rama):** puntos 1, 2, 5, 6 y el contacto de
  postes del 18. Solo lo procedural sin riesgo: contacto/AO generalizado,
  salpicaduras, bordes de calzada y suciedad/relieve en shaders. Camiones,
  personas, tribunas y estructuras quedan en pausa hasta la validación de
  modelos gratuitos y la elección de Jose. Sin tocar trazado, física ni
  gálibo; el test de clearance sigue en verde.
- **Ronda 2 (2026-12-22, esta rama):** alternativa aprobada por Jose
  integrada. Pack horneado offline (`public/assets/m01/models/pack.bin`
  1,84 MB + `atlas.webp` 0,31 MB, `src/circuit/models.js`): remolques Dry
  Van/Curtainside y Luton vinish con librea por instancia tras boxes, 3
  coches vinish diezmados/recoloreados + 2 Covered Car CC0, tribuna
  principal Covered Race Grandstand y boxes Pit Garage Block híbridos
  (geometría vinish, hormigón CC0 en el atlas), carpas Pop-Up Canopy y
  pérgola Timber, bidones Barrel_01 (gris óxido, sin marca de peligro) y
  pilas Old Tyre CC0 instanciados, público kkyqr CC0 con poses horneadas
  (sentado/de pie/animando, comisarios con chaleco, mecánicos) y 1 avatar
  Rocketbox MIT sentado sobre neumáticos junto a boxes. Sin pack se cae al
  fondo procedural anterior. Presupuesto medido sobre el mundo montado:
  Estructuras 171k→515k tris y 47→108 draw calls frente a ronda 1 (mundo
  total +14 %; hay descarte por tesela/sección, así que no todo se dibuja
  a la vez). Tests 411/411 con clearance sobre el pack real y build en
  verde; sin captura en navegador real en esta pasada (las pide Jose).
- **Ronda 3 (2026-12-22, esta rama):** Jose eligió pasar las personas
  cercanas a Rocketbox y subir la ocupación de la tribuna. Ocupación de la
  tribuna principal: de ~18 % a ~52 % objetivo, con densidad por sector
  (43–64 %) y fila, grupos y huecos por ruido, pasillo central libre y ~7 %
  de pie animando entre los sentados; la masa lejana sigue kkyqr instanciada
  (340 tris/persona). Personas cercanas Rocketbox MIT (fuente oficial
  Microsoft, commit `0943055`, solo FBX/TGA de avatar y animación, sin
  scripts del repo): 11 variantes horneadas en Blender
  (`tools/m01-models/rocketbox.py` + `append_rocketbox.py`) —
  Construction_Male_01/02 y Construction_Female_01 como mecánicos
  (crouch/work), Construction_Male_03 y Construction_Female_01 como
  comisarios (idle/presentation, chaleco de obra), Female_Adult_01/03 y
  Male_Adult_03 sentados en primera fila, Female_Adult_05 y
  Male_Adult_04/05 de pie animando/saludando en miradores, vallas y pit
  lane. Instancias cercanas medidas sobre el mundo montado: 198 (21
  mecánicos, 9 comisarios, 29 primera fila sentada, 139 de pie cercanas
  entre miradores/vallas/pit lane/primera fila), 1.596–1.797 tris por
  variante, 336k tris si todas entraran en cuadro (hay descarte por
  tesela) y 48 mallas instanciadas por variante/tesela. Pack
  1,84→2,33 MB y atlas 2048²→2048×4096 (0,31→0,88 MB) al compartir atlas
  con las 33 texturas de los 10 avatares. kkyqr queda solo como masa
  lejana. Tests 411/411 con clearance sobre el pack real y build en verde.
- **Ronda 4 (2026-12-22, esta rama):** Jose subió dos referencias del look
  objetivo (bifurcación Ruta A/B con arco y horquilla costera) y pidió pulir
  césped, plantas, arena y rocas porque el color no convencía. Diagnóstico
  con capturas antes en los mismos encuadres: verde lima saturado en césped
  y copas, arena/grava de escapatoria crema y plana, roca beige pálida y
  lisa con estratos débiles, palmeras de tronco claro y hoja plana. Cambios
  solo de materiales/color/vegetación, sin tocar trazado, física, gálibo,
  autos, personas ni estructuras: terreno con césped en dos escalas
  fotográficas + ruido de ladera, rampa verde profunda, parches secos
  amarillentos, tierra asomando y hojarasca oliva/marrón; arena cálida con
  grano/ondulación y orilla CC0 `coast_sand_rocks_02` junto a roca/agua,
  arena mojada más oscura con brillo húmedo; grava de escapatoria cálida
  con piedras, surcos y hierba seca; roca de terreno triplanar
  `cliff_side` + fractura `rock_face` (ambas CC0 Poly Haven ya en el repo,
  créditos en `public/assets/CREDITS.md`) con estratos por cota, grietas,
  vetas ocres, musgo en repisas y humedad al pie; rocas modeladas con
  tinte calizo cálido variado, grietas/estratos geométricos más marcados,
  normales menos suavizadas y humedad al pie, y grado costero en el shader
  de acantilado (solo circuito, Passo Sera no cambia); copas, arbustos,
  helechos, pasto y palmeras con verde profundo desaturado y variación
  cálida por instancia, tronco más oscuro y hoja con nervadura. Rendimiento:
  sin geometría ni instancias nuevas (0 triángulos y 0 draw calls añadidos);
  se cargan 5 texturas 1K CC0 que ya estaban en el repo sin usar
  (`aerial_grass_rock` normal, `coast_sand_rocks_02` difuso/normal y
  `rock_face` difuso/normal, ~4,8 MB de archivos) y el shader de terreno
  suma muestras condicionadas por material/distancia. Tests 411/411 con
  clearance y build en verde. Capturas reales antes/después en
  bifurcación/arco, horquilla y detalle cercano
  (`capturas-m01/naturaleza-*.png` fuera del repo). Sigue lejos de las
  referencias en densidad de plantas tropicales de hoja ancha, sombras
  propias de la vegetación cercana y microgeometría de taludes/roca.
- **Ronda 5 (2026-12-22, esta rama):** densidad tropical y mata alta, la
  brecha que la ronda 4 dejó contra las referencias de Jose. Tres especies
  nuevas de hoja ancha con geometría propia de hojas curvadas (sección en
  V, material de palmera, pase de sombra de flora con desvanecido por
  distancia): agave/yuca azul-verdoso con puntas secas (136 tris), arbusto
  de hoja ancha (104 tris) y helecho gigante de frondas dentadas (176
  tris), en la paleta verde profunda desaturada de la ronda 4 con variación
  cálida por instancia. Se plantan en grupos con compañeros (arbusto,
  helecho, mata) en orla de pista y pie de talud/acantilado a ambos lados,
  repisas y cimas de roca, espinas de horquilla y bifurcación, anillo
  vegetal de miradores, sotobosque general cercano y pie de palmeras de
  cresta; semilla propia para no desplazar la flora ya aprobada. Mata alta
  barata nueva (80 tris frente a los 147 del meadow de Strada) junto a
  pista, escapatorias y perímetro de arcenes de arena para que el césped
  no se lea suave; sotobosque existente densificado (arbustos, helechos y
  pasto corto con más probabilidad y escala) y palmeras de 3 a 5 variantes
  geométricas con tesela de cluster de 90 a 120 m. Sombra de contacto
  instanciada bajo cada planta grande (disco `skid`, 14 tris), además de
  la sombra del sol. Densidad por perfil gráfico: la flora cercana escala
  conteo y radio con el `verge` del perfil (Low ~0,76×, Auto 1×,
  High/X-High/Ultra 1,28× con capacidad reservada) y la distancia LOD de
  palmeras con su raíz. Presupuesto medido sobre el mundo montado: records
  de flora 28.567→54.333 (agaves 1.412, hoja ancha 2.745, helechos
  gigantes 715, mata alta 5.227, contactos 4.489; arbustos 6.501→10.554,
  helechos 1.691→3.934, pasto 10.646→15.531), pero el dibujo cercano va
  acotado por capacidad/radio: tris de flora cercana en Auto arco
  86.645→145.742, horquilla 65.331→135.722, costa 111.212→180.368 y
  salida 52.913→88.933; en Low arco 107.237 y horquilla 108.115, en High
  186.891 y 151.236. Mallas de flora 551→538 pese a 5 lotes cercanos
  nuevos, por la tesela de palmera mayor. Sin tocar trazado, física,
  gálibo, autos, personas ni estructuras; clearance revisa mata alta y
  contactos con el límite de pasto y exige las especies nuevas en el
  mundo. Capturas reales en bifurcación/arco, horquilla y detalle cercano
  (`capturas-m01/plantas-*.png` fuera del repo). Sigue lejos de las
  referencias en densidad de sotobosque bajo selva cerrada, sombras propias
  de cada hoja y microgeometría de taludes; la escapatoria de arena a
  distancia sigue algo uniforme.
- **Ronda 6 (2026-12-22, esta rama):** Jose eligió pulir la escapatoria de
  arena y las laderas abiertas, las brechas que la ronda 5 dejó contra sus
  referencias. Escapatorias/arcanes: el arcén pasa de 4 a 7 columnas con
  pesos por vértice (transición arena→tierra→césped y pie de muro) y el
  shader de suelo orienta rastrillado y dos rodadas con la curva usando
  `tone=(tipo, a través, parche)` y `coord=(lateral, s)`, con parches de
  tono grande/mediano, piedras a dos escalas, humedad/polvo junto a pista
  y al pie de neumáticos, y hierba seca colonizando bordes; la grava manda
  sobre la arena en la escapatoria para que no se lea una mancha crema.
  Corregida la siembra del perímetro: las escapatorias del trazado van en
  fracción de vuelta y lado invertido (antes se sembraba en metros cerca de
  la meta); mata seca, guijarros instanciados nuevos (20 tris) y agaves van
  detrás del muro/neumáticos y en los extremos, nunca sobre la superficie
  útil. Laderas abiertas: parches secos y tierra/cárcavas por pendiente y
  cara al sol a escala de decenas de metros, afloramientos de roca en el
  shader y piedras instanciadas en ladera moderada/abierta (semilla propia),
  mata alta seca grande en manchas donde la selva no cierra, senderos de
  tierra de servicio nuevos en horquilla, arco y curva final (solo peso de
  grava con borde suave/parcheado en el terreno; sin tocar trazado ni
  física) y contactos bajo piedras/plantas. Presupuesto medido sobre el
  mundo montado contra `46f32ce` con el mismo script: records mata alta
  5.227→7.310, guijarros 480, contactos 4.489→5.210, agaves 1.412→1.527;
  mallas del mundo 1.068→1.089 y tris con todas las instancias
  3,31M→3,58M, pero el dibujo cercano va acotado por capacidad/radio y
  densidad por perfil: tris de flora cercana en Auto arco
  145.742→160.449, horquilla 78.762→84.187, costa 170.004→186.297 y
  salida 102.235→109.694; en Low arco 119.111 y horquilla 67.003 (por
  debajo del Auto anterior). Mata alta cercana sube a radio 52 m y
  capacidad Auto 850, guijarros a 58 m/520, siempre escalados por perfil.
  Sin tocar master, trazado, física, gálibo, autos, personas ni
  estructuras; clearance exige guijarros en el mundo y sigue en verde.
  Capturas reales en horquilla desde altura, ladera hacia el mar del arco
  y detalle de escapatoria (`capturas-m01/arena-*.png` y
  `ladera-mar.png` fuera del repo). Sigue lejos de las referencias en
  microgeometría de taludes, densidad de sotobosque bajo selva cerrada y
  sombras propias de cada hoja; la escapatoria ya se lee trabajada, pero
  sus rodadas son de shader, no surcos geométricos.
- **Bug suelo blanco en GPU real (2026-12-22, reportado por Jose con
  capturas de su Mac):** el césped/arcén alrededor de la pista se veía
  blanco/translúcido con manchas cian en recta de boxes y sector costero.
  Causa raíz: el shader de suelo declaraba **17 samplers** (14 propios +
  `shadeDepth`, `shadeLast` y `fields` de `common`), por encima del mínimo
  WebGL2 de 16 unidades de textura en fragmento. El exceso entró en la
  ronda 4 de materiales naturales (shore/shoreN, grassN, rockFace/rockFaceN:
  12→17), no en la ronda 6. Las capturas de validación no lo cazaron porque
  SwiftShader admite más de 16 unidades y enlazaba el programa; en la GPU
  de Jose el programa de suelo no enlaza y el terreno sale blanco. Arreglo:
  fuera `slate` y `chip` del shader de suelo (sus dos usos —grano de roca y
  espuma— pasan a `fields`, ya enlazada), total 15/16, y
  `tests/shader-samplers.test.js` cuenta los samplers de cada fragmento del
  circuito incluyendo `common` para que no se repita. Lección: validar
  capturas en SwiftShader no cubre límites de driver; los límites duros
  (samplers, varyings) se comprueban por test contra el mínimo de la spec.
- **Ronda 7 (2026-12-22, esta rama):** Jose pidió el look de su referencia
  de bifurcación/arco (`image-940d5ba7.jpg`): roca fracturada y césped
  costero gastado. Rocas: desplazamiento por bloques/celdas y bancos de
  estrato con escalón en peñascos, pared de la curva final y arco, caras
  casi planas (soften 0,5/0,44→0,16/0,14), AO horneado en grietas y bajo
  repisa, variación de color por bloque/estrato en paleta cálida, pared y
  arco con más resolución de malla; talud instanciado de bloques caídos al
  pie de pared, espinas, arco y acantilados costeros, y bolsillo de tierra
  oscura (contacto) en cada repisa con vegetación. Césped: variación
  macro de parches secos/tierra a escala de decenas de metros más marcada,
  mata corta densa nueva (24 tris, 14.118 records, capacidad Auto
  1.150/radio 32 m, densidad por perfil Low ~0,76×/High 1,28×) en el
  arcén con color seco junto al piano y verde hacia el muro, y bordes
  gastados irregulares en el shader junto a piano y guardarraíl. Luz: sol
  del M01 de elevación 0,66→0,92 rad (mediodía claro, sombras cortas) y
  clave algo más dura; se declara el cambio de hora del circuito. Sin
  samplers nuevos: el shader de suelo sigue en 15/16 y
  `tests/shader-samplers` en verde. Presupuesto medido sobre el mundo
  montado contra `d6b5424`: mallas 1.089→1.109, tris instanciados
  3,58M→3,62M (+1 %), roca 623k→654k; flora cercana en Auto arco
  161,5k→179,1k, horquilla 151,9k→182,0k, bifurcación 163,9k→169,3k
  (Low queda por debajo del Auto anterior en arco/horquilla). Sin tocar
  master, trazado, física, gálibo, autos, personas ni estructuras;
  clearance cazó un bloque de talud y un peñasco de espina invadiendo
  0,2 m y se corrigieron los márgenes. Capturas reales en bifurcación,
  detalle de pared y borde de césped (`capturas-m01/roca-*.png` y
  `cesped-borde.png` fuera del repo). Sigue lejos de la referencia en
  fractura fina de primer plano, talud tapado tras mallas en algunos
  sectores y cielo nublado de SwiftShader frente al mediodía despejado
  de la foto; la confirmación visual final es el ojo de Jose en su Mac.
- **Ronda 8 (2026-12-22, esta rama): precarga/streaming.** Jose notó jugando
  que «la generación se nota mucho» y pidió precargar más mapa antes de que
  el auto llegue, en todos los sistemas, no solo el césped. Diagnóstico:
  el mundo estático (terreno por losetas, calzada/arcenes/pianos/pintura en
  secciones de 160–240 m, barreras/mallas/neumáticos en secciones de 220 m,
  estructuras/boxes/tribunas/carpas/miradores, props/señales/pórticos/
  farolas, vehículos aparcados/remolques, personas kkyqr y Rocketbox por
  teselas de 80–120 m, rocas/talud) se construye entero al cargar y solo
  se descarta por frustum: no popea por distancia. Lo que popeaba era la
  flora cercana instanciada por radio alrededor del auto, sin adelanto: la
  mata corta/alta además se encogía a cero entre 29 y 15 m en el shader
  meadow, justo junto a la pista. Arreglo: centro de streaming adelantado
  en la dirección de marcha (~1,15 s de velocidad, tope 42 m en Auto
  escalado por perfil, suavizado para no oscilar en curvas/horquilla),
  radios y capacidades mayores por sistema, fades alineados al nuevo
  anillo (mata 64→36 m, hoja ancha/arbustos/helechos por dither hasta su
  radio, contactos/guijarros creciendo en el anillo exterior), palmeras
  con histéresis 155/185 m al borde del cluster y sombras de flora con
  handoff a ~54 m. Radios Auto antes→después (Low ×0,87, High ×1,13 por
  raíz de la densidad): árboles 44→56, arbustos 82→108, helechos 48→70,
  pasto detallado 30→30 (invisible tras 29 m, capacidad recortada),
  agaves 64→92, hoja ancha 68→96, helecho gigante 58→84, mata alta
  52→76, mata corta 32→66, guijarros 58→84, contactos 64→90, palmeras
  detalladas 130 (centro) →155/185 (borde, histéresis). Costo medido
  sobre el mundo montado muestreando la vuelta cada 80 m a 35 m/s:
  instancias cercanas medias Low 1.669→2.800, Auto 2.076→3.377, High
  2.491→3.968; tris cercanos Low 126k→207k, Auto 162k→259k, High
  201k→315k; draw calls sin cambio (mismas mallas instanciadas). Es el
  precio de precargar: Low sigue cargando menos que Auto y Auto menos que
  High. Sin samplers nuevos (suelo 15/16), tests 412/412 incluido
  clearance y shader-samplers, build en verde. Sin capturas en esta ronda:
  no hay Chromium disponible en la VM (descarga de Playwright bloqueada);
  la evidencia es la medición anterior y la confirmación es el ojo de
  Jose en su Mac. Seguirá notándose algo de transición en palmeras y
  copas a 50–185 m y el borde del atlas de sombras (~83 m por delante,
  con crossfade ya existente); el reflejo cúbico de la carrocería se
  refresca por caras y completo cada 30 m.
