# Arquitectura técnica — STRADA · Passo Sera

Este documento describe la arquitectura interna de **STRADA · Passo Sera**: cómo se organiza el código, cómo funciona el bucle principal y los modos de juego, cómo se genera la ruta continua de `24 km` y se hace streaming del mundo, cómo operan las físicas de conducción, neumáticos y daños, cómo se conectan las rutas con los autos sin raycasting contra mallas, cómo se diseñan y exportan los vehículos desde Blender hasta WebGL 2, y cómo opera el pipeline de build, verificación y despliegue.

---

## 1. Visión general y mapa del repositorio

**STRADA · Passo Sera** es un juego de conducción en navegador basado en **WebGL 2** y **Three.js** (`0.180.0`), empaquetado con **Vite** (`7.3.8`, sin `vite.config.*`). Todo ocurre sobre un único corredor montañoso continuo de `24,000 m` (`LENGTH = 24000`), dividido en 6 sectores de `4,000 m` (`STAGE`), desde *Lago di Sera* hasta el faro de *Punta Stella*.

Dependencias de runtime mínimas: `three@0.180.0` y `qrcode-generator@2.0.4` (para el QR local de *Private drive*). El resto —streaming de terreno y vegetación, deformación de carrocería, motor de audio procedural, tipografía de instrumentos, shaders GLSL y generadores CAD en Blender/Python— está escrito en el propio repositorio.

| Ruta | Responsabilidad |
| --- | --- |
| `index.html` | Shell principal del juego (`#world`, `#hud`, `#overlay`, `#load`, póster inicial `/plates/2.webp`, entrada `./src/boot.js`). |
| `inspection.html` | Banco de inspección de estudio en WebGL que carga los 3 vehículos `Motor` con un `CubeCamera` procedural (`window.inspect`). |
| `src/` | Runtime del juego en ES modules: bucle principal, renderizado multipaso, ruta y streaming, físicas `120 Hz`, daños en Worker, audio `AudioWorklet`, HUD, menús, IA y multijugador. |
| `art/` | Proyectos editables de Blender (`.blend`) y scripts Python procedurales para carrocerías, cabinas, ópticas, puentes, túneles, pueblos, hitos y mapas de superficie. |
| `public/models/` | Geometría binaria compacta y tablas precomputadas (`.car`, `-lite.car`, `cockpit.bin`, `lampglass.bin`, `crinale.bin`, `riva.bin`, `bridges.bin`, `tunnels.bin`, `villages.bin`, `pass.bin`, `pace.bin`, `contact.bin`, etc.). |
| `public/surface/` | Atlas y mapas procedurales WebP/PNG/BIN (`bridges.webp`, `tunnels.webp`, `villages.webp`, `relief.webp`, `bosco.bin`, `beads.png`, `schist.png`, `chip.png`, `fields.png`, `weather.png`, `bark.png`, etc.). |
| `public/plates/` | 9 capturas de Photo mode (`1.webp` a `9.webp`) usadas en la pantalla de carga (`src/plates.js`). |
| `public/sound/` | Las dos pistas de música reproducidas (`Afterglow.mp3`, `Highline.mp3`); todo el resto del audio se sintetiza en tiempo real. |
| `tools/` | Precomputación offline (`crinale.mjs`, `riva.mjs`, `relief.mjs`, `pace.mjs`, `cockpit-layout.mjs`, `coach-lod.mjs`), empaquetado (`portable.mjs`, `site-packs.mjs`, `site-static.mjs`, `release.py`), servidor de prueba (`drive-preview.mjs`), verificadores y perfiladores GPU. |
| `server/` | Cloudflare Worker opcional (`server/index.js`) y migración SQLite/D1 (`server/drizzle/0000_private_drive.sql`) para sesiones de *Private drive* entre dos jugadores. |
| `tests/` | 63 suites de pruebas unitarias e integración ejecutadas con `node --test`. |

```mermaid
flowchart LR
  subgraph Offline["Autoria y precomputacion offline"]
    A1["art/*.py + Blender 5.2"]
    A2["tools/crinale.mjs, riva.mjs, relief.mjs"]
    A3["tools/cockpit-layout.mjs + coach-lod.mjs + pace.mjs"]
  end

  subgraph Assets["Activos precomputados (public/)"]
    B1["models/*.car y *.bin"]
    B2["surface/*.webp, *.png, bosco.bin"]
    B3["plates/ y sound/"]
  end

  subgraph Build["Pipeline de build y empaquetado"]
    C1["Vite build (dist/)"]
    C2["tools/portable.mjs (play/Strada.html)"]
    C3["tools/site-packs.mjs + site-static.mjs"]
    C4["tools/release.py (Strada-source.zip)"]
  end

  subgraph Runtime["Runtime en navegador (src/)"]
    D1["boot.js -> main.js (Strada)"]
    D2["route.js + Landscape Worker"]
    D3["drive.js + chassis.js + Damage Worker"]
    D4["renderer.js + optics.js + AudioWorklet"]
  end

  subgraph Backend["Backend opcional (server/)"]
    E1["Worker /api/drive + D1 private_drive"]
    E2["tools/host-access.mjs (STRADA-Privat.html)"]
  end

  A1 --> B1
  A1 --> B2
  A2 --> B1
  A2 --> B2
  A3 --> B1
  A3 --> D4
  B1 --> C1
  B2 --> C1
  B3 --> C1
  C1 --> C2
  C1 --> C3
  B1 --> C4
  C1 --> D1
  C2 --> D1
  C3 --> D1
  D1 --> D2
  D1 --> D3
  D1 --> D4
  D1 <--> E1
  E2 --> E1
```

---

## 2. Bucle principal, modos de juego, renderizado y audio

### 2.1 Arranque y orquestación

La ejecución inicia en `index.html`, que carga `src/boot.js`, el cual importa y llama a `launch()` en `src/main.js`.

1. **Pantalla de carga y subsistemas síncronos (`new Strada()`):**
   - `showPlates()` (`src/plates.js`) muestra el carrusel de fotografías manteniendo como máximo 2 `<img>` decodificadas a la vez.
   - Se instancian `settings()` (`src/settings.js`, persistencia en `localStorage['strada-passo-sera-1']`), `FramePacer` (`src/pacing.js`), `HUD` (`src/hud.js`), `Drive` (`src/drive.js`), `Trial` (`src/trial.js`), `SectorBook` (`src/sectors.js`), `Journey` (`src/journey.js`), `AudioDirector` (`src/audio.js`), `Input` (`src/input.js`), `Menu` (`src/menu.js`) y `Duo` (`src/duo.js`).
2. **Carga asíncrona (`Strada.prepare()`):**
   - Crea `Renderer` (`src/renderer.js`) y ejecuta en paralelo `game.prepare()` y `trial.prepare()` (que carga el fantasma de referencia `./models/pace.bin`).
   - Conecta el minimapa (`hud.chart.attach(game)`) y el temporizador GPU WebGL2 (`WorkTimer` en `src/driving-resolution.js`).
   - Carga la máscara de agua/charcos (`./models/contact.bin`) vía `audio.surfaceMaps()` y comparte el mismo `sampleWater` entre física (`state.sampleWater`), spray/huellas (`game.trails.sample`) y audio (`audio.sonic.water`).
   - Selecciona el auto guardado, aplica preferencias y llama a `warmDevice()` (`src/warmup.js`), que recorre todas las raíces visibles y ocultas de la escena, deduplica materiales en lotes de hasta 5 proxies, compila shaders en paralelo con `KHR_parallel_shader_compile` (`compileAsync`) y sube texturas antes del primer frame.
   - Dibuja el primer frame estacionado, revela el lienzo, llama a `duo.ready()` (por si existe invitación en el hash URL), instala referencias de depuración en `window` y arranca `requestAnimationFrame(this.frame)`.
3. **Eventos de dominio:** `Drive` emite eventos (`blowout`, `impact`, `recover`, `shiftLimit`, `pilot`, `split`, `finish`) hacia `Strada.event()`, que los distribuye a `audio.cue`, háptica (`input.feedback`), `game.crashes`, `game.cockpit`, `hud.toast`, `trial`, `sectors`, `journey` y `menu`.

