# Arquitectura técnica

**Versión:** 0.3 (entregable de TASK-002; estructura de `src/` y
decisiones T-01 a T-08 aprobadas el 2026-12-20; contratos pendientes
de revisión de Gemini 2)
**Fuentes:** [documento maestro](00-documento-maestro.md) §4–§7 y §17,
[GDD](GDD.md) y [biblia de vehículos](01-biblia-de-diseno-de-vehiculos.md).
**Dueño de:** contratos entre módulos, estructura de `src/`, reglas
técnicas, esquemas de datos y plan de implementación. Cada decisión
cerrada se anota también en [decision-log.md](decision-log.md).

## 1. Principios

Derivan de las reglas técnicas del maestro (§5.5) y de los riesgos que
más pesan en este proyecto: conducción poco satisfactoria,
desincronización entre agentes de IA y caída de rendimiento.

1. **La simulación no conoce el render.** El estado del juego es datos
   planos; Three.js solo dibuja una instantánea.
2. **Timestep fijo y determinista.** Mismo input + misma semilla = mismo
   resultado, a cualquier tasa de refresco.
3. **Todo es dato.** Autos, circuitos, perfiles de IA, superficies y
   economía son tablas en `src/data/`; la lógica solo las interpreta.
4. **Un único lenguaje de entrada.** Jugador e IA producen el mismo
   `InputFrame` y mueven autos con el mismo `VehicleController`. Esto
   garantiza por construcción «sin trampas» y simplifica las pruebas.
5. **Un único sistema de coordenadas de pista.** Todo (posición en
   carrera, superficie, límites, IA, checkpoints) se consulta en
   coordenadas de pista `(s, d)`, no con geometría 3D.
6. **Contratos antes que código.** Cada módulo expone una interfaz
   pequeña y documentada; los agentes trabajan contra el contrato.
7. **Se mide antes de optimizar,** pero los presupuestos (§14) existen
   desde el primer día.

## 2. Capas y reglas de dependencia

```mermaid
flowchart TD
    subgraph L5[Presentación]
        APP[app: Game, SceneManager, escenas]
        UI[ui: menús y HUD DOM]
        RENDER[render: cámara, vistas, efectos]
        AUDIO[audio]
    end
    subgraph L4[Reglas de juego]
        RACE[race: RaceManager, Ranking, Checkpoints]
        POWER[powerups]
        AI[ai]
        PROG[progression: Save, Shop, Goals]
    end
    subgraph L3[Dominio de simulación]
        VEH[vehicles: VehicleController]
        PHYS[physics: colisiones, superficies]
        TRK[tracks: bake y consultas]
    end
    subgraph L2[Entrada]
        INPUT[input]
    end
    subgraph L1[Datos]
        DATA[data: tablas y esquemas]
    end
    subgraph L0[Base]
        CORE[core: GameLoop, EventBus, PRNG, math]
    end
    L5 --> L4
    L4 --> L3
    L3 --> L1
    L3 --> L0
    L4 --> L0
    L5 --> L2
    L2 --> L0
    L1 --> L0
```

**Reglas** (verificadas por una prueba automática de imports, TASK-008):

- Una capa solo importa capas inferiores. Prohibidas dependencias
  circulares.
- **`three` solo se importa** desde `app/`, `render/`, `*/view/**` y
  desde `tracks/bake/` únicamente para `CatmullRomCurve3` (matemática
  pura, sin escena ni WebGL). Todo lo demás —incluidas las capas L3 y
  L4, `ui/` y `audio/`— se ejecuta en Node sin navegador.
- `ui/` y `audio/` leen **snapshots** y escuchan **eventos**; nunca
  tocan estado de simulación ni objetos de Three.js.
- Los datos de `src/data/` no importan lógica.
- La simulación nunca llama a `Math.random`, `Date.now` ni
  `performance.now`; recibe el tiempo y un PRNG sembrado.

**Beneficio central:** la simulación completa (física, IA, ranking) corre
**sin navegador** en pruebas y en un harness de carreras. Es la única
forma barata de validar IA y balance 3 vueltas × 6 autos en CI.

## 3. Estructura de `src/`

Es la del maestro §5.3 con una adición (`render/`) y una convención de
subcarpetas. Cambia solo con aprobación (T-01, aprobada).

```text
src/
├── core/        GameLoop, EventBus, Prng (mulberry32), math (vec2, clamp, damp)
├── data/        vehicles/, tracks/, ai/, surfaces.js, powerups.js, economy.js, schemas.js
├── input/       InputManager, KeyboardDevice, GamepadDevice, InputFrame
├── physics/     SurfaceSystem, Collision (OBB/segmento), Integrator utils
├── vehicles/    VehicleController, deriveParams, Vehicle (estado)
│   └── view/    buildVehicleMesh, LiveryMaterial, WheelRig, LOD
├── tracks/      bakeTrack, Track (consultas), TrackDef validation
│   ├── bake/    spline → muestras (único uso de CatmullRomCurve3)
│   └── view/    buildTrackMesh, props instanciados
├── race/        RaceSim, RaceManager, CheckpointSystem, RankingSystem, RespawnSystem
├── ai/          AIController, SpeedProfile, RacingLine, Avoidance
├── powerups/    PowerUpSystem (nitro, escudo, pickups, obstáculos)
├── progression/ SaveManager, ProgressionSystem, Shop, GoalsSystem, Difficulty
├── audio/       AudioManager, EngineSynth
├── render/      CameraRig, Effects (partículas, líneas de velocidad), Resources, Quality
├── ui/          Hud, Menus, Results, Garage (DOM)
├── app/         Game, SceneManager, scenes/ (Boot, Menu, Race, ...)
└── main.js
```

