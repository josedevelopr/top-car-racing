# Pipeline de modelos de fondo M01

Hornea los modelos gratuitos aprobados por Jose (2026-12-22) a
`public/assets/m01/models/pack.bin` + `atlas.webp`, que carga
`src/circuit/models.js`. Créditos y licencias: `public/assets/CREDITS.md`.
Los originales no se versionan; se descargan de la fuente oficial:

| Modelo en el pack | Fuente oficial | Licencia |
|---|---|---|
| trailer-dry, trailer-curtain | https://vinish.dev/free-3d-models/truck-trailers | CC BY 4.0 |
| luton | https://vinish.dev/free-3d-models/vans | CC BY 4.0 |
| car-sedan, car-offroader, car-retro | https://vinish.dev/free-3d-models/realistic-cars | CC BY 4.0 |
| grandstand, pit-garage | https://vinish.dev/free-3d-models/racing-game-worlds/race-circuit-pit-lane | CC BY 4.0 |
| canopy, pergola | https://vinish.dev/free-3d-models/gazebos-and-pergolas | CC BY 4.0 |
| covered-car, barrel, tyre | https://polyhaven.com/a/covered_car · /a/Barrel_01 · /a/old_tyre (glTF 1K por su API) | CC0 |
| sit-*, stand-*, cheer, marshal, mechanic | https://kkyqr.itch.io/low-poly-characters-rigged-animated (zips crowd+textures) | CC0 |
| rocketbox | https://github.com/microsoft/Microsoft-Rocketbox (Male_Adult_01 + animación m_sit_chair_idle_neutral_01) | MIT |
| rb-mechanic-*, rb-marshal-*, rb-fan-* | Microsoft Rocketbox oficial, commit 0943055: Construction_Male_01/02/03, Construction_Female_01, Female_Adult_01/03/05, Male_Adult_03/04/05 + animaciones crouch/work/idle/presentation/sit/cheer/wave | MIT |

## Uso

```sh
# Descargas en $M01_MODELS/dl con los nombres que espera bake.py
# (dry-van-trailer.glb, luton-van.glb, covered_car/covered_car.gltf,
#  rocketbox/Male_Adult_01.fbx, ...), kkyqr descomprimido en $M01_MODELS/x/
blender -b --python tools/m01-models/bake.py   # poses, recortes, diezmado por material
python3 tools/m01-models/pack.py               # atlas 2048 + pack binario cuantizado

# Personas cercanas Rocketbox (ronda 3): sparse-checkout oficial solo de los
# FBX/TGA de avatar y animaciones listados en rocketbox.py (sin scripts del
# repo de Microsoft), horneado y append al pack/atlas existente (2048x4096):
ROCKETBOX_ROOT=/tmp/rocketbox-official blender -b --python tools/m01-models/rocketbox.py
python3 tools/m01-models/append_rocketbox.py
```

Presupuesto de fondo: vehículos 3,8–6k tris, masa lejana 340–500 tris y
personas cercanas Rocketbox 1,6–1,8k tris (poses horneadas a InstancedMesh),
bidón 500, neumático 220, tribuna 3,5k,
boxes 388 por bloque. Librea/pintura por color de instancia (`tint`),
placas y marcas retiradas, escala en metros.