### 2.2 Flujo por frame (`Strada.frame`)

El paso de simulación está fijado a `120 Hz` (`TICK = 1/120`), desacoplado de la tasa de presentación (`FramePacer`: `60`, `30` o sin límite). Cuando el auto está detenido, en menú o en **Photo mode**, el motor detiene la simulación y refina la imagen acumulando subpíxeles y apertura de lente delgada (`PhotoLens` en `src/lens.js`).

```mermaid
flowchart TD
  F["requestAnimationFrame(now) en src/main.js"] --> IN["Input.read() (src/input.js, src/touch.js)"]
  IN --> GATE["Duo.tickGate() + Glance.update() (src/glance.js)"]
  GATE --> CHK{"Estacionado, menu o duo bloqueado?"}

  CHK -- "Si" --> REF["Renderer.refine(state, sample): acumulacion TAA / PhotoLens"]
  CHK -- "No" --> ACC["Acumulador de paso fijo: TICK = 1/120 s / impactRate()"]

  ACC --> DT["Drive.tick(input) (src/drive.js)"]
  DT --> FB["Feedback.sample() (src/feedback.js) + Trial.tick() (12 Hz)"]
  FB --> PACE["FramePacer.present() (src/pacing.js) + WorkTimer / nextScale()"]
  PACE --> AUD["AudioDirector.update() -> SonicState Float32Array(111) -> AudioWorklet"]
  AUD --> HUD["HUD.update() + compass() 20 Hz (src/hud.js, src/navigation.js)"]
  HUD --> DRAW["Renderer.draw() (src/renderer.js)"]

  subgraph Offscreen["Pases offscreen (scene.matrixWorldAutoUpdate = false)"]
    O1["stream(d) chunks 80 m + LightRig.update()"]
    O2["1x scene.updateMatrixWorld()"]
    O3["SunCache (doble buffer, scissor 2 frames) + Basin (lagoMap)"]
    O4["CubeCamera (1 cara/frame) + Mirror planar (reflectionBand)"]
    O5["Reflejos de cabina + CabinLight (mapa solar interior)"]
    O1 --> O2 --> O3 --> O4 --> O5
  end

  DRAW --> O1
  O5 --> MAIN["Pase principal -> mainTarget (capas 0..9, car.cover, RoadBands, coach-lod)"]
  MAIN --> POST["Optics.finish(): airPass -> resolve/reconstruct -> isolate -> scatter -> film"]
```

### 2.3 Pipeline de renderizado, atmósfera y resolución adaptativa

- **Capas de cámara en `src/renderer.js`:**
  - `0`: carretera, terreno y estructuras estáticas (sombra y pase principal).
  - `1`: cielo y terreno visibles en sonda cubemap y pase principal.
  - `2`: auto del jugador y lluvia (`Rainfall`).
  - `3`: `Nature` (árboles/rocas instanciados; sombra, probe, espejo y principal).
  - `4`: puentes, pueblos y arroyo en espejo y principal.
  - `5`: tráfico y autos de pareja (`Motor`) en espejo y principal.
  - `6`: detalles e hitos auxiliares (cuenca lacustre, faro, fortaleza, puerto).
  - `7`: fantasma `Rival` de contrarreloj (solo principal; también usado en mallas lejanas de terreno en sus respectivas capas de escena).
  - `8`: malla `reflector` ligera del jugador (solo espejo de charcos).
  - `9`: malla opaca `car.cover` para pre-pase de profundidad y bandas fusionadas `RoadBands` / `bankDepth`.
- **Clima y luz (`src/light.js`, `src/climate.js`, `src/weather.js`, `src/sun-cache.js`):**
  - `LightRig` mantiene el diccionario global de uniformes `this.u` (`afternoon`, `sunset`, `journey`, densidad de lluvia, túneles, `lampOutput`, 6 autos vecinos).
  - `climate()` define frentes meteorológicos deterministas a lo largo de los `24 km` en modo `Changing`, enmascarando la lluvia dentro de túneles con `1 - tunnelShade(d)`.
  - `Rainfall` instancia hasta `17,736` trazas de lluvia en un volumen periódico de `32 × 16 × 32 m` alrededor de la cámara.
  - `SunCache` gestiona un atlas de sombras ortográfico con doble buffer (`5:8`); en marcha divide cada refresco en 2 mitades horizontales en frames consecutivos y hace crossfade (`shadeHistory`) entre atlas antiguo y nuevo para evitar saltos.
  - `reflectionSchedule()` (`src/fidelity.js`) intercala actualizaciones del espejo planar de asfalto y del `CubeCamera` (patrón de caras `[2,4,0,5,2,1,4,3]`) según distancia recorrida, giro y edad del frame.
  - `reflectionBand()` (`src/reflection-band.js`) proyecta los vértices de asfalto visibles para recortar verticalmente el pase del espejo planar al mínimo necesario.
- **Postproceso en 5 pases (`src/optics.js`, `src/air.js`, `src/reconstruct.js`):**
  1. `airPass`: AO local de cavidad y *god-rays* volumétricos a resolución reducida (dividiendo muestras entre ambos atlas de `SunCache` durante transiciones) con reproyección temporal.
  2. `resolve`: TAA con ciclo de 8 *jitters*, matrices de reproyección en doble precisión (`worldFlow`, `bodyFlow` para píxeles de carrocería `alpha < 0.39`, `skyFlow`), filtro Catmull-Rom sobre `lacquerHistory`, upscaling temporal `reconstructScene()` (`src/reconstruct.js`, hasta `1.53×` por eje cuando baja la escala dinámica) o acumulación bokeh `irisCell` en Photo mode.
  3. `isolate`: extracción de altas luces, emisores rojos profundos de freno/cola y máscara de cielo.
  4. `scatter`: desenfoque de bloom y rayos crepusculares en espacio de pantalla.
  5. `final` (`film`): composición bilateral de `air`, *motion blur* de fondo respetando etiquetas de alfa (`alpha > 0.955`), nitidez, bloom LED rojo, compresión de altas luces, viñeta y *dither*.
- **Calidad adaptativa (`src/fidelity.js`, `src/driving-resolution.js`):** 6 perfiles (`Auto`, `Low`, `Medium`, `High`, `X-High`, `Ultra`) con distancias de dibujo y densidades fijas en espacio de mundo; la adaptación solo ajusta escala de píxeles, sombra y reflejos usando la mediana de tiempo GPU de `WorkTimer` (`EXT_disjoint_timer_query_webgl2`), con fallback a cadencia CPU (`resolutionDelta` en `src/pacing.js`).

### 2.4 Modos de juego y audio procedural

| Modo (`Drive.mode`) | Módulos principales | Arquitectura y reglas |
| --- | --- | --- |
| `'drive'` | `src/drive.js`, `src/traffic.js`, `src/journey.js` | Exploración libre con tráfico bidireccional ambiental, modo crucero/autopiloto (`cruiseControls`) y guardado automático de marcador (`localStorage['strada-passo-sera-road-bookmark']`) cada `≥180 m` limpios. |
| `'trial'` | `src/trial.js`, `src/sectors.js`, `src/rival.js` | Contrarreloj punto a punto con penalizaciones (`+1 s` barrera, `+3 s` tráfico/recuperación, `+8 s` choque crítico). Graba fantasmas en binario (`MAGIC = 0x31524153`, 12 Hz, FNV-1a, hasta `32,768` frames) y compara contra `./models/pace.bin` o el mejor tiempo local (`localStorage['strada-passo-sera-ghost-1']`). `Rival` renderiza el fantasma en capa `7` en dos pasadas (depth pre-pass + Fresnel translúcido). |
| `'race'` | `src/race.js`, `src/classification.js` | Carrera de 6 autos (jugador P6 + 5 rivales con nombres propios). Todos los rivales usan la **misma** simulación completa `chassis.js` / `contact.js` / `suspension`. `scoreRace()` interpola cruces de meta exactos y congela clasificación al terminar el jugador. |
| `'pair'` | `src/duo.js`, `src/private-link.js`, `src/road-pair.js`, `src/invite-qr.js` | *Private drive* para 2 personas. Código base32 de 12 caracteres (`#join=...`, hash `SHA-256('room/1/' + code)`), verificación visual PIN de 4 dígitos, enlace directo WebRTC `RTCDataChannel('strada1', maxRetransmits: 0)` con SDP cifrado AES-GCM (`~22 Hz`) y fallback automático a relay HTTP `POST /api/drive` (`~6 Hz`). Colisiones auto-auto autoritativas en el host (`seat === 0`). |

