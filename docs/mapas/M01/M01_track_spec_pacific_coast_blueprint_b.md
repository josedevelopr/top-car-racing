# TRACK_SPEC — Mapa 01: Pacific Coast (Blueprint B)

**Nombre en clave:** Enlace de Bahía con Atajo Técnico  
**Rol en el MVP:** Circuito 01 — Introductorio con variante técnica de riesgo-recompensa  
**Dificultad:** Fácil / Media-baja  
**Longitud objetivo:** ~2,520 m (vuelta completa por Ruta A)  
**Vueltas por carrera:** 3 vueltas (duración objetivo: 3 a 5 minutos)  
**Escala del motor:** 1:1 (`1 unidad = 1 metro` en Three.js)  
**Capacidad máxima:** 12 vehículos (parrilla 3×4; MVP activo con 6: jugador + 5 IA)  
**Estado:** Borrador de diseño y especificación técnica para implementación

---

## 1. Visión y Objetivos de Aprendizaje

Pacific Coast es el primer contacto del jugador con el modelo de conducción arcade. El **Blueprint B** mantiene la accesibilidad de la costa tropical soleada, pero introduce en el tercio medio una **bifurcación de riesgo-recompensa** y un tramo de desnivel moderado para preparar al jugador antes de *Red Canyon*.

### Objetivos de aprendizaje del jugador
1. **Aceleración y salida limpia:** recta principal amplia (`20 m`) de `135 m` antes de la primera curva.
2. **Lectura de trazada y frenado:** curva de playa escalonada (`R ≈ 34 m`) y horquilla técnica (`R = 13 m`) tras una bajada del `10%`.
3. **Toma de decisiones (Riesgo-Recompensa):** elegir entre la **Ruta A (Principal)** segura con potenciadores o la **Ruta B (Atajo Costero)** estrecha bajo pérgola/pasarela.
4. **Uso del nitro y derrape:** encadenar el derrape en la curva final peraltada (`8–10%`) hacia la recta de meta.
5. **Recuperación fuera de pista:** bermas anchas (`2.5 m`) y zona de escape en la horquilla que evitan enganches o bloqueos.

---

## 2. Cotas Técnicas y Geometría Base

Todas las medidas siguen la *Ficha Técnica de Producción: Vehículos y Pista* (`1 unidad = 1 metro`, referencia de vehículo más ancho: `2.04 m`, ancho efectivo en *drift*: `~3.2 m`).

| Parámetro | Valor | Justificación / Regla |
| :--- | :---: | :--- |
| **Ancho de recta principal (largada)** | `20.0 m` | Permite formación 3×4 sin fricción inicial |
| **Ancho de tramo estándar (Ruta A)** | `15.0 m` | Hasta 4 autos en paralelo para adelantamientos |
| **Ancho de ruta alternativa (Ruta B)** | `10.5 m` | Mínimo técnico para evitar bloqueos y exigir precisión |
| **Ancho de horquilla técnica (S3)** | `11.5 m` | Paso fluido en derrape con margen para contacto |
| **Pianos (*curbs*) y bermas** | `2.0 m – 2.5 m` | Adicionales por lado antes del muro colisionador |
| **Longitud de parrilla (3×4)** | `~34.0 m` | Separación: `4.5 m` lateral / `8.5 m` longitudinal |
| **Recta libre antes de Curva 1** | `135.0 m` | Supera el mínimo de `120 m` para estirar el pelotón |
| **Radio mínimo de horquilla (S3)** | `13.0 m` | Al centro del spline (rango permitido: `12–15 m`) |
| **Pendiente máxima** | `10% – 11%` | Debajo del límite de `12–15%` para evitar *clipping* de voladizos |
| **Gálibo mínimo (pérgola/arco Ruta B)** | `≥ 6.0 m` | Evita que la cámara de persecución colisione con el techo |

---

## 3. Desglose por Sectores

