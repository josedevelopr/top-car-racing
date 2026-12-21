# Especificación de Producción: Vehículo 01 — "El Hot Hatch"

**ID de Asset:** `veh_01_hothatch`  
**Categoría:** Compacto Rally AWD (*Tarmac Rally Spec*)  
**Escala de motor:** `1:1` (`1 unidad = 1 metro` en Blender / Three.js)  
**Dorsal:** `#7` (Tipografía estilo Espada)  
**Referencia visual:** Blueprint `Vehículo 01 — El Hot Hatch` (Escala 1:24)  

---

## 1. Medidas Base y Coordenadas de Referencia

Todas las medidas provienen de `ficha-tecnica-vehiculos-y-pista.md` (fuente de verdad numérica sobre cualquier distorsión del boceto).

| Parámetro | Blueprint (`mm`) | Motor 3D (`m`) | Notas de Modelado |
| :--- | :---: | :---: | :--- |
| **Largo total (*Length*)** | `3995` | `3.995` | Parachoques a parachoques (sin alerón) |
| **Ancho total (*Width*)** | `1875` | `1.875` | Incluye *box flares* (*widebody*), sin espejos |
| **Alto total (*Height*)** | `1465` | `1.465` | Del suelo al techo (sin *roof scoop*) |
| **Batalla (*Wheelbase*)** | `2560` | `2.560` | Distancia entre eje delantero y trasero |
| **Voladizo delantero** | `720` | `0.720` | Del eje delantero al extremo frontal |
| **Voladizo trasero** | `715` | `0.715` | Del eje trasero al extremo posterior |
| **Vía (*Track Width*)** | `~1594` | `~1.594` | ~85% del ancho total (centro a centro de rueda) |
| **Despeje al suelo** | `140` | `0.140` | Altura libre de la base del chasis al piso |
| **Rueda (Diám × Ancho)** | `660 × 245` | `0.660 × 0.245` | Radio exacto de rueda: `0.330 m` |

### Puntos de Pivote Sugeridos (Origen en el suelo, centro geométrico `0, 0, 0`)
* **Eje Y (Altura):** El plano `Y = 0` corresponde al asfalto. El centro de las 4 ruedas se ubica a **`Y = 0.330 m`**.
* **Eje Z (Largo, frente hacia `+Z`):**
  * Eje delantero: **`Z = +1.2775 m`** *(ajustado según voladizos `0.720` / `0.715`)*
  * Eje trasero: **`Z = -1.2825 m`**
* **Eje X (Ancho):**
  * Ruedas izquierdas: **`X = +0.797 m`**
  * Ruedas derechas: **`X = -0.797 m`**

---

## 2. Arquitectura de Geometría y Jerarquía (`.glb` / `.gltf`)

Para facilitar la animación de dirección, rotación de ruedas y encendido de luces en el motor, el modelo debe exportarse respetando esta jerarquía de nodos:

```text
veh_01_hothatch (Root - Pivote en 0,0,0)
├── chassis_body          # Carrocería principal + box flares (widebody)
├── chassis_aero_wing     # Alerón trasero de doble plano integrado al techo
├── chassis_roof_scoop    # Toma de aire superior en el techo
├── chassis_bumpers       # Parachoques delantero/trasero, difusor y doble escape
├── chassis_glass         # Parabrisas, ventanas laterales y luneta
├── lights_head           # Faros delanteros principales (emisivo)
├── lights_brake          # Luces traseras y de freno (emisivo independiente)
├── props_lightpod        # [COMÚN] Batería de 4 faros auxiliares sobre el capó
├── props_mudflaps        # [COMÚN] 4 faldones rígidos detrás de las ruedas
├── props_hardware        # [COMÚN] Espejos rally, gancho de remolque, pasadores de capó
├── interior_kit          # [COMÚN] Jaula antivuelco + 2 asientos bucket + arneses
├── wheel_FL              # [COMÚN] Pivote de dirección + rotación (Delantera Izq.)
├── wheel_FR              # [COMÚN] Pivote de dirección + rotación (Delantera Der.)
├── wheel_RL              # [COMÚN] Pivote de rotación (Trasera Izq.)
└── wheel_RR              # [COMÚN] Pivote de rotación (Trasera Der.)
```