**Motor de audio procedural (`src/audio.js`, `src/engine.js`, `src/sonic-*.js`):**
- `AudioDirector` instancia un `AudioWorkletNode('verona')` serializando `MotorSynth` y 5 módulos DSP vía `.toString()` (con fallback `BufferMotor` en bloques de `36 ms` si no está disponible).
- Cada frame, `SonicState.sample()` (`src/sonic-state.js`) empaqueta `Float32Array(111)` con estado de motor, carga de neumáticos, charcos (`contact.bin`), aerodinámica, daños, clima, sitios cercanos (`src/sonic-sites.js`: arroyos, cascada, funivia, tirantes de puente, costa) y 5 voces de tráfico con efecto Doppler.
- Submódulos DSP: `PowerUnit` (`src/sonic-power.js`, combustión física por evento de cilindro para flat-6, V10 odd-fire y turbo-6), `RoadNoise` (`src/sonic-road.js`), `Opponents` (`src/sonic-traffic.js`), `RainSynth` (`src/sonic-weather.js`, gotas modales + barrido de limpiaparabrisas), `Ambience` (`src/sonic-ambience.js`) y `AcousticCues`/`makeContacts` (`src/sonic-cues.js`, `src/sonic-foley.js`, banco foley a `24 kHz` con hasta 72 voces simultáneas para cambios, impactos, reventones, campanas de pueblo y aves).
- Las reflexiones tempranas/cola tardía (`Reflections`) se modulan por túneles, pueblos, bosque, puentes y profundidad de talud sin introducir artefactos Doppler al cambiar de carril.

---

## 3. Generación de mapas, ruta y streaming del mundo

### 3.1 Sistemas de coordenadas

Toda la simulación, la generación de terreno y la sincronización en red comparten un sistema de referencia determinista centrado en la carretera.

| Sistema | Ejes / Unidades | Uso | Conversión |
| --- | --- | --- | --- |
| Curvilíneo de ruta | `(d, l, h)` en metros. `d ∈ [0, 24000]`; `+l` cuesta arriba/este, `-l` lago/costa/oeste; `h` sobre el plano peraltado. | Física (`src/chassis.js`), colisiones de barrera, IA, `Trial`, `RoadPair`, streaming por chunks. | `PAVE = 4.25 m`, `RAIL = 4.68 m`. |
| Mundo Three.js | `(x, y, z)` en metros. Rumbo `a = 0` apunta a `-Z` (norte); `+X` este; `+Y` arriba. | Renderizado, cámaras, sombreado, partículas y escenas de Blender exportadas. | `roadPoint(d, l, h)`: `x = X(d) + l·cos(a)`, `y = Y(d) + h + l·bank(d)`, `z = Z(d) + l·sin(a)`. |
| Plano 2D de colisión | `(north, east)` | SAT vehículo-vehículo y barridos vehículo-barrera en `src/contact.js`. | `north = -z`, `east = x`. |
| Autoría Blender | `(x, y_fwd, z_up)` en metros. | Scripts en `art/*.py` y archivos `.blend`. | Exportación a WebGL: `(x, y, z) -> (x, z, -y)`. |

Para los taludes y costas lejanas, `sidePoint(d, l, h)` (`src/route.js`) limita la proyección perpendicular `l` al rango `[-32, +32]` y extruye el excedente puramente sobre el eje mundial `±X`, evitando que laderas o acantilados se plieguen sobre sí mismos en curvas cerradas.

### 3.2 Espina paramétrica y zonas canónicas (`src/route.js`)

Al importar `src/route.js`, se precomputan tablas `Float64Array` con resolución de `1 m` y un margen de `pad = 1600 m` a cada extremo (`27,210` entradas):
- **Rumbo `A[i]`:** spline de Hermite (`sampleSpline`) con semilla fija (`0xd66e21`), iniciado por 18 nodos manuales (`initHeading`) y generado por sector con factores de sinuosidad `[0.9, 0.93, 0.84, 1.04, 1.16, 0.90]`.
- **Elevación `Y[i]`:** spline de Hermite sobre 55 nodos (alcanza `354 m` cerca de `d = 17,440 m` en *Passo delle Aquile*) más 3 ondulaciones sinusoidales deterministas.
- **Posición `(X[i], Z[i])`:** integrada con pasos unitarios de longitud de arco 3D (`sqrt(1 - ΔY²)`), trasladada para que `(X[pad], Z[pad]) = (0, 0)`.
- **Derivadas `S[i]`, `K[i]`, `B[i]`:** pendiente (`grade`), curvatura (`curve = dA/ds`) y peralte (`bank`, acotado a `±0.065` sobre diferencia de rumbo de `30 m`). Las consultas `heading`, `grade`, `altitude`, `curve` y `bank` interpolan linealmente.
- **Intervalos canónicos:** 6 sectores de `4,000 m` (*Lago di Sera*, *Bosco Verde*, *San Luca*, *Val di Rocca*, *Passo delle Aquile*, *Costa d’Oro*), `10` túneles (`tunnels`), `11` puentes (`bridges`), `10` pueblos (`towns`), `2` arroyos (`creeks`) y `17` bosques (`forests`).

### 3.3 Terreno analítico y streaming de paquetes de `80 m`

El corredor se divide en chunks de `CHUNK = 80 m`:
- **`terrainHeight(d, l)` (`src/route.js`):** combina cortes en roca (`+l`), bajadas al lago (`-l`), aplanado de pueblos (`±14 m`), gargantas de puente, cauces de arroyo (`3686 < d < 5296`), bancos de nieve alpinos (`drift` entre `16732` y `18344 m`, sombreado y balizas en `src/alpine.js`), crestas lejanas en espacio de mundo (`l > 25`) y fondo submarino/costero (`l < -32` hasta `-166`).
- **33 cortes transversales canónicos (`cuts` en `src/verge-ground.js`):** desde `4.235 m` hasta `468 m`. `socketHeight()` realiza una intersección baricéntrica exacta sobre la triangulación real del arcén (incluyendo ampliaciones de acera en puentes) para asentar postes y rocas sin flotar.
- **Streaming con Web Worker (`src/landscape.js` + `src/scatter-worker.js`):**
  - `Landscape` mantiene 3 cachés `Map` (`road`, `grove`, `soil`) indexadas por `floor(d / 80)` y un único Web Worker inline con **un paquete en vuelo** a la vez y transferencia *zero-copy* de `ArrayBuffer` (si hay un fallo de caché en salto instantáneo, calcula síncronamente).
  - `configure(view)` fija el horizonte según el perfil de `src/fidelity.js` (`ahead = min(19, view.road + 3)`, `forest` hasta 19 chunks, `rear = view.rear + 1`, y `soil` solo para `[chunk-1, chunk, chunk+1]`).
