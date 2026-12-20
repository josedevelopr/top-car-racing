# Brief Técnico Completo: Diseño Exacto — Hot Hatch #7 (`veh_01_hothatch`)

Este documento cierra todas las medidas, coordenadas, secciones transversales y especificaciones de librea solicitadas en `brief-diseno-exacto.md` para construir el modelo 3D exacto en Blender / carKit / Muse AI.

---

## Convención de Coordenadas y Medidas

* **Unidad base:** Milímetros (`mm`). Para motor 3D (`1 u = 1 m`), dividir entre `1000`.
* **Eje Z (Longitudinal de estaciones):** `Z = 0 mm` en el extremo del parachoques delantero hasta `Z = 3995 mm` en el extremo del parachoques trasero.
  * *Conversión a Blender (`+Z` al frente, origen en centro geométrico):* $Z_{\text{Blender}} = (1997.5 - Z_{\text{estación}}) / 1000$
* **Eje Y (Altura):** `Y = 0 mm` es el plano del asfalto.
* **Eje X (Semiancho):** `X = 0 mm` es el plano de simetría central.
* **Medidas cerradas de referencia:** Largo `3995 mm` | Ancho con *flares* `1875 mm` (semiancho `937.5 mm`) | Alto al techo `1465 mm` | Batalla `2560 mm` (Eje Del. `Z = 720 mm`, Eje Tras. `Z = 3280 mm`) | Voladizos `720 / 715 mm` | Vía `1594 mm` | Despeje `140 mm` | Rueda `660 × 245 mm` (radio `330 mm`).

---

## 01. Cotas de Vista Lateral Ortográfica (*Side View*)

Alturas medidas desde el asfalto (`Y = 0`) y posiciones longitudinales desde el frente (`Z = 0`):

| Elemento | Posición `Z` (`mm`) | Altura `Y` (`mm`) | Notas de Perfil |
| :--- | :---: | :---: | :--- |
| **Borde inferior splitter frontal** | `0` a `180` | `140` | Plano paralelo al suelo |
| **Punta del morro (nariz)** | `0` | `520` | Curvatura agresiva hacia arriba |
| **Inicio del capó** | `160` | `680` | Transición suave sobre parrilla |
| **Base del parabrisas (cowl)** | `1120` | `940` | Ángulo de parabrisas `~33°` |
| **Cima del parabrisas** | `1720` | `1435` | Inicio de la curva del techo |
| **Punto más alto del techo** | `2150` | `1465` | Sin contar el *roof scoop* |
| **Fin del techo / inicio portón** | `3320` | `1410` | Caída rápida tipo *hot hatch* |
| **Línea de cintura (eje del. / tras.)** | `720` / `3280` | `860` / `930` | Línea ascendente de `+70 mm` |
| **Línea de hombro (eje del. / tras.)** | `720` / `3280` | `780` / `840` | Quiebre superior de los *box flares* |
| **Base de luneta trasera** | `3760` | `980` | Ángulo de portón `~55°` |
| **Borde inferior difusor trasero** | `3820` a `3995` | `165` | Ángulo de salida de `~12°` |
| **Alerón — Plano inferior** | `3580` a `3820` | `1435` | Anclado al borde superior del portón |
| **Alerón — Plano superior** | `3660` a `3940` | `1545` | Sobresale `~80 mm` sobre el techo |
| **Centro de Light Pod (4 faros)** | `340` | `810` | Montado sobre el primer tercio del capó |
| **Toma de techo (*Roof Scoop*)** | `1780` a `2240` | `1465` a `1545` | Altura neta de `80 mm` sobre el techo |
| **Paso de rueda delantero (arco)** | Centro `720` | Centro `330` | Radio de arco `380 mm` (`50 mm` holgura) |
| **Paso de rueda trasero (arco)** | Centro `3280` | Centro `330` | Radio de arco `380 mm` (`50 mm` holgura) |

---

## 02. Cotas de Vista Frontal Ortográfica (*Front View*)