Fuera de `src/`: `tools/` (scripts Node: validar datos, bakear
circuitos, simular carreras headless), `tests/` (Vitest y Playwright),
`assets-source/` (referencias, nunca al runtime).

## 4. Ciclo de ejecución

### 4.1. GameLoop con timestep fijo (T-02, aprobado: 120 Hz)

```text
frame(now):
  frameDt = min(now - last, 0.25)          // evita la «espiral de la muerte»
  acc += frameDt * timeScale
  n = 0
  while acc >= STEP and n < MAX_SUBSTEPS:  // STEP = 1/120, MAX = 8
      input = inputManager.sample()
      sim.step(STEP, input)                // ÚNICO punto que muta la simulación
      acc -= STEP; n++
  alpha = acc / STEP
  view.render(sim.snapshot(), alpha, frameDt)   // interpolación visual
  hud.update(sim.readModel())                    // ≤ 30 Hz
```

- 120 Hz da respuesta fina y estabilidad a 55 m/s (0,46 m por paso);
  con 6 autos el coste es despreciable.
- Si la pestaña se oculta se pausa y se reinicia el acumulador (sin
  ráfaga de recuperación al volver).
- `timeScale` y avance paso a paso son herramientas de depuración.

### 4.2. Orden del paso de simulación (`RaceSim.step`)

1. **Entradas.** `InputFrame` del jugador; la IA genera los suyos con
   el mismo formato.
2. **Potenciadores.** Aplican modificadores (nitro, escudo) a los
   parámetros efectivos del paso.
3. **Dinámica.** `VehicleController.step` por auto (longitudinal,
   dirección, adherencia, derrape).
4. **Proyección.** `Track.project` actualiza `(s, d)`, superficie y
   pendiente de cada auto.
5. **Colisiones.** Auto–barrera, auto–obstáculo, auto–auto; resolución
   determinista en orden de id.
6. **Carrera.** Checkpoints, vueltas, posiciones, reubicación.
7. **Eventos.** Se vacían las colas del `EventBus` hacia
   `audio`, `ui`, `progression`, IA con personalidad.
8. **Máquina de carrera.** Cuenta regresiva → carrera → fin.

### 4.3. EventBus

Cola, no callbacks sincrónicos dentro de la simulación: los sistemas
emiten durante el paso y los consumidores drenan al final. Eventos
iniciales: `RaceCountdown`, `RaceStarted`, `LapCompleted`,
`PositionChanged`, `Overtake`, `CarContact`, `WallHit`, `ObstacleHit`,
`PickupCollected`, `NitroStarted/Ended`, `ShieldAbsorbed`,
`DriftStarted`, `DriftBoostReady`, `OffTrack`, `WrongWay`,
`Respawned`, `CarFinished`, `RaceFinished`.

## 5. Estados del juego

`SceneManager` gestiona escenas con ciclo `enter → update → render →
exit → dispose`. Escenas: `Boot`, `Menu`, `VehicleSelect`,
`TrackSelect`, `Championship`, `Garage`, `Settings`, `RaceLoading`,
`Race` (con subestado `Countdown / Racing / Paused / Finished`) y
`Results`. Diagrama de flujo en el [GDD](GDD.md) §3. Regla: **toda
escena que cree recursos de GPU los libera en `dispose`** (§10.4).

## 6. Espacio, pista y consultas

### 6.1. Convenciones (obligatorias para todo agente)

- Metros, +Y arriba, **+Z hacia el morro**, origen en el centro del
  auto a ras de suelo (maestro §17.3).
- **Trampa de signo:** con +Z al frente y +Y arriba, **+X es la
  izquierda** del auto. El rumbo `ψ` se mide sobre +Y; `forward =
  (sin ψ, cos ψ)` en `(x, z)`, `left = (cos ψ, −sin ψ)`. `ψ` positivo
  gira a la izquierda. `steer` del `InputFrame` es +1 = derecha, así
  que `Δψ ∝ −steer`. Esto se centraliza en `core/math` y se prueba.
- Física en 2D (plano `x, z`) más altura `y` y orientación tomadas de
  la pista. No hay cuerpo rígido 3D (**T-03**: sin motor externo; Rapier
  solo si Fase 3 demuestra que no basta).

### 6.2. Datos → bake → consulta