- **Los tres tipos de paquete por chunk:**
  1. **`roadData` (`src/road.js`):**
     - `road` (capa `1`): banda de 7 columnas (`l ∈ [-4.585..4.585]`) cada `2 m` con bombeo parabólico `h = -0.00117 * l²`, normales continuas entre chunks (`crownNormals()`), marcas de juntas (`-1`) y derrame de luces de portal (`src/tunnels-light.js`).
     - `hill` (capa `0`, más pre-pase opcional `bankDepth` en capa `9`): laderas izquierda/derecha cada `2 m` con `joinBanks()` para continuidad de normales en fronteras y nieve en `tone.r`.
     - `hard` (capa `0`): lote único con guardarraíles metálicos (`beamProfile` de `src/road-hardware.js`), parapetos de madera en arroyos, bordillos, balizas de nieve (`src/alpine.js`), captadióptricos, drenajes, tachas reflectantes y bolardos (`src/roadworks.js`). Mantiene 3 rangos de índice: cercano completo, medio sin tornillería y silueta `contour`.
     - `sign` (capa `0`): señales montadas vía `src/placards.js` con prefijo `farCount` para distancia.
     - `stream` (capa `4`): agua del arroyo y poza de cascada (`src/creek.js`, `src/falls-site.js`) cuando el chunk cruza `[3688, 5296]`.
  2. **`scatter` (`src/scatter.js`):** hasta `3,600` instancias por chunk (`Float32Array`, `STRIDE = 20`: matriz afín de 16 floats con atributos empaquetados en la cuarta fila, color RGB y `id` de especie `0–33`). Incluye árboles héroe (`0–4`), rocas/pedregales (`5–10`), flora en tarjetas (`11–15`), hojarasca (`16`), siluetas de bosque (`17`), matas 3D (`src/meadow.js`, `23`), sotobosque (`src/underplant.js`, `24–26`), lechos rocosos (`src/bedding.js`, `27–30`) y hábitats de talud (`src/argine-sites.js`, `31–33`). Respeta zonas de exclusión (`signPocket`, `cascadeClearing`, plazas, puerto, observatorio y funivia).
  3. **`soilTile` (`src/soil.js` + `src/soil-view.js`):** textura `432 × 432` RGBA8 (`3 texels/m`, `144 × 144 m`, `729 KiB`) centrada en el chunk. Codifica altura exacta de los 14 primeros cortes en **RG** (16 bits), AO de contacto de árboles/arbustos/rocas en **B** y máscara de grava/pedregal en **A**. El shader `soilGLSL` la comparte con suelo, rocas, raíces y vegetación.
- **Agrupación de draw calls (`src/road-bands.js`):** `RoadBands` fusiona hasta 5 chunks consecutivos (`400 m`) por superficie (`road`, `hill`, `hard`, `sign`) en un solo draw de capa `9`. Si una barrera se deforma (`RailHistory` → `BarrierMeshes` en `src/rail-repair.js`), ese chunk se separa automáticamente de la banda para renderizar su geometría modificada.

### 3.4 Terreno lejano, hitos, vegetación multicapa y señalización

- **Terreno lejano y cuenca:**
  - `Crinale` (`src/crinale.js`, `public/models/crinale.bin`, `131 KB`): cinta continua de crestas (`2,719 × 24` vértices, `Int16` de elevación `y * 32`, reconstruida con `sidePoint()`).
  - `Riva` (`src/riva.js`, `src/riva-records.js`, `src/riva-sites.js`, `public/models/riva.bin`, `1.29 MB`): dispersión costera preordenada por `d` para búsqueda binaria (`lowerSite()`), más `RootBeds` (`src/riva-roots.js`) con contrafuertes de raíces y musgo acoplados al `soilMap`.
  - `Basin` (`src/basin.js`, `public/models/lago.bin` `2.41 MB` y `public/models/promontorio.bin` `712 KB` gzip, formato `LAGO`; no existe un `src/promontorio.js` separado): orilla opuesta del lago y *Promontorio di San Lupo*, con render de reflejo planar de agua (`lagoMap`/`lagoVP`).

| Módulo | Binario / Formato | Ubicación en ruta | Detalles clave |
| --- | --- | --- | --- |
| `src/bridges.js` | `bridges.bin` (`PNT5`, gzip) + `bridges.webp` | 11 puentes (`route.bridges`) | Posiciones delta cuantizadas (`1/1024 m`), 3 niveles de índice (`low`/`medium`/`full`), recorte bajo cubierta en espejo de asfalto y compensación subpíxel en tirantes. |
| `src/tunnels.js`, `src/tunnels-light.js` | `tunnels.bin` (`GAL1`, gzip) + `tunnels.webp` | 10 túneles (`route.tunnels`) | Coordenadas desenrolladas `(l, t, h)` reproyectadas a la curva real al cargar (`sampleBore()`), 3 LOD, luminarias analíticas cada `8 m` con halos y `tunnelLampColors`. |
| `src/villages.js` | `villages.bin` (`SER1` + `AOM1`) + `villages.webp` | 10 pueblos (`route.towns`) | 18 tipos de edificios y mobiliario en bloques de `80 m` ensamblados incrementalmente (presupuesto `0.46 ms`), con AO horneado y atlas de contacto `2048 × 4096`. |
| `src/porto.js` | `porto.bin` (`PRT1`) | `d ∈ [8380, 9320]` | Puerto de San Luca con 8 botes animados mediante uniformes `moorings`. |
| `src/forte.js` | `forte.bin` (`FOR1`, gzip) + `forte.webp` | `d ∈ [1688, 4992]` | Fortaleza isleña con 3 LOD con *dithering*, agujas de reloj, bandera y bote. |
| `src/stella.js` | `stella.bin` (`STL1`) + `stella.webp` | `d = 24000` (*Punta Stella*) | Faro con lente Fresnel giratoria (`2π / 10.8 s`), haces volumétricos dobles y mapa de contacto pavimentado. |
| `src/funivia.js` | `funivia.bin` (`AQL1`, gzip) | `d ≈ 16455–17761` | Teleférico con tabla de recorrido `sampleCarrier`, desaceleración en estaciones, cabeceo pendular y 3 LOD instanciados. |
| `src/osservatorio.js` | `osservatorio.bin` (`OBS1`) | `d = 18234` | Lote único con 4 articulaciones GPU: cúpula rotativa, tubo, compuertas y lente objetivo. |
| `src/cascata.js` | `cascata.bin` (`CAS1`) | `FALL = 4114`, `IMPACT = 8.61` | Cortina de agua parametrizada por tiempo de caída y 768 gotas/niebla balística. |
| `src/cronometro.js` | `cronometro.bin` (`CRN1`, gzip) | Metas/sectores (`4000..24000 m`) | Pórticos activos en contrarreloj/carrera que ajustan sus bases sobre el terreno real y muestran reloj LED de 7 segmentos. |

- **Vegetación y geología multicapa:** `Nature` (`src/nature.js`, `src/nature-lod.js`, `src/grove-view.js`, `src/vegetation.js`, `pass.bin`) gestiona árboles héroe, copas medias `crownMesh()` y tarjetas lejanas divididas en tres prefijos contiguos (`short` espejo, `casters` sombras, `total` principal) con transiciones *dithered*. A corta distancia se reemplazan rocas por `Falesia` (`src/falesia.js`, `src/stone-view.js`, `falesia.bin` con *shape keys* de erosión), se añaden estratos `Pietra` (`src/pietra.js`, `pietra.bin`), matojos de borde `Argine` (`src/argine.js`, `argine.bin`), hojarasca/grava paralaje `Bosco` (`src/bosco.js`, `public/surface/bosco.bin`), sotobosque 3D `Sottobosco` (`src/sottobosco.js`, `sottobosco.bin`), hiedra `Ivy` (`src/ivy.js`, `ivy.bin`) y ramitas terminales `Sprigs` (`src/sprigs.js`, `rami.bin`).
- **Señalización vial:** `src/sign-sites.js` recorre los `24 km` para ubicar advertencias de curva (verificando `blindBend()`), límites de velocidad, pórticos de sector, entradas de túnel y chevrones, y construye la tabla `pockets` de despeje visual que consultan árboles, rocas y balizas. `src/sign-layout.js`, `src/sign-type.js` y `src/signage.js` generan un atlas `1536 × 1536` con glifos vectoriales propios (sin fuentes web). `src/sign-kits.js` y `src/placards.js` ensamblan postes y herrajes ajustados con `socketHeight()` y normales analíticas.

---

## 4. Manejo de autos, físicas, neumáticos y sistema de daños

### 4.1 Flota y parámetros base (`src/motor.js`, `src/chassis.js`, `src/fleet.js`)

Los tres autos jugables de Verona tienen modelos físicos diferenciados y meshes de carrocería completa (`0.car`, `1.car`, `2.car`). El tráfico ambiental usa 3 variantes civiles Viaggio (`3-lite.car`, `4-lite.car`, `5-lite.car`: *Livia Turismo*, *Rocca Q4*, *Borgo Furgone*) elegidas de forma determinista por `variantAt()` en `src/fleet.js`, compartiendo las tres huellas de colisión, masas y batallas donantes con envolventes de techo más altas para el desvío de escombros.

