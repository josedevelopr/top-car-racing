# Arcade Racing --- Documento Maestro de Desarrollo

**Versión:** 0.1\
**Estado:** Pauta inicial / MVP\
**Tecnología principal:** JavaScript + Three.js\
**Plataforma inicial:** Navegador web\
**Fecha:** Diciembre de 2026

------------------------------------------------------------------------

## 1. Resumen ejecutivo

El proyecto consiste en desarrollar un juego de carreras arcade 3D para
navegador, inspirado en la progresión y sensación de velocidad de **Top
Gear 2** y en el dinamismo, los obstáculos y el carácter caótico de
**NASCAR Rumble**.

La intención no es construir un simulador realista. El objetivo es
conseguir una conducción accesible, precisa y divertida, con carreras
cortas, rivales controlados por IA, circuitos memorables, rutas
alternativas y progresión de vehículos.

El desarrollo se realizará con JavaScript y Three.js, mediante una
arquitectura modular. El trabajo se distribuirá entre Muse AI, Claude y
dos instancias/cuentas de Gemini, con responsabilidades diferenciadas y
entregables verificables.

### Objetivo del MVP 0.1

Entregar una versión jugable que permita: - Iniciar una carrera desde un
menú. - Seleccionar uno de seis vehículos. - Competir en dos
circuitos. - Correr contra cinco rivales controlados por IA. - Completar
carreras de tres vueltas. - Utilizar nitro y un potenciador defensivo
básico. - Consultar resultados y recibir recompensas. - Comprar mejoras
básicas. - Guardar el progreso localmente.

**Principio rector:** validar primero la sensación de conducción. El
contenido, los escenarios y los sistemas de progresión se construirán
sobre un núcleo de conducción satisfactorio.

------------------------------------------------------------------------

## 2. Visión del juego

### 2.1. Pilares de diseño

  -----------------------------------------------------------------------
  Pilar                   Referencia              Aplicación
  ----------------------- ----------------------- -----------------------
  Progresión              Top Gear 2              Campeonatos,
                                                  recompensas y mejoras

  Velocidad               Top Gear 2              Aceleración, velocidad
                                                  punta y nitro

  Caos controlado         NASCAR Rumble           Obstáculos,
                                                  potenciadores y
                                                  situaciones inesperadas

  Dominio del circuito    Ambas                   Curvas, atajos y rutas
                                                  alternativas

  Identidad               Diseño propio           Vehículos, escenarios y
                                                  rivales con
                                                  personalidad
  -----------------------------------------------------------------------

### 2.2. Experiencia objetivo

-   Carreras de aproximadamente 3 a 5 minutos.
-   Controles fáciles de aprender y con margen para mejorar.
-   Vehículos diferenciados por atributos, no por controles
    completamente distintos.
-   Circuitos que premien conocer el trazado.
-   Rivales que compitan sin recurrir a trampas evidentes.
-   Recompensas que permitan percibir progreso entre carreras.

### 2.3. Límites de alcance

No forman parte del MVP: - Simulación física realista. - Multijugador
online. - Daños mecánicos complejos. - Mundo abierto. - Clima dinámico
avanzado. - Personalización visual profunda. - Destrucción física de
escenarios. - Economía compleja o monetización.

------------------------------------------------------------------------

## 3. Alcance del MVP 0.1

### 3.1. Contenido

  Elemento                                                    Alcance
  --------------------------- ---------------------------------------
  Circuitos                                                         2
  Vehículos seleccionables                                          6
  Participantes por carrera                        6 (jugador + 5 IA)
  Vueltas por carrera                                               3
  Potenciadores                                        Nitro y escudo
  Modos                         Carrera individual / campeonato corto
  Guardado                                               LocalStorage
  Plataforma                                  Navegador de escritorio

Los valores son objetivos iniciales y podrán ajustarse mediante pruebas
de juego.

### 3.2. Vehículos iniciales

  -----------------------------------------------------------------------
  Clase             Perfil            Fortaleza         Compromiso
  ----------------- ----------------- ----------------- -----------------
  Compact           Equilibrado       Fácil de          Sin atributo
                                      controlar         sobresaliente

  Muscle            Potente           Aceleración y     Manejo más
                                      velocidad         exigente

  Rally             Adaptable         Rendimiento en    Menor velocidad
                                      tierra            punta

  Sport             Preciso           Manejo y          Menor tolerancia
                                      velocidad         a errores
  -----------------------------------------------------------------------

Atributos configurables: - `maxSpeed`: velocidad máxima. -
`acceleration`: aceleración. - `braking`: capacidad de frenado. -
`handling`: respuesta de giro. - `grip`: adherencia. - `driftControl`:
estabilidad durante el derrape. - `nitroCapacity`: capacidad del nitro.

Los valores concretos se definirán en una tabla de balance después de
implementar el primer controlador.

**Flota de 6 autos (decisión del director, 2026-12-19):** se trabaja
sobre los 6 autos de la biblia de diseño
(`docs/01-biblia-de-diseno-de-vehiculos.md`), cada uno con rol propio:
Hot Hatch #7 (equilibrado, auto inicial), Coupé Ligero #3 (manejo),
GT Europeo #5 (drift y velocidad), Sedán Turbo AWD #9 (todoterreno
estable), Muscle Car de Rally #12 (fuerza bruta) y Superauto en Cuña
#2 (extremo, sugerido desbloqueable). Las clases de la tabla anterior
quedan como perfiles de atributos; la disponibilidad inicial o por
desbloqueo de cada auto se define en progresión.

### 3.3. Circuito 01 --- Pacific Coast

**Rol:** circuito introductorio.

-   Ambientación: costa tropical.
-   Superficie predominante: asfalto.
-   Trazado: curvas abiertas y algunas curvas cerradas.
-   Ruta alternativa: camino costero secundario.
-   Evento ambiental: obstáculos sencillos.
-   Clima inicial: soleado.
-   Longitud objetivo: aproximadamente 2,5 km.
-   Dificultad: fácil.

Objetivos de aprendizaje: - Aceleración y frenado. - Giro en curvas. -
Uso del nitro. - Recuperación después de salirse de la trazada. -
Lectura de checkpoints y vueltas.

### 3.4. Circuito 02 --- Red Canyon

**Rol:** circuito de dificultad media.

-   Ambientación: desierto, cañones y estructuras industriales.
-   Superficies: asfalto y tierra.
-   Trazado: curvas cerradas, desniveles y cambios de superficie.
-   Rutas alternativas: túnel minero y desvío secundario.
-   Evento ambiental: obstáculos de rocas controlados.
-   Clima inicial: polvo ambiental ligero.
-   Longitud objetivo: aproximadamente 3 km.
-   Dificultad: media.

Objetivos de dominio: - Control del derrape. - Ajuste de velocidad antes
de curvas. - Elección de rutas. - Adaptación a distintas superficies.

Las longitudes son objetivos de diseño, no medidas definitivas. Se
ajustarán una vez que el trazado sea jugable.

------------------------------------------------------------------------

## 4. Mecánicas de juego

### 4.1. Modelo de conducción arcade

Se propone un controlador arcade propio, no una simulación automotriz
completa.

Componentes: 1. Movimiento longitudinal: aceleración, velocidad máxima,
frenado y desaceleración. 2. Dirección: giro dependiente de la velocidad
y del estado del vehículo. 3. Adherencia: modificación del
desplazamiento lateral según la superficie. 4. Derrape: estado
controlado que permite deslizar el vehículo sin perder completamente la
capacidad de dirección. 5. Nitro: impulso temporal con capacidad y
recuperación configurables. 6. Colisiones: resolución simplificada y
predecible. 7. Respuesta visual: inclinación de carrocería, suspensión
visual, partículas y efectos de velocidad.

La simulación de conducción debe ser independiente del renderizado
mediante un timestep fijo.

### 4.2. Cámara

La cámara de persecución debe: - Mantener el vehículo visible y
legible. - Suavizar cambios de posición y orientación. - Anticipar
ligeramente la dirección del movimiento. - Comunicar velocidad mediante
distancia, FOV y efectos moderados. - Evitar vibraciones y cambios
bruscos. - Permitir ajustar altura, distancia y sensibilidad.

La perspectiva definitiva se confirmará durante el primer prototipo. La
recomendación inicial es una cámara híbrida: lectura clásica de circuito
con comportamiento dinámico.

### 4.3. Potenciadores

MVP: - **Nitro:** impulso temporal de velocidad. - **Escudo:**
protección temporal frente a impactos o efectos de obstáculos.

Posteriores: - Turbo instantáneo. - Trampas temporales. - Otros
potenciadores de interacción.

### 4.4. IA de rivales

La IA inicial se basará en waypoints o una línea de carrera derivada del
spline del circuito.

Cada rival tendrá: - Velocidad objetivo. - Distancia de frenado. -
Tolerancia a la desviación. - Preferencia de adelantamiento. - Tiempo de
reacción. - Probabilidad limitada de error. - Capacidad de recuperación.

Se deben evitar comportamientos injustos, como aceleraciones
artificiales repentinas para alcanzar al jugador.

### 4.5. Carrera y clasificación

El sistema de carrera gestionará: - Parrilla de salida. - Cuenta
regresiva. - Inicio y final de carrera. - Checkpoints. - Conteo de
vueltas. - Posición relativa. - Cronómetro y tiempos por vuelta. -
Detección de finalización. - Resultados y recompensas.

La clasificación debe calcularse a partir del progreso real en el
circuito, no solamente de la distancia euclidiana al siguiente waypoint.

------------------------------------------------------------------------

## 5. Arquitectura técnica

### 5.1. Stack propuesto

  Tecnología              Uso
  ----------------------- -----------------------------------
  JavaScript ES Modules   Lenguaje y modularización
  Three.js                Renderizado 3D
  Vite                    Servidor de desarrollo y build
  Vitest                  Pruebas unitarias
  Playwright              Pruebas de navegador
  Howler.js               Gestión de audio, si aporta valor
  Web Audio API           Efectos y audio dinámico
  lil-gui                 Herramientas de depuración
  LocalStorage            Persistencia inicial

**Física:** no incorporar un motor físico externo en la primera
iteración. Implementar un modelo arcade sencillo. Evaluar Rapier
posteriormente si las colisiones o interacciones requieren una
simulación más robusta.

### 5.2. Arquitectura lógica

``` mermaid
flowchart TD
    APP[Game Application]
    CORE[Core / Game Loop]
    RENDER[Three.js Rendering]
    INPUT[Input Manager]
    SIM[Arcade Simulation]
    VEHICLE[Vehicle System]
    TRACK[Track System]
    RACE[Race Manager]
    AI[AI Controller]
    UI[HUD and Menus]
    AUDIO[Audio Manager]
    PROG[Progression]
    DATA[Configuration and Save Data]

    APP --> CORE
    CORE --> RENDER
    CORE --> INPUT
    CORE --> SIM
    CORE --> RACE
    CORE --> UI
    CORE --> AUDIO
    CORE --> PROG
    SIM --> VEHICLE
    SIM --> TRACK
    RACE --> AI
    RACE --> TRACK
    RACE --> VEHICLE
    PROG --> DATA
```

### 5.3. Estructura inicial del repositorio

``` text
arcade-racing/
├── public/
│   ├── assets/
│   │   ├── vehicles/
│   │   ├── tracks/
│   │   ├── textures/
│   │   ├── audio/
│   │   └── ui/
│   └── fonts/
├── docs/
│   ├── GDD.md
│   ├── TECHNICAL_ARCHITECTURE.md
│   ├── GAMEPLAY_SPEC.md
│   ├── VEHICLE_SPEC.md
│   ├── TRACK_SPEC.md
│   ├── ROADMAP.md
│   └── PERFORMANCE_TARGETS.md
├── ai-workspace/
│   ├── AGENT_RULES.md
│   ├── TASK_BOARD.md
│   ├── DECISION_LOG.md
│   ├── claude/
│   ├── muse/
│   ├── gemini-design/
│   └── gemini-qa/
├── src/
│   ├── app/
│   ├── core/
│   ├── input/
│   ├── physics/
│   ├── vehicles/
│   ├── ai/
│   ├── tracks/
│   ├── race/
│   ├── powerups/
│   ├── audio/
│   ├── ui/
│   ├── progression/
│   ├── data/
│   └── main.js
├── tests/
├── index.html
├── package.json
└── vite.config.js
```

### 5.4. Responsabilidades de los módulos

  Módulo                Responsabilidad
  --------------------- -------------------------------------------
  `Game`                Inicialización y ciclo de vida
  `GameLoop`            Timestep fijo y renderizado
  `SceneManager`        Escenas y transiciones
  `CameraManager`       Cámara de persecución
  `InputManager`        Teclado y futura compatibilidad con mando
  `ArcadePhysics`       Movimiento y respuesta arcade
  `SurfaceSystem`       Propiedades de superficies
  `Vehicle`             Estado y representación del vehículo
  `VehicleController`   Aceleración, giro, frenado y derrape
  `TrackManager`        Carga y gestión de circuitos
  `CheckpointSystem`    Progreso y validación de recorrido
  `RaceManager`         Estado general de carrera
  `AIController`        Decisiones de rivales
  `RankingSystem`       Clasificación
  `PowerUpSystem`       Activación y efectos de potenciadores
  `ProgressionSystem`   Recompensas y mejoras
  `SaveManager`         Persistencia local

### 5.5. Reglas técnicas

-   Usar ES Modules y evitar dependencias circulares.
-   Mantener configuración y balance fuera de la lógica cuando sea
    razonable.
-   Separar estado de simulación y representación visual.
-   Usar timestep fijo para conducción y física arcade.
-   No acoplar el HUD directamente a objetos internos de Three.js.
-   Gestionar recursos y liberar geometrías, materiales y texturas al
    descargar escenas.
-   Evitar crear objetos temporales innecesarios en cada frame.
-   Centralizar las entradas del jugador.
-   Mantener los circuitos basados en datos reutilizables.
-   Añadir pruebas a sistemas deterministas.
-   Registrar decisiones arquitectónicas relevantes en
    `DECISION_LOG.md`.

### 5.6. Circuitos mediante splines

Usar `CatmullRomCurve3` como punto de partida para definir la
trayectoria central.

Cada circuito debe proporcionar: - Puntos de control. - Ancho de
pista. - Geometría de superficie. - Límites y zonas fuera de pista. -
Checkpoints ordenados. - Posiciones de salida. - Waypoints de IA. -
Superficie por segmento. - Rutas alternativas. - Elementos ambientales y
obstáculos.

El generador de pista debe separar la geometría visual de los datos
utilizados para navegación, colisiones y clasificación.

------------------------------------------------------------------------

## 6. Organización del desarrollo con IA

### 6.1. Modelo de trabajo

Los cuatro recursos de IA no deben operar como cuatro desarrolladores
independientes modificando libremente los mismos archivos. Se
organizarán como un equipo con responsabilidades, contratos y
entregables.

El director del proyecto mantiene la autoridad sobre: - Prioridades. -
Alcance. - Aceptación de entregables. - Decisiones de producto. -
Resolución de conflictos entre agentes.

### 6.2. Roles

#### Claude --- Arquitectura y especialista técnico

Responsabilidades: - Diseñar arquitectura y contratos entre módulos. -
Resolver problemas técnicos complejos. - Diseñar y revisar el
controlador de conducción. - Diseñar algoritmos de IA y navegación. -
Revisar rendimiento y decisiones estructurales. - Realizar revisiones
técnicas de integraciones críticas.

No debe revisar exhaustivamente cada cambio trivial. Su intervención se
reserva para decisiones de alto impacto.

#### Muse AI --- Implementación

Responsabilidades: - Implementar módulos a partir de especificaciones. -
Crear componentes reutilizables. - Desarrollar HUD y menús. - Integrar
sistemas. - Corregir bugs reproducibles. - Añadir pruebas y
documentación de implementación.

Debe respetar los archivos permitidos y contratos definidos para cada
tarea.

#### Gemini 1 --- Game Design y contenido

Responsabilidades: - Elaborar y mantener el GDD. - Diseñar circuitos,
vehículos y atributos. - Especificar eventos y mecánicas. - Investigar
soluciones visuales y de Three.js. - Preparar especificaciones y prompts
de assets. - Proponer ajustes de experiencia y balance.

#### Gemini 2 --- QA, auditoría y documentación

Responsabilidades: - Diseñar casos de prueba. - Revisar criterios de
aceptación. - Detectar errores de integración. - Probar progresión,
carreras y clasificación. - Evaluar balance y comportamiento de IA. -
Revisar consistencia entre documentación y código. - Generar reportes de
regresión.

### 6.3. Matriz de responsabilidades

  ---------------------------------------------------------------------------
  Actividad      Claude          Muse           Gemini 1       Gemini 2
  -------------- --------------- -------------- -------------- --------------
  Arquitectura   Responsable     Apoya          Consulta       Revisa

  Conducción     Diseña/revisa   Implementa     Consulta       Prueba

  Circuitos      Revisa          Implementa     Diseña         Prueba
                 contratos                                     

  Vehículos      Revisa          Implementa     Diseña         Valida

  IA de rivales  Diseña/revisa   Implementa     Define         Prueba
                                                perfiles       

  HUD y menús    Consulta        Implementa     Diseña UX      Prueba

  Assets         Consulta        Integra        Especifica     Revisa

  Progresión     Revisa          Implementa     Diseña         Valida

  QA             Apoya           Corrige        Consulta       Responsable

  Release        Revisa          Integra        Consulta       Valida
  ---------------------------------------------------------------------------

### 6.4. Flujo de trabajo

``` mermaid
flowchart TD
    OWNER[Director del proyecto]
    DESIGN[Gemini 1 - Diseño]
    ARCH[Claude - Arquitectura]
    IMPL[Muse - Implementación]
    QA[Gemini 2 - QA]
    REVIEW[Claude - Revisión técnica]
    ACCEPT[Validación del director]
    OWNER --> DESIGN
    DESIGN --> ARCH
    ARCH --> IMPL
    IMPL --> QA
    QA --> REVIEW
    REVIEW --> ACCEPT
    QA -->|Defectos reproducibles| IMPL
    REVIEW -->|Cambios técnicos| IMPL
    ACCEPT -->|Aprobado| OWNER
```

No todas las tareas necesitan pasar por toda la cadena. Los cambios
pequeños y de bajo riesgo pueden seguir un flujo abreviado:
especificación → implementación → prueba.

### 6.5. Reglas de colaboración

1.  Una única fuente de verdad: documentos versionados en el
    repositorio.
2.  Una tarea tiene un único responsable de implementación.
3.  Cada tarea delimita archivos permitidos.
4.  No modificar contratos compartidos sin aprobación.
5.  Los agentes no deben sobrescribir cambios de otros agentes.
6.  Toda entrega debe incluir pruebas o pasos de validación.
7.  Las decisiones relevantes se registran en `DECISION_LOG.md`.
8.  No reenviar todo el historial del proyecto: entregar contexto
    específico.
9.  No aceptar cambios solo porque compilan; deben cumplir criterios
    funcionales.
10. El director aprueba los hitos de producto.

### 6.6. Gestión de contexto y consumo de tokens

-   Mantener un resumen de proyecto breve y actualizado.
-   Compartir especificaciones antes que conversaciones completas.
-   Enviar únicamente archivos relevantes para cada tarea.
-   Pedir diffs o listas concretas de cambios.
-   Evitar que varios agentes investiguen la misma cuestión.
-   Reservar Claude para decisiones complejas y revisión de alto
    impacto.
-   Usar Muse para implementación delimitada.
-   Usar Gemini 1 para diseño y contenido.
-   Usar Gemini 2 para revisión independiente y pruebas.
-   No solicitar a todos los agentes que vuelvan a explicar la
    arquitectura en cada tarea.

La disponibilidad exacta de modelos, integraciones, cuotas y capacidades
depende de las herramientas y planes vigentes. La asignación de roles es
una pauta operativa, no una afirmación de que exista una orquestación
automática entre las cuentas.

------------------------------------------------------------------------

## 7. Protocolo de tareas para agentes

### 7.1. Plantilla

Toda tarea debe registrarse con esta estructura:

``` markdown
# TASK-XXX — Nombre de la tarea

## Objetivo
Resultado concreto que debe producirse.

## Responsable
Agente encargado de implementar o producir el entregable.

## Revisor
Agente encargado de validarlo.

## Contexto
Descripción breve y enlaces a documentos relevantes.

## Dependencias
Módulos, contratos o tareas previas necesarias.

## Archivos permitidos
- ruta/archivo-a.js
- ruta/archivo-b.js

## Fuera de alcance
Cambios que no deben realizarse.

## Criterios de aceptación
- [ ] Criterio funcional 1.
- [ ] Criterio funcional 2.
- [ ] Pruebas ejecutadas.
- [ ] Sin regresiones conocidas.

## Entregables
- Archivos modificados.
- Pruebas.
- Resumen de implementación.
- Limitaciones conocidas.

## Estado
Backlog / Ready / In Progress / Review / Done / Blocked
```

### 7.2. Estados del tablero

  Estado        Significado
  ------------- --------------------------------------
  Backlog       Pendiente de priorización
  Ready         Especificación y dependencias listas
  In Progress   En implementación
  Review        Esperando revisión
  Blocked       Bloqueada por dependencia o decisión
  Done          Criterios de aceptación cumplidos

### 7.3. Integración de código

-   Trabajar en ramas o cambios aislados cuando sea posible.
-   Evitar que dos agentes editen simultáneamente el mismo archivo.
-   Integrar mediante pull request o revisión de diff.
-   Ejecutar pruebas antes de integrar.
-   Registrar cambios de contratos.
-   Mantener una versión funcional en la rama principal.

------------------------------------------------------------------------

## 8. Roadmap de desarrollo

Estimación orientativa para una persona que coordina y utiliza agentes
de IA con dedicación intensiva. Los tiempos son días de trabajo
efectivo, no fechas garantizadas.

  Fase        Trabajo                                   Estimación
  ----------- ---------------------------------- -----------------
  0           GDD, arquitectura y contratos              2--3 días
  1           Core y prototipo de conducción             4--6 días
  2           Sistema de circuitos y dos mapas           4--5 días
  3           IA y competencia                           4--6 días
  4           Gameplay y progresión                      3--5 días
  5           Arte, audio y presentación                 5--7 días
  6           Optimización y QA                          3--5 días
  7           Build y release MVP                        1--2 días
  **Total**                                        **26--39 días**

### Fase 0 --- Diseño y arquitectura

Entregables: - GDD inicial. - Arquitectura técnica. - Estructura del
repositorio. - Contratos de módulos. - Criterios de aceptación. -
Tablero de tareas.

### Fase 1 --- Prototipo de conducción

Entregables: - Proyecto Three.js ejecutable. - Escena de prueba. -
Vehículo provisional. - Cámara de persecución. - Aceleración, frenado y
dirección. - Derrape. - Nitro. - Herramientas de ajuste.

**Hito:** conducir un vehículo en una pista de prueba y validar que la
experiencia sea divertida.

### Fase 2 --- Circuitos

Entregables: - Generador de pistas. - Splines. - Superficies. -
Checkpoints. - Límites de pista. - Pacific Coast. - Red Canyon.

### Fase 3 --- Competencia e IA

Entregables: - Parrilla de seis vehículos. - Cinco rivales IA. -
Waypoints y línea de carrera. - Adelantamientos básicos. - Recuperación
de errores. - Clasificación y finalización.

### Fase 4 --- Gameplay y progresión

Entregables: - Potenciadores. - Selección de vehículos. - Recompensas. -
Mejoras. - Campeonato corto. - Guardado local.

### Fase 5 --- Arte y presentación

Entregables: - Modelos de vehículos. - Escenarios. - Texturas. - HUD y
menús. - Audio y música. - Efectos visuales.

### Fase 6 --- QA y optimización

Entregables: - Pruebas funcionales. - Pruebas de regresión. - Balance de
vehículos. - Validación de IA. - Optimización de renderizado. -
Corrección de errores.

### Fase 7 --- Release

Entregables: - Build de producción. - Pruebas en navegadores objetivo. -
Notas de versión. - Documentación de instalación y ejecución. - Versión
0.1 etiquetada.

------------------------------------------------------------------------

## 9. Primer sprint: tareas concretas

El primer sprint debe validar el núcleo del juego. No debe intentar
completar el producto.

### TASK-001 --- Definición del GDD

**Responsable:** Gemini 1\
**Revisor:** Claude

Entregables: - GDD. - Especificación de conducción. - Tabla inicial de
atributos de vehículos. - Especificación de cámara. - Descripción
funcional de los dos circuitos.

### TASK-002 --- Arquitectura y contratos

**Responsable:** Claude\
**Revisor:** Gemini 2

Entregables: - Arquitectura técnica. - Estructura de carpetas. -
Contratos de `GameLoop`, `InputManager`, `VehicleController` y
`Track`. - Decisiones técnicas registradas.

### TASK-003 --- Bootstrap Three.js

**Responsable:** Muse\
**Revisor:** Gemini 2

Criterios: - \[ \] Proyecto Vite ejecutable. - \[ \] Escena Three.js. -
\[ \] Cámara y luces. - \[ \] Plano de prueba. - \[ \] Vehículo
provisional. - \[ \] Controles de teclado. - \[ \] Redimensionamiento
correcto. - \[ \] Sin errores de consola.

### TASK-004 --- Controlador arcade

**Responsable:** Muse\
**Diseño/revisión técnica:** Claude\
**QA:** Gemini 2

Criterios: - \[ \] Aceleración configurable. - \[ \] Velocidad máxima. -
\[ \] Frenado. - \[ \] Giro dependiente de velocidad. - \[ \] Derrape
controlable. - \[ \] Nitro. - \[ \] Simulación independiente del FPS. -
\[ \] Parámetros ajustables sin modificar la lógica central.

### TASK-005 --- Validación de conducción

**Responsable:** Gemini 2\
**Correcciones:** Muse\
**Apoyo:** Claude

Pruebas: - Arranque y frenado. - Giros a distintas velocidades. -
Derrape en curva. - Uso de nitro. - Colisiones con límites. -
Estabilidad a distintas frecuencias de renderizado. - Sensación de
control y respuesta.

**Criterio de salida del sprint:** existe un prototipo que se puede
conducir de forma consistente y que ha sido validado manualmente.

------------------------------------------------------------------------

## 10. Criterios de aceptación del MVP

  -----------------------------------------------------------------------
  Área                                Criterio
  ----------------------------------- -----------------------------------
  Renderizado                         Objetivo de 60 FPS en equipo de
                                      referencia

  Simulación                          Resultado consistente a distintas
                                      tasas de renderizado

  Cámara                              Seguimiento estable y legible

  Circuitos                           Dos mapas completos y recorribles

  IA                                  Cinco rivales capaces de completar
                                      carreras

  Colisiones                          Sin atravesar límites de forma
                                      habitual ni quedar atrapado

  Vueltas                             Checkpoints y conteo correctos

  Nitro                               Activación y duración configurables

  Progresión                          Recompensas y mejoras persistentes

  Interfaz                            Menús, HUD y resultados funcionales

  Guardado                            Recuperación de progreso al
                                      recargar
  -----------------------------------------------------------------------

La meta de 60 FPS debe verificarse en un equipo de referencia definido,
con resolución y navegador documentados. No constituye una garantía
universal.

------------------------------------------------------------------------

## 11. Riesgos y mitigaciones

  -----------------------------------------------------------------------
  Riesgo                  Impacto                 Mitigación
  ----------------------- ----------------------- -----------------------
  Conducción poco         Crítico                 Prototipo antes de
  satisfactoria                                   producir contenido

  Física demasiado        Alto                    Modelo arcade propio y
  compleja                                        alcance limitado

  IA que abandona la      Alto                    Waypoints, recuperación
  pista                                           y pruebas por circuito

  Desincronización entre  Alto                    Contratos, archivos
  agentes                                         permitidos y
                                                  responsable único

  Exceso de consumo de    Medio                   Especificaciones cortas
  contexto                                        y tareas delimitadas

  Assets inconsistentes   Medio                   Guía visual y
                                                  especificaciones
                                                  compartidas

  Caída de rendimiento    Alto                    Presupuesto de
                                                  polígonos, profiling y
                                                  pruebas tempranas

  Circuitos difíciles de  Medio                   Datos separados de
  mantener                                        geometría visual

  Alcance creciente       Alto                    Congelar MVP y
                                                  registrar ideas
                                                  posteriores
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 12. Evolución posterior al MVP

### Versión 0.2

-   Más vehículos.
-   Nuevos circuitos.
-   Potenciadores adicionales.
-   Rivales con perfiles avanzados.
-   Mejoras visuales y de audio.
-   Más opciones de campeonato.

### Versión 0.3

-   Daños visuales.
-   Eventos de circuito adicionales.
-   Más profundidad en progresión.
-   Clima y condiciones ambientales ampliadas.

### Versión 0.4

-   Investigación de multijugador.
-   Arquitectura de sincronización.
-   Salas y matchmaking, si el diseño lo justifica.
-   Rankings y competencias online.

El multijugador debe tratarse como una línea de investigación
independiente. No debe condicionar la arquitectura del MVP antes de
validar el juego individual.

------------------------------------------------------------------------

## 13. Decisiones pendientes

Las siguientes decisiones deben cerrarse antes de ampliar la producción:

-   [ ] Perspectiva definitiva de cámara: clásica, baja cinematográfica
    o híbrida.
-   [ ] Plataforma: navegador primero o navegador con futura
    distribución de escritorio.
-   [ ] Estilo artístico: low-poly, estilizado, semi-realista u otra
    dirección.
-   [ ] Control inicial: teclado y posterior soporte de mando, o ambos
    desde el inicio.
-   [ ] Resolución y equipo de referencia para pruebas de rendimiento.
-   [ ] Modelo de progresión y economía.
-   [ ] Política de generación, licencia y procedencia de assets.

Mientras no se resuelvan, deben tratarse como decisiones abiertas y no
como requisitos definitivos.

------------------------------------------------------------------------

## 14. Definición de éxito

El MVP se considerará exitoso cuando un jugador pueda: 1. Abrir el
juego. 2. Elegir un vehículo. 3. Iniciar una carrera. 4. Conducir con
controles predecibles. 5. Competir contra cinco rivales. 6. Completar
tres vueltas en cualquiera de los dos circuitos. 7. Recibir un resultado
y una recompensa. 8. Comprar una mejora. 9. Volver a jugar y encontrar
su progreso guardado.

La prioridad de producción es:

**Conducción divertida → carrera funcional → circuitos → IA → progresión
→ presentación → optimización final.**

No invertir en contenido de gran volumen hasta validar los primeros tres
elementos.

------------------------------------------------------------------------

## 15. Instrucción general para los agentes

Este documento es la pauta inicial del proyecto y la referencia de
alcance del MVP 0.1.

Antes de implementar: - Leer las secciones relevantes. - Confirmar
dependencias. - Identificar archivos que se modificarán. - Señalar
contradicciones o requisitos ambiguos. - No ampliar el alcance por
iniciativa propia.

Durante la implementación: - Respetar contratos y convenciones. - No
modificar módulos fuera del alcance asignado. - Mantener cambios
pequeños y revisables. - Añadir pruebas cuando corresponda.

Al entregar: - Enumerar archivos creados o modificados. - Explicar
decisiones técnicas. - Indicar pruebas ejecutadas y resultados. -
Informar limitaciones y riesgos. - No declarar una tarea terminada si
sus criterios de aceptación no se cumplen.

------------------------------------------------------------------------

## 16. Features a considerar (investigación externa)

**Origen:** hilo de r/gamedev «Designing a Racing game. Outside of the
driving experience, what makes them fun?» (31 de julio de 2017),
https://www.reddit.com/r/gamedev/comments/6qo58w/designing_a_racing_game_outside_of_the_driving/
— revisado el 2026-12-19 ordenado por comentarios más votados y cruzado
contra este documento. Se excluyeron las ideas ya cubiertas por el MVP
(mejoras que se sienten y se ganan con la progresión; FOV variable con
la velocidad en la cámara de persecución). Las 10 features siguientes
son las más votadas que el documento todavía no consideraba.

**Estado:** features **a considerar**, no alcance aprobado. Ninguna
amplía el MVP 0.1 por sí sola: su adopción requiere aprobación del
director del proyecto, conforme a la sección 15. La columna «Momento
sugerido» es una recomendación de priorización, no una decisión.

**Limitaciones de la fuente:** es un hilo de desarrolladores, no una
encuesta de jugadores; el post original está borrado y solo quedan 18
comentarios principales, con puntuaciones bajas después de los dos
primeros. Los votos orientan, no validan: cada feature adoptada debe
confirmarse en playtest.

  -----------------------------------------------------------------------
  #   Feature                             Votos   Momento sugerido
  --- ----------------------------------- ------- -----------------------
  1   IA con personalidad expresiva       31      Fase 5 / v0.2
  2   Señalización sutil del trazado      11      **MVP (candidata)**
  3   Dificultad adaptativa entre         9       **MVP (candidata)**
      carreras
  4   Contacto y empuje sin daño          5       Fase 3–4 / v0.2
  5   Construcción que afecta la física   5       v0.2
  6   Estructura abierta, sonido por      4       Fase 5 / v0.2
      mejora y elección de cámara
  7   Metas de corto, mediano y largo     3       **MVP (candidata)**
      plazo
  8   Escalada de series y clases         2       v0.2 (decidir ya)
  9   Tráfico móvil e identidad de auto   2       v0.2
      modificado
  10  Derrape que carga mini-turbo        1       **MVP (candidata)**
  -----------------------------------------------------------------------

### 16.1. IA con personalidad expresiva (31 votos --- SixHourDays)

-   **Idea:** el momento memorable de una carrera puede ser un rival
    que se comporta como si tuviera personalidad: en el ejemplo del
    hilo, la IA copió el truco firma del jugador al cruzar la meta,
    como provocación.
-   **Brecha:** el pilar Identidad menciona rivales con personalidad,
    pero la IA de la sección 4.4 solo define parámetros de rendimiento
    (velocidad objetivo, frenado, errores, recuperación).
-   **Adaptación:** cada rival IA tiene un gesto firma barato de
    producir (celebrar, provocar al adelantar, imitar un derrape del
    jugador) y memoria mínima de rivalidad: el juego registra quién
    chocó o adelantó al jugador y lo señala como rival a batir, con
    recompensa menor por superarlo.
-   **Encaje:** `AIController` + presentación (Fase 5); la memoria de
    rivalidad puede adelantarse a la Fase 3 si resulta barata.
-   **Decisión pendiente:** ¿los rivales tienen nombre e identidad
    visible desde el MVP o recién en la v0.2?

### 16.2. Señalización sutil del trazado (11 votos --- weapon66)

-   **Idea:** el diseño del circuito debe fluir y anunciar las curvas
    con indicadores sutiles integrados al entorno, por ejemplo el
    suelo curvándose o peraltándose hacia la dirección del giro.
-   **Brecha:** los circuitos definen objetivos de aprendizaje y
    lectura de checkpoints (secciones 3.3 y 3.4), pero no un lenguaje
    visual que comunique el trazado antes de llegar a la curva.
-   **Adaptación:** definir una guía de señalización para Pacific Coast
    y Red Canyon: peraltes que anticipan el giro, marcas de frenado,
    vegetación, luz y elementos ambientales que apuntan la curva, y
    lectura clara de rutas alternativas sin carteles intrusivos.
-   **Encaje:** Fase 2 (circuitos); es criterio de aceptación visual de
    cada mapa, no un sistema nuevo.
-   **Decisión pendiente:** aprobar la guía de señalización junto con
    la dirección artística (sección 13).

### 16.3. Dificultad adaptativa entre carreras (9 votos --- notsowise23)

-   **Idea:** en lugar de rubber-banding dentro de la carrera, escalar
    la habilidad de la IA según los resultados anteriores del jugador.
-   **Brecha:** la sección 4.4 prohíbe aceleraciones artificiales para
    alcanzar al jugador, pero el documento no define ningún sistema de
    dificultad ni cómo se ajusta entre carreras.
-   **Adaptación:** tras cada carrera, ajustar los parámetros de los
    rivales (velocidad objetivo, distancia de frenado, probabilidad de
    error) según el resultado reciente: ganar seguido endurece la
    siguiente parrilla; perder seguido la suaviza. Dentro de la
    carrera no hay catch-up artificial.
-   **Encaje:** `AIController` + `ProgressionSystem` (Fases 3–4);
    persistir el nivel de dificultad en el guardado local.
-   **Decisión pendiente:** ¿dificultad adaptativa silenciosa, niveles
    elegibles por el jugador, o ambos?

### 16.4. Contacto y empuje sin daño (5 votos --- MrSmock)

-   **Idea:** embestir y empujar otros autos sin miedo al daño, con
    vehículos que no se sienten pesados, es parte central de la
    diversión arcade (ejemplo del hilo: Rocket League).
-   **Brecha:** las colisiones están definidas como resolución
    simplificada y predecible (sección 4.1) y el daño mecánico complejo
    está fuera del MVP, pero el contacto coche a coche como jugada
    ofensiva no está considerado.
-   **Adaptación:** el choque arcade desplaza al rival sin castigar al
    jugador: empujar a un rival hacia la tierra o fuera de la trazada
    es una maniobra válida, coherente con el caos controlado de
    NASCAR Rumble. Sin daño mecánico en el MVP.
-   **Encaje:** simulación arcade y colisiones (Fases 1 y 3); validar
    que la IA también lo usa y lo sufre de forma justa.
-   **Decisión pendiente:** ¿el empuje tiene coste o límite (por
    ejemplo, pérdida de velocidad) para evitar abuso?

### 16.5. Construcción que afecta la física (5 votos --- norlin)

-   **Idea:** armar el vehículo de forma que la construcción afecte su
    física y rendimiento, no solo su apariencia (ejemplo del hilo:
    Lego Racers).
-   **Brecha:** hay 4 vehículos por atributos y mejoras básicas
    (secciones 3.2 y 4), y la personalización visual profunda está
    fuera del MVP; no hay piezas visibles con efecto mecánico.
-   **Adaptación (v0.2):** piezas visibles con compromiso real: un
    alerón grande suma `grip` y resta `maxSpeed`; neumáticos de tierra
    mejoran fuera del asfalto y empeoran en recta. La mejora se ve en
    el auto y se siente al conducir.
-   **Encaje:** `Vehicle` + `ProgressionSystem`; requiere assets
    modulares, por eso no es candidata al MVP.
-   **Decisión pendiente:** ¿las mejoras del MVP ya deben tener
    representación visual mínima para no rehacer el sistema en la v0.2?

### 16.6. Estructura abierta, sonido por mejora y elección de cámara (4 votos --- Skyguard)

-   **Idea:** tres pedidos en un comentario: avanzar desbloqueando y
    comprando autos sin obligación de terminar una temporada empezada;
    variedad de sonidos auténticos, donde una mejora de escape cambia
    cómo suena el auto; y elección de vista en primera o tercera
    persona.
-   **Brecha:** el campeonato corto no define si puede abandonarse o
    retomarse libremente; el audio es una fase genérica del roadmap
    (Fase 5) sin relación con las mejoras; la cámara es ajustable
    (sección 4.2) pero única, y la perspectiva sigue pendiente
    (sección 13).
-   **Adaptación:** permitir entrar y salir del campeonato sin perder
    progreso; ligar al menos una mejora (escape/motor) a un cambio
    audible; evaluar una segunda vista de cámara como opción, no como
    modo separado.
-   **Encaje:** `RaceManager`, `AudioManager` y `CameraManager`
    (Fase 5; la estructura abierta puede definirse en la Fase 4).
-   **Decisión pendiente:** cerrar la perspectiva de cámara de la
    sección 13 considerando esta feature.

### 16.7. Metas de corto, mediano y largo plazo (3 votos --- scopa0304)

-   **Idea:** mantener siempre frente al jugador objetivos de tres
    horizontes: ganar esta carrera (sesión), mejorar el auto (varias
    sesiones) y desbloquear algo raro (días o semanas).
-   **Brecha:** hay recompensas, mejoras y campeonato corto, pero no
    una escalera explícita de metas ni recompensas de largo plazo.
-   **Adaptación:** la pantalla de resultados y el menú muestran la
    próxima meta de cada horizonte (por ejemplo: podio en Red Canyon;
    ahorrar para la mejora de nitro; completar el campeonato sin
    salirte de la pista). Es diseño de recompensas e interfaz, no
    contenido nuevo.
-   **Encaje:** `ProgressionSystem` + HUD/menús (Fase 4).
-   **Decisión pendiente:** ¿cuál es la recompensa de largo plazo del
    MVP con solo 2 circuitos y 6 vehículos?

### 16.8. Escalada de series y clases (2 votos --- usuario eliminado)

-   **Idea:** progresar por series que desbloquean series más difíciles
    con premios mayores, escalando de clase de vehículo (ejemplo del
    hilo: de karts a F1 en Indy Racing 2000).
-   **Brecha:** los 4 vehículos están disponibles desde el inicio y el
    campeonato corto es plano; no hay desbloqueo por series ni
    escalada de clases.
-   **Adaptación (v0.2):** series por clase con premios crecientes. La
    decisión afecta al MVP aunque se implemente después: si Muscle y
    Sport se ganan en vez de elegirse, el balance inicial cambia.
-   **Encaje:** `ProgressionSystem` y selección de vehículos (Fase 4
    en adelante).
-   **Decisión pendiente (tomar antes de balancear):** ¿los 4
    vehículos del MVP se eligen libremente o algunos se desbloquean?

### 16.9. Tráfico móvil e identidad de auto modificado (2 votos --- phyzikalgamer)

-   **Idea:** comprar un auto usado y convertirlo en una bestia con
    modificaciones; correr esquivando tráfico; que el sonido del
    escape/turbo y la banda sonora importen.
-   **Brecha:** los obstáculos son estáticos (rocas, eventos sencillos,
    secciones 3.3 y 3.4); no hay tráfico en movimiento ni identidad de
    auto propio construido por el jugador.
-   **Adaptación (v0.2):** unos pocos autos de tráfico lentos en
    Pacific Coast como obstáculos móviles predecibles, coherentes con
    el caos controlado; la identidad del auto propio se apoya en la
    feature 16.5 y el sonido en la 16.6.
-   **Encaje:** `TrackManager` + IA simple de tráfico; no es candidata
    al MVP por coste de balance y colisiones.
-   **Decisión pendiente:** ¿el tráfico es obstáculo neutro o también
    puede ser empujado según la feature 16.4?

### 16.10. Derrape que carga mini-turbo (1 voto --- usuario eliminado)

-   **Idea:** técnicas que recompensan la habilidad, como los
    micro-impulsos al derrapar en Mario Kart: derrapar bien en curva
    carga un impulso al salir.
-   **Brecha:** el derrape controlable y el nitro existen por separado
    (secciones 4.1 y 4.3), pero no están conectados; dominar el
    circuito no tiene una técnica firma que lo exprese.
-   **Adaptación:** mantener el derrape un tiempo mínimo carga un
    mini-turbo breve al enderezar, con señal visual y sonora clara.
    Es la técnica que separa a quien conoce el trazado, en línea con
    el pilar Dominio del circuito.
-   **Encaje:** `VehicleController` + `PowerUpSystem` (Fase 1, junto
    al prototipo de conducción); debe validarse en el hito de
    conducción divertida antes de producir contenido.
-   **Decisión pendiente:** ¿el mini-turbo convive con el nitro como
    recurso separado o alimenta la misma barra de `nitroCapacity`?

### 16.11. Explosión cómica con conductor huyendo en llamas (idea del director, 2026-12-23)

-   **Idea:** cuando un choque grande deja el auto inservible y en
    llamas, el auto debería explotar y el conductor salir huyendo
    despavorido **envuelto en llamas** en una animación graciosa, en
    vez de limitarse al estado de siniestro actual.
-   **Encaje:** presentación del estado wrecked / reparación obligada;
    candidata a Fase 5 (presentación y sensación), junto a 16.1 y
    16.4. Requiere modelo/animación de conductor, que hoy no existe.
-   **Decisión del director (2026-12-23):** aplica también a los
    rivales de la IA, no solo al jugador.
-   **Decisión pendiente:** ¿la explosión es solo visual o afecta a
    autos cercanos?

### 16.12. Motor sobrecalentado que hierve (idea del director, 2026-12-23)

-   **Idea:** cuando el motor se sobrecalienta, que se note que está
    hirviendo: vapor saliendo del capó, aguja de temperatura en rojo
    y avisos claros antes de que el daño sea grave.
-   **Estado actual:** no hay temperatura de motor en la simulación;
    la feature incluye crearla (sube con uso sostenido a fondo, nitro
    y daño al radiador; baja al soltar o con aire a velocidad) y su
    presentación (vapor, HUD/cabina, sonido).
-   **Encaje:** presentación y sensación (Fase 5), enlaza con 16.11:
    un motor hirviendo puede ser la antesala del siniestro en llamas.
-   **Decisión pendiente:** ¿sobrecalentar solo avisa, o también
    recorta potencia / daña el motor si se ignora?

### 16.13. Derrape con humo y fuego en las ruedas (idea del director, 2026-12-23)

-   **Idea:** al derrapar mucho, que salga humo de las ruedas y, si el
    derrape se sostiene, un poco de fuego, como escalada visual del
    abuso al neumático.
-   **Estado actual:** no hay humo de derrape; sí existe el sistema de
    partículas de choque (humo y fuego turbulentos) que puede
    reutilizarse como base.
-   **Encaje:** presentación y sensación (Fase 5); enlaza con 16.10
    (derrape que carga mini-turbo) y con el desgaste de neumáticos.
-   **Decisión del director (2026-12-23):** solo visual; no marca
    daño ni pérdida de agarre del neumático.

### 16.14. Trompo en choques grandes (idea del director, 2026-12-23)

-   **Idea:** en choques grandes, que el auto salga girando (trompo
    completo) en vez de quedarse casi detenido en el sitio, tanto
    para el jugador como para los rivales de la IA.
-   **Estado actual:** la asistencia de estabilidad limita el giro del
    jugador a velocidad de carrera y los rivales apenas rotan al
    chocar; el trompo libre hoy solo ocurre con freno de mano o a
    baja velocidad.
-   **Encaje:** sensación y presentación (Fase 5); enlaza con 16.11
    (explosión cómica) como escalada del siniestro.
-   **Decisión pendiente:** ¿el trompo es solo visual o el jugador
    pierde el control hasta que el auto se detiene?

### 16.15. Cinemática de ganadores (idea del director, 2026-12-23)

-   **Idea:** al terminar la carrera, los tres primeros se bajan del
    auto y hacen una pose ganadora mirando a cámara, como foto de
    podio.
-   **Estado actual:** no hay modelo ni animación de conductor; la
    pantalla de resultados es interfaz. Comparte esa necesidad con
    16.11 (conductor huyendo en llamas): un mismo sistema de
    conductores animados sirve para ambas.
-   **Encaje:** presentación (Fase 5), cierre de carrera y campeonato.
-   **Decisión pendiente:** ¿pose única para todos o pose por piloto /
    personalidad (enlaza con 16.1)? ¿Se puede saltar con un botón?

### 16.16. Autos del día a día (idea del director, 2026-12-23)

-   **Idea:** incluir autos cotidianos, de los que se ven en la calle,
    además de los deportivos de la biblia. Candidatos nombrados por el
    director: **Changan CS15** y **Kia Sorento**.
-   **Licencias:** los modelos de marca reales encontrados en tiendas
    3D prohíben redistribuir los archivos fuente, lo que choca con el
    repo público y con servir el GLB en web. La ruta limpia es
    modelarlos propios como «inspirados en» sin logos ni insignias,
    o conseguir permiso escrito.
-   **Encaje:** flota (meta de 14 autos); clase SUV/familiar por
    definir en la biblia de diseño si se adopta.
-   **Decisión pendiente:** ¿entran dentro de los 14 o como clase
    extra? ¿Qué otros cotidianos se suman a la lista?

### 16.17. Orden recomendado de adopción

1.  **Candidatas al MVP** (baratas, refuerzan pilares existentes, sin
    contenido nuevo): 16.2 señalización del trazado, 16.10 derrape
    que carga mini-turbo, 16.3 dificultad adaptativa entre carreras
    y 16.7 metas de tres horizontes.
2.  **Presentación y sensación** (Fase 5): 16.1 personalidad de la IA,
    16.4 contacto sin daño, 16.6 estructura abierta / sonido /
    cámara, 16.11 explosión cómica con conductor huyendo y 16.12
    motor sobrecalentado que hierve y 16.13 derrape con humo y
    fuego en las ruedas, 16.14 trompo en choques grandes y 16.15
    cinemática de ganadores y 16.16 autos del día a día.
3.  **Post-MVP** (v0.2, pero con decisiones que conviene tomar ya):
    16.5 construcción con efecto físico, 16.8 escalada de series y
    16.9 tráfico móvil.

Nada de esta sección modifica los límites de alcance de la sección
2.3 ni los criterios de aceptación de la sección 10 hasta que el
director apruebe feature por feature.

------------------------------------------------------------------------

## 17. Vehículos procedurales y primer auto

**Origen:** biblia de diseño de vehículos del proyecto
(`docs/01-biblia-de-diseno-de-vehiculos.md`, estilo Retro-Modern Rally
con ADN común de batería de faros, faldones, interior de competición
visible y jerarquía de calcomanías), skill externa `model-procedural-3d-cars` de MengTo/Skills
(licencia MIT),
https://github.com/MengTo/Skills/blob/main/agent-skills/game-development/model-procedural-3d-cars/SKILL.md
— revisada el 2026-12-19 — y plano borrador del Vehículo 01 aportado
por el director el mismo día, guardado como referencia fuera del
runtime en `assets-source/vehiculos/01-hot-hatch-plano-borrador.png`.

**Decisión de método:** los vehículos del MVP se modelan de forma
procedural en Three.js desde tablas de dimensiones propias, sin
depender de modelos externos. Se adopta el método de la skill
(silueta primero, puntos duros medidos, paneles por estaciones,
ruedas con dirección y giro independientes, niveles de detalle para
rivales, revisión en movimiento), recortado al alcance arcade de este
proyecto: sin manos ni volante de cabina y sin acabado realista de
paneles mientras la cámara sea de persecución. El interior de
competición que pide la biblia se resuelve como silueta simplificada
—jaula, asientos y arneses insinuados tras cristales oscuros—, no
como cabina detallada.

### 17.1. Vehículo 01 — «El Hot Hatch» (borrador)

Compacto de rally AWD, especificación retro-moderna Grupo B / Grupo A,
dorsal #7. Rasgos de identidad que deben leerse desde la cámara de
persecución: pasos de rueda ensanchados tipo caja, alerón trasero de
doble plano, batería de 4 faros auxiliares, toma de aire en el techo,
faldones de goma, rines multipalo blancos y librea arena / verde
oscuro / negro con acentos rojos.

Dimensiones del plano, que pasan a ser los puntos duros iniciales:

  -----------------------------------------------------------------------
  Medida                              Valor
  ----------------------------------- -----------------------------------
  Largo total                         3,995 m
  Distancia entre ejes                2,560 m
  Ancho total (con pasos ensanchados) 1,875 m
  Alto total                          1,465 m
  -----------------------------------------------------------------------

El detalle vivo de este vehículo (tabla de estaciones, atributos y
balance) es propiedad de `docs/vehiculos-y-balance.md`; esta sección
solo fija método, alcance y decisiones.

**Asignación de clase:** la biblia define el Hot Hatch como «el
equilibrado», auto inicial fácil de controlar, lo que lo asigna a la
clase **Compact** de la sección 3.2 aunque su equipamiento sea de
rally. Confirmado por el director (D-09, 2026-12-20).

### 17.2. Qué le falta al plano para construir

El plano sirve como referencia de silueta y equipamiento, no como plano de
construcción. Faltan o deben corregirse:

- **Medidas ausentes:** diámetro y ancho de neumático, ancho de vía
  delantero y trasero, altura libre al suelo, reparto de voladizos
  delantero/trasero, altura del alerón sobre el techo y posición de
  la base del parabrisas. Se proponen valores iniciales en
  `docs/vehiculos-y-balance.md` y se validan en la revisión visual.
- **Vistas no ortográficas:** las vistas frontal, lateral, superior y
  3/4 no comparten escala ni alineación exactas; la silueta manda
  sobre el detalle cuando las vistas se contradicen.
- **Texto y marcas de terceros:** el borrador trae emblemas y
  patrocinadores reales y referencias a una franquicia ajena en la
  librea. Nada de eso entra al juego: se sustituyen por equipo y
  patrocinadores ficticios propios, con la paleta de la biblia
  (blanco, verde esmeralda y rojo vivo) y el dorsal #7.
  La decisión de nombre de equipo y librea final es del director.
- **Detalle que no se modela en el MVP:** textos pequeños de
  patrocinador, tornillería, motor y bajos; el interior solo como
  silueta tras los cristales. La librea se
  resuelve con materiales por zona y calcomanías grandes legibles a
  distancia de persecución.

### 17.3. Contrato de vehículo para implementación

Antes de escribir el constructor procedural deben cerrarse estas
convenciones, que luego heredan los 6 vehículos y los rivales:

- **Unidades y ejes:** metros, +Y arriba, +Z hacia el morro, origen en
  el centro del auto a ras de suelo. Toda tabla de dimensiones usa
  esta convención.
- **Datos separados de la malla:** cada vehículo es una tabla en
  `src/data/` (dimensiones, estaciones de carrocería, ejes, ruedas,
  colores) más sus atributos de balance. El constructor en
  `src/vehicles/` solo convierte datos en geometría.
- **Colisión desde las dimensiones:** la caja de colisión sale de
  largo, ancho y batalla, nunca de la malla visual.
- **Partes móviles independientes:** ruedas delanteras con dirección,
  las cuatro con giro por velocidad, y carrocería con inclinación
  visual; un único valor de dirección alimenta todo.
- **Niveles de detalle:** el auto del jugador lleva el detalle
  completo del MVP; los 5 rivales comparten silueta, pasos de rueda y
  firma de faros con menos segmentos y materiales compartidos.
- **Presupuesto de rendimiento:** objetivo de 60 FPS con 6 autos en
  pista en el equipo de referencia que se defina (sección 13); si el
  detalle lo compromete, se recorta geometría antes que conducción.

### 17.4. Orden de implementación del primer auto

El primer auto no adelanta a la conducción: entra dentro del primer
sprint sin cambiar su criterio de salida.

1. **TASK-003 — Bootstrap:** dependencias (Three.js, Vite), escena,
   cámara de persecución, plano de prueba, vehículo provisional e
   input de teclado.
2. **TASK-004 — Controlador arcade:** aceleración, frenado, giro,
   derrape y nitro sobre el vehículo provisional, con timestep fijo.
3. **TASK-006 — Hot Hatch procedural v0:** caja gris con las
   dimensiones y puntos duros del plano; ruedas en su sitio, con
   dirección y giro. Criterio: se lee como el plano en silueta desde
   la cámara de persecución.
4. **TASK-007 — Hot Hatch v1:** paneles por estaciones, cabina y
   cristales, pasos ensanchados, alerón, faros auxiliares, faldones,
   rines y librea ficticia. Criterio: capturas frontal, lateral,
   trasera y 3/4 comparadas contra el plano, giro a tope sin que la
   rueda atraviese el paso, y FPS medidos con 6 autos.
5. **TASK-005 — Validación de conducción** sobre el auto ya
   reconocible, antes de parametrizar las demás clases.

### 17.5. Decisiones que necesita el director

Antes de construir (bloquean el primer auto):

- [x] Clase del Hot Hatch: Compact equilibrado según la biblia
      (D-09 aprobada el 2026-12-20).
- [x] Alcance de flota: se trabaja sobre los 6 autos de la biblia
      (decisión del director, 2026-12-19).
- [x] Paleta del Hot Hatch: manda la biblia — blanco puro con verde
      esmeralda y rojo vivo —; el plano arena/verde queda como
      referencia de silueta y equipamiento, no de color.
- [ ] Nombre de equipo y librea ficticia que sustituye a las marcas
      del borrador, con la paleta blanco/verde/rojo de la biblia.
- [x] Nivel de detalle visual: semi realista PBR (D-03 aprobada).
- [x] Perspectiva de cámara: persecución híbrida, sin cabina en el
      MVP (D-01 aprobada).
- [x] Equipo de referencia: portátil de gama media con GPU integrada,
      1080p, Chrome estable (D-07 aprobada).

Pueden resolverse con valores por defecto y ajustarse en playtest:
medidas ausentes del plano, colores exactos, materiales, tamaño de
alerón y faros, y atributos iniciales de balance.

**Fin del documento maestro --- Arcade Racing MVP 0.1**