* **Ancho total carrocería (*box flares*):** `1875 mm` (`X = ±937.5 mm`).
* **Ancho total con espejos rally:** `2075 mm` (`X = ±1037.5 mm`).
* **Ancho de cabina en la cima del techo:** `1180 mm` (`X = ±590 mm`).
* **Parrilla inferior central:** Ancho `1040 mm`, altura desde `Y = 175 mm` hasta `Y = 475 mm` (rejilla hexagonal negra con intercooler visible detrás).
* **Entradas de aire laterales (frenos):** Ancho `210 mm` × alto `240 mm` a cada lado (`X = ±580` a `±790 mm`, `Y = 200` a `440 mm`).
* **Splitter frontal:** Ancho `1820 mm`, espesor `25 mm`, borde inferior a `Y = 140 mm`.
* **Faros principales:** Ancho `320 mm` × alto `135 mm`, ubicados entre `X = ±510` y `±830 mm`, `Y = 610` a `745 mm`.
* **Batería de 4 faros (*Light Pod*):** Ancho total `820 mm` (`X = ±410 mm`), base a `Y = 720 mm`, cima a `Y = 900 mm`.
* **Gancho de remolque frontal:** Lado derecho del auto (`X = -460 mm`, `Y = 280 mm`), aro rojo de `65 mm` de diámetro.

---

## 03. Cotas de Vista Trasera Ortográfica (*Rear View*)

* **Alerón trasero de doble plano:**
  * **Ancho total:** `1460 mm` (`X = ±730 mm`).
  * **Plano inferior:** Ancho `1420 mm`, espesor `22 mm`, altura `Y = 1435 mm`.
  * **Plano superior:** Ancho `1460 mm`, espesor `28 mm`, altura `Y = 1545 mm`.
  * **Placas laterales (*endplates*):** Alto `210 mm` (`Y = 1380` a `1590 mm`), espesor `12 mm`.
  * **Soportes centrales (2):** Separados `680 mm` entre sí (`X = ±340 mm`).
* **Luces traseras (freno/posición):** Ancho `380 mm` × alto `130 mm` cada una (`X = ±470` a `±850 mm`, `Y = 820` a `950 mm`).
* **Difusor trasero:** Ancho `1240 mm` (`X = ±620 mm`), altura `Y = 165` a `345 mm`, con 4 aletas verticales espaciadas cada `260 mm`.
* **Escapes dobles:** Diámetro `105 mm` cada uno, centros en `X = ±460 mm`, `Y = 250 mm`.
* **Faldones (*Mudflaps*) traseros:** Ancho `275 mm` cada uno, borde externo alineado con el *flare* (`X = ±920 mm`), borde inferior a `Y = 55 mm` del suelo.
* **Dorsal `#7` y Emblema trasero:** Placa blanca centrada en el portón (`260 × 170 mm`, `Y = 560` a `730 mm`); emblema reloj de arena a la derecha (`X = -320 mm`, `Y = 640 mm`, tamaño `110 × 150 mm`).

---

## 04. Cotas de Vista Superior Ortográfica (*Top View*)

* **Conicidad frontal (morro):** De `1520 mm` de ancho en `Z = 100 mm` se ensancha rápidamente a `1875 mm` en el eje delantero (`Z = 720 mm`).
* **Cintura entre ejes:** La carrocería principal se estrecha ligeramente entre las puertas (`1750 mm` en `Z = 1900 mm`), haciendo que los *box flares* delanteros y traseros sobresalgan `62.5 mm` por lado.
* **Conicidad trasera:** De `1875 mm` en el eje trasero (`Z = 3280 mm`) se cierra a `1580 mm` en el extremo del parachoques (`Z = 3995 mm`).
* **Techo:** Largo `1600 mm` (`Z = 1720` a `3320 mm`), ancho `1220 mm` al frente estrechándose a `1140 mm` atrás.
* **Ubicación en techo:** Toma de aire centrada en `Z = 1780` a `2240 mm`; placa blanca del dorsal `#7` (`520 × 480 mm`) centrada en `Z = 2420` a `2940 mm` (orientada para leerse desde el lateral derecho o frontal).

---

## 05. Tabla de 15 Estaciones (Secciones Transversales)

