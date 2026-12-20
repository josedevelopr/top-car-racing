# Top Car Racing

Juego de carreras arcade 3D para navegador, con estilo visual semi
realista, inspirado en la progresión y sensación de velocidad de Top
Gear 2 y en el caos controlado de NASCAR Rumble. JavaScript + Three.js + Vite.

**Estado:** estructura inicial creada. Todavía no hay código de juego:
la Fase 1 (prototipo de conducción) es el siguiente paso.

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

## Cómo correrlo (cuando exista la Fase 1)

```bash
npm install
npm run dev
```
