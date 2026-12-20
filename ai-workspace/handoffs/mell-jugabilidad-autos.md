# Handoff — Mell: jugabilidad de autos

Rama de trabajo: partir de `feature/define-base-project`.
La base ya trae: `VehicleController` arcade (vf/vl, derrape, nitro),
`deriveParams` desde tiers, colisión auto-auto y contra bordes,
builder procedural v0 para los 6 autos, cámara D-01 y panel `?debug=1`.

## Siguiente, en orden

1. TASK-005: validación de conducción con el director (Gate G1) y
   ajuste de `deriveParams` con sus notas; presets guardables.
2. TASK-007: Hot Hatch v1 — estaciones de carrocería, paneles, librea
   por máscara RGB, equipo/patrocinadores ficticios del diseñador,
   LOD0/1/2 y medición de FPS con 6 autos.
3. TASK-015/016: IA rival sobre `Track.project` (línea de carrera,
   perfil de velocidad, evitación) + harness headless 6 IA × 3 vueltas.
4. TASK-017/018: power-ups (escudo, pickups) y ranking/checkpoints
   completos sobre los eventos de `RaceManager`.

## Reglas

- La simulación no importa three ni usa reloj/azar: tests en Node.
- Números de auto solo en `src/data/vehicles/` (fuente:
  `docs/vehiculos-y-balance.md`); física solo en `vehicles/`+`physics/`.
- Mapas son territorio de Antigravity: consumir `Track`, no editar
  `TrackDef` ajenos salvo acuerdo.