Esta tabla define la envolvente exacta del casco desde `Z = 0` (frente) hasta `Z = 3995` (cola). Todas las cotas en `mm`.

| Est. | `Z` (`mm`) | Zona / Referencia | Semiancho Máx. (`X`) | Alto Hombro (`Y`) | Alto Cintura (`Y`) | Alto Techo (`Y`) | Radio de Borde (`~R`) |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **01** | `0` | Punta parachoques del. | `640` | `520` | `520` | — | `90` |
| **02** | `160` | Inicio capó / faros | `790` | `680` | `680` | — | `75` |
| **03** | `420` | Borde del. *box flare* | `895` | `750` | `810` | — | `55` |
| **04** | `720` | **Eje delantero** | `937.5` | `780` | `860` | — | `45` |
| **05** | `1120` | Base parabrisas (*cowl*) | `910` | `805` | `940` | `940` | `50` |
| **06** | `1450` | Pilar A / espejos | `880` | `815` | `885` | `1240` | `60` |
| **07** | `1720` | Cima parabrisas | `875` | `820` | `895` | `1435` | `65` |
| **08** | `2000` | Centro de puertas | `875` | `825` | `905` | `1460` | `65` |
| **09** | `2300` | Pilar B / máx. techo | `880` | `830` | `915` | `1465` | `65` |
| **10** | `2650` | Inicio *box flare* tras. | `915` | `835` | `922` | `1455` | `50` |
| **11** | `2980` | Zona media *flare* tras. | `935` | `840` | `928` | `1435` | `45` |
| **12** | `3280` | **Eje trasero** | `937.5` | `840` | `930` | `1415` | `45` |
| **13** | `3580` | Inicio portón / alerón | `905` | `835` | `950` | `1350` | `55` |
| **14** | `3820` | Luces traseras / difusor | `840` | `820` | `960` | `1020` | `70` |
| **15** | `3995` | Extremo parachoques tras. | `720` | `640` | `640` | — | `85` |

---

## 06. Librea, Zonas 60-30-10 y Decals (Patrocinadores Ficticios)

### Distribución de Color (Librea Principal: Sunagakure)
* **Base 60% — Arena Desierto (`#D8C39E`, brillante `R:0.20`):** Todo el casco principal, parachoques, *box flares* y portón trasero.
* **Franjas / Bloques 30% — Verde Oliva (`#2F5241`, brillante) y Negro Mate (`#1E1E1E`, `R:0.75`):**
  * **Techo y capó central:** Panel negro mate cubriendo el techo completo (`Z = 1720` a `3320`) y un trapecio central en el capó (`Z = 160` a `1120`, ancho `680 mm` al frente ensanchándose a `920 mm` en la base del parabrisas), flanqueado por dos franjas paralelas en verde oliva de `75 mm` de ancho.
  * **Laterales:** Franja diagonal verde oliva que nace en el zócalo delantero (`Z = 1150, Y = 180`), sube por detrás del dorsal hasta el pilar C (`Z = 2950, Y = 920`) y envuelve la parte inferior del *box flare* trasero.
* **Acentos 10% — Rojo Competición (`#C8232C`):** Los 4 *mudflaps*, gancho de remolque delantero, jaula antivuelco interior y un filete fino (`18 mm`) bordeando la parte inferior del *splitter*.
* **Rines:** Blanco rally (`#F4F4F4`, satinado `R:0.35`).

### Reemplazo de Marcas Reales por Patrocinadores Ficticios (Limpios y Legibles)
Para eliminar texto ilegible o marcas registradas del boceto inicial, se establecen estos *decals* oficiales del universo del juego:

| Posición | Texto / Logo Ficticio | Medidas (`mm`) | Estilo Visual |
| :--- | :--- | :---: | :--- |
| **Parasol parabrisas** | `SUNAGAKURE RACING` | `1180 × 135` | Blanco sólido sobre franja negra mate |
| **Capó central** | Emblema Reloj de Arena | `360 × 460` | Trazo arena (`#D8C39E`) sobre fondo negro mate |
| **Puertas (ambas)** | Dorsal `#7` (Estilo Espada) | Placa `460 × 420` | Número negro sobre placa blanca; cabezal negro con texto `SUNA GP` |
| **Techo** | Dorsal `#7` (Estilo Espada) | Placa `520 × 480` | Número negro sobre placa blanca |
| **Lateral trasero sup.** | `KAZEKAGE` | `540 × 95` | Tipografía *sans-serif* gruesa cursiva en negro/oliva |
| **Parachoques del. (esq.)** | `SUNA LUMEN` *(iluminación)* | `190 × 55` | Caja amarilla (`#E5B822`) con texto negro |
| **Guardabarros del.** | `KAZE TIRES` *(neumáticos)* | `180 × 40` | Texto negro en cursiva deportiva |
| **Zócalo lateral** | `SABAKU BRAKES` / `SHINOBI OIL` | `160 × 45` c/u | Bloques alineados en blanco sobre franja verde oliva |
| **Parachoques tras. (esq.)** | `SUNA LUMEN` | `190 × 55` | Caja amarilla con texto negro |

---

## 07. Kit Rally con Cotas Exactas (en mm)

Todas las piezas comunes y específicas del kit con sus dimensiones cerradas para modelado:

1. **Batería de 4 Faros (*Light Pod*):**
   * Carcasa aerodinámica moldeada al capó: Ancho `820 mm`, profundidad `220 mm`, alto `180 mm`.
   * 4 ópticas redondas: Diámetro `165 mm` cada una, espaciadas `190 mm` centro a centro, con bisel negro de `10 mm`.
2. **Toma de Aire en Techo (*Roof Scoop*):**
   * Largo `460 mm`, ancho frontal `260 mm` (estrechándose a `180 mm` atrás), altura `80 mm`, boca de entrada frontal de `220 × 55 mm`.
3. **Pasos de Rueda (*Box Flares*):**
   * Proyección lateral: `+62.5 mm` respecto a la puerta.
   * Ancho del labio plano superior: `75 mm` con bisel de `15 mm`.
   * Altura total del arco: `420 mm` desde el borde inferior del zócalo.
4. **Faldones (*Mudflaps*):**
   * Espesor `6 mm`, ancho `275 mm`, alto visible `260 mm`, despeje al suelo `55 mm`, sobresalen `20 mm` hacia afuera de la banda de rodadura.
5. **Espejos Retrovisores Rally:**
   * Carcasa compacta aerodinámica: Ancho `135 mm`, alto `85 mm`, profundidad `110 mm`, montados en brazo de `55 mm` en la esquina delantera de la ventana (`Z = 1380 mm, Y = 910 mm`).
6. **Rines Multipalo Blancos (`18"` escala rally):**
   * Diámetro de rin `457 mm` (perfil de neumático `101.5 mm` por lado para dar `660 mm` totales), 15 radios rectos, tuerca central y disco de freno perforado visible detrás (`355 mm`) con pinza roja.
7. **Pasadores de Capó (*Hood Pins*):**
   * 2 pasadores empotrados tipo *AeroCatch* (`95 × 45 mm`) en negro mate, ubicados en `Z = 240 mm, X = ±420 mm`.

---

## 08. Especificación de Arte de Decals (PNG / Vector)

Para aplicar las texturas sin pérdida de nitidez en Blender / Three.js, exportar cada elemento en PNG con fondo transparente (mínimo `1024 px` en su lado mayor) o SVG:

* `decal_dorsal_07_espada.png` — `1024 × 1024 px` (Número `#7` estilo Espada limpio, bordes afilados, sin textura de pincel borrosa).
* `decal_emblema_sunagakure.png` — `1024 × 1024 px` (Reloj de arena vectorial en trazo sólido).
* `decal_banner_sunagakure.png` — `2048 × 256 px` (`SUNAGAKURE RACING`).
* `decal_texto_kazekage.png` — `1024 × 256 px` (`KAZEKAGE`).
* `sheet_patrocinadores_ficticios.png` — `2048 × 1024 px` (Hoja atlas con `SUNA LUMEN`, `KAZE TIRES`, `SABAKU BRAKES` y `SHINOBI OIL`).