### Sector 1 (S1) — Salida y Curva de Playa
* **Ancho:** `20.0 m` en salida, reduciendo suavemente a `16.0 m` al entrar en curva.
* **Trazado:** Recta principal de `135 m` que da paso a la **Curva de Playa** (`R ≈ 34 m`) a la izquierda.
* **Detalles clave:** Berma exterior de `2.5 m` para absorber el *drift* amplio de los autos que llegan con velocidad de salida.
* **Parrilla y Meta:** Línea de meta situada al final de la recta de retorno, con zona de mini-turbo/nitro al inicio de la recta.

### Sector 2 (S2) — Zona de Desvío Doble (Bifurcación)
El trazado se divide en dos rutas independientes que convergen antes de la bajada al Sector 3:
* **Ruta A — Principal / Elevación:**
  * Ancho: `15.0 m`.
  * Superficie: Asfalto limpio.
  * Trazado: Curva fluida con 2 puntos de potenciador (**Nitro** y **Escudo**) en la trazada media.
  * Perfil: Segura, ideal para adelantamientos en pelotón y uso defensivo.
* **Ruta B — Atajo Técnico / Acantilado:**
  * Ancho: `10.5 m`.
  * Superficie: Asfalto ligeramente gastado con bordillos marcados.
  * Trazado: Arco pegado al borde del mirador de la bahía, atraviesa una estructura/pérgola costera con **gálibo `≥ 6.0 m`**.
  * Perfil: Más corta y directa, pero castiga el error con colisión lateral en muro suave y sin potenciadores en su interior.

### Sector 3 (S3) — Tramo de Frenada y Derrape
* **Trazado:** Convergencia de S2 → **Bajada del `10%`** → **Horquilla Técnica** (`R = 13 m`, `11.5 m` ancho) → **Subida del `11%`**.
* **Detalles clave:**
  * Requiere frenado temprano antes de la horquilla.
  * Incluye una **Zona de Recuperación** (escapatoria ancha de arena compactada/asfalto) en el exterior de la salida de la horquilla para reincorporación segura.

### Sector 4 (S4) — Curva Final Peraltada
* **Trazado:** Curva amplia hacia la derecha (`R ≈ 48 m`) con **peralte del `8–10%`**.
* **Detalles clave:**
  * Diseñada para sostener un derrape largo, cargar **mini-turbo** (si se adopta la feature 16.10) o activar **Nitro** para lanzar el ataque final hacia la línea de meta.

---

## 4. Superficies y Transiciones (`SurfaceSystem`)

| Superficie | Ubicación | Adherencia (`grip`) | Derrape (`drift`) | Efectos Visuales / Audio |
| :--- | :--- | :---: | :---: | :--- |
| **Asfalto Principal** | S1, S2 (Ruta A), S3, S4 | `1.00` (base) | Predecible y estable | Marcas de neumático sutiles, humo blanco ligero |
| **Asfalto Costero** | S2 (Ruta B) | `0.95` | Ligeramente más suelto | Textura más clara, ruido de rodadura más áspero |
| **Pianos (*Curbs*)** | Interior/exterior de curvas | `0.90` | Vibración leve | Color alternado blanco/azul o rojo/blanco, sonido de bache |
| **Berma / Escape** | Exteriores y zona de recuperación S3 | `0.70` | Pérdida progresiva de velocidad | Polvo de arena ligera, sin frenado en seco |

---

## 5. Arquitectura del Spline y Datos (`TrackManager`)

Siguiendo la regla técnica del Documento Maestro, **la geometría visual debe estar estrictamente separada de los datos de navegación, colisión y clasificación**.

### Estructura de datos recomendada (`src/data/tracks/pacificCoastB.js`)
* **`mainSpline` (`CatmullRomCurve3` cerrado):** Define la línea central de la pista principal (S1 → Ruta A → S3 → S4).
* **`altSpline` (`CatmullRomCurve3` abierto):** Define el ramal de la Ruta B (Atajo Técnico) con sus índices de conexión `splitT` (inicio de desvío) y `mergeT` (convergencia).
* **`widthProfile`:** Tabla de `(t, widthLeft, widthRight, bankingAngle)` para variar entre `20 m`, `15 m`, `10.5 m` y `11.5 m`.
* **`wallSplines`:** Dos splines invisibles y suaves pegados al límite exterior de las bermas/muros para que el vehículo **resbale perdiendo velocidad** al impactar en lugar de engancharse en geometría saliente.
* **`checkpoints`:** Lista ordenada de `10` planos de detección (`CP1` a `CP10`).

