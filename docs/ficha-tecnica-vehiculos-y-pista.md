# Ficha Técnica de Producción: Vehículos y Pista

**Escala del proyecto:** 1:1 en motor 3D (`1 unidad = 1 metro`).  
**Unidad de diseño en blueprints:** Milímetros (`mm`), dividir entre `1000` al importar a Blender / Three.js.  
**Capacidad de diseño de la pista:** hasta 12 vehículos como envolvente geométrica futura. **El MVP corre con 6 participantes** (jugador + 5 IA, GDD §2): la parrilla, la IA y los presupuestos de rendimiento del MVP se dimensionan para 6, no para 12.

---

> **Fuente de verdad:** los números y la paleta de cada auto viven en
> `docs/vehiculos-y-balance.md`; esta ficha los resume para producción
> y, si difieren, manda aquel documento. Corregida el 2026-12-20 para
> alinear el Hot Hatch con el plano (alto 1465 mm), los valores
> iniciales propuestos (rueda, despeje y voladizos) y la paleta de la
> biblia decidida por el director.

## 1. Estándar de Medidas para Vehículos

Cada vehículo debe documentar obligatoriamente **8 medidas base** antes de pasar a modelado 3D (la tabla numérica es la fuente de verdad por sobre cualquier distorsión del boceto):

1. **Largo total (*Length*):** De parachoques a parachoques (sin contar alerón si sobresale).
2. **Ancho total (*Width*):** Incluye pasos de rueda ensanchados (*widebody*), sin espejos.
3. **Alto total (*Height*):** Del suelo al techo (sin contar *roof scoop* ni antena).
4. **Batalla (*Wheelbase*):** Distancia entre el eje delantero y el trasero.
5. **Voladizos (*Overhangs*):** Distancia del eje delantero al frente y del eje trasero a la cola. *(Regla: `Largo = Batalla + Voladizo Del. + Voladizo Tras.`)*.
6. **Vía (*Track Width*):** Ancho entre el centro de las ruedas izquierda y derecha (~85% del ancho total).
7. **Despeje al suelo (*Ground Clearance*):** Altura del chasis al piso (`120 mm` a `145 mm` para especificación *Tarmac Rally*).
8. **Rueda (*Wheel Spec*):** Diámetro total del neumático × ancho de pisada.

---

## 2. Tabla de Proporciones — 6 Autos Base (en mm)

| Vehículo | Rol / Postura | Largo | Ancho | Alto | Batalla | Voladizos (Del / Tras) | Despeje | Rueda (Diám × Ancho) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **01. Hot Hatch** | Compacto, alto, ágil | 3995 | 1875 | 1465 | 2560 | 720 / 715 | 140 | 660 × 245 |
| **02. Coupé Ligero** | Corto, muy bajo, técnico | 4180 | 1860 | 1250 | 2420 | 900 / 860 | 125 | 640 × 245 |
| **03. GT Europeo** | Cadera ancha, *drift* | 4520 | 1950 | 1300 | 2450 | 1010 / 1060 | 125 | 670 × 275 |
| **04. Sedán AWD** | Estable, 4 puertas, sólido | 4600 | 1900 | 1440 | 2670 | 960 / 970 | 145 | 650 × 245 |
| **05. Muscle Rally** | Largo, pesado, capó extenso | 4780 | 1960 | 1380 | 2720 | 1020 / 1040 | 140 | 680 × 275 |
| **06. Superauto Cuña** | Extremo, muy ancho y bajo | 4520 | 2040 | 1180 | 2620 | 980 / 920 | 120 | 680 × 295 |

---

## 3. Materiales PBR y Acabados

### Presets Comunes para Toda la Flota
Pinturas sólidas de alto contraste (estética rally 70s/80s, sin perlados ni degradados complejos) para optimizar *draw calls* y mantener coherencia visual:

| Zona del Auto | Acabado | Roughness | Metalness | Propiedades Extra |
| :--- | :--- | :---: | :---: | :--- |
| **Carrocería (Base y Franjas)** | Pintura sólida brillante | `0.20` | `0.05` | `Clearcoat: 0.80` |
| **Techo / Capó mate (cuando aplique)** | Vinilo mate | `0.75` | `0.05` | `Clearcoat: 0.00` |
| **Faldones (*Mudflaps*) y Plásticos** | Goma / polímero mate | `0.85` | `0.00` | — |
| **Rines Blancos** | Pintura satinada | `0.35` | `0.15` | — |
| **Rines Dorados / Aluminio** | Metal satinado | `0.30` | `0.75` | — |
| **Cristales** | Vidrio tintado oscuro | `0.05` | `0.10` | `Hex: #0F1419`, `Opacity: 0.85` |
| **Faros Delanteros y Light Pod** | Emisivo halógeno cálido | `0.10` | `0.00` | `Emissive: #FFF4D6` |
| **Luces Traseras / Freno** | Emisivo rojo intenso | `0.10` | `0.00` | `Emissive: #FF1E1E` |

