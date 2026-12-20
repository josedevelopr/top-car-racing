# GDD — Top Car Racing

**Versión:** 0.2 (borrador consolidado para revisión del director)
**Fuentes:** [documento maestro](00-documento-maestro.md) (alcance,
arquitectura, proceso) y [biblia de diseño de vehículos](01-biblia-de-diseno-de-vehiculos.md)
(identidad visual de la flota).
**Reparto de documentos:** este GDD es dueño del diseño del juego y lo
integra; cada tema tiene un documento de detalle que es su único
dueño (vehículos, circuitos, IA, progresión, arte/UI). La arquitectura,
los contratos y el plan de implementación viven en
[arquitectura-tecnica.md](arquitectura-tecnica.md).

**Estado de aprobación:** todo lo marcado como **Propuesta** es
recomendación pendiente del director y no está en el
[decision-log](decision-log.md). Mientras no se apruebe, se trata como
decisión abierta (sección 16), no como requisito.

## 1. Visión y pilares

Carreras arcade 3D en el navegador: accesibles, precisas y divertidas.
Carreras cortas, rivales IA, circuitos memorables con rutas
alternativas y progresión de vehículos. No es un simulador.

**Principio rector:** validar primero la sensación de conducción. Nada
de contenido en volumen hasta pasar el Gate G1 (sección 14).

| Pilar | Referencia | Cómo se materializa | Módulo dueño |
|---|---|---|---|
| Progresión | Top Gear 2 | Recompensas, mejoras, campeonato corto, metas por horizonte | `progression/` |
| Velocidad | Top Gear 2 | Curva de aceleración, nitro, FOV y efectos de velocidad | `physics/`, `render/` |
| Caos controlado | NASCAR Rumble | Obstáculos, empuje entre autos sin daño, ítems en posiciones fijas | `powerups/`, `race/` |
| Dominio del circuito | Ambas | Rutas alternativas, señalización del trazado, derrape que recompensa | `tracks/`, `physics/` |
| Identidad | Diseño propio | Flota con ADN Retro-Modern Rally, rivales con nombre y firma | `vehicles/`, `ai/` |

**Experiencia objetivo:** carrera de 3 a 5 minutos, controles que se
aprenden en un minuto y se dominan en horas, rivales que compiten sin
trampas visibles y progreso perceptible tras cada carrera.

## 2. Alcance del MVP 0.1

| Elemento | Alcance |
|---|---|
| Circuitos | 2: Pacific Coast, Red Canyon |
| Vehículos seleccionables | 6 de la biblia, todos disponibles desde el inicio (ver 7) |
| Participantes | 6 (jugador + 5 IA) |
| Vueltas | 3 |
| Potenciadores | Nitro y escudo |
| Modos | Carrera individual y campeonato corto |
| Guardado | LocalStorage |
| Plataforma | Navegador de escritorio, teclado (mando: ver 16) |

**Fuera de alcance:** simulación física realista, multijugador online,
daños mecánicos, mundo abierto, clima dinámico, personalización visual
profunda, destrucción de escenarios, economía compleja o monetización.

**Camino de éxito (sección 14 del maestro):** abrir → elegir vehículo →
carrera → controles predecibles → 5 rivales → 3 vueltas en cualquier
circuito → resultado y recompensa → comprar mejora → volver y encontrar
el progreso guardado.

## 3. Loop de juego y flujo de pantallas

```mermaid
stateDiagram-v2
    [*] --> Boot
    Boot --> Menu
    Menu --> VehicleSelect: Carrera individual
    Menu --> Championship: Campeonato
    Menu --> Garage: Mejoras
    Menu --> Settings
    VehicleSelect --> TrackSelect
    TrackSelect --> RaceLoading
    Championship --> RaceLoading
    RaceLoading --> Countdown
    Countdown --> Racing
    Racing --> Paused: Esc
    Paused --> Racing
    Paused --> Menu: Abandonar
    Racing --> Finished: jugador cruza meta
    Finished --> Results: todos terminan o timeout
    Results --> Garage: gastar créditos
    Results --> RaceLoading: siguiente ronda / reintentar
    Results --> Menu
    Garage --> Menu
```

Loop corto: elegir → correr (3–5 min) → resultados con la **próxima
meta** → gastar créditos → correr de nuevo. «Reintentar» está a un clic
desde Resultados: el ciclo debe poder repetirse sin pasar por menús.

## 4. Conducción