### Distribución de Checkpoints (`CP1` – `CP10`)
1. `CP1`: Salida de Curva de Playa (entrada a bifurcación S2).
2. `CP2`: Primer tercio de Ruta A (Principal).
3. `CP3`: Segundo tercio de Ruta A (zona de potenciadores).
4. `CP4`: Punto medio de Ruta B (Atajo Técnico — *solo obligatorio si el jugador toma el ramal*; valida progreso equivalente al tramo `CP2–CP3`).
5. `CP5`: Salida de Ruta A / antes de convergencia S2.
6. `CP6`: Convergencia S2 / Inicio de bajada del `10%`.
7. `CP7`: Vértice de la Horquilla Técnica (`R = 13 m`).
8. `CP8`: Salida de zona de recuperación / Subida del `11%`.
9. `CP9`: Inicio de Curva Final Peraltada (S4).
10. `CP10`: Entrada a recta principal / Validación de cruce de meta.

> **Regla de ranking:** `RankingSystem` calcula el progreso real combinando `(vuelta * longitud) + progresoEnSpline`, normalizando la distancia de la Ruta B para evitar saltos bruscos de posición al converger en `CP6`.

---

## 6. Datos de IA (`AIController`)

* **Línea de carrera base:** Derivada de `mainSpline` con *offsets* laterales configurables (mínimo `2` carriles preferentes para adelantamientos).
* **Decisión de bifurcación (S2):**
  * IA conservadora / equilibrada: elige **Ruta A** (~70% de probabilidad) para priorizar potenciadores.
  * IA agresiva o en persecución limpia (sin *rubber-banding*): elige **Ruta B** (~30% de probabilidad) si no lleva tráfico delante.
* **Zonas de frenado IA:**
  * Antes de Curva de Playa (S1).
  * Entrada de Ruta B (S2).
  * Bajada del `10%` previa a la Horquilla Técnica (S3).
* **Recuperación:** Si un rival sale a la berma o zona de escape en S3, reduce velocidad objetivo y reingresa al waypoint más cercano en dirección de avance.

---

## 7. Potenciadores y Obstáculos

* **Potenciadores (MVP):**
  * **Nitro (x2 en Ruta A, x1 en salida de S4):** Posicionados ligeramente fuera del vértice para premiar elegir la trazada.
  * **Escudo (x1 en Ruta A):** Útil para protegerse en la convergencia S2 o en el paso por la horquilla.
* **Obstáculos sencillos:**
  * Balizas de goma/conos flexibles en el separador de bifurcación S2 (ceden o empujan ligeramente sin detener al auto).
  * Rocas decorativas fuera del *wallSpline* (nunca dentro de la calzada).

---

## 8. Señalización Sutil del Trazado (Candidata 16.2)

Para que el jugador anticipe cada curva sin depender de carteles invasivos:
* **Peralte visual:** La carretera se inclina hacia el interior en S4 anunciando una curva rápida.
* **Marcas de frenado pre-pintadas:** Oscurecimiento sutil del asfalto en la bajada de S3 antes de la horquilla.
* **Guía ambiental:** Palmeras y farolas costeras siguen el radio exterior de Curva de Playa y la Ruta B; flechas integradas en el suelo de la bifurcación S2 marcan ambas opciones con alto contraste.
* **Color de pianos:** Azul/blanco en curvas rápidas, rojo/blanco en zonas de frenada fuerte (Horquilla S3).

---

## 9. Catálogo y Especificación de Assets Ambientales