| Vehículo | Motor | Potencia / Masa / Vel. máx. | Tracción | Redline / Caja | `grip` / `spring` / `delivery` | Carácter dinámico |
| --- | --- | --- | --- | --- | --- | --- |
| **Corsa 6S** (2025) | Twin-turbo flat-6 | `518 hp` / `1510 kg` / `305 km/h` | AWD (`drive: 0.34`) | `7850 rpm` / 7 vel. | `1.08` / `1.000` / `0.104 s` | Par amplio, aerodinámica y freno aéreo activos (`src/aero.js`). |
| **Falco R** (2026) | V10 atmosférico | `702 hp` / `1430 kg` / `335 km/h` | RWD (`drive: 0`) | `8850 rpm` / 7 vel. | `1.16` / `1.115` / `0.068 s` | Respuesta inmediata, mayor carga aerodinámica (`1.96e-4`). |
| **Strale 82** (1982) | V6 turbo | `362 hp` / `1150 kg` / `278 km/h` | RWD (`drive: 0`) | `7440 rpm` / 5 vel. | `0.98` / `0.873` / `0.235 s` | Ligero, lag de turbo marcado, zaga juguetona. |

### 4.2 Dinámica de chasis, tren motriz y suspensión (`src/drive.js`, `src/chassis.js`, `src/wishbone.js`)

- **Subpasos adaptativos (`src/drive.js`):** cada tick fijo de `120 Hz` llama a `subdivisions(s, dt)`, que divide el paso en `1..8` subpasos cuando hay otro auto a menos de `7.1 m` longitudinales o una barrera cerca (`|l| > 1.6 m`), buscando mantener el desplazamiento relativo de cierre en `≤ 0.202 m` por prueba de contacto.
- **Orden por subpaso (`Drive.tick`):** `stepChassis` → `updateTraffic` → `vehicleContact` (vecinos dentro de `5.49 m`) → `barrierContact` → actualización de velocidad lateral `lat` → `suspension` → `scoreRace` (si es carrera).
- **Transmisión y par (`setRatio`, `powertrain`):** caja automática sensible al acelerador o levas manuales con *buffer* de una solicitud, protección de sobre-régimen (`98.5%`), *rev-match* en reducciones, retardo asimétrico de turbo (`1/delivery`), corte de par en cambio, limitación por daño de motor (`1 - 0.454 * engineDamage`), arrastre cuadrático aero, resistencia por agua/hombro, desgaste permanente por golpes (`bodyWear`) y freno motor.
- **Transferencia de pesos y aerodinámica:** incorpora aceleración vertical en cambios de rasante (`normalG ∈ [0.69, 1.251]`), carga aerodinámica ajustada por densidad del aire según altitud y temperatura (`src/thermals.js`), momento del alerón trasero del Corsa 6S, transferencia longitudinal y lateral de peso, pérdida de agarre por sensibilidad a la carga y choque transitorio de mangueta (`frontShock`, `leftShock`, `rack` en `src/ride.js`).
- **Neumáticos y círculo de fricción combinado (`tire`, `axle`):** calcula deriva delantera/trasera (`α_f`, `α_r`), capacidad independiente por rueda con caída por hidroplaneo y baja presión, prioridad lateral y modulación ABS sensible a la humedad, repartiendo par/frenado según carga×agarre y *fade* individual. El diferencial produce par de guiñada `roadMoment` en superficies *split-μ*.
- **Integración y suspensión:** la velocidad de cuerpo `(u, v)` se rota con la guiñada de punto medio `0.5 * (r + r_next) * dt` para conservar energía en trompos violentos. Cabeceo, balanceo y *heave* usan la solución analítica exacta del oscilador subamortiguado (`spring`), haciéndolos independientes del número de subpasos. `src/wishbone.js` transforma la carrera de suspensión (`66 mm`) en caída (*camber*) y arco de mangueta real, desacoplado de desalineaciones permanentes por golpe (`alignHub`).
- **Geometría Ackermann (`Motor.pose`):** las ruedas en `.car` se ordenan `[RL, RR, FL, FR]` mientras la física usa `[FL, FR, RL, RR]` (mapeo `(i + 2) % 4`).

### 4.3 Contacto de rueda, termodinámica de frenos y fallo de neumáticos

- **Muestreo barrido (`sampleRide` en `src/ride.js`):** cada rueda integra de forma triangular el paso sobre juntas de dilatación (`src/bays.js`), rejillas de drenaje y tachas reflectantes (`src/road-detail.js`) para no saltarse micro-eventos a alta velocidad. Suma ruido multi-octava de asfalto y película de agua (`sampleWater`); si la película supera `0.34` por encima de `skimStart` (`[33, 30.5, 34] m/s`), aparece hidroplaneo (`skim`).
- **Frenos térmicos de dos nodos (`src/thermals.js`):** cada uno de los 4 discos modela piel de fricción y núcleo interno con un paso simétrico (dos medios pasos de convección `v^0.814` + radiación Stefan-Boltzmann + enfriamiento por spray atenuado por efecto Leidenfrost en caliente, rodeando la conducción exponencial exacta piel-núcleo). Recibe el `90%` del trabajo de frenado efectivo (post-saturación del neumático) y alimenta incandescencia (`420–820 °C`) y *fade* (`43%–53.3%`).
- **Alerón activo (`src/aero.js`):** exclusivo del Corsa 6S (`carId === 0`); despliega carga de crucero (`16–40 m/s`) y freno aéreo bajo frenada fuerte moviendo vértices por `gl_VertexID`. Si el daño plástico deforma esos vértices entre `2` y `16 mm`, `clearance()` atasca `wingTravel` y devuelve el bloqueo a la física de `stepAero`. (Nota: `src/wings.js` no es aerodinámica, sino aves planeadoras —gaviotas y águilas— cargadas desde `ali.bin`.)
- **Reventones y *run-flat* (`src/casing.js`):** `stepCasing` sigue fugas por daño, abrasión contra barrera, sobrecalentamiento de banda por freno de mano y fatiga por baja presión. Al superar `rupture = 0.902`, `ruptureWheel()` vacía la presión, golpea suspensión/dirección y genera el *shred* progresivo con caída de radio (`30–43 mm`) y martilleo periódico (`hammer`).
- **Representación visual de neumático y huellas:** `src/flex.js` aplasta la zona inferior de la carcasa y abomba los flancos (o pliega un neumático reventado) en el vertex shader usando el jacobiano inverso transpuesto para las normales; `src/rolling.js` genera desenfoque de radios (`7.28 ms`), pistas de freno y abrasión lateral; `src/torn-tread.js` añade bandas de goma desprendidas; `src/contact-trails.js` administra buffers GPU circulares para marcas de goma (`1040` quads) y spray/humo (`1056` billboards).

### 4.4 Colisiones, deformación en Worker y VFX de choque

- **Solver rígido 2D (`src/contact.js`):**
  - Envolventes octogonales achaflanadas (`hulls`) en `(north, east)`, sin retrovisores.
  - Auto-auto (`vehicleContact`): **SAT 2D** con centro de contacto promediado sobre aristas superpuestas.
  - Auto-barrera (`barrierContact`): evalúa cada vértice contra la curvatura del arco vial y el ancho dinámico `roadWidth(d, side, rails)`.
  - Impulso acoplado `2×2` (`solve()`) con masa efectiva rotacional, restitución dependiente de velocidad y cono de fricción Coulomb. Propaga `tyreDamage[0..3]`, `engineDamage` (un golpe trasero afecta ~3.5× más que uno frontal), desgaste `bodyWear` y desalineación de dirección (`±0.05`).
- **Deformación plástica asíncrona (`src/damage.js`, `src/damage-core.js`, `src/damage-worker.js`, `src/damage-channel.js`):**
  - `DamageJobs` lanza un Web Worker inline (con fallback síncrono automático). Al cargar, precomputa la textura procedural de abrasión/grietas `512 × 512`, las normales base, la tabla inversa voxelizada `11×10×25` (`nearestVertices`), los rangos de piezas desmontables y los triángulos de lentes de faro.
  - Cada `PanelDamage` usa un `id` de época y `ticket` FIFO para descartar instantáneas obsoletas tras reparaciones o reciclaje del pool de tráfico.
  - `DentSolver` calcula siempre desde coordenadas de reposo (`restPoint`) para evitar deriva acumulativa; aplica pliegues angulares, resistencia en pasos de rueda (`hardPoint`), límites asintóticos de aplastamiento (`±0.337 m` X, `+0.202/-0.19 m` Y, `±0.579 m` Z), ajuste rígido de matrícula (`plateFit`) y rotación de normales mediante la fórmula de Rodrigues (`updateNormals`). Sube a GPU únicamente páginas sucias fusionadas (`1024` vértices/página).