Controlador arcade propio. La física no es el objetivo: lo es la
respuesta. La regla es **predecible, legible y perdonadora, con techo de
habilidad**. Detalle técnico del modelo en
[arquitectura-tecnica.md](arquitectura-tecnica.md) §8.

### 4.1. Controles (Propuesta)

| Acción | Teclado | Mando (si se aprueba) |
|---|---|---|
| Acelerar / frenar-reversa | W / S o ↑ / ↓ | RT / LT |
| Girar | A / D o ← / → | Stick izquierdo |
| Freno de mano (inicia derrape) | Espacio | A |
| Nitro | Shift | B / RB |
| Usar ítem (escudo) | E | X |
| Reubicar en pista | R (mantener 0,5 s) | Y |
| Pausa | Esc | Start |

El teclado es digital: la dirección se rampa (sube y baja con
velocidad propia, más lenta a alta velocidad) para dar finura sin
analógico. Es la mayor palanca de «sensación» en teclado y se afina en
el Gate G1.

### 4.2. Modelo de movimiento

1. **Longitudinal.** La aceleración decae hacia `maxSpeed` (curva, no
   tope seco). Frenar reduce velocidad con `braking`; soltar gas aplica
   arrastre. Marcha atrás limitada.
2. **Dirección.** La tasa de giro depende de la velocidad: poca a
   parado, máxima a velocidad media, reducida a velocidad punta. Escala
   con `handling`.
3. **Adherencia.** La velocidad lateral se amortigua según `grip` ×
   multiplicador de superficie. Menos grip = más deslizamiento natural.
4. **Derrape.** Estado controlado que se entra con freno de mano o por
   exceso de ángulo de deslizamiento. Reduce el grip lateral, **conserva
   autoridad de dirección** (escalada por `driftControl`) y aplica
   contragiro asistido. Nunca debe ser un trompo; salir de él es siempre
   posible soltando.
5. **Nitro.** Impulso temporal de aceleración y velocidad máxima;
   capacidad según `nitroCapacity`; gasto continuo mientras se pulsa; se
   recarga con cápsulas en pista (ver 6).
6. **Mini-turbo de derrape (candidata 16.10).** Mantener un derrape un
   tiempo mínimo carga un impulso breve al enderezar, con señal visual y
   sonora clara. Se prototipa en Fase 1 detrás de un flag; entra al MVP
   solo si el director lo aprueba tras el Gate G1.
7. **Superficies.** Multiplicadores de grip, aceleración, velocidad
   máxima y arrastre por superficie (asfalto, tierra, arena/hierba,
   fuera de pista). `Rally` reduce la penalización en tierra.
8. **Colisiones.** Auto–barrera: deslizar a lo largo y perder una
   fracción de velocidad, sin rebote caótico ni quedarse trabado.
   Auto–auto: separación mínima, intercambio de velocidad con
   restitución baja y masa por clase; empujar a un rival fuera de la
   trazada es válido. **Sin daño mecánico** (candidata 16.4; ver 16 para
   el coste anti-abuso).
9. **Reubicación.** Mantener R devuelve el auto al último checkpoint
   mirando hacia adelante, con 2 s de invulnerabilidad y sin colisión
   con rivales. Es red de seguridad, no estrategia: cuesta ~3 s de
   tiempo. La IA usa el mismo sistema al quedar atascada.

### 4.3. Escala, velocidad y duración (derivado de la sección 2.2 del maestro)

La duración objetivo (3–5 min por carrera de 3 vueltas) fija la escala
del mundo, y de ella las velocidades. Cálculo:

| Circuito | Longitud | 3 vueltas | Duración objetivo | Velocidad media necesaria |
|---|---|---|---|---|
| Pacific Coast | ~2,5 km | ~7,5 km | ~3,5 min | ~36 m/s (~130 km/h) |
| Red Canyon | ~3,0 km | ~9 km | ~4,5 min | ~33 m/s (~120 km/h) |

Con una relación media/punta de 0,6–0,7 en arcade, el auto de
referencia necesita una velocidad punta de **~55 m/s (~200 km/h
mostrados)**. Consecuencias de diseño, que heredan arquitectura y
niveles:

- A 55 m/s el auto recorre su largo (4 m) en 0,07 s: la cámara, la
  distancia de visión y la señalización del trazado (16.2) deben
  anticipar con ~150 m.