### Paletas HEX por Vehículo Inicial (Librea por Zonas Separables)
Separación en 3 canales (**60% Base / 30% Franjas / 10% Acentos**) para permitir aplicar cualquier paleta a cualquier chasis:

| Vehículo | Base (60%) | Franjas (30%) | Acentos (10%) | Rines | Faldones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **01. Hot Hatch** *(Tricolor italiano, biblia)* | `#F4F4F0` | `#00916E` | `#D7263D` | `#F4F4F4` | `#D7263D` |
| **02. Coupé Ligero** *(Nube / Clásico)* | `#F5F5F5` | `#1B3B82` / `#3FA9F5` | `#D92323` | `#F4F4F4` | `#D92323` |
| **03. GT Europeo** *(Azul Rally)* | `#1446A0` | `#F2C94C` / `#F5F5F5` | `#F2C94C` | `#C59B27` | `#F2C94C` |
| **04. Sedán AWD** *(Niebla / Rojo)* | `#C81D25` | `#F5F5F5` / `#1A1A1A` | `#1A1A1A` | `#F4F4F4` | `#1A1A1A` |
| **05. Muscle Rally** *(Amarillo Aviso)* | `#F2B705` | `#1A1A1A` (mate) | `#F5F5F5` | `#2B2B2B` + aro blanco | `#1A1A1A` |
| **06. Superauto Cuña** *(Negro y Oro)* | `#141414` | `#D4AF37` | `#C81D25` | `#C59B27` | `#1A1A1A` |

---

## 4. Arquitectura de Geometría (Reutilización e Interior)

* **Interior simplificado:** Tras los cristales oscuros (`Opacity: 0.85`), modelar únicamente siluetas de bajo poligonaje: tubos de jaula antivuelco (pintados con el color de acento), dos asientos *bucket* y tiras de arneses. Sin tablero ni volante detallado.
* **Piezas Comunes (se modelan 1 vez y se instancian en toda la flota):**
  * Batería de 4 faros auxiliares (*light pod*).
  * Faldones de goma (*mudflaps*).
  * 3 juegos de rines/llantas (Multipalo blanco, Dorado, *Turbofan*).
  * Espejos retrovisores tipo rally, antena, ganchos de remolque y pasadores de capó.
  * Kit interior base (jaula + asientos).
* **Piezas Únicas (se modelan por cada chasis):**
  * Carrocería principal, capó y pasos de rueda ensanchados (*widebody*).
  * Alerón trasero específico y toma de aire (*roof scoop* / *hood scoop*).
  * Faros delanteros, luces traseras, parachoques, difusor y escapes.

---

## 5. Especificaciones de Pista y Mapa (envolvente hasta 12 autos; MVP con 6)

Referencia base: el vehículo más ancho mide **`2.04 m`** y en derrape (*drift*) ocupa hasta **`~3.2 m`** de ancho efectivo.

### Ancho de Calzada (*Track Width*)
* **Tramo estándar (rectas y curvas medias):** `14 m` a `16 m` (permite hasta 4 autos en paralelo con margen para adelantamientos).
* **Tramo técnico / estrecho (puentes, curvas cerradas):** `10 m` a `12 m` (mínimo absoluto para evitar bloqueos con 12 autos).
* **Recta principal / Zona de largada:** `18 m` a `20 m`.
* **Pianos (*Curbs*) y bermas:** `1.5 m` a `2.5 m` adicionales a cada lado antes del muro físico.

### Parrilla de Salida (*Starting Grid*)
* **MVP (vigente):** 6 posiciones en filas escalonadas de 2, según GDD §10.
* **Envolvente futura (no es alcance del MVP):** `3 autos por fila × 4 filas` = 12 autos, solo si el director amplía el tamaño de carrera.
* **Separación lateral entre centros:** `4.5 m` (~2.5 m libres entre espejos).
* **Separación longitudinal entre filas:** `8.5 m` (~3.7 m entre parachoques).
* **Largo total de la parrilla de 12 (envolvente futura):** `~34 m`.
* **Recta libre antes de la primera curva:** Mínimo `120 m` para permitir que el pelotón se estire antes de frenar.

### Geometría de Pista, Cámara y Colisiones
* **Radio mínimo de curva cerrada (horquilla):** `12 m` a `15 m` al centro de la pista.
* **Pendiente máxima recomendada:** `12%` a `15%` (evita *clipping* de los voladizos delanteros en cambios de rasante).
* **Altura libre en túneles, puentes y arcos:** Mínimo `6.0 m` (evita que la cámara de persecución colisione con el techo).
* **Colisionadores de muros:** Usar *splines* suaves e invisibles pegados a las barreras visuales para que los autos resbalen perdiendo velocidad en lugar de engancharse en geometría saliente.