- **Daños especializados y VFX:**
  - `src/dent-lamps.js`: 8 slots ópticos con fallo progresivo de LEDs, atenuación y parpadeo de conector flojo.
  - `src/damage-lenses.js`: colapsa triángulos en lentes fracturadas y devuelve área/centroide para generar esquirlas.
  - `src/damage-glass.js`: 4 cristales con 2 orígenes de grieta cada uno (telaraña laminada en parabrisas vs granulado Voronoi templado con huecos en ventanillas).
  - `src/damage-components.js`, `src/damage-trim.js`, `src/crash-trim.js`: detecta retrovisores y matrícula trasera sin soldar; los abisagra en shader por debajo del umbral (`0.956`) o los desprende como cuerpos rígidos (`ReleasedParts`).
  - `src/crash-skin.js`, `src/crash-fx.js`, `src/crash-shaders.js`, `src/crash-chips.js`, `src/crash-bodies.js`, `src/crash-road.js`, `src/crash-wear.js`, `src/debris.js`: campo voxelizado inverso `11×10×25` (`33 kB`) para anclar vapor, humo, fuego catastrófico (`4.94 s`) y desviar hasta ~108 esquirlas, 264 chispas y 57 nubes de humo contra los autos vecinos y la geometría exacta de carretera/barreras/túneles.
  - `src/incident.js`: en impactos críticos de conducción libre (`Δv ≥ 15 m/s`), reduce la velocidad de presentación a `0.302×` (manteniendo la física en pasos exactos de `120 Hz`), activa la cámara orbital de incidente y calcula la cuenta atrás de recuperación (`wreckDuration = 4.8 s`).

### 4.5 Simulación compartida entre jugador, IA y tráfico

- **Rivales de carrera (`src/race.js`):** los 5 oponentes llaman exactamente a las mismas funciones que el jugador (`resetChassis`, `stepChassis`, `vehicleContact`, `barrierContact`, `suspension`, `climate`, `sampleWater`). Un planificador a `~12.8 Hz` (`0.078 s`) escanea `246 m` por delante, calcula puntos de frenada, trazada y adelantamientos, y solo entrega `{throttle, brake, turn, hand}` al mismo chasis (sin *rubber-banding* ni física simplificada).
- **Crucero del jugador (`cruiseControls` en `src/traffic.js`):** planifica a `~9 Hz` y alimenta igualmente `stepChassis`.
- **Tráfico ambiental (`src/traffic.js`):** avanza cinemáticamente en condiciones normales para sostener largas corrientes bidireccionales (`-660 m` a `+984 m`), pero al entrar en colisión comparte el **mismo** solver `vehicleContact`/`barrierContact`, `mechanicalDamage`, `RailHistory`, `PanelDamage` y `CrashFX`, pasando a dinámica balística de frenado/giro mientras dura el impacto.
- **Modo dúo (`src/road-pair.js`):** el host resuelve `vehicleContact` autoritativamente y envía registros `pending` de impulso (hasta 5 sin confirmar) que el invitado aplica una sola vez con `receiveReaction`.

---

## 5. Cómo se conectan las rutas y los autos

El espacio curvilíneo `(d, l, h)` de `src/route.js` actúa como el bus central de acoplamiento: la física no consulta mallas 3D de Three.js, y el renderizador coloca las mallas exactamente con las mismas funciones analíticas que lee la física.

```mermaid
flowchart LR
  R["src/route.js: tablas 1 m (X, Y, Z, A, S, K, B) + zonas"]
  RD["bays.js + road-detail.js + contact.bin + climate.js"]
  RH["RailHistory (src/rails.js)"]

  R -->|"grade, bank, curve, heading"| CH["stepChassis() + suspension() (src/chassis.js, src/ride.js)"]
  RD -->|"juntas, drenajes, tachas, agua, tunel"| CH
  RH -->|"roadWidth(d, side, rails)"| CT["barrierContact() (src/contact.js)"]
  R -->|"curvatura de arco y ancho nominal"| CT
  CT -->|"rails.strike(d, side, bend, paint)"| RH

  CH -->|"estado (d, l, yaw)"| REN["Renderer.draw() (src/renderer.js)"]
  R -->|"roadPoint(d, l, -0.00117*l^2 + 0.009)"| REN
  RH -->|"chunks en revised"| BM["BarrierMeshes (src/rail-repair.js) + RoadBands"]
  BM --> REN
  CH -->|"d"| STR["Landscape.warm(), SoilView, Crinale, Riva, Nature, LightRig, SonicSites"]
  STR --> REN
  CH -->|"(d, l, yaw)"| NET["Trial/GhostLine + RoadPair (extrapolacion con curve(d))"]
```

| Contrato | Productor | Consumidor(es) | Garantía de coherencia |
| --- | --- | --- | --- |
| Pendiente y peralte | `src/route.js` (`grade`, `bank`, `curve`, `heading`) | `src/chassis.js`, `src/renderer.js` | El peralte efectivo usa `bank(d) - 0.00234 * l`, que es la derivada exacta del bombeo `-0.00117 * l²` aplicado a los vértices en `src/road.js`. |
| Micro-relieve de calzada | `src/bays.js`, `src/road-detail.js`, `public/models/contact.bin` | `src/ride.js`, `src/road.js`, `src/contact-trails.js`, `src/sonic-state.js` | Juntas cada `32 m`, drenajes/tachas y máscara `128×128×3` de charcos se leen desde la misma fuente en física, render y audio. |
| Guardarraíl deformable | `src/rails.js` (`RailHistory`) | `src/contact.js` ↔ `src/rail-repair.js` ↔ `src/road-bands.js` | Un impacto en `barrierContact()` deforma el nodo de `2 m`, ensancha `roadWidth()` para impactos posteriores, actualiza vértices/pintura en `BarrierMeshes` y saca al chunk de `RoadBands`. |
| Posición de carrocería y cámaras | `src/drive.js` (`d, l, yaw`) + `src/route.js` (`roadPoint`) | `src/renderer.js`, `src/orbit.js`, `src/glance.js` | Las coordenadas del vehículo se proyectan con Euler `(atan(grade), -(heading + yaw), atan(bank), 'YXZ')`, igualando la malla del asfalto al milímetro. |
| Sincronización de red y fantasmas | `src/trial.js`, `src/road-pair.js` | `src/rival.js`, `src/duo.js`, `src/navigation.js` | Los paquetes guardan y extrapolan directamente `(d, l, yaw)` usando `curve(d)`, evitando deriva global en `24 km`. |

---

## 6. Generación de diseño de autos (Blender/Python → Binarios → Runtime)

### 6.1 Autoría procedural en Blender (`art/`)

- **Carrocería exterior (`art/coachwork.py` → `art/Verona.blend`, `public/models/0.car`, `1.car`, `2.car` y `-lite.car`):**
  - Construye paramétricamente los 3 chasis (`0` Corsa 6S, `1` Falco R, `2` Strale 82) desde perfiles longitudinales maestros (`chassis`, `profiles`, `shell`, `undertray`, `glasshouse`, `trim`) con modificadores `BEVEL` y `WEIGHTED_NORMAL` en la versión de detalle completo.
  - Comparte un orden fijo de slots de material (`MATS 0..18`, ampliado a `19..20` junto con `src/motor.js` y `art/viaggio.py`).
  - Las 4 pinzas de freno (`brakeCalipers`) se anexan explícitamente al final de la malla `body` en orden de rueda para que `src/calipers.js` pueda separarlas en runtime con vistas *zero-copy*.
  - Se exporta **una sola rueda maestra** (trasera derecha); en runtime se refleja y escala radialmente (`wf/wr`) para las 4 esquinas.
  - Hornea oclusión ambiental (AO) con `BVHTree.FromPolygons` (`64` rayos en full, `24` en LOD; omitido en modo `quick`) seguido de 2 pasadas de suavizado laplaciano ponderado por `max(0, dot(n_a, n_b))^4`.
  - `art/viaggio.py` genera los 3 autos civiles de tráfico (`3-lite.car`, `4-lite.car`, `5-lite.car`) con el mismo formato binario `STR1`.