- Con ~1,4 g de adherencia lateral, el radio de curva sostenible a
  40 m/s es ~115 m; una curva «cerrada» cae a 50–60 m de radio y exige
  frenar a ~25–28 m/s. Esto es el vocabulario de diseño de circuitos
  (ver [circuitos.md](circuitos.md)).
- Todos los valores se confirman o corrigen en el Gate G1; son semilla.

## 5. Cámara

Cámara de persecución **híbrida**: lectura clásica del circuito con
comportamiento dinámico (decisión D-01 aprobada el 2026-12-20).

| Parámetro | Valor semilla | Nota |
|---|---|---|
| Distancia / altura | 6,5 m / 2,4 m | Ajustables por el jugador |
| Mirada adelantada | 6 m delante del auto | Anticipa la trayectoria |
| Suavizado de posición | Resorte críticamente amortiguado, ~0,12 s | Vertical más lento (~0,25 s) |
| Seguimiento de orientación | Mezcla rumbo del auto y vector de velocidad (hasta 40 % en derrape) | Muestra el derrape sin marear |
| FOV | 62° en reposo → 78° a velocidad máxima; +6° con nitro | Curva suave, sin saltos |
| Sacudida | Mínima y solo con nitro/impactos; desactivable | Accesibilidad |
| Túneles y muros | La cámara acerca su distancia para no atravesar geometría | Obligatorio en el túnel de Red Canyon |

Opciones del jugador: altura, distancia, sensibilidad, sacudida.
**No** hay vista de cabina en el MVP; el interior de competición es una
silueta tras cristales oscuros (decisión de método de la sección 17 del
maestro). Una segunda vista queda como candidata 16.6.

## 6. Potenciadores y obstáculos

- **Nitro.** Barra con capacidad por vehículo. Fuentes de carga
  (Propuesta): **cápsulas en posiciones fijas** del circuito más una
  recarga pasiva lenta. Posiciones fijas, no aleatorias: premian conocer
  el trazado y evitan catch-up encubierto dentro de la carrera.
- **Escudo.** Un solo hueco de ítem; absorbe el siguiente impacto de
  obstáculo o auto y dura un máximo de 8 s. Se recoge en pickups fijos.
- **Obstáculos.** Estáticos con efecto claro: roce (pierde 15 % de
  velocidad) o impacto (pierde 40 %). El escudo los anula.
  - Pacific Coast: conos y barriles sencillos.
  - Red Canyon: rocas, y un evento de caída de rocas **telegrafiado**
    (aviso visual y sonoro de ~1,5 s) en una zona fija. Opcional si el
    cronograma aprieta.
- **Posteriores:** turbo instantáneo, trampas temporales, tráfico móvil.

## 7. Vehículos

La biblia define **6 chasis** con ADN visual común (batería de 4 faros,
faldones, interior de competición, jerarquía de calcomanías, pintura
sólida 60/30/10); el MVP incluye **los 6, todos seleccionables desde
el inicio** (decisión del director, D-02 revisada el 2026-12-20). La clase es un **arquetipo de jugabilidad**, no un estilo
visual: los 6 autos tienen estética rally, así que `Rally` como clase
significa «especialista en tierra», no «lleva faros auxiliares».

| # | Auto (biblia) | Dorsal | Clase (perfil de atributos) | MVP |
|---|---|---|---|---|
| 1 | Hot Hatch (equilibrado) | #7 | Compact | Sí, recomendado como primer auto |
| 2 | Coupé Ligero (rey de las curvas) | #3 | Sport | Sí |
| 3 | GT Europeo (drift y punta) | #5 | Sport (variante) | Sí |
| 4 | Sedán Turbo AWD (todoterreno) | #9 | Rally | Sí |
| 5 | Muscle Car de rally (fuerza bruta) | #12 | Muscle | Sí |
| 6 | Superauto en cuña («Grupo B») | #2 | Sport (élite) | Sí |

Las 4 clases del maestro §3.2 quedan como **perfiles de atributos**
(Sport agrupa tres autos). Todo el contenido de balance, modelado y
pruebas se multiplica por 6: ver el efecto en el plan (arquitectura
§15, TASK-031) y el aviso de riesgo en la sección 14. La escalada de
series (candidata 16.8) deja de ser necesaria para repartir autos.

Las tablas de tiers relativos, dimensiones y datos de cada auto viven
en [vehiculos-y-balance.md](vehiculos-y-balance.md), único dueño de
esos números. Regla de identidad: las referencias reales de la biblia
(modelos, marcas, patrocinadores) son inspiración interna; el juego
usa nombres, logos y patrocinadores **ficticios** con tipografía retro.

