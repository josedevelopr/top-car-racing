# Handoff — Antigravity: mapas

Rama de trabajo: partir de `feature/define-base-project`.
Objetivo: Pacific Coast y Red Canyon jugables sobre la base, sin tocar
la simulación ni la jugabilidad de autos.

## Tu territorio

- `src/data/tracks/` — un `TrackDef` por circuito (contrato en
  `src/core/contracts.js`; ejemplo vivo: `test-track.js`).
- `src/tracks/view/` — arte de pista: terreno, props instanciados,
  señalización sutil de curvas, cielo/iluminación por circuito.
- `docs/circuitos.md` — registrar medidas reales de cada mapa.

## No tocar (territorio de Mell / jugabilidad)

- `src/vehicles/`, `src/physics/`, `src/input/`, `src/race/`, `src/ai/`.
- `src/tracks/Track.js` y `src/tracks/bake/`: si el contrato no alcanza
  para un mapa, propón el cambio en el handoff antes de implementarlo.

## Contrato que ya consumes

- `new Track(def)` hornea la spline a muestras ~1 m: `length`,
  `samples`, `gates`, `startGrid`, `project(x,z)` → `(s,d)` + superficie,
  `pointAt(s,d)`, `gridSlot(i)` para la parrilla de 6.
- Superficies válidas en `src/data/surfaces.js` (asphalt/dirt/grass/curb);
  rangos por fracción de vuelta en `def.surfaces`.
- Puertas ordenadas en fracción [0,1); señalización y props por fracción
  + offset lateral. Ancho MVP: Pacific 14 m, Canyon 12 m (GDD §10).
- Longitudes objetivo: Pacific ~2,5 km, Canyon ~3,0 km; elemento clave
  legible a ~150 m; radio mínimo y pendientes según ficha técnica.

## Aceptación

1. `npm run validate-data` y `npm test` en verde con tus mapas incluidos
   en la validación.
2. El auto de la base completa una vuelta sin atravesar bordes ni
   atascarse; parrilla de 6 dentro del asfalto.
3. Presupuesto: ≤300 draw calls y 60 FPS con 6 autos (equipo D-07);
   props repetidos instanciados, nada de texturas fotográficas.
4. Capturas desde la cámara de persecución real, no cenitales.