- **Cubiertas ópticas (`art/lampglass.py` → `art/Lampglass.blend`, `public/models/lampglass.bin`):**
  - Extrae por **AST** 16 funciones matemáticas exactas desde `art/coachwork.py` (sin cargar su lógica de escena/exportación) para moldear policarbonato de pared simple que encaja sobre faros delanteros (`corsa`, `falco`, `sealed_beam`) y puentes/pilotos traseros (`bridge`, `strale_disc`).
- **Cabinas interiores (`art/cockpit.py` → `art/Cockpits.blend`, `public/models/cockpit.bin`):**
  - Coordina `art/cockpit-hands.py` (guantes y mangas lofted con palma sin costuras), `art/cockpit-trim.py` (salpicadero, difusores, interruptores), `art/cockpit-lower.py` (puertas, pedales, consola, selectores y asientos), `art/cockpit-studio.py` (materiales de estudio) y `art/cockpit-layout.py` (arte editable del tablero).
  - Define 81 IDs de material (`0..80`), 4 grupos por auto (`cabin`, `wheel`, `glass`, `gloves`) y roles de animación `control(tag)` (`1–2` levas, `3–6` agujas, `7–8` dedos en levas, `9–10` retrovisores, `11–13` pedales, `14` selector).
  - Descarta triángulos invisibles desde cajas de cabeza del conductor/pasajero y hornea AO por BVH separado para guantes (de modo que no proyecten sombra estática sobre el aro del volante).
  - **Contrato vectoriales↔Blender (`tools/cockpit-layout.mjs`):** ejecuta `Drive` y `makeInstruments()` en Node headless interceptando `document.createElement('canvas')` para volcar trazos vectoriales, diales, mapa de navegación, 53 iconos y `instrumentGlyphs()` a `temp/cockpit-layout.json` con un `digest` SHA-256 de `src/cockpit-dials.js` + `src/instrument-type.js`, que `art/cockpit-layout.py` exige antes de reconstruir `art/Cockpits.blend`.

### 6.2 Formatos binarios personalizados de vehículos

| Archivo | Magic / Compresión | Cabecera | Formato de vértice (16 bytes) | Índices y particularidades |
| --- | --- | --- | --- | --- |
| `0..2.car`, `0..5-lite.car` | `STR1` (`0x31525453`), sin gzip | `28 B`: magic + 6 floats (`hub`, `wr`, `wf`, `-axleR`, `-axleF`, `-tail`) | `Int16[3]` pos (`/12000`), `Int16[3]` normal (`/32000`), `Int16` slot material, `Int16` AO (`0..255`) | Dos paquetes consecutivos (`body`, `wheels`) con `Uint32` índices; triángulos degenerados por cuantización se eliminan al exportar. |
| `lampglass.bin` | `VLG1` (`0x31474c56`), sin gzip | `4 B` magic + 3 registros `<3I` (`vCount`, `iCount`, `split`) | `Int16[3]` pos (`/12000`), `Int16[3]` normal (`/32767`), `Uint8[4]` `[bond, edge, kind, shoulder]` | `Uint16` índices; `split` separa ópticas delanteras (`kind < 3`) de traseras para omitir las delanteras en cámara persecución. |
| `cockpit.bin` | `CKP3` (`0x434b5033`), gzip nivel 8 | `4 B` magic + 3 autos con pivote de columna `<4f` + 4 grupos (`cabin`, `wheel`, `glass`, `gloves`) | `Int16[3]` pos (`/12000`), `Int8[3]` normal (`/127`), `Uint8` mat (`0–80`), `Int16[2]` uv (`/8192`), `Uint8` AO, `Uint8` role | `Uint16` índices; escrito de forma atómica vía `.next` → rename. |

### 6.3 LOD de persecución por oclusión (`tools/coach-lod.mjs` → `src/coach-lod.js`)

`tools/coach-lod.mjs` realiza en CPU una prueba conservadora de oclusión desde los 8 vértices del volumen `chasePrism` detrás del auto: extrae láminas continuas opacas (`body` y `roof`), genera portales de oclusión (`portals()`), excluye el alerón animado del Corsa y codifica triángulos visibles en tramos RLE (`steps`) junto con un hash FNV-1a (`coachHash`). Con `--write`, actualiza directamente el bloque generado en `src/coach-lod.js`.

Reducción conseguida cuando el auto está intacto y en vista de persecución: Corsa `112,860 → 78,671`, Falco `121,302 → 92,634` y Strale `120,296 → 83,511` triángulos (~30% menos).

### 6.4 Ensamblaje, livery y detalle procedural en runtime

- **Carga unificada (`src/asset.js`):** `asset()` resuelve URLs `blob:` desde `globalThis.__stradaFiles` en la edición portable o rutas relativas en la web; `binary()` enruta automáticamente hacia `packedModels()` cuando existe `<script type="application/json" id="strada-packs">`, descomprimiendo cada grupo una sola vez con `DecompressionStream('gzip')` y liberándolo tras reclamar todas sus partes.
- **Exterior (`src/motor.js`):**
  - Material GLSL único con 21 slots de acabado (macro `#define LITE` para tráfico), reflejos cubemap con proyección de caja (`shell`), barniz Fresnel, nácar/satinado, sarga de carbono 2/2 procedural, gotas capilares (`beads.png`), suciedad (`fields.png`), reflejos de lámparas de túnel y etiqueta alfa (`0.04` jugador, `0.78` tráfico, `+0.116` emisores de freno) para TAA y *motion blur*.
  - `src/calipers.js`: separa las pinzas fijas por mangueta en un mesh dinámico que sigue dirección y camber sin girar con la rueda.
  - `src/rim.js`: subdivide dinámicamente anillos de llantas del tráfico deportivo dentro de una histéresis `13–17 m`.
  - `src/livery.js`: pinta franjas, *Targa* (con dorsales SDF `24`/`68`/`82`), *Tricolore* y acabados *Gloss*/*Satin*/*Pearl* 100% en shader (sin texturas de calcomanía).
  - `src/glazing.js`: traza por rayos dentro de las ventanillas exteriores (`m == 1`) asientos, casco, volante, brazos y guantes articulados por `src/cockpit-hands.js`.
  - `src/lamp-glass.js`: blend premultiplicado que preserva el tag alfa de carrocería, micro-gotas, estrías Fresnel y desactivación automática al dañarse el panel.
  - `src/machining.js`: detalle héroe de discos perforados, tornillería hexagonal, aros torneados, letras de perfil y banda de rodadura (atenuada con la velocidad).
  - `src/patina.js`: depósitos analíticos exponenciales por costado para agua, película vial y gravilla.
- **Cabina e instrumentos (`src/cockpit.js`):**
  - Carga `cockpit.bin` con `DecompressionStream('gzip')`, anima manos/mangas (cuaterniones de doble hueso en `src/cockpit-hands.js`), pedales, selectores (incluyendo rejilla H de 6 huecos + R en el Strale), levas, agujas, espejos retrovisores (render target en vivo `336/504/672 px` a `~18 Hz`) y limpiaparabrisas.
  - `src/instrument-type.js` implementa la tipografía vectorial de trazo central **Officina** (`Path2D`) con cifras tabulares; `src/cockpit-dials.js` actualiza los diales (`960×360` a `~30 Hz`), pantalla de navegación con `relief.webp` o cuentakilómetros mecánico (`512×256` a `~8 Hz`) y atlas de 53 leyendas (`768×768 × 2`).
  - `src/cockpit-grain.js` genera proceduralmente el relieve de cuero toroidal `256×256`; `src/cockpit-weather.js` simula gotas barridas por el limpia y grietas en un `CanvasTexture` `1920×768` sincronizado con `panelDamage.glass.scars`; `src/cabin-light.js` renderiza un mapa de sombras local `DepthTexture` (`768–2048 px`) actualizado bajo demanda.

---