## 8. Circuitos

| | Pacific Coast | Red Canyon |
|---|---|---|
| Rol | Introductorio | Dificultad media |
| Entorno | Costa tropical, soleado | Desierto, cañones, estructuras industriales, polvo ligero |
| Superficies | Asfalto | Asfalto y tierra |
| Trazado | Curvas abiertas y algunas cerradas | Curvas cerradas, desniveles, cambio de superficie |
| Rutas alternativas | Camino costero secundario | Túnel minero y desvío secundario |
| Obstáculos | Sencillos | Rocas controladas |
| Longitud / ancho | ~2,52 km / 15–20 m (Ruta B 10,5 m) | ~3 km / 12 m |

Las rutas alternativas se diseñan con **tiempo equilibrado**: la
alternativa es más corta pero más exigente (tierra, túnel, curva
cerrada) y aporta una ventaja de ~1–2 s solo si se ejecuta bien. Cada
mapa cumple además una guía de **señalización del trazado** (candidata
16.2): peraltes, marcas de frenado y elementos de entorno que anuncian
la curva. Reglas de diseño, datos requeridos y criterios en
[circuitos.md](circuitos.md).

## 9. Rivales e IA

Cinco rivales por carrera que conducen **con el mismo modelo de
vehículo y las mismas entradas que el jugador**: sin bonos de velocidad,
sin catch-up dentro de la carrera. Basados en línea de carrera derivada
del spline. Cada rival tiene parámetros de rendimiento (velocidad
objetivo, distancia de frenado, tolerancia, adelantamiento, reacción,
probabilidad de error, recuperación) más, si se aprueba 16.1,
**identidad** (nombre, gesto firma, rivalidad). La dificultad se ajusta
**entre carreras** (candidata 16.3), nunca dentro. Detalle en
[ia-rivales.md](ia-rivales.md).

## 10. Reglas de carrera

- **Parrilla:** 6 posiciones en filas escalonadas de 2; el jugador sale
  5.º–6.º en la primera carrera y por resultado previo en el campeonato
  (Propuesta).
- **Cuenta regresiva:** 3-2-1 con controles bloqueados; sin arranque
  anticipado. Ejecutar bien el arranque puede dar un pequeño impulso
  (opcional, solo si el Gate G1 lo pide).
- **Vueltas y checkpoints:** puertas ordenadas; una vuelta solo cuenta
  si se cruzan todas las puertas obligatorias en orden. Las rutas
  alternativas deben entrar y salir por sus empalmes. Contramarcha
  detectada muestra aviso «sentido contrario».
- **Posición:** por progreso real en el circuito (vueltas × longitud +
  distancia a lo largo de la línea central), nunca por distancia
  euclidiana. Sin ambigüedad en rutas alternativas (ver arquitectura §6).
- **Fin de carrera:** el jugador cruza la meta tras 3 vueltas. Los demás
  tienen hasta 20 s para terminar; el resto se ordena por progreso. El
  jugador ve su resultado de inmediato, sin esperar.
- **Puntos de campeonato (Propuesta):** 10-7-5-3-2-1 por posición.

## 11. Progresión y economía

Modelo semilla (D-06, propuesta) con datos en
[progresion.md](progresion.md):

- **Moneda única:** créditos, ganados por posición, vuelta rápida y
  carrera limpia (sin tocar barreras).
- **Mejoras:** 4 categorías (motor, neumáticos, frenos, nitro) con 3
  niveles; efecto acotado (+5–8 % por nivel) para no romper el balance
  entre clases.
- **Campeonato corto:** 4 rondas sobre los 2 circuitos, con puntos.
  Entrar y salir sin perder progreso.
- **Metas en tres horizontes** (candidata 16.7), visibles en
  Resultados y Garaje: sesión (podio en Red Canyon), varias sesiones
  (ahorrar para la mejora de nitro), largo plazo (completar el
  campeonato con carrera limpia). La recompensa de largo plazo del MVP
  es una decisión abierta.
- **Persistencia:** `LocalStorage` versionado; recuperación del
  progreso al recargar es criterio de aceptación.

## 12. Interfaz y HUD

Menú principal, selección de vehículo y circuito, Garaje (mejoras),
HUD de carrera, pausa, resultados, ajustes (cámara, controles, volumen,
calidad).