### Detalles de Modelado Específicos del Hot Hatch
* **Pasos de rueda (*Box Flares*):** Ensanchamiento angular y marcado; dejar holgura suficiente (*wheel arch gap*) para que la suspensión comprima y las ruedas delanteras giren hasta `±30°` sin generar *clipping*.
* **Alerón trasero:** Doble plano deportivo anclado a la parte superior del portón trasero (elemento clave para la legibilidad de la silueta desde la cámara de persecución).
* **Interior simplificado:** Sin tablero ni volante detallado; solo silueta de jaula antivuelco (pintada con color de acento) y asientos visibles a través de los cristales tintados.

---

## 3. Materiales PBR y Sistema de Libreas (60-30-10)

### Presets PBR Base
| Material / Zona | Roughness | Metalness | Extra |
| :--- | :---: | :---: | :--- |
| **Pintura Carrocería (Base y Franjas)** | `0.20` | `0.05` | `Clearcoat: 0.80` |
| **Techo / Capó Mate** | `0.75` | `0.05` | `Clearcoat: 0.00` |
| **Faldones (*Mudflaps*) y Difusor** | `0.85` | `0.00` | Goma / polímero mate |
| **Rines Multipalo Blancos** | `0.35` | `0.15` | Pintura satinada |
| **Cristales** | `0.05` | `0.10` | `#0F1419`, `Opacity: 0.85` |
| **Faros Delanteros y Light Pod** | `0.10` | `0.00` | `Emissive: #FFF4D6` |
| **Luces Traseras / Freno** | `0.10` | `0.00` | `Emissive: #FF1E1E` |

### Paletas de Color (Máscara RGB Separable)
El UV de la carrocería debe permitir intercambiar paletas fácilmente usando el estándar **60% Base / 30% Franjas / 10% Acentos**:

1. **Librea Principal — Sunagakure (Blueprint Rediseñado):**
   * **Base (60%):** Arena desierto (`#D8C39E`)
   * **Franjas / Techo (30%):** Verde oliva oscuro (`#2F5241`) y Negro mate (`#1E1E1E`) en techo y centro del capó
   * **Acentos (10%):** Rojo competición (`#C8232C`) en faldones (*mudflaps*) y detalles
   * **Rines:** Blanco rally (`#F4F4F4`)
2. **Librea Alternativa — Tricolor Italiano (Ficha Técnica Base):**
   * **Base (60%):** Blanco puro (`#F4F4F0`)
   * **Franjas (30%):** Verde esmeralda (`#00916E`)
   * **Acentos (10%):** Rojo vivo (`#D7263D`) en detalles y faldones
   * **Rines:** Blanco rally (`#F4F4F4`)

### Mapa de *Decals* (Calcomanías)
* **Dorsal `#7`:** Tipografía angular estilo Espada en negro sobre placa blanca rectangular. Ubicado en ambas puertas laterales, techo (orientado hacia la vista superior) y portón trasero.
* **Emblema principal:** Símbolo de Sunagakure (reloj de arena) en el centro del capó (en tono arena sobre fondo negro mate) y versión pequeña en el portón trasero.
* **Parasol (*Windshield Banner*):** Texto `SUNAGAKURE RACING` en blanco sobre franja oscura en la parte superior del parabrisas.
* **Tipografía lateral:** Texto `KAZEKAGE` en los costados traseros superiores y bloques pequeños de patrocinadores técnicos ficticios alineados en los extremos de los parachoques y zócalos.

---

## 4. Física Arcade y Colisiones (Setup Inicial)

* **Rol en pista:** Auto inicial equilibrado. Tracción integral (`AWD`), aceleración rápida en salida de curva y alta agilidad en horquillas técnicas.
* **Colisionador principal (*Hitbox*):** Caja simplificada (o *convex hull*) de `3.99 m × 1.87 m × 1.32 m`, elevada `0.14 m` del suelo (biselada en la parte inferior delantera y trasera para evitar enganches en pendientes del `12%–15%`).

---

## 5. Checklist de Entrega (*Definition of Done*)

- [ ] Proporciones validadas contra las 8 medidas de la tabla (`mm` → `m`).
- [ ] Escala aplicada (`1, 1, 1`) y orientación correcta hacia el frente del motor (`+Z`).
- [ ] Pivotes de las 4 ruedas centrados exactamente en sus ejes para rotación limpia.
- [ ] Prueba de giro de ruedas delanteras (`±30°`) y compresión de suspensión sin *clipping* con los *box flares* ni *mudflaps*.
- [ ] Texturas PBR y máscara de colores 60-30-10 verificadas (Librea Sunagakure + Tricolor).
- [ ] Emisivos de faros delanteros y luces de freno separados en materiales/nodos independientes.