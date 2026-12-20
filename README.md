# Top Car Racing

Juego de carreras arcade 3D para navegador, con estilo visual semi
realista, inspirado en la progresión y sensación de velocidad de Top
Gear 2 y en el caos controlado de NASCAR Rumble. JavaScript + Three.js + Vite.

**Estado:** base de implementación jugable en la rama
`feature/define-base-project`: simulación a 120 Hz, controlador arcade
con derrape y nitro, Hot Hatch procedural v0 (y datos de los 6 autos),
pista de prueba horneada con consultas (s,d), cámara de persecución
D-01, HUD de depuración y tests de arquitectura. Antigravity trabaja
los mapas sobre el contrato `TrackDef`; Mell sigue con la jugabilidad
de autos (ver handoffs en `ai-workspace/handoffs/`).

## Documentación

- [Documento maestro](docs/00-documento-maestro.md) — alcance del MVP,
  arquitectura, proceso, roles de agentes y roadmap.
- [GDD](docs/GDD.md) — diseño del juego.
- [Decision log](docs/decision-log.md) — decisiones cerradas, con fecha.
- [Tablero de tareas](ai-workspace/TASK_BOARD.md)

## Reglas del proyecto

1. Un tema, un documento dueño: no duplicar contenido entre documentos.
2. El diseño se cambia primero en el papel (decision log + documento que
   corresponda) y recién después en código.
3. `master` siempre en estado válido; trabajo en ramas `feat/...` y
   fusión solo con aprobación del director del proyecto.

## Cómo correrlo

```bash
npm install
npm run dev        # juego en el navegador
npm test           # unitarios + reglas de arquitectura
npm run typecheck  # contratos JSDoc con tsc
npm run build      # build de producción
npm run validate-data
npm run simulate   # harness headless de conducción
```

Controles: W/S acelerar/frenar, A/D girar, Espacio derrape, Shift
nitro, E ítem, R mantener para reiniciar. Parámetros: `?car=<id>`
(otro auto de la flota), `?debug=1` (panel de ajuste), `?autostart=1`
(sin cuenta atrás).