**HUD de carrera:** posición `n/6`, vuelta `n/3`, cronómetro y vuelta
anterior/mejor, velocímetro, barra de nitro, hueco de ítem, indicador
de carga de derrape (si se aprueba 16.10), minimapa del trazado, aviso
de sentido contrario, cuenta regresiva. El HUD lee un modelo de datos
plano, nunca objetos de Three.js. Especificación en
[arte-audio-ui.md](arte-audio-ui.md).

## 13. Arte y audio

**Dirección (D-03, aprobada el 2026-12-20): semi realista.**
Iluminación PBR con sombras y reflejos de entorno, proporciones y
materiales creíbles, pintura **sólida con barniz** (la biblia sigue
mandando: sin degradados ni metálicos complejos, regla 60/30/10) y
paletas intercambiables por máscara (Base / Franjas / Acentos). Sin
texturas fotográficas ni suciedad pesada en el MVP. La conducción sigue
siendo arcade: el realismo es visual, no físico.

Implicaciones asumidas: presupuestos de GPU más altos (arquitectura
§14), resolución dinámica obligatoria, mayor exigencia en el modelado
procedural de los autos y mayor peso de la política de assets (D-08).
Un nivel de detalle mayor se decide en el vertical slice (Gate G5).

**Audio:** motor con tono dependiente de la velocidad, derrape,
nitro, impactos, ambiente por circuito y música. Estrategia: Web Audio
con síntesis y loops propios o con licencia clara; una mejora de
escape/motor cambia lo audible (candidata 16.6). Política de assets:
procedural o con licencia verificable y registrada; ver 16.

## 14. Calidad y criterios de salida

**Requisitos no funcionales:** 60 FPS con 6 autos en el equipo de
referencia (D-07 aprobada: portátil de gama media con GPU integrada,
1080p, Chrome estable); simulación consistente a cualquier tasa
de refresco; carga inicial < 5 s en conexión estándar; sin errores de
consola.

**Riesgo de alcance por la flota de 6:** frente al plan original de 4
autos hay 2 chasis más que modelar, balancear y probar (6 × 2 combos de
circuito en la pasada de balance). La estimación de 26–39 días del
maestro §8 no se ha recalculado; se revisa tras el Gate G1, cuando haya
datos reales de cuánto cuesta producir un auto. Mitigación: el
constructor procedural y el ADN común se parametrizan para que cada auto
adicional sea sobre todo datos.

**Gates de producción** (el director decide el paso entre fases):

| Gate | Condición | Cuándo |
|---|---|---|
| G0 | GDD y contratos aprobados | Fin de Fase 0 |
| G1 | **Conducción divertida**: el director conduce 10 min en pista de prueba y confirma la sensación; coherente a 30/60/144 Hz | Fin de Fase 1 |
| G2 | Un circuito completo recorrible con checkpoints y vueltas, sin IA | Fase 2 |
| G3 | Carrera completa de 6 con IA que termina sin intervención | Fase 3 |
| G4 | Loop completo con ítems, recompensas, mejoras y guardado | Fase 4 |
| G5 | Vertical slice de arte, audio y HUD final | Fase 5 |
| G6 | Release candidate: 60 FPS, regresión y QA cerrados | Fases 6–7 |

Trazabilidad contra los criterios de aceptación del MVP (sección 10 del
maestro): cada criterio tiene una verificación automática o manual
definida en [arquitectura-tecnica.md](arquitectura-tecnica.md) §13.

## 15. Contradicciones y huecos detectados entre las fuentes

