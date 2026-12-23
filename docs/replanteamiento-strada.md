# Replanteamiento de Top Car Racing a partir de Strada

Estado: **aprobada la opción B** (2026-12-22, director): partir del código de Strada,
con manejo de autos y de mapas modular. Las secciones 2 y 4 quedan como registro
del análisis previo. Hecho: importación, paquetes de autos (`src/cars/`), paquete
del mapa (`src/maps/`), rutas en bucle y el M01 jugable con mundo propio
(`src/circuit/`, ver `src/maps/README.md`).
Pendiente: acercar el mundo del M01 a sus referencias, abrir la Ruta B, portar la
flota y la marca en pantalla.

Fuente: `Documents/game/Strada/ARCHITECTURE.md` y lectura parcial de su código.
Strada es [Leonxlnx/Strada](https://github.com/Leonxlnx/Strada), licencia MIT.
No se ejecutó Strada ni se midió su rendimiento.

## 1. Qué es Strada y en qué se diferencia

| Tema | Strada | Top Car Racing hoy |
| --- | --- | --- |
| Juego | Conducción y carrera en una carretera punto a punto de 24 km | Carreras arcade en circuitos cerrados, 6 autos, nitro, atajos |
| Coordenadas | Curvilíneas `(d, l, h)`, tablas cada 1 m | `(s, d)`, muestras de spline. **Mismo principio** |
| Simulación | 120 Hz con subpasos; pendiente y peralte afectan la física | 120 Hz; física 2D, la altura es solo visual |
| Chasis | Neumáticos con círculo de fricción, transferencia de peso, suspensión | Modelo arcade simple |
| Contacto | SAT 2D con impulso, daños, barreras deformables | Límite de pista (`clampToTrack`); sin choque entre autos |
| IA | Mismo chasis que el jugador, sin trampas | Diseñada igual, sin implementar |
| Render | 5 pases (TAA, bloom, AO), atlas de sombras, reflejos, 6 perfiles | Un pase, sombra simple, HDRI |
| Autos | Blender/Python a binario propio, AO por vértice | Procedural en JS y GLB; el Hot Hatch ya adapta el método de Strada |
| Audio | Sintetizado en AudioWorklet | No existe |
| Tamaño | ~32 000 líneas en `src/`, 63 suites | ~5 300 líneas (2 300 son datos), 9 suites |
| Versiones | Three 0.180, Vite 7.3, Blender 5.2 | Three 0.187, Vite 8, Blender 4.0.2 |

## 2. Opciones

| Opción | Qué implica | A favor | En contra |
| --- | --- | --- | --- |
| **A. Adoptar su arquitectura y portar módulos** | Se conserva el repo, los datos y las decisiones; se reescribe la conducción, el render y el pipeline por fases | El juego sigue jugable; no se hereda lo que no aplica | Más trabajo de integración que copiar |
| B. Partir del código de Strada | Se copia su repo y se convierte en juego de circuitos | Arranca con su calidad visual y su física | Su ruta, carrera, colisiones y mundo asumen una sola carretera de 24 km; `chassis.js` importa `route.js` y `motor.js`. Habría que rehacer M01, el arcade, el nitro y los tests |
| C. Reescribir desde cero con su estilo | Código nuevo | Diseño limpio | Se pierde lo que funciona sin ganar nada de Strada |

**Recomendación: A.**

## 3. Qué se toma de Strada

| Elemento | Decisión propuesta |
| --- | --- |
| Tablas de ruta cada 1 m (rumbo, altura, pendiente, curvatura, peralte) como bus único | Adoptar |
| Eventos de dominio de la simulación hacia audio, HUD y cámara | Adoptar |
| IA que solo produce entradas para el mismo chasis | Adoptar (ya estaba diseñado) |
| Chasis: ejes, círculo de fricción, transferencia de peso, suspensión | Portar y ajustar a arcade |
| Contacto SAT 2D con impulso | Portar |
| Perfiles de calidad y resolución adaptativa | Portar |
| Sombras, TAA y postproceso | Portar después, midiendo FPS |
| Autos en Blender con AO por vértice | Seguir; exportar **GLB**, no `.car` |
| Audio de motor y neumáticos en AudioWorklet | Adaptar en una fase propia |
| Verificaciones headless (recorrido de ruta, shaders, presupuestos) | Adoptar |
| Daños, reventones, térmica de frenos, cabina, clima, tráfico, multijugador | Fuera del MVP |
| Streaming por chunks y workers | No hace falta en circuitos de 2,5 km |

Todo código copiado o adaptado conserva el aviso MIT en `public/assets/CREDITS.md`
y en la cabecera del módulo. La música de Strada y los autos Verona no se usan.

## 4. Plan por fases (opción A)

Cada fase termina con `npm test`, `npm run typecheck` y el juego jugable.

| Fase | Contenido | Listo cuando |
| --- | --- | --- |
| 0. Red de seguridad | Foto de los tiempos de vuelta actuales (`tests/baseline-drive.test.js`) | Cualquier cambio de conducción se ve en el diff |
| 1. Bus de ruta | Tablas de 1 m en `tracks/`; `Game.js` se divide en orquestador y eventos | Mismos tiempos que la foto |
| 2. Conducción | Pendiente, peralte, chasis por ejes, suspensión, contacto entre autos; drift y nitro encima | Vuelta completa con los 6 autos y prueba manual aprobada |
| 3. Carrera | IA, checkpoints CP1–CP10, posiciones | Carrera de 6 autos headless y en navegador |
| 4. Render | Perfiles de calidad, resolución dinámica, sombras, postproceso | 60 FPS en el equipo de referencia (D-07, abierto) |
| 5. Arte | Pipeline Blender para autos y props; vegetación con LOD | Comparación con las referencias del M01 |
| 6. Audio | AudioWorklet de motor, neumáticos y ambiente | Sonido en carrera |

## 5. Choques con decisiones vigentes

- **Sensación de manejo.** Strada se acerca a la simulación; el GDD pide arcade.
  La fase 2 porta la estructura y ajusta los números a arcade.
- **T-01 (estructura de `src/`).** Se mantiene; los módulos portados entran en sus carpetas.
- **Binario `.car`.** No se adopta: GLB ya funciona en el repo.
- **Otros agentes.** `master` recibe cambios de Muse VM (Hot Hatch). La fase 1 toca
  `src/app/Game.js`, así que conviene acordar quién lo edita.

## 6. Decisiones que necesita el director

1. Opción A, B o C.
2. Manejo: arcade sobre la estructura de Strada (recomendado) o tan realista como Strada.
