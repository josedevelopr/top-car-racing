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
