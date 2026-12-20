# Tablero de tareas

Estados: Backlog / Ready / In Progress / Review / Blocked / Done.
Plantilla de tarea: sección 7.1 del documento maestro.

## Base de implementación — rama `feature/define-base-project`

| Tarea | Nombre | Responsable | Revisor | Estado |
|---|---|---|---|---|
| TASK-001 | Definición del GDD | Gemini 1 | Claude | Done (GDD v0.2) |
| TASK-002 | Arquitectura y contratos | Claude | Gemini 2 | Done (arquitectura v0.3) |
| TASK-008 | Contratos JSDoc + reglas de imports en tests | Mell | Gemini 2 | Review |
| TASK-003 | Bootstrap Vite + Three.js + escena | Mell | Gemini 2 | Review |
| TASK-010 | GameLoop 120 Hz + EventBus + PRNG | Mell | Gemini 2 | Review |
| TASK-011 | InputManager + teclado (D-05) | Mell | Gemini 2 | Review |
| TASK-004 | Controlador arcade (derrape + nitro) | Mell | Claude | Review |
| TASK-012 | Bake de pista + consultas (s,d) + pista de prueba | Mell | Antigravity | Review |
| TASK-006 | Hot Hatch procedural v0 (silueta, ADN, ruedas) | Mell | Gemini 2 | Review |
| TASK-013 | Cámara D-01 + panel lil-gui `?debug=1` + HUD debug | Mell | Gemini 2 | Review |
| TASK-005 | Validación de conducción (Gate G1) | Director + Mell | Gemini 2 | Ready |
| TASK-007 | Hot Hatch v1 (paneles, librea ficticia, FPS con 6 autos) | Mell | Director | In Progress (rama `feature/hot-hatch-design`) |
| TASK-MAP-01 | Pacific Coast (TrackDef + vista) | Antigravity | Mell | Ready |
| TASK-MAP-02 | Red Canyon (TrackDef + vista) | Antigravity | Mell | Ready |
| TASK-015 | IA rival | Mell | Gemini 2 | Backlog |
| TASK-017 | Power-ups (nitro/escudo/pickups) | Mell | Gemini 2 | Backlog |
| TASK-018 | Ranking, checkpoints y vueltas completos | Mell | Gemini 2 | Backlog |

Handoffs: `ai-workspace/handoffs/antigravity-mapas.md` (mapas) y
`ai-workspace/handoffs/mell-jugabilidad-autos.md` (jugabilidad).

**Criterio de salida de la base:** prototipo conducible en pista de
prueba, tests/typecheck/build en verde, contratos listos para que
Antigravity haga mapas y Mell siga con la jugabilidad de autos.