```mermaid
flowchart LR
    DEF[TrackDef en src/data: puntos de control, anchos, superficies, gates, eventos] --> BAKE[bakeTrack: pura, determinista]
    BAKE --> TD[TrackData: muestras cada 1 m + índices]
    TD --> TRACK[Track: project, sampleAt, gates, línea IA]
    TD --> VIEW[TrackView: malla visual, props, minimapa]
```

`bakeTrack` evalúa el spline `CatmullRomCurve3` una vez y produce
arreglos tipados con una muestra por metro: posición, tangente,
normal, semiancho, peralte, pendiente, id de superficie, curvatura. El
runtime **no vuelve a tocar el spline**; consulta arreglos. La
geometría visual (`TrackView`) y los datos de navegación comparten
`TrackData`, así que nunca divergen, y se pueden regenerar sin tocar la
lógica (riesgo «circuitos difíciles de mantener»).

### 6.3. Coordenadas de pista y `project`

`Track.project(pos, hint)` devuelve `{ seg, s, d, y, tangent, halfWidth,
surfaceId, banking, slope, offTrack, covered, wallSide }`. Con el índice previo
como `hint` busca solo en una ventana local (coste O(1) por auto y
paso); sin `hint` (reubicación) hace búsqueda global. A 55 m/s el auto
avanza 0,46 m por paso, menor que la separación de muestras: no hay
saltos de proyección. Los **checkpoints son puertas por cruce de
segmento** (se detecta el paso de `s` por el valor de la puerta), no
volúmenes, para que ninguna velocidad los atraviese.

### 6.4. Rutas alternativas

La pista es un **grafo de tramos**: el bucle principal más ramas con
`enterS`, `exitS` y su propio spline. Reglas:

- El progreso para clasificación es el **`s` del bucle principal
  equivalente**: la rama se mapea linealmente entre sus empalmes, así
  dos autos por rutas distintas se comparan sin ambigüedad.
- Un auto pertenece a un tramo (`seg`) y cambia solo en empalmes
  (histéresis), nunca por cercanía geométrica; evita saltar de ramal.
- Una vuelta es válida si se cruzaron todas las puertas **obligatorias
  del bucle principal** en orden y, si se entró a una rama, se salió por
  su empalme. Entrar a una rama a mitad es imposible por geometría
  (barreras) y, si ocurriera, se invalida la vuelta.
- Cada rama define su propia línea de carrera para la IA, con perfil de
  velocidad propio. El túnel minero es una rama con techo: informa a la
  cámara (§10).

### 6.5. Superficies

`surfaces.js` define por superficie: `gripMul`, `accelMul`,
`maxSpeedMul`, `dragMul`, tipo de partículas y sonido. El circuito
asigna superficie por **rango de `s` y de `d`** (borde de tierra, arcén
de arena). `offTrack` es una superficie más (alta penalización, sin
muerte). Los autos tienen `surfaceAffinity` (p. ej. `Rally`: la
penalización de tierra se reduce a la mitad).

## 7. Contratos (TASK-002)

Los contratos se escriben en JSDoc con `// @ts-check` y `tsc --noEmit`
como verificación (T-04, aprobado: TypeScript solo como
herramienta de comprobación, el código sigue siendo JavaScript). Reduce
el riesgo de desincronización entre agentes sin cambiar el stack.
Cambiar un contrato requiere aprobación (regla 4 del maestro §6.5).

### 7.1. `GameLoop`

```js
/** @typedef {{step:number, maxSubSteps:number, maxFrameTime:number}} LoopConfig */
class GameLoop {
  /** @param {LoopConfig} cfg
   *  @param {{update:(dt:number)=>void, render:(alpha:number, frameDt:number)=>void}} handlers */
  constructor(cfg, handlers) {}
  start() {}  stop() {}  pause() {}  resume() {}
  setTimeScale(k) {}            // depuración
  stepOnce() {}                 // depuración
  get stats() {}                // {fps, simStepsPerFrame, frameMs}
}
```
Garantías: `update` se llama siempre con `dt === cfg.step`; nunca más de
`maxSubSteps` por frame; al ocultar la pestaña se pausa.

### 7.2. `InputManager` e `InputFrame`

```js
/** @typedef {{
 *   throttle:number,   // 0..1
 *   brake:number,      // 0..1
 *   steer:number,      // -1 (izq) .. +1 (der), ya suavizado
 *   handbrake:boolean, // nivel
 *   nitro:boolean,     // nivel
 *   useItem:boolean,   // flanco (un solo true por pulsación)
 *   reset:boolean,     // flanco tras mantener
 *   pause:boolean      // flanco
 * }} InputFrame */
class InputManager {
  constructor(devices, bindings) {}   // devices: Keyboard, Gamepad
  sample() /* -> InputFrame */ {}     // idempotente por paso
  setBindings(b) {}
  get activeDevice() {}
}
```
El teclado produce `steer` con rampa dependiente de velocidad (recibe la
velocidad normalizada del auto en `sample`). Los bindings son datos y se
guardan en ajustes. La abstracción de mando existe desde el día 1 aunque
el MVP lance solo teclado (D-05).