| # | Hallazgo | Tratamiento |
|---|---|---|
| 1 | Biblia: 6 autos; maestro original: 4 seleccionables | Resuelto: 6 seleccionables, todos libres (D-02 revisada); el maestro ya está actualizado |
| 2 | Biblia: Hot Hatch tricolor italiano; plano del director: arena / verde oscuro | Resuelto: manda la biblia (D-04 aprobada 2026-12-20); el plano es solo referencia de silueta |
| 3 | Biblia: Hot Hatch con «excelente aceleración y máxima agilidad»; maestro: Compact «sin atributo sobresaliente» | Hot Hatch = buen todoterreno, nunca el mejor en un atributo (tiers en vehiculos-y-balance) |
| 4 | Biblia: el Sedán AWD «mantiene agarre en lluvia»; maestro: sin clima dinámico | La lluvia queda fuera; se expresa solo como grip en tierra |
| 5 | `Rally` es clase de juego y estética de toda la flota | Clase = arquetipo de jugabilidad (sección 7) |
| 6 | Pacific Coast es solo asfalto, `Rally` es «tierra, menor punta»: puede quedar estrictamente peor ahí | Compensar con frenada y recuperación; vigilar en balance (QA) |
| 7 | Biblia pide interior con jaula, asientos y arneses; la cámara es de persecución | Silueta tras cristales oscuros (maestro §17) |
| 8 | Biblia usa nombres de marcas y modelos reales | Solo referencia interna; marcas ficticias en juego |
| 9 | El nombre provisional «nascar-top» evocaba una marca registrada | Resuelto: el juego se llama **Top Car Racing** (D-10) |
| 10 | Maestro §5.3 lista nombres de docs en inglés y `public/fonts`; el repo usa nombres en español y `public/assets/fonts` | Manda el repo |
| 11 | TASK-001 asigna el GDD a Gemini 1 con revisión de Claude; este borrador lo consolidó Claude | Gemini 1 lo revisa y lo hace suyo; el director aprueba |

## 16. Decisiones abiertas y recomendación

| ID | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| D-01 | Perspectiva de cámara | **Aprobada 2026-12-20:** persecución híbrida; sin cabina | — |
| D-02 | Flota del MVP | **Aprobada 2026-12-20 (revisada):** los 6 autos de la biblia, todos libres desde el inicio | — |
| D-03 | Estilo artístico | **Aprobada 2026-12-20:** semi realista (PBR, pintura sólida con barniz) | — |
| D-04 | Paleta y librea del Hot Hatch | **Aprobada 2026-12-20:** paleta de la biblia (blanco, verde esmeralda, rojo vivo); plano solo como referencia de silueta. Nombre de equipo y patrocinadores ficticios quedan para el diseñador | TASK-007 |
| D-05 | Control inicial | **Aprobada 2026-12-20:** teclado en MVP; abstracción de mando desde el día 1 | TASK-003 |
| D-06 | Modelo de progresión | Créditos + 4 mejoras × 3 niveles + campeonato de 4 rondas | Fase 4 |
| D-07 | Equipo y resolución de referencia | **Aprobada 2026-12-20:** portátil de gama media con GPU integrada, 1080p, Chrome estable | Gate G6 |
| D-08 | Política de assets | Procedural o licencia verificable, registro de procedencia | Fase 5 |
| D-09 | Clase del Hot Hatch | **Aprobada 2026-12-20:** Compact (biblia) | TASK-006 |
| D-10 | Nombre comercial | **Aprobada 2026-12-20:** Top Car Racing | — |
| D-11 | Coste del empuje entre autos | Cada contacto resta 3–5 % de velocidad a ambos | Fase 3 |
| D-12 | Mini-turbo: ¿barra propia o la del nitro? | Barra de nitro compartida | Gate G1 |

## 17. Features a considerar (sección 16 del maestro)

Siguen sin ser alcance. La arquitectura deja **ganchos baratos** para
que adoptarlas no obligue a rehacer sistemas, sin implementarlas:

| Feature | Estado | Gancho que ya prevé la arquitectura |
|---|---|---|
| 16.1 IA con personalidad | Fase 5 / v0.2 | Perfil de IA con `identity` y eventos de adelantamiento/choque |
| 16.2 Señalización del trazado | Candidata MVP | Datos de `signage` en el circuito; criterio visual por mapa |
| 16.3 Dificultad adaptativa | Candidata MVP | Escalar `skill` del perfil entre carreras; campo en el guardado |
| 16.4 Contacto sin daño | Fase 3–4 | Colisión auto–auto con masa y coste configurable |
| 16.5 Construcción con efecto físico | v0.2 | Ranuras de piezas en el constructor de vehículos |
| 16.6 Estructura abierta, sonido, cámara | Fase 5 / v0.2 | Presets de cámara; audio parametrizado por nivel de mejora |
| 16.7 Metas de 3 horizontes | Candidata MVP | `GoalsSystem` sobre datos de progresión |
| 16.8 Escalada de series | v0.2 | Banderas `unlocked` por auto en el guardado |
| 16.9 Tráfico móvil | v0.2 | Tipo de entidad `traffic` en eventos del circuito |
| 16.10 Mini-turbo | Candidata MVP | Carga de derrape en el estado del auto y evento asociado |
