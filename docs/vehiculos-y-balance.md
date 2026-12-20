# Vehículos y balance

**Estado:** clases definidas, valores pendientes de la tabla de balance
tras el primer controlador (documento maestro, sección 3.2).

| Clase | Perfil | Fortaleza | Compromiso |
|---|---|---|---|
| Compact | Equilibrado | Fácil de controlar | Sin atributo sobresaliente |
| Muscle | Potente | Aceleración y velocidad | Manejo más exigente |
| Rally | Adaptable | Rendimiento en tierra | Menor velocidad punta |
| Sport | Preciso | Manejo y velocidad | Menor tolerancia a errores |

Atributos configurables por vehículo: `maxSpeed`, `acceleration`,
`braking`, `handling`, `grip`, `driftControl`, `nitroCapacity`.

## Tabla de balance

_Pendiente: valores concretos por clase, definidos tras TASK-004 y
validados en TASK-005. Este documento es el único dueño de estos
números; el código los lee desde `src/data/`._

## Vehículo 01 — «El Hot Hatch» (borrador, 2026-12-19)

Compacto de rally AWD, retro-moderno Grupo B / Grupo A, dorsal #7.
Plano de referencia: `assets-source/vehiculos/01-hot-hatch-plano-borrador.png`.
Método y alcance: documento maestro, sección 17. Clase Compact según la biblia de diseño
(`docs/01-biblia-de-diseno-de-vehiculos.md`), por confirmar.

### Puntos duros del plano

| Medida | Valor |
|---|---|
| Largo total | 3,995 m |
| Distancia entre ejes | 2,560 m |
| Ancho total | 1,875 m |
| Alto total | 1,465 m |

### Valores iniciales propuestos (a validar en revisión visual)

El plano no trae estas medidas; se proponen para poder construir la
v0 y se corrigen contra capturas, no contra el dibujo:

| Medida | Valor inicial |
|---|---|
| Radio de neumático | 0,33 m |
| Ancho de neumático | 0,245 m |
| Semivía (centro de rueda a eje longitudinal) | 0,80 m |
| Altura libre al suelo | 0,14 m |
| Voladizo delantero / trasero | 0,72 m / 0,715 m |
| Ejes respecto al centro (delantero / trasero) | +1,28 m / −1,28 m |

Convención: metros, +Y arriba, +Z hacia el morro, origen en el centro
del auto a ras de suelo.

### Identidad visual a conservar

Pasos de rueda ensanchados tipo caja, alerón trasero de doble plano,
batería de 4 faros auxiliares, toma de aire en el techo, faldones de
goma y rines multipalo blancos. Paleta vigente por decisión del
director (2026-12-19): la de la biblia — base blanco puro, franjas
verde esmeralda y rojo vivo, faldones rojos — y dorsal #7. La paleta
arena/verde del plano queda descartada como color y el plano se
conserva solo como referencia de silueta y equipamiento. Emblemas, patrocinadores y referencias
de franquicias ajenas del borrador se sustituyen por equipo y
patrocinadores ficticios propios.