Para lograr una estética costera rica y realista (similar a la vista aérea de referencia) manteniendo el objetivo de **60 FPS en Three.js**, los assets se dividen en módulos reutilizables (`InstancedMesh`) y texturas PBR compactas (`512×512` o `1024×1024` tileables).

### 9.1. Estilo de Pista y Terreno Base
* **Asfalto Principal:** Textura tileable `1024×1024` gris carbón (`#2C3035`) con *normal map* de grano fino, *roughness* entre `0.78–0.85` y variación sutil de huella de goma (*rubbered racing line*) en zonas de frenada y salida de curva.
* **Asfalto Costero (Ruta B):** Tono más claro/desgastado (`#464B4F`) con arena acumulada en los bordes mediante *vertex colors* o mezcla por máscara.
* **Pintura Vial y Marcas de Parrilla:** *Decals* o capa UV separada con líneas continuas blancas, cajones de parrilla `3×4`, línea de meta a cuadros y flechas direccionales en el suelo de la bifurcación S2.
* **Pianos (*Curbs*):** Bloques modulares generados a lo largo del borde del spline con relieve bajo (`0.08 m` de altura), alternancia rojo/blanco (frenada) y azul/blanco (curvas rápidas).
* **Terreno Isla / Península:** Malla única esculpida con *vertex blending* entre 3 texturas tileables:
  * *Césped / maleza tropical* (`#3B5E2B` / `#4A6B33`) para zonas interiores.
  * *Tierra / grava de escapatoria* (`#BFA582`) para las bermas y zona de escape en S3.
  * *Arena de playa* (`#E5CFA3`) con transición húmeda (`#B09B76`) cerca de la orilla.

### 9.2. Vegetación Tropical (`InstancedMesh`)
* **Palmeras Costeras (2–3 variantes):**
  * Tronco curvo de bajo poligonaje (`8–10` segmentos verticales), altura entre `8 m` y `14 m`.
  * Corona de `7–9` hojas con planos curvados y textura *alpha-cutout* (`alphaTest: 0.5`).
  * Uso: hilera exterior en Curva de Playa (S1), bordes de la arena y contorno de la recta de meta.
* **Árboles de Fronda Tropical / Arbustos Grandes (2 variantes):**
  * Tronco corto + copa redondeada compuesta por *clusters* de planos cruzados (o esferas facetadas de estilo semi-realista con textura de follaje).
  * Uso: relleno denso en el interior del circuito entre Ruta A y Ruta B, y ladera interior de S3.
* **Arbustos Bajos y Maleza de Costa:**
  * Grupos de `3–4` planos cruzados con *alphaTest* para romper la línea recta entre el asfalto/berma y el césped.

### 9.3. Rocas, Acantilados y Formaciones Costeras
* **Bloques de Acantilado Modular (3 variantes):**
  * Rocas calizas/areniscas estratificadas (`#A89F8D` con vetas `#7D7465`), *roughness* alto (`0.90–0.95`), geometría facetada con *normal map* de erosión.
  * Uso: borde exterior de la Ruta B (Atajo Técnico) y contorno de la bahía en S2–S3.
* **Rocas de Orilla / Escollos (2 variantes):**
  * Tamaños entre `1.5 m` y `5 m`, con base oscurecida para simular humedad del oleaje.
  * Uso: rompientes de olas y zona de playa junto a S1 y S2.
* **Arco / Formación Natural (Hero Asset — 1 unidad):**
  * Referencia visual clave en el borde del acantilado de la bahía (visible desde la bifurcación S2).

### 9.4. Mar, Olas y Playa
* **Superficie del Océano:**
  * Plano extendido alrededor de la isla con shader ligero (sin *raymarching* ni reflejos planares costosos).
  * Gradiente de profundidad mediante mapa de distancia o *vertex colors*:
    * *Orilla / Aguas someras:* Turquesa claro (`#4AC3C8`).
    * *Zona media:* Azul aguamarina (`#1A8FA3`).
    * *Mar abierto:* Azul profundo (`#0E4B68`).
  * Movimiento con **2 *normal maps* desplazándose** en direcciones opuestas y brillo especular solar.