### 7.3. `VehicleController`

```js
/** Estado mutable de un auto (solo datos, serializable). */
/** @typedef {{
 *  id:number, x:number, y:number, z:number, heading:number,
 *  vf:number, vl:number, yawRate:number, steerAngle:number, latAccel:number,
 *  drift:{active:boolean, time:number, charge:number},
 *  nitro:{charge:number, active:boolean},
 *  shieldLeft:number, surfaceId:number, offTrack:boolean
 * }} CarState */

/** Parámetros efectivos (clase + mejoras), derivados de datos. */
function deriveParams(vehicleDef, upgrades) /* -> VehicleParams */ {}

class VehicleController {
  /** @param {VehicleParams} params */
  constructor(params) {}
  /** Avanza un paso fijo. Muta `state`. No conoce Three ni la pista:
   *  recibe lo que necesita en `env`.
   *  @param {CarState} state @param {InputFrame} input
   *  @param {{surface:SurfaceDef, slope:number, banking:number}} env
   *  @param {number} dt @returns {SimEvent[]} */
  step(state, input, env, dt) {}
}
```
Garantías: determinista; sin asignaciones por paso; límites duros
(`|vf| ≤ maxSpeed·nitroMul·surface`); la IA usa exactamente esta clase.

### 7.4. `Track`

```js
/** @typedef {{seg:number, s:number, d:number, y:number, tx:number, tz:number,
 *   halfWidth:number, surfaceId:number, banking:number, slope:number,
 *   offTrack:boolean, covered:boolean, wallSide:-1|0|1}} TrackSample */
class Track {
  constructor(trackData) {}
  get id() {}  get length() {}  get gates() {}  get startGrid() {}
  get racingLines() {}  get events() {}  get minimap() {}
  project(x, z, hint) /* -> TrackSample */ {}
  sampleAt(seg, s, d) /* -> TrackSample */ {}     // pose en coordenadas de pista
  gateCrossed(prevS, curS, seg) /* -> gateIndex | -1 */ {}
}
```
Garantías: inmutable tras el bake; `project` con `hint` es O(1);
`length` coincide con el objetivo de diseño ±10 % (prueba).

### 7.5. Otros contratos (resumen)

| Módulo | Contrato mínimo |
|---|---|
| `AIController` | `decide(carState, trackSample, world, dt) → InputFrame` |
| `RaceManager` | máquina `Grid → Countdown → Racing → Finished`; emite eventos; no calcula física |
| `RankingSystem` | `update(cars) → ordered[]` por progreso real |
| `PowerUpSystem` | `modifiers(carId) → {accelMul, maxSpeedMul, absorb}`; pickups por datos |
| `SaveManager` | `load() → Profile`, `save(profile)`, migraciones por versión |
| `CameraRig` | `update(snapshot, alpha, dt)`; presets por datos |
| `RaceReadModel` | objeto plano para HUD: posición, vuelta, tiempos, nitro, ítem, minimapa |

## 8. Modelo de conducción: implementación

Para cada auto y paso (`dt = 1/120`):

```text
v_forward  vf  — velocidad en el eje del auto
v_lateral  vl  — velocidad lateral (deslizamiento)

1. Entrada: accel_cmd = throttle·A(vf) − brake·B − drag·vf·|vf|
   A(vf) = acceleration · (1 − (|vf|/vmax_efectiva)^k)   (curva con tope blando)
2. Giro:   yawRate_target = −steer · handling · C(|vf|)   (C: campana, pico a velocidad media)
           yawRate += (target − yawRate) · rateResponse·dt
3. Adherencia: vl *= exp(−gripLat · surface.gripMul · gripState · dt)
           (gripState baja en derrape; el ángulo de deslizamiento = atan2(vl, vf))
4. Derrape: entra con handbrake o |ángulo| > umbral; en derrape gripLat *= driftGripMul,
           autoridad de giro *= (1 + driftSteerBonus·driftControl) y contragiro asistido.
           drift.time acumula; si ≥ minTime y se endereza → charge de mini-turbo.
5. Nitro: si active y charge>0 → accel·nitroAccelMul, vmax·nitroSpeedMul; gasta charge.
6. Integración: pos += (forward·vf + left·vl)·dt; heading += yawRate·dt.
7. Altura y orientación visual desde TrackSample (pendiente, peralte).
```

Todos los números (`gripLat`, `driftGripMul`, umbrales, tiempos) son
**parámetros en `src/data/`**, ajustables en caliente con el panel de
depuración (§12). `deriveParams` convierte los tiers 1–5 de
[vehiculos-y-balance.md](vehiculos-y-balance.md) y las mejoras en estos
parámetros mediante tablas de interpolación; los tiers son lo que ve el
diseño, los parámetros son lo que ve la física.

**Colisiones (`physics/Collision`).** Cada auto tiene un OBB 2D derivado
de largo y ancho. Auto–barrera: si `|d| > halfWidth` y la zona es muro,
se proyecta de vuelta y se elimina la velocidad normal con pérdida de
fracción de `vf`. Auto–auto: OBB vs OBB con separación mínima y
intercambio de impulso con `restitution ≈ 0,2` y masa por clase.
Auto–obstáculo: círculo/OBB con efecto según tipo. Todo en orden de id
para determinismo. Los pares se filtran por vecindad en `s` (los autos
lejanos no se comprueban).

## 9. IA: arquitectura

La IA **no cambia las reglas del juego**: produce un `InputFrame`.

1. **Línea de carrera (bake).** Desde la línea central del circuito se
   calcula un desplazamiento lateral por muestra que suaviza (afuera →
   cuerda → afuera) en función de la curvatura. Una por tramo y por rama.
2. **Perfil de velocidad por clase (bake).** Para cada
   `(circuito, clase)`: velocidad máxima de curva `v = sqrt(aLatMax /
   |κ|)` con `aLatMax` del grip de la clase; una pasada hacia atrás
   propaga las frenadas (`v² ≤ v_next² + 2·brakeDecel·ds`) y una hacia
   adelante limita por aceleración. Es el techo físico que un humano
   perfecto podría usar.
3. **Habilidad.** `skill ∈ [0,1]` escala el perfil (≈ 0,85–1,0 del
   techo), la probabilidad y magnitud de errores, el tiempo de reacción
   y la agresividad de adelantamiento. **Dentro de la carrera `skill`
   es constante**; solo cambia entre carreras (16.3).
4. **Dirección.** Persecución de un punto adelantado en la línea
   (look-ahead proporcional a la velocidad) → `steer`; PID simple sobre
   velocidad objetivo → `throttle/brake`.
5. **Adelantamiento y evasión.** Sensores en coordenadas de pista (autos
   y obstáculos en la ventana `[s, s+L]`): se ajusta el desplazamiento
   lateral objetivo. Sin raycasts 3D.
6. **Recuperación.** Detector de atasco (velocidad < umbral durante N s
   o fuera de pista largo tiempo) → `RespawnSystem` al último
   checkpoint.
7. **Elección de rama.** Por perfil: probabilidad de tomar el atajo
   según `skill` y tiempo relativo.

**Harness headless:** `tools/simulate-race.js` ejecuta `RaceSim` en Node
con 6 IA sobre un circuito y una semilla y reporta tiempos, posiciones,
salidas de pista y atascos. Es la base de las pruebas de IA y de la
validación de balance.

## 10. Render, vehículos procedurales y recursos

### 10.1. Vehículos procedurales (maestro §17, biblia)

- **Datos separados de la malla:** una tabla por auto en
  `src/data/vehicles/` (dimensiones, estaciones de carrocería, ejes,
  ruedas, ADN, paleta, tiers). `buildVehicleMesh` solo convierte datos
  en geometría.
- **ADN común como parámetros**, no como código por auto: `dna = {
  lightPods:{count:4, mount:'hood'|'bumper'|'lowHood'|'grille'|'nose'},
  mudflaps:true, rollCage:true, windshieldBanner:true,
  doorNumber:7 }`. Un solo constructor produce los 6 chasis.
- **Partes móviles independientes:** ruedas delanteras con dirección,
  las cuatro con giro (velocidad / radio), carrocería con cabeceo y
  balanceo **calculados en la vista** desde el snapshot (aceleración
  longitudinal y lateral), sin tocar la simulación.
- **Librea por máscaras (biblia: skins):** textura de máscara RGB
  (Base / Franjas / Acentos) generada por canvas al cargar más tres
  colores de paleta como uniformes, aplicada sobre un material PBR
  (`MeshStandardMaterial`, o `MeshPhysicalMaterial` con barniz solo en
  la carrocería del LOD0). Intercambiar las 6 paletas en cualquier
  chasis cuesta un material, no una textura nueva, y encaja con la
  regla de pintura sólida 60/30/10 (semi realista, D-03). Calcomanías (parasol, dorsal
  en cuadrado blanco, patrocinadores técnicos) como planos texturizados
  en zonas definidas, con marcas ficticias.
- **Niveles de detalle:** jugador con LOD0 completo; rivales con LOD1
  (misma silueta, pasos de rueda y firma de faros; menos segmentos,
  materiales compartidos, sin calcomanías pequeñas).
- **Colisión desde dimensiones,** nunca desde la malla.
- **Plano de referencia:** `assets-source/vehiculos/` queda fuera del
  runtime.

### 10.2. Pista y entorno

`TrackView` genera la malla de superficie y muros a partir de
`TrackData` (extrusión por muestras con UV por distancia). Props
(vegetación, rocas, conos, farolas) con `InstancedMesh`. La
señalización del trazado (16.2) se define en datos (`signage`) y la
genera la vista. Distancia de visión y niebla se ajustan a 55 m/s: los
elementos importantes son legibles a ≥150 m. Estilo semi realista
(D-03): luz solar direccional más mapa de entorno prefiltrado (IBL) por
circuito, una sombra direccional con cascada única centrada en el auto
y tone mapping fílmico; asfalto y tierra con texturas tileables y mapa
de normales.

### 10.3. Cámara y efectos

`CameraRig` implementa resorte críticamente amortiguado, mirada
adelantada, mezcla de rumbo/velocidad, curva de FOV, sacudida y
reducción de distancia en túneles (consulta `trackSample.covered`). Los
efectos de velocidad (líneas, viñeta, partículas de tierra y humo de
derrape) se activan por snapshot y se desactivan con la calidad baja.

### 10.4. Recursos y calidad

- Registro central `Resources` con conteo de referencias; cada escena
  libera geometrías, materiales y texturas al salir (regla del maestro).
- Sin asignaciones por frame en los bucles calientes: vectores y
  matrices temporales reutilizados.
- `Quality`: presets (alto/medio/bajo) con tope de `pixelRatio` (≤ 2),
  resolución de sombras (2048/1024/apagadas), IBL, antialias y densidad
  de partículas; **resolución dinámica obligatoria** por el estilo semi
  realista (D-03): si el FPS medio cae bajo 50 durante 3 s, baja la
  escala de render antes de recortar otras cosas.

## 11. Guardado

`SaveManager` guarda en `localStorage` bajo una clave versionada. Esquema
(`Profile`):

```js
{ version: 1,
  credits: 0,
  selectedCar: 'hot-hatch',
  unlockedCars: ['hot-hatch','coupe','gt','sedan-awd','muscle','wedge'],   // gancho 16.8
  upgrades: { 'hot-hatch': { engine:0, tires:0, brakes:0, nitro:0 } },
  difficulty: { skill: 0.5, recent: [] },                      // gancho 16.3
  championship: { round:0, points:0, inProgress:false },
  records: { 'pacific-coast': { bestLap:null, bestRace:null } },
  rivalry: {},                                                  // gancho 16.1
  settings: { camera:{...}, bindings:{...}, volume:{...}, quality:'auto' } }
```

Escritura al terminar carrera y al cambiar ajustes, no por frame.
Errores de cuota o JSON corrupto: se respalda el valor antiguo bajo otra
clave y se arranca con perfil limpio, avisando al jugador. Cada cambio
de `version` incluye su migración probada.

## 12. Herramientas de depuración y ajuste

La sensación de conducción es el riesgo mayor, así que el ajuste debe
ser barato:

- **Panel `lil-gui`** (solo con `?debug=1`): todos los parámetros de
  `VehicleParams`, cámara y superficies, con presets guardables.
- **Recarga en caliente de datos** de `src/data/` (HMR de Vite) sin
  reiniciar la carrera.
- **Gizmos:** línea central, línea de carrera, puertas, cajas de
  colisión, proyección `(s, d)`, vectores `vf/vl`, punto objetivo de la IA.
- **Parámetros de URL:** `?seed=`, `?track=`, `?car=`, `?ai=0`,
  `?timescale=`, `?autostart=1` para pruebas automáticas.
- **Telemetría ligera:** `window.__perf` con FPS, ms de simulación,
  ms de render, draw calls, triángulos.
- **Grabación de inputs** para repeticiones deterministas (base de las
  pruebas de regresión de conducción).

## 13. Estrategia de pruebas

| Nivel | Qué | Herramienta |
|---|---|---|
| Unitarias deterministas | `core/math` (signos), `VehicleController` (monótono, límites, simetría de giro), `deriveParams`, `Collision`, `RankingSystem`, bake de pista | Vitest |
| Invariancia de frecuencia | Misma secuencia de inputs simulada con frames de 30/60/144 Hz → mismo estado final | Vitest |
| Reglas de arquitectura | Prueba que recorre imports: `three` solo donde se permite, sin ciclos, sin `Math.random` en la simulación | Vitest |
| Datos | Esquemas de vehículos/circuitos/economía válidos; longitudes de pista ±10 %; puertas ordenadas | Vitest + `tools/validate-data` |
| IA headless | 6 IA × 3 vueltas × 2 circuitos × N semillas: todos terminan, tiempo dentro de rango, sin salidas largas ni atascos | Vitest sobre `tools/simulate-race` |
| Regresión de conducción | Repetición grabada → hash de estado final estable | Vitest |
| Navegador | Arranca sin errores de consola, canvas no vacío, flujo menú → carrera → resultados, guardado persiste tras recargar | Playwright |
| Rendimiento | FPS y ms con 6 autos en el equipo de referencia vía `window.__perf` | Playwright + manual |
| Sensación | Sesiones de playtest guiadas (ver [playtests/](playtests/README.md)) | Manual (director, Gemini 2) |

Trazabilidad con los criterios del maestro §10:

| Criterio | Verificación |
|---|---|
| 60 FPS | Rendimiento (equipo de referencia, D-07) |
| Consistencia de simulación | Invariancia de frecuencia |
| Cámara estable | Playtest + gizmos; sin saltos > umbral entre frames (prueba) |
| Dos mapas recorribles | Datos + IA headless |
| 5 rivales terminan | IA headless |
| Sin atravesar límites / atascos | Colisión unitaria + IA headless |
| Checkpoints y vueltas | Unitarias de `CheckpointSystem` |
| Nitro configurable | Unitaria de `VehicleController` |
| Progresión persistente | Unitaria de `SaveManager` + Playwright |
| Menús, HUD, resultados | Playwright |
| Guardado al recargar | Playwright |

## 14. Presupuestos de rendimiento (semilla para estilo semi realista, a confirmar con D-07)

| Recurso | Presupuesto |
|---|---|
| Frame | 16,6 ms total: simulación ≤ 2 ms, render CPU ≤ 8 ms |
| Draw calls | ≤ 300 |
| Triángulos en pantalla | ≤ 600 k |
| Auto jugador (LOD0) | ≤ 40 k tris |
| Auto rival (LOD1) / lejano (LOD2) | ≤ 12 k / ≤ 4 k tris |
| Texturas | ≤ 160 MB en GPU; entorno IBL ≤ 512 px por cara; máscaras de librea 1024² |
| Sombras | 1 cascada, 2048² en alta; apagadas en calidad baja |
| GPU | ≤ 11 ms por frame en el equipo de referencia (D-07) |
| Memoria JS | Sin crecimiento sostenido entre carreras (prueba de fuga) |
| Carga | < 5 s al menú; circuito < 3 s |

## 15. Plan de implementación

Roles según la matriz del maestro §6.3. Los IDs 001–007 existen en el
[tablero](../ai-workspace/TASK_BOARD.md); 008 en adelante son
**propuestos** y se registran en el tablero al aprobarse. Cada tarea
sigue la plantilla del maestro §7.1 con archivos permitidos explícitos.

### Fase 0 — Diseño y contratos (gate G0)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 001 | GDD | Gemini 1 | Claude | — (este borrador es la base) |
| 002 | Arquitectura y contratos | Claude | Gemini 2 | 001 |
| 008 | `jsconfig`/`tsc --noEmit`, `contracts.js`, prueba de reglas de imports | Muse | Claude | 002 |
| 009 | Decidir D-01…D-12 con el director y registrar en decision-log | Director | — | 001, 002 |

### Fase 1 — Prototipo de conducción (gate G1)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 003 | Bootstrap Vite + Three.js, escena, plano, vehículo provisional | Muse | Gemini 2 | 008 |
| 010 | `GameLoop`, `EventBus`, `Prng`, `core/math` + pruebas de invariancia | Muse | Claude | 008 |
| 011 | `InputManager` (teclado con rampa, abstracción de mando) | Muse | Gemini 2 | 010 |
| 004 | `VehicleController` y `deriveParams` (diseño de Claude) | Muse | Claude | 010, 011 |
| 012 | `CameraRig` según GDD §5 | Muse | Claude | 003 |
| 013 | Panel `lil-gui`, recarga en caliente, gizmos | Muse | Gemini 2 | 004 |
| 006 | Hot Hatch v0 (cajas y puntos duros) | Muse | Gemini 2 | 003 |
| 007 | Hot Hatch v1 (paneles, librea ficticia, FPS con 6 autos) | Muse | Gemini 2 | 006, D-03, D-04 |
| 014 | Prototipo de mini-turbo de derrape detrás de flag | Muse | Claude | 004 |
| 005 | Validación de conducción y **decisión G1** | Gemini 2 | Muse | 004, 007, 012 |

### Fase 2 — Circuitos (gate G2)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 015 | Esquema `TrackDef`, `bakeTrack`, `Track.project` | Muse (diseño Claude) | Claude | G1 |
| 016 | `TrackView`: malla, muros, props instanciados | Muse | Gemini 2 | 015 |
| 017 | Superficies, límites, colisión con muros | Muse | Claude | 015, 004 |
| 018 | Checkpoints, vueltas, parrilla, `RaceManager` | Muse | Gemini 2 | 015 |
| 019 | Diseño de trazado y señalización de Pacific Coast | Gemini 1 | Claude | 015 |
| 020 | Pacific Coast implementado y recorrible | Muse | Gemini 2 | 016–019 |
| 021 | Diseño de Red Canyon (rama, túnel, tierra) | Gemini 1 | Claude | 015 |
| 022 | Red Canyon implementado | Muse | Gemini 2 | 020, 021 |
| 023 | Minimapa | Muse | Gemini 2 | 015 |

### Fase 3 — Competencia e IA (gate G3)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 024 | Colisión auto–auto (masa, restitución, coste de empuje D-11) | Muse | Claude | 017 |
| 025 | `SpeedProfile` y `RacingLine` (bake) | Claude diseña, Muse implementa | Claude | 015 |
| 026 | `AIController`: dirección, velocidad, adelantamiento, ramas | Muse | Claude | 025, 024 |
| 027 | `RespawnSystem` y detección de atasco | Muse | Gemini 2 | 018 |
| 028 | `RankingSystem` con ramas y flujo de fin de carrera | Muse | Gemini 2 | 018, 026 |
| 029 | Perfiles de IA y gestos firma (datos) | Gemini 1 | Claude | 026 |
| 030 | `tools/simulate-race` y pruebas IA headless | Muse | Gemini 2 | 026, 028 |
| 031 | Vehículos 2–6 (Coupé, GT, Sedán AWD, Muscle, Cuña): datos, modelo y tabla de balance; conviene partirla en tareas por auto | Gemini 1 datos / Muse | Gemini 2 | 007, 004 |

### Fase 4 — Gameplay y progresión (gate G4)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 032 | `PowerUpSystem`: nitro, escudo, pickups, obstáculos | Muse | Claude | 018 |
| 033 | `SaveManager` con versión y migraciones | Muse | Gemini 2 | 009 |
| 034 | `ProgressionSystem`, recompensas y Garaje | Muse | Gemini 2 | 033, 031 |
| 035 | Menús y escenas (`SceneManager`, Boot→Resultados) | Muse | Gemini 2 | 018 |
| 036 | Campeonato corto | Muse | Gemini 2 | 034, 035 |
| 037 | `Difficulty` adaptativa y `GoalsSystem` (si se aprueban 16.3, 16.7) | Muse | Claude | 034 |

### Fase 5 — Arte, audio y presentación (gate G5)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 038 | Sistema de librea por máscara, LODs y calcomanías ficticias | Muse | Gemini 2 | 007 |
| 039 | Arte de entorno de ambos circuitos | Muse (especif. Gemini 1) | Gemini 2 | 022 |
| 040 | HUD final | Muse (UX Gemini 1) | Gemini 2 | 035 |
| 041 | `AudioManager` y `EngineSynth` | Muse | Gemini 2 | 032 |
| 042 | Efectos (humo, tierra, líneas de velocidad, nitro) | Muse | Claude | 012 |
| 043 | Pasada de señalización del trazado en ambos mapas | Gemini 1 | Gemini 2 | 039 |

### Fases 6–7 — QA, optimización y release (gate G6)

| ID | Tarea | Resp. | Rev. | Depende de |
|---|---|---|---|---|
| 044 | Profiling y optimización contra el presupuesto §14 | Claude / Muse | Gemini 2 | G5 |
| 045 | Suite Playwright y regresión de conducción | Gemini 2 | Muse | G4 |
| 046 | Pasada de balance (6 clases × 2 circuitos) | Gemini 2 / Gemini 1 | Claude | 031, 030 |
| 047 | Validación de IA por circuito | Gemini 2 | Claude | 030 |
| 048 | Build de producción, matriz de navegadores, notas de versión, tag 0.1 | Muse | Gemini 2 | G6 |

**Ruta crítica:** 008 → 010 → 004 → 005 (G1). Mientras se implementan
003, 004 y 012, Gemini 1 puede avanzar el diseño de los dos trazados
(019, 021) sin bloquear a nadie, y Gemini 2 puede escribir los casos de
prueba de 005 y la matriz de arquitectura. **No se produce contenido en
volumen (Fases 2 en adelante) hasta pasar G1.**

## 16. Riesgos técnicos adicionales

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Tunelado de puertas o muros a alta velocidad | Alto | Cruce de segmento sobre `s`, muros por `d`, paso fijo de 120 Hz |
| Ambigüedad de posición en rutas alternativas | Alto | Progreso equivalente del bucle principal, histéresis de tramo |
| Convención de signos mal aplicada por distintos agentes | Alto | Centralizada en `core/math`, documentada en §6.1 y probada |
| IA que supera lo que un humano puede lograr | Medio | Perfil de velocidad derivado de la misma física y del grip de la clase |
| Acoplar HUD o audio al estado interno | Medio | Snapshot y `EventBus` como única interfaz |
| Fuga de recursos entre carreras | Medio | `Resources` con conteo y prueba de memoria |
| Derivar balance de números sueltos | Medio | Tiers 1–5 en datos y `deriveParams` único |
| Mini-turbo o dificultad adaptativa condicionan el diseño | Medio | Ganchos de datos, no sistemas; entran tras aprobación |

## 17. Decisiones técnicas (aprobadas el 2026-12-20)

| ID | Decisión | Alternativa descartada |
|---|---|---|
| T-01 | Añadir `src/render/` y subcarpetas `*/view/` | Mantener la estructura plana del maestro |
| T-02 | Simulación a 120 Hz, hasta 8 pasos por frame | 60 Hz (menos coste, menos finura) |
| T-03 | Física 2D propia con altura tomada de la pista; sin Rapier en el MVP | Rapier si colisiones lo exigen |
| T-04 | JSDoc con `tsc --noEmit` para contratos; código en JavaScript | JavaScript sin comprobación de tipos |
| T-05 | Pista en coordenadas `(s, d)` con bake a arreglos tipados | Consultas geométricas 3D directas |
| T-06 | Librea por máscara RGB y paleta como uniformes | Texturas pintadas por auto |
| T-07 | Versionar dependencias con versión exacta y `package-lock.json` | Rangos con `^` |
| T-08 | Pruebas de arquitectura (imports y aleatoriedad) en CI | Revisión manual |
