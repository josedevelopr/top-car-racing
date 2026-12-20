# Arquitectura técnica

**Estado:** pendiente de detalle. La propuesta vigente está en la
sección 5 del [documento maestro](00-documento-maestro.md): JavaScript
ES Modules, Three.js, Vite, Vitest, Playwright, timestep fijo para la
simulación, circuitos por splines (`CatmullRomCurve3`) y sin motor
físico externo en la primera iteración.

Este documento será dueño de: contratos entre módulos, estructura de
`src/`, reglas técnicas y decisiones de arquitectura. Cada decisión
cerrada se anota también en [decision-log.md](decision-log.md).

## Contratos pendientes (TASK-002)

- [ ] `GameLoop`
- [ ] `InputManager`
- [ ] `VehicleController`
- [ ] `Track`