* **Espuma Costera:**
  * Anillo/banda de planos con textura de espuma animada por UV a lo largo de la línea de costa y alrededor de las rocas de orilla.

### 9.5. Estructuras del Circuito (`Hero Assets` y Modulares)
* **Edificio de Boxes / Paddock (S1):**
  * Estructura baja rectangular de concreto y techo metálico claro, puertas de garaje alineadas a la recta principal (`+X/+Z` paralela a la parrilla).
  * Incluye camiones/carpas de equipo de baja geometría en la parte trasera.
* **Gradas Principales y Secundarias (2 variantes):**
  * Grada cubierta junto a la línea de meta y 2 gradas pequeñas descubiertas en el interior de S1 y salida de S4.
  * Público resuelto con textura/plano de color variado o puntos instanciados (evitar personajes 3D individuales).
* **Pérgola / Pasarela de la Ruta B (S2):**
  * Estructura metálica/madera costera que cruza sobre el atajo técnico con **gálibo garantizado `≥ 6.0 m`**.
* **Mirador de la Bahía (S2):**
  * Plataforma circular de concreto con barandilla en el punto más saliente junto al acantilado de la Ruta B.
* **Arco de Meta:**
  * Pórtico metálico sencillo sobre la línea de salida con espacio para semáforo de largada y bandera/banner ficticio.

### 9.6. Props de Pista y Seguridad (`InstancedMesh`)
* **Barreras de Protección / Quitamiedos (*Guardrails*):** Segmentos modulares de `4 m` que siguen el `wallSpline` en zonas de acantilado y curvas rápidas.
* **Muros de Neumáticos:** Pilas pintadas en rojo/blanco para el exterior de la Horquilla Técnica (S3).
* **Postes de Iluminación / Farolas:** Modelos esbeltos espaciados cada `25–30 m` en la recta principal y curvas clave.
* **Conos / Balizas Flexibles:** En la punta de la bifurcación S2 (Ruta A vs. Ruta B).
* **Palmeras de Fondo y Vallas Publicitarias:** Carteles con marcas ficticias propias del juego (coherente con la política del Documento Maestro de no usar marcas reales).

### 9.7. Presupuesto y Optimización (Objetivo 60 FPS)
* **Draw calls objetivo:** Mantener por debajo de `120–150` draw calls en toda la vista del mapa.
* **Instancing obligatorio:** Palmeras, árboles, arbustos, rocas, postes, barreras y conos deben agruparse en `InstancedMesh`.
* **Atlas de texturas:** Combinar los props pequeños (carteles, neumáticos, conos, barreras) en un único atlas `1024×1024` para compartir material.
* **Sombras:** Solo el sol (`DirectionalLight`) proyecta sombras sobre la pista y los vehículos; desactivar `castShadow` en arbustos pequeños, espuma y rocas lejanas.
* **Limpieza:** Liberación explícita (`dispose()`) de geometrías, materiales y texturas al salir de la escena.

---

## 10. Criterios de Aceptación (QA — Fase 2)

* [ ] Los 6 autos del MVP (y la prueba de carga de 12 autos) caben y arrancan sin colisiones en la parrilla `3×4`.
* [ ] Ambas rutas de la bifurcación S2 (Principal y Atajo) son 100% transitables, sin enganches ni saltos erráticos en el conteo de vueltas.
* [ ] La cámara de persecución atraviesa la estructura de la Ruta B (`gálibo ≥ 6.0 m`) sin *clipping* ni cortes bruscos.
* [ ] Los muros invisibles permiten rozar y resbalar sin detener en seco ni atrapar al jugador.
* [ ] Los 5 rivales IA completan 3 vueltas sin quedarse atascados en la horquilla S3 ni en la convergencia S2.
* [ ] Todos los assets de vegetación, rocas y props utilizan `InstancedMesh` y respetan el presupuesto de rendimiento (objetivo 60 FPS).