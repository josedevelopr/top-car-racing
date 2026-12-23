# TRACK_SPEC — Mapa 02: Red Canyon (Blueprint A)

**Nombre en clave:** Ruta de la Mina Antigua  
**Rol en el MVP:** Circuito 02 — Progresión de dificultad media y dominio de superficies mixtas  
**Dificultad:** Media  
**Longitud objetivo:** ~2,980 m (vuelta completa por Ruta A)  
**Vueltas por carrera:** 3 vueltas (duración objetivo: 3 a 5 minutos)  
**Escala del motor:** 1:1 (`1 unidad = 1 metro` en Three.js)  
**Capacidad máxima:** 12 vehículos (parrilla 3×4; MVP activo con 6: jugador + 5 IA)  
**Estado:** Borrador de diseño y especificación técnica para implementación

---

## 1. Visión y Objetivos de Dominio

Red Canyon representa el salto de dificultad tras *Pacific Coast*. El **Blueprint A (Ruta de la Mina Antigua)** combina un entorno árido de cañones e instalaciones industriales con **transiciones claras entre asfalto y tierra**, un **túnel minero** como ruta alternativa técnica y una sección de **horquillas en descenso** que exige dominar el derrape.

### Objetivos de dominio del jugador

1. **Adaptación a superficies mixtas:** gestionar el cambio de adherencia (`grip`) al pasar de asfalto limpio a tierra compactada y viceversa.
2. **Toma de decisiones en bifurcación (S2):** elegir entre la **Ruta A (Cañón)** en tierra con rocas controladas y potenciadores, o la **Ruta B (Túnel Minero)** en asfalto estrecho pero más directo.
3. **Control del derrape en descenso:** dosificar el frenado y encadenar derrapes largos en las horquillas de bajada (`-11%`) del Sector 3 para cargar **mini-turbo** o aprovechar el **Nitro**.
4. **Lectura de obstáculos y entorno:** anticipar rocas en la calzada y cambios de iluminación al entrar y salir del túnel minero.

---

## 2. Cotas Técnicas y Geometría Base

Todas las medidas siguen la *Ficha Técnica de Producción: Vehículos y Pista* (`1 unidad = 1 metro`, referencia de vehículo más ancho: `2.04 m`, ancho efectivo en *drift*: `~3.2 m`).

| Parámetro | Valor | Justificación / Regla |
| :--- | :--- | :--- |
| **Ancho de recta principal (largada)** | `19.0 m` | Permite formación 3×4 sin fricción inicial |
| **Ancho de tramo estándar (Ruta A / S4)** | `14.5 m – 15.0 m` | Hasta 4 autos en paralelo para adelantamientos |
| **Ancho de ruta alternativa (Túnel Minero)** | `11.0 m` | Mínimo técnico para evitar bloqueos y exigir precisión |
| **Ancho de horquilla técnica (S3)** | `12.0 m` | Paso fluido en derrape con margen para contacto |
| **Pianos (*curbs*) y bermas** | `2.0 m – 2.5 m` | Adicionales por lado antes del muro colisionador |
| **Longitud de parrilla (3×4)** | `~34.0 m` | Separación: `4.5 m` lateral / `8.5 m` longitudinal |
| **Recta libre antes de Curva 1** | `150.0 m` | Supera el mínimo de `120 m` para estirar el pelotón |
| **Radio mínimo de horquilla (S3)** | `14.0 m` | Al centro del spline (rango permitido: `12–15 m`) |
| **Pendiente máxima** | `-11%` (bajada) | Debajo del límite de `12–15%` para evitar *clipping* de voladizos |
| **Gálibo mínimo (Túnel Minero)** | `≥ 6.5 m` | Evita que la cámara de persecución colisione con el techo |

---

## 3. Desglose por Sectores

### Sector 1 (S1) — Salida Industrial y Curva del Silo

* **Ancho:** `19.0 m` en salida, reduciendo progresivamente a `15.0 m` al entrar en curva.
* **Superficie:** Asfalto principal.
* **Trazado:** Recta principal de `150 m` junto al complejo minero y silos → **Curva del Silo** (`R ≈ 40 m`) a la derecha.
* **Detalles clave:** Referencias visuales de gran escala (silos metálicos, cintas transportadoras, edificios de boxes) que enmarcan la salida sin invadir la calzada.

### Sector 2 (S2) — Bifurcación: Cañón vs. Túnel Minero

El trazado se divide en dos rutas contrastadas tanto en superficie como en visibilidad:

* **Ruta A — Exterior / Cañón (Tierra):**
  * Ancho: `14.5 m`.
  * Superficie: Tierra compactada.
  * Trazado: Arco amplio rodeando el macizo rocoso, con buena visibilidad general, **2 puntos de potenciador** (**Nitro** y **Escudo**) y una **zona de rocas controladas** en el carril exterior.
  * Perfil: Ideal para vehículos adaptables a tierra (clase **Rally**) y maniobras ofensivas con escudo.
* **Ruta B — Túnel Minero (Asfalto):**
  * Ancho: `11.0 m` con **gálibo `≥ 6.5 m`**.
  * Superficie: Asfalto / roca pulida.
  * Trazado: Recorte más directo que atraviesa el cañón en línea semi-recta, iluminado por focos halógenos cálidos en las paredes y el techo.
  * Perfil: Atajo moderado y más rápido en recta, pero castiga los errores de trazada con muros laterales cercanos y sin potenciadores.

### Sector 3 (S3) — Descenso de Horquillas

* **Trazado:** Convergencia de S2 → **Bajada del `-11%`** sobre tierra → **Horquilla Técnica** (`R = 14 m`, `12.0 m` ancho) → contracurva enlazada hacia la salida del cañón.
* **Superficie:** Tierra compactada con bermas amplias.
* **Detalles clave:**
  * Diseñado como la zona de mayor recompensa para el **derrape prolongado** (carga de mini-turbo / control de ángulo).
  * Barreras de neumáticos en el exterior de la horquilla para absorber impactos sin detener en seco.

### Sector 4 (S4) — Puente de Hierro y Recta de Polvo

* **Trazado:** Transición de vuelta a **asfalto** al cruzar el **Puente de Hierro** (`14.0 m` ancho) → recta rápida con polvo ambiental ligero → **Curva Final** (`R ≈ 52 m`) hacia la línea de meta.
* **Detalles clave:** Recta de alta velocidad ideal para activar el **Nitro** acumulado y disputar el adelantamiento final antes del cruce de meta.

---

## 4. Superficies y Transiciones (`SurfaceSystem`)

| Superficie | Ubicación | Adherencia (`grip`) | Derrape (`drift`) | Efectos Visuales / Audio |
| :--- | :--- | :---: | :---: | :--- |
| **Asfalto Principal** | S1, S4 (Puente y recta final) | `1.00` (base) | Predecible y estable | Marcas de goma sutiles, humo ligero |
| **Asfalto de Túnel** | S2 (Ruta B — Túnel Minero) | `0.95` | Ligeramente más rígido | Reflejos cálidos de lámparas, eco leve de motor |
| **Tierra Compactada** | S2 (Ruta A), S3 (Horquillas) | `0.78` | Amplio y fácil de sostener | Estela densa de polvo ocre, sonido de grava |
| **Pianos (*Curbs*)** | Interior/exterior de curvas | `0.88` | Vibración leve | Rojo/blanco o desgastados, sonido de bache |
| **Berma / Escape** | Exteriores de curvas | `0.65` | Pérdida progresiva de velocidad | Polvo intenso, sin frenado en seco |

---

## 5. Arquitectura del Spline y Datos (`TrackManager`)

Siguiendo la regla técnica del Documento Maestro, **la geometría visual debe estar estrictamente separada de los datos de navegación, colisión y clasificación**.

### Estructura de datos recomendada (`src/data/tracks/redCanyonA.js`)

* **`mainSpline` (`CatmullRomCurve3` cerrado):** Define la línea central principal (S1 → Ruta A → S3 → S4).
* **`altSpline` (`CatmullRomCurve3` abierto):** Define el ramal de la Ruta B (Túnel Minero) con sus índices `splitT` (entrada) y `mergeT` (convergencia).
* **`widthProfile`:** Tabla de `(t, widthLeft, widthRight, bankingAngle)` para transicionar entre `19 m`, `14.5 m`, `11 m`, `12 m` y `14 m`.
* **`surfaceZones`:** Rangos `(tStart, tEnd, surfaceId)` para que `SurfaceSystem` aplique el `grip` y las partículas correctas.
* **`wallSplines`:** Dos splines invisibles y suaves pegados a las barreras visuales para que el vehículo **resbale perdiendo velocidad** sin engancharse.
* **`checkpoints`:** Lista ordenada de `10` planos de detección (`CP1` a `CP10`).

### Distribución de Checkpoints (`CP1` – `CP10`)

1. `CP1`: Salida de Curva Final / Recta de meta.
2. `CP2`: Salida de Curva del Silo (antes de la bifurcación S2).
3. `CP3`: Punto medio de Ruta B (interior del Túnel Minero — *opcional si se toma Ruta A*).
4. `CP4`: Primer tramo de Ruta A (Cañón / Tierra compactada).
5. `CP5`: Vértice de la Horquilla Técnica (`R = 14 m`, S3).
6. `CP6`: Convergencia de S2 / Inicio de bajada `-11%`.
7. `CP7`: Salida de zona de derrape / Enlace S3.
8. `CP8`: Transición tierra → asfalto antes del puente.
9. `CP9`: Entrada al Puente de Hierro (`14 m`, S4).
10. `CP10`: Recta de polvo / Entrada a Curva Final (`R ≈ 52 m`).

> **Regla de ranking:** `RankingSystem` normaliza el progreso de `CP3` (Túnel) frente a `CP4` (Cañón) para evitar saltos de posición al converger en `CP6`.

---

## 6. Datos de IA (`AIController`)

* **Línea de carrera base:** Derivada de `mainSpline` con *offsets* laterales configurables (mínimo `2` carriles preferentes para adelantamientos).
* **Decisión de bifurcación (S2):**
  * Vehículos clase **Rally** o con ventaja de *grip* en tierra: priorizan **Ruta A (Cañón)** (~65% probabilidad) para aprovechar potenciadores.
  * Vehículos clase **Sport / Muscle** o en persecución limpia: priorizan **Ruta B (Túnel Minero)** (~35–45% probabilidad) si tienen la entrada despejada.
* **Evasión de rocas (S2 — Ruta A):** Waypoints de *offset* lateral para rodear la zona de obstáculos de rocas controlados sin frenar en seco.
* **Zonas de frenado IA:**
  * Entrada de la Curva del Silo (S1).
  * Entrada del Túnel Minero (S2).
  * Bajada del `-11%` previa a la Horquilla Técnica (S3).

---

## 7. Potenciadores y Obstáculos

* **Potenciadores (MVP):**
  * **Nitro (x2 en Ruta A, x1 en salida del Puente S4):** Colocados en líneas exteriores o de salida de curva para premiar la buena trazada.
  * **Escudo (x1 en Ruta A):** Ubicado justo antes de la zona de rocas controladas para permitir atravesarla sin penalización.
* **Obstáculos de rocas controlados (S2 — Ruta A):**
  * Bloques medianos (`0.8 m – 1.5 m`) situados en el carril exterior con margen libre suficiente (`≥ 8 m`) para esquivarlos. Al chocar sin escudo, reducen velocidad y empujan lateralmente sin volcar el vehículo.

---

## 8. Señalización Sutil del Trazado (Candidata 16.2)

* **Contrastes de iluminación:** Las luces ámbar del interior del túnel minero actúan como guía visual desde antes de la bifurcación S2.
* **Transición cromática de suelo:** El paso de gris carbón (asfalto) a ocre rojizo (tierra) anticipa visualmente el cambio de adherencia antes de entrar en frenada.
* **Marcas y flechas en el suelo:** Líneas de aproximación en la bifurcación S2 y marcas oscurecidas de frenada en la bajada de S3.
* **Pianos de alto contraste:** Rojo/blanco en la Horquilla Técnica (`R = 14 m`) y entrada del puente.

---

## 9. Catálogo y Especificación de Assets Ambientales

Para lograr una estética árida e industrial coherente con la vista aérea realista de referencia, manteniendo el objetivo de **60 FPS en Three.js**, los assets se construyen con módulos reutilizables (`InstancedMesh`) y texturas PBR compactas (`512×512` o `1024×1024` tileables).

### 9.1. Estilo de Pista y Terreno Base

* **Asfalto Principal (S1, S4):** Textura tileable `1024×1024` gris carbón (`#353638`) con *normal map* de grano fino, *roughness* `0.80–0.88` y ligero velo de polvo ocre en los bordes.
* **Tierra Compactada (S2 Ruta A, S3):** Textura tileable `1024×1024` rojo/ocre desértico (`#9E5D3F` / `#B8734B`) con marcas de rodadura, *normal map* de surcos ligeros y *roughness* `0.90–0.96`.
* **Pintura Vial y Parrilla:** Capa UV o *decals* con cajones de parrilla `3×4`, línea de meta a cuadros y flechas de bifurcación en S2.
* **Pianos (*Curbs*):** Módulos bajos (`0.08 m`) en rojo/blanco con textura ligeramente polvorienta.
* **Terreno Cañón / Desierto:** Malla esculpida con *vertex blending* entre:
  * *Roca arenisca roja* (`#A65336`) para taludes y mesetas.
  * *Tierra suelta / polvo* (`#C88E68`) para llanuras y escapatorias.
  * *Grava oscura* (`#6B5A4E`) para la base del complejo minero.

### 9.2. Rocas, Cañones y Formaciones Geológicas

* **Paredes de Cañón Modulares (3–4 variantes):** Estratos horizontales de roca rojiza/naranja (`#9C4A30` con vetas `#C2764F`), *roughness* alto (`0.92–0.98`).
* **Rocas de Escenario / Desprendimientos (`InstancedMesh`):** Bloques medianos y grandes (`1.0 m – 6.0 m`) distribuidos fuera del `wallSpline` y en la zona de rocas controladas de S2.
* **Portales del Túnel Minero (2 unidades — Hero Asset):** Bocas de entrada y salida construidas con vigas de madera/acero envejecido, malla metálica y refuerzos de concreto sobre la pared del cañón.

### 9.3. Estructuras Industriales y del Circuito

* **Complejo Minero y Silos (S1 — Hero Assets):**
  * 2 silos cilíndricos oxidados (`#7A4938`) unidos por pasarelas y cintas transportadoras.
  * Galpón de acero corrugado, torres de extracción y área de estacionamiento de camiones/contenedores de baja geometría.
* **Edificio de Boxes / Paddock y Grada Principal (S1):** Estructuras industriales sencillas con techo metálico gris y frentes abiertos hacia la recta de salida.
* **Puente de Hierro (S4 — Hero Asset):** Puente reticulado (*truss bridge*) de acero oxidado de `14 m` de ancho interior, sin obstruir la cámara de persecución.

### 9.4. Vegetación Desértica (`InstancedMesh`)

* **Arbustos Secos / Matorrales (`2 variantes`):** Grupos de planos cruzados con *alphaTest* (`alphaTest: 0.5`) en tonos verde oliva apagado (`#5D6142`) y marrón seco (`#7B684C`).
* **Cactus / Yuccas (`1–2 variantes` opcionales):** Geometría de muy bajo poligonaje para acentuar la silueta desértica en mesetas lejanas.

### 9.5. Iluminación, Clima y Atmósfera

* **Clima inicial:** Soleado árido con **polvo ambiental ligero** (`FogExp2` muy sutil en color arena cálida `#D9B89C`).
* **Iluminación del Túnel Minero:** Filas de focos emisivos ámbar (`#FFAA44`) con `PointLight` acotados o `lightmap` horneado para mantener alto rendimiento y contraste claro al entrar y salir.
* **Partículas:** Emisor ligero de polvo ocre bajo las ruedas traseras al circular por tierra o bermas.

### 9.6. Props de Pista y Seguridad (`InstancedMesh`)

* **Barreras de Protección / Quitamiedos (*Guardrails*):** Segmentos modulares de `4 m` a lo largo del `wallSpline` en precipicios y bordes de puente.
* **Muros de Neumáticos:** Pilas oscuras/rojas en el exterior de la Horquilla Técnica (S3) y Curva del Silo (S1).
* **Balizas de Señalización:** Postes amarillos/negros en la bifurcación S2 y boca del túnel minero.

### 9.7. Presupuesto y Optimización (Objetivo 60 FPS)

* **Draw calls objetivo:** Mantener por debajo de `120–150` draw calls en toda la vista del mapa.
* **Instancing obligatorio:** Rocas, arbustos secos, barreras, neumáticos, postes y balizas agrupados en `InstancedMesh`.
* **Atlas de texturas:** Unificar props industriales menores y barreras en un atlas `1024×1024`.
* **Sombras:** Solo el sol (`DirectionalLight`) proyecta sombras; desactivar `castShadow` en arbustos pequeños y rocas lejanas.
* **Limpieza:** Liberación explícita (`dispose()`) de geometrías, materiales y texturas al descargar la escena.

---

## 10. Criterios de Aceptación (QA — Fase 2)

* [ ] Los 6 autos del MVP (y la prueba de carga de 12 autos) arrancan sin colisiones en la parrilla `3×4`.
* [ ] Las transiciones entre **asfalto** y **tierra** cambian notablemente la adherencia y activan las partículas de polvo correspondientes.
* [ ] Ambas rutas de la bifurcación S2 (Cañón y Túnel Minero) son transitables sin bloqueos ni saltos erráticos en el conteo de vueltas.
* [ ] La cámara de persecución atraviesa el **Túnel Minero** (`gálibo ≥ 6.5 m`) y el **Puente de Hierro** sin *clipping* ni cortes bruscos.
* [ ] Los muros invisibles permiten rozar y resbalar sin detener en seco ni atrapar al jugador.
* [ ] Los 5 rivales IA completan 3 vueltas sin quedarse atascados en las rocas de S2 ni en la horquilla de S3.
* [ ] Los assets repetitivos usan `InstancedMesh` y cumplen el presupuesto de rendimiento (objetivo 60 FPS).