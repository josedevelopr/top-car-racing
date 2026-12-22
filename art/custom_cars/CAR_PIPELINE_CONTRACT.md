# Strada 3D Vehicle Pipeline Contract (`art/custom_cars/`)

This document audits the native 3D vehicle contract of **Strada** (`art/coachwork.py`, `art/lampglass.py`, `art/cockpit.py`, `art/viaggio.py`, and `src/motor.js`, `src/lamp-glass.js`, `src/cockpit.js`, `src/calipers.js`, `src/wishbone.js`, `src/rolling.js`, `src/renderer.js`, `src/chase-camera.js`) and defines the exact conventions that all decoupled custom rally vehicles in `art/custom_cars/` and `src/cars/` must satisfy.

---

## 1. Coordinate System and Front Axis

Strada uses a strict right-handed metric transform between Blender authoring space and Three.js runtime space.

| Axis | Blender Authoring Space (`art/*.py`) | Strada / Three.js Runtime Space (`src/*.js`) | Meaning |
| :--- | :--- | :--- | :--- |
| **Lateral** | `+X` = Right, `-X` = Left | `+X` = Right, `-X` = Left | Passenger side `+X`, driver seat `-X` (LHD at `-0.345 m`) |
| **Longitudinal** | `+Y` = Forward (Nose), `-Y` = Rear (Tail) | **`-Z` = Forward (Nose)**, **`+Z` = Rear (Tail)** | Forward travel direction is local `-Z` in Three.js |
| **Vertical** | `+Z` = Up (`Z = 0` is ground) | `+Y` = Up (`Y = 0` is ground) | Asphalt contact plane at `0.000 m` |

### Exact Transform Formula

Both Strada's custom binary packers (`art/coachwork.py`, `art/lampglass.py`, `art/cockpit.py`, `art/viaggio.py`) and Blender's standard glTF 2.0 exporter (`export_yup=True`) apply the identical right-handed basis change:

```text
(x_three, y_three, z_three) = (x_blender, z_blender, -y_blender)
```

### Runtime Verification Points in Strada

- `art/coachwork.py`: `"Model space uses metres, X across, +Y forward and Z up."` Packet exporter maps `(x, y, z) -> (x, z, -y)` (`+Z` behind the vehicle).
- `src/renderer.js` and `src/circuit/renderer.js`: `playerDir.set(Math.sin(a), 0, -Math.cos(a))` — at heading `0`, forward is `(0, 0, -1)` (`-Z`).
- `src/chase-camera.js`: Default chase camera sits at `+Z` (`+5.39 m` / `+7.80 m`) behind the car looking toward `-Z`.
- `src/cars/{corsa,falco,strale}.js`: Front axle hub is negative Z (`front: -1.202`, `-1.317`, `-1.177`); rear axle hub is positive Z (`rear: +1.338`, `+1.453`, `+1.313`).
- `src/motor.js`: Headlamps live at `vLocal.z < -1.54`; wheel rolling applies `wheel.rotation.x = -rollRad` (negative X rotation rolls the top of the tire toward `-Z`).
- `src/rolling.js`: Explicitly projects local `-Z` onto the road plane.
- `src/lamp-glass.js`: Culls front lenses in chase view when camera `eye.z > 3`.

### Reconciliation with Legacy `docs/autos/hot-hatch/` Docs

The earlier standalone spec (`docs/autos/hot-hatch/spec-de-desarrollo.md`) assumed `+Z` forward and `+X` left. To avoid runtime rotation hacks or inverted steering/rolling signs in Strada, **Strada's native orientation is authoritative**:

- Author in Blender with **`+Y` = Forward (Nose)**, **`+X` = Right**, **`+Z` = Up**.
- Export `.glb` with **`export_yup=True`**, producing **`-Z` = Forward (Nose)**, **`+X` = Right**, **`+Y` = Up** in Three.js.
- Station conversion from `brief-completo-diseno-exacto.md` (`Z_station` in `mm`, where `0` = nose tip, `3995` = tail tip):
  - `Y_blender (m) = (1997.5 - Z_station_mm) / 1000.0`
  - `Z_threejs (m) = -Y_blender = (Z_station_mm - 1997.5) / 1000.0`

---

## 2. Scale and Origin `(0, 0, 0)`

- **Units:** Metric, `1.0 unit = 1.0 meter` (`scene.unit_settings.system = 'METRIC'`, `scale_length = 1.0`).
- **Transforms:** All exported nodes MUST have applied scale `(1, 1, 1)` and clean identity rotation `(0, 0, 0)` at rest.
- **Origin `(0, 0, 0)`:**
  - `X = 0`: Exact longitudinal symmetry plane of the vehicle.
  - `Y_three = 0` (`Z_blender = 0`): Asphalt contact plane tangent to the bottom of all four tires. (Note: `src/renderer.js` adds `+0.009 m` vertical road-crown clearance at runtime.)
  - `Z_three = 0` (`Y_blender = 0`): Longitudinal chassis reference center. For Hot Hatch #7 (`length = 3.995 m`, `wb = 2.560 m`, `front_overhang = 0.720 m`, `rear_overhang = 0.715 m`):
    - Nose tip: `Y_blender = +1.9975 m` (`Z_three = -1.9975 m`)
    - Tail tip: `Y_blender = -1.9975 m` (`Z_three = +1.9975 m`)
    - Front axle: `Y_blender = +1.2775 m` (`Z_three = -1.2775 m`)
    - Rear axle: `Y_blender = -1.2825 m` (`Z_three = +1.2825 m`)
    - Wheelbase check: `1.2775 - (-1.2825) = 2.5600 m` exact.
    - Half-track (`track = 1.594 m`): `X = -0.797 m` (Left), `X = +0.797 m` (Right).
    - Wheel center height (`diameter = 0.660 m`): `Z_blender = +0.330 m` (`Y_three = +0.330 m`).

---

## 3. Native Strada Architecture vs. Decoupled Custom GLB Contract

### 3.1 How Native Strada Reads Vehicle Assets

Strada's built-in 3 sports cars (`0..2`) and 3 traffic variants (`3..5`) do **not** use `.glb`; they use three custom binary formats built from Blender scripts:

1. **Coachwork & Wheels (`art/coachwork.py` -> `art/Verona.blend` + `public/models/{0,1,2}{,-lite}.car`)**
   - Binary magic: `STR1` (`0x31525453`).
   - Header (28 bytes): `magic (4s)` + 6 `float32`: `[offset (hub X), radius (rear), frontRadius, rear (Z > 0), front (Z < 0), tail (Z > 0)]`.
   - Two packed geometry streams (`body` and a single `wheel` master):
     - `uint32 vertexCount`, `uint32 indexCount`
     - Vertex stride = 16 bytes (`8 x int16`): `pos[3]` quantized by `x12000` (`0.083 mm` precision), `normal[3]` quantized by `x32000`, `finishId` (`0..18`), `ao` (`0..255` baked hemisphere AO).
     - Indices: `uint32[indexCount]`.
   - Loaded by `vehicleData()` and instantiated by `Motor` (`THREE.Group`) in `src/motor.js`:
     - `this.shell`: `THREE.Mesh(data.body, material)` animated via `shell.rotation.set(pitch, 0, roll)` and `shell.position.y = heave`.
     - `this.rims[0..3]`: 4 wheel meshes in order `[RL, RR, FL, FR]`, instantiated from the single wheel master (`data.wheel`) with `position.set(s * offset, r, z)` and `scale.set(s, r / radius, s * r / radius)` (mirroring left wheels via `s = -1`).
     - `prepareCalipers()` / `attachCalipers()` (`src/calipers.js`): Slices the last vertices (finish IDs `11, 15, 16, 17`) from `data.body` into a dynamic mesh that follows each hub's position, steer, and camber without spinning.
     - `setupArm()` / `moveArm()` (`src/wishbone.js`): Sets `wheel.rotation.order = 'YZX'` and computes suspension stroke, kingpin swing, and bump camber.
     - `attachAero()` (`src/aero.js`): Identifies vertex ranges on car `0` (Corsa) to animate the active rear wing in the vertex shader.
     - `attachFlex()` (`src/flex.js`): Vertex-shader tire contact-patch flattening and blowout deformation.
   - Editable `Verona.blend` workshop hierarchy:
     - Root Empty (`Verona <Model>`) -> `Sprung body` Empty at `(0, 0, 0.402)` + 4 wheel sub-collections (`Rear L`, `Rear R`, `Front L`, `Front R`), each containing `<Corner> · Knuckle` Empty at `(+-hub, axle, r)` (rotate Z to steer; holds caliper) -> `<Corner> · Spin` Empty at `(0, 0, 0)` (rotate X to roll; holds linked wheel mesh).

2. **Clear Lamp Covers (`art/lampglass.py` -> `art/Lampglass.blend` + `public/models/lampglass.bin`)**
   - Binary magic: `VLG1` (`0x31474c56`).
   - Packs 3 cover meshes (`Corsa`, `Falco`, `Strale`), each with `uint32 n, count, split`, 16-byte vertices (`pos*12000`, `normal*32767`, `uint8[4] lensFinish = [bond, edge, kind, shoulder]`), and `uint16` indices.
   - `split` partitions front optics (`kind < 3`) from rear optics (`kind >= 3`).
   - Loaded by `loadLampGlass()` (`src/lamp-glass.js`): Renders on `Layer 2`, `renderOrder = -39`, custom premultiplied transparent blending preserving destination alpha (for bloom/shutter mask), copying `car.shell.matrixWorld` each frame. In chase camera (`eye.z > 3`), `geometry.setDrawRange(split, count - split)` skips front lenses.

3. **First-Person Cockpits (`art/cockpit.py` -> `art/Cockpits.blend` + `public/models/cockpit.bin`)**
   - Gzip-compressed binary magic `CKP3` (`0x434b5033`).
   - Contains 3 cockpits, each with steering column pivot `[x, y, z, phi]` and 4 meshes: `cabin`, `wheel`, `glass`, `gloves` (81 finish IDs, UV layout, baked AO, control role tags).
   - Loaded by `loadCockpit()` (`src/cockpit.js`), positioned relative to `car.shell` when `camIndex === 4`.

---

### 3.2 Mandatory Node Hierarchy for Custom Rally Vehicles (`.glb`)

To keep custom rally vehicles completely decoupled from Strada's native `0..2.car` assets while staying 100% compatible with `Motor.pose()`, `chaseCamera()`, `wishbone.js`, and future `src/cars/` GLB loading (via `three/examples/jsm/loaders/GLTFLoader.js`, already bundled in `three@0.180.0`), every custom vehicle exported to `art/custom_cars/out/<car_id>.glb` MUST follow this exact node hierarchy:

```text
veh_01_hothatch                     # Root Empty at (0, 0, 0), scale (1, 1, 1)
├── body_sprung                     # Sprung carrier Empty at (0, 0, 0) — receives pitch (X), roll (Z), heave (Y)
│   ├── chassis_body                # Main widebody shell, box flares, bumpers, splitter, diffuser, exhausts, mudflaps, mirrors, interior silhouette
│   ├── chassis_aero_wing           # Rear double-plane wing, endplates, and twin pylons
│   ├── chassis_roof_scoop          # Roof rally air intake
│   ├── chassis_glass               # Dark tinted windshield, side windows, and rear hatch screen
│   ├── props_lightpod              # Hood-mounted 4-lamp auxiliary rally pod casing & bezels
│   ├── lamp_front                  # Front main headlamps + lightpod optical faces (Lampglass/emissive front target)
│   └── lamp_rear                   # Rear tail and brake optical clusters (Lampglass/emissive rear target)
├── wheel_FL                        # Unsprung Front-Left wheel (pivot at hub center)
├── wheel_FR                        # Unsprung Front-Right wheel (pivot at hub center)
├── wheel_RL                        # Unsprung Rear-Left wheel (pivot at hub center)
└── wheel_RR                        # Unsprung Rear-Right wheel (pivot at hub center)
```

### 3.3 Wheel Pivots, Geometry, and Rotation Contract

Each of the 4 wheels (`wheel_FL`, `wheel_FR`, `wheel_RL`, `wheel_RR`) is an independent mesh object parented directly to the root (`veh_01_hothatch`), NOT to `body_sprung`:

- **Exact Pivot Coordinates (Hot Hatch #7, wheelbase `2.560 m`, track `1.594 m`, wheel radius `0.330 m`):**

| Node Name | Blender Space `(X, Y, Z)` (m) | Exported GLB / Three.js `(X, Y, Z)` (m) | Role |
| :--- | :---: | :---: | :--- |
| `wheel_FL` | `(-0.7970, +1.2775, +0.3300)` | `(-0.7970, +0.3300, -1.2775)` | Steer + Roll + Suspension |
| `wheel_FR` | `(+0.7970, +1.2775, +0.3300)` | `(+0.7970, +0.3300, -1.2775)` | Steer + Roll + Suspension |
| `wheel_RL` | `(-0.7970, -1.2825, +0.3300)` | `(-0.7970, +0.3300, +1.2825)` | Roll + Suspension |
| `wheel_RR` | `(+0.7970, -1.2825, +0.3300)` | `(+0.7970, +0.3300, +1.2825)` | Roll + Suspension |

- **No Negative Scales:** Left and right wheels MUST be built with mirrored vertex coordinates and verified outward-facing normals so all 4 wheel nodes export with `scale = (1, 1, 1)` and `rotation = (0, 0, 0)`.
- **Local Origin:** In each wheel's local coordinates, `(0, 0, 0)` is the exact center of rotation of the tire/rim assembly (symmetric along the spin axis X, centered radially on the wheel axis).
- **Runtime Rotation Convention (matching `src/motor.js` + `src/wishbone.js`):**
  - `wheel.rotation.order = 'YZX'` (or `'YXZ'` for simplified traffic/rivals).
  - **Steering** (`wheel_FL`, `wheel_FR` only): `wheel.rotation.y = -steer` (positive `steer` turns right toward `+X`).
  - **Rolling** (all 4 wheels): `wheel.rotation.x = -rollRad` (forward travel along `-Z` spins tire top toward `-Z`).
  - **Camber** (optional): `wheel.rotation.z = camber`.
  - **Arch Clearance:** Wheel arches have radius `0.380 m` (`50 mm` radial clearance over `0.330 m` tire) to prevent clipping under suspension bump and `+-30 deg` front steering lock.

### 3.4 Optics (`lamp_front`, `lamp_rear`) and `Lampglass` Compatibility

- Separating `lamp_front` and `lamp_rear` as dedicated child meshes under `body_sprung` mirrors Strada's `lampglass.bin` front/rear draw-range split (`split` index in `src/lamp-glass.js`) and allows `src/cars/` to:
  1. Modulate headlamp + lightpod emissive intensity (`lamps` uniform) independently from brake/tail lights (`brake` uniform).
  2. Optionally attach clear specular overlays or cull front optics in chase view just like `loadLampGlass()`.
  3. Preserve clean material separation (`mat_lamp_front`, `mat_lamp_rear`).

---

## 4. Materials Contract

### 4.1 Native Strada `STR1` Material Slots (Reference)

Strada's `art/coachwork.py` and `src/motor.js` share 19 fixed shader finish IDs (`0..18`):
`0=Paint`, `1=Glass`, `2=Piano black`, `3=Dark/liner`, `4=Silver/billet`, `5=Chrome`, `6=Tire rubber`, `7=Red lens`, `8=Stop lamp`, `9=Tail lamp`, `10=Running lamp`, `11=Plate ivory`, `12=Blue`, `13=Amber/gold`, `14=Carbon weave`, `15=Forged graphite`, `16=Brake calipers`, `17=Steel/disc`, `18=Accent`.

### 4.2 Custom Rally Vehicle PBR Material Slots (Dynamic Livery Support)

All custom vehicles in `art/custom_cars/` MUST use the following 9 explicitly named Principled BSDF material slots so `src/cars/` can swap liveries (e.g., Sunagakure 60-30-10 vs. Tricolore) and modulate lamp emissives purely by material name at runtime:

| Material Slot Name | Livery Role / Zone | Default Sunagakure Color (sRGB) | Metallic | Roughness | Extra PBR Properties |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `mat_body_primary` | 60% Primary paint (main shell, flares, bumpers, hatch, wing upper plane) | `#D8C39E` (Desert Sand) | `0.05` | `0.20` | `Coat Weight: 0.80`, `Coat Roughness: 0.10` |
| `mat_body_secondary` | 30% Secondary livery blocks (side diagonal stripe, lower rocker band, wing lower plane, flank accents) | `#2F5241` (Olive Green) | `0.05` | `0.20` | `Coat Weight: 0.80`, `Coat Roughness: 0.10` |
| `mat_body_accent` | 10% Competition accents (4 mudflaps, front tow hook, splitter pinstripe, brake calipers, rollcage silhouette, wing endplate trim) | `#C8232C` (Rally Red) | `0.05` | `0.45` | `Coat Weight: 0.25` |
| `mat_glass_dark` | Windshield, side windows, rear hatch glass | `#0F1419` (Dark Smoked) | `0.10` | `0.06` | `Coat Weight: 0.90`, `Alpha: 0.82` (BLEND) for interior silhouette visibility |
| `mat_trim_black` | Matte black roof panel, hood center trapezoid, grille/intercooler recess, splitter, rear diffuser, exhaust barrels, lightpod casing, mirrors, gaskets, underbody, interior seats | `#1E1E1E` (Matte Black) | `0.08` | `0.75` | `Coat Weight: 0.00` |
| `mat_lamp_front` | Main headlamp optics and 4 lightpod reflectors/lenses | `#FFF4D6` (Warm Xenon) | `0.00` | `0.10` | `Emission: #FFF4D6`, `Strength: 2.5` |
| `mat_lamp_rear` | Rear position and brake light optics | `#FF1E1E` (Signal Red) | `0.00` | `0.10` | `Emission: #FF1E1E`, `Strength: 2.2` |
| `mat_tire` | Tire tread, sidewalls, and bead | `#18191B` (Vulcanized Rubber) | `0.00` | `0.82` | `Coat Weight: 0.00` |
| `mat_rim` | Multi-spoke rally rims and center hub | `#F4F4F4` (Rally White) | `0.15` | `0.35` | `Coat Weight: 0.20` |

---

## 5. Export Format and Validation Requirements

- **Format:** Binary glTF 2.0 (`.glb`) exported via `bpy.ops.export_scene.gltf(...)` from headless Blender (`Blender 5.2 LTS` installed at `/Applications/Blender.app/Contents/MacOS/Blender`).
- **Output Path:** `art/custom_cars/out/<car_id>.glb` (e.g., `art/custom_cars/out/hot_hatch.glb`).
- **Mandatory Export Flags:**
  - `export_format='GLB'`
  - `export_yup=True` (enforces Blender `+Y` forward -> Three.js `-Z` forward)
  - `export_apply=True` (applies any modifiers cleanly)
  - `export_normals=True`
  - `export_materials='EXPORT'`
  - `use_selection=False` (clean empty scene containing only the vehicle hierarchy)
- **WebGL Low-Poly Target:** Clean hard-surface topology, verified outward-facing normals (zero inverted shells), perfect longitudinal symmetry (`X = 0`, except asymmetric rally tow hook if specified, or documented explicitly), triangle budget well under `40,000` triangles for LOD0 (target `8,000 - 20,000` triangles for crisp silhouette + high WebGL framerate).
- **Mandatory Console Verification (Phase 3):**
  1. Exit code `0` under headless Blender execution.
  2. File existence and non-zero size at `art/custom_cars/out/hot_hatch.glb`.
  3. Triangle and vertex count summary per node and total.
  4. Exact bounding box dimensions in meters (Length, Width without/with mirrors, Roof Height, Total Height with wing/scoop, Ground clearance `Z_min = 0.000 m`, Wheelbase `2.560 m`).
  5. Node hierarchy and material slot audit confirming all 9 material slots and all 4 wheel pivots.