## 7. Pipeline de build, empaquetado, verificación y despliegue

```mermaid
flowchart TD
  S1["art/*.py (Blender 5.2 + Python)"] --> P["public/ (models, surface, plates, sound)"]
  S2["tools/crinale.mjs, riva.mjs, relief.mjs, pace.mjs"] --> P
  S3["tools/cockpit-layout.mjs -> art/cockpit-layout.py"] --> P
  S4["tools/coach-lod.mjs --write -> src/coach-lod.js"] --> SRC["src/ + index.html"]
  P --> BUILD["npm run build: vite build --base=./"]
  SRC --> BUILD
  BUILD --> DIST["dist/ (web estatica lista para servir)"]

  DIST --> PORT["npm run portable (tools/portable.mjs) -> play/Strada.html"]
  DIST --> PACK["tools/site-packs.mjs + site-static.mjs -> 7 set-*.bin + manifest"]
  PACK --> WORKER["server/index.js + 0000_private_drive.sql (D1 + Worker)"]
  PASS["tools/host-access.mjs -> ~/STRADA-Privat.html + STRADA_HOST_SHA256"] --> WORKER
  P --> REL["tools/release.py -> play/Strada-source.zip + SHA256SUMS"]
```

### 7.1 Destinos de empaquetado

1. **Sitio estático estándar (`npm run build`):** ejecuta `vite build --base=./` (sin `vite.config.*`, configuración cero de Vite 7). Produce `dist/index.html`, un único bundle JS/CSS con hash en `dist/assets/` y copia `public/`.
2. **Edición offline portable (`npm run portable` → `tools/portable.mjs`):** incrusta CSS, póster `plates/2.webp`, licencias de Three.js y QR, e introduce cada archivo de `plates`, `models`, `surface`, `sound` y el bundle JS como etiquetas `<script type="application/octet-stream" ...>` en base64 (con gzip nivel 7 para `.bin`, `.car` y `.js`). El `boot()` inline descomprime una etiqueta a la vez con `DecompressionStream('gzip')`, borra el nodo DOM inmediatamente para contener el pico de RAM, registra las URLs `blob:` en `window.__stradaFiles` e importa la entrada. Resultado atómico: `play/Strada.html` (o `temp/candidate/Strada.html` con `CANDIDATE=1`).
3. **Sitio hospedado con empaquetado sin pérdida (`tools/site-packs.mjs` + `tools/site-static.mjs`):**
   - `tools/site-packs.mjs` agrupa 28 binarios no comprimidos en 7 archivos `models/set-<id>-<sha256_16>.bin` con gzip nivel 8: `start` (`0.car`, `pass.bin`, `pace.bin`), `traffic` (`0..5-lite.car`), `scenery` (15 `.bin` incl. `lampglass.bin`), `settlements` (`villages.bin`), `shores` (`riva.bin`), y opcionales de garaje `falco` (`1.car`) y `strale` (`2.car`). Deja sueltos los ya comprimidos (`cockpit.bin`, `tunnels.bin`, `bridges.bin`, `lago.bin`). Inyecta `<script type="application/json" id="strada-packs">` y `<link rel="preload" as="fetch">` (omitiendo `falco`/`strale`).
   - `tools/site-static.mjs` valida límites `<24 MiB` por archivo, metadatos OpenGraph/Twitter (`media/Strada.png`), `referrer=no-referrer`, limpia hashes antiguos y, para despliegues con Worker (`worker` o `stage`), incrusta `rootPage` en `dist/server/index.js` y prepara las migraciones SQLite/D1.
   - **Backend *Private drive* (`server/index.js`, `server/drizzle/0000_private_drive.sql`):** tabla mono-ranura `private_drive (slot = 1)` sin cuentas ni historial. `POST /api/drive` exige mismo origen, `JSON`, cuerpo `≤ 12 KiB`, tokens de 43 caracteres hasheados con SHA-256 (`STRADA_HOST_SHA256` para el anfitrión y `seat/<token>` por asiento), TTL de `15 min` para invitación, `120 s` sin *heartbeat* (`45 s` en ventana PIN) y `2 h` máximo por sesión. Operaciones: `create`, `join`, `admit`, `sync`/`resume`, `close`.
   - **Pase privado del anfitrión (`tools/host-access.mjs`):** genera `~/STRADA-Privat.html` (`0600`, fuera del repositorio) con CSP estricta (`default-src 'none'`), enlace `#host=<secret>` y QR SVG inline, imprimiendo únicamente el digest `STRADA_HOST_SHA256`.
4. **Archivo fuente editable (`tools/release.py`):** empaqueta código, scripts de Blender, tests, `server/`, `brand/` y `public/` en `play/Strada-source.zip` incluyendo `Strada/SHA256SUMS` y verificando integridad y mínimos de activos (`≥26 .blend`, `≥9 .car`, 9 plates).

### 7.2 Matriz de regeneración de activos

| Si modificas… | Regenerar / verificar con |
| --- | --- |
| `src/route.js` | `node tools/crinale.mjs`, `node tools/riva.mjs`, `node tools/relief.mjs`, `node tools/pace.mjs`, `npm run verify:route`, y revisar hitos/puentes/túneles/señales (`art/*.py`). |
| `art/coachwork.py` o `art/viaggio.py` | Ejecutar Blender sobre `art/coachwork.py` / `art/viaggio.py`, luego `node tools/coach-lod.mjs --write` y revisar `art/lampglass.py` (extrae funciones por AST). |
| `src/cockpit-dials.js`, `src/instrument-type.js` o `art/cockpit*.py` | `node tools/cockpit-layout.mjs` y `blender -b --factory-startup --threads 1 --python-exit-code 1 --python art/cockpit.py --`. |
| `art/lampglass.py` | Regenerar `art/Lampglass.blend` y `public/models/lampglass.bin` en Blender. |
| Puentes, túneles, pueblos o hitos (`art/*.py`) | Ejecutar los scripts correspondientes (`art/bridges.py`, `art/tunnels.py`, `art/villages.py`, `art/promontorio.py`, etc.) con sus flags de atlas/auditoría. |

### 7.3 Suite de verificación, pruebas y perfilado

| Comando | Cobertura |
| --- | --- |
| `npm test` | 63 suites en `tests/*.test.js` (`--test-concurrency=1`): dinámicas, caja, aero, pinzas, `coach-lod`, cabina, cristales, ópticas, postproceso, `private-room`, empaquetado de activos, etc. |
| `npm run verify:route` | `tools/survey.mjs`: barrido headless en CPU de los 301 chunks (`24 km`) en 7 perfiles comprobando finitud, continuidad de costuras y presupuestos de instancias. |
| `npm run verify:portable` | `tools/portable-check.mjs`: ejecuta `play/Strada.html` dentro de `node:vm`, comprueba cero URLs externas y verifica SHA-256 de cada Blob decodificado frente a `dist/` y `public/`. |
| `npm run verify:shaders` | `tools/glsl.mjs`: valida sintaxis y enlazado GLSL ES 3.00 de todos los `ShaderMaterial` con `glslangValidator -l`. |
| `node tools/check-site.mjs` | Comprueba paridad SHA-256, consumo de `<link rel="preload">` y ausencia de rutas locales filtradas en un sitio empaquetado con `site-packs.mjs`. |
| `node tools/drive-preview.mjs` | Servidor local en `127.0.0.1:5194` con `node:sqlite` en memoria simulando Cloudflare D1 para probar *Private drive* tras `npm run build`. |
| `node tools/check-link.mjs` / `tools/check-interface.mjs` / `tools/check-duo.mjs` | Pruebas end-to-end en Chrome/Playwright: admisión y corte de red, interfaz móvil/escritorio y QR, colisiones/reparación/relay en modo dúo. |
| `node tools/check-canopy.mjs` / `node tools/check-signs.mjs long` / `node tools/check-audio.mjs --quick` | Comprobaciones específicas de cubierta forestal, señalización vial a lo largo de la ruta y audio procedural. |
| `node tools/budget.mjs` / `node tools/parts.mjs` / `node tools/road-profile.mjs` | Perfiladores GPU WebGL2 (`EXT_disjoint_timer_query_webgl2`) por objeto, malla de vehículo y pase de renderizado. |
