"""Parametric Blender (bpy) generator for Vehicle 01: El Hot Hatch #7.

Retro-Modern Group B/A tarmac rally hatchback following the Strada 3D vehicle
pipeline contract (art/custom_cars/CAR_PIPELINE_CONTRACT.md) and the exact
dimensions in docs/autos/hot-hatch/brief-completo-diseno-exacto.md.

Coordinate convention:
- Blender authoring space: Metric (1 unit = 1 m), +X Right, +Y Forward, +Z Up.
- Exported GLB (export_yup=True): +X Right, +Y Up, -Z Forward (Strada runtime).
- Origin (0, 0, 0) lies on the asphalt plane (Z = 0) at longitudinal center.

Usage (headless):
    blender --background --python art/custom_cars/build_hot_hatch.py
"""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Vector


# ---------------------------------------------------------------------------
# 1. Parametric Vehicle Specification (meters, Strada Blender convention)
# ---------------------------------------------------------------------------

SPEC = {
    "car_id": "veh_01_hothatch",
    "length": 3.995,            # Bumper to bumper
    "width_body": 1.875,        # Including box flares, excluding mirrors
    "width_mirrors": 2.075,     # Including rally mirrors
    "width_door_waist": 1.750,  # Narrowed door waist between box flares
    "height_roof": 1.465,       # Ground to roof peak (excluding roof scoop)
    "wheelbase": 2.560,         # Exact distance between front and rear axles
    "front_overhang": 0.720,    # Nose tip to front axle
    "rear_overhang": 0.715,     # Rear axle to tail tip
    "track": 1.594,             # Center-to-center tire track width
    "ground_clearance": 0.140,  # Underbody and front splitter clearance
    "wheel_diameter": 0.660,    # Tire outer diameter
    "wheel_width": 0.245,       # Tire section width
    "rim_diameter": 0.457,      # 18-inch rally rim
    "arch_radius": 0.380,       # Wheel arch cutout radius (50 mm clearance)
    "rim_spokes": 15,           # Multi-spoke rally rim
}

HALF_LEN = SPEC["length"] * 0.5                     # 1.9975 m
Y_NOSE = +HALF_LEN                                  # +1.9975 m (+Y forward)
Y_TAIL = -HALF_LEN                                  # -1.9975 m (-Y rear)
Y_FRONT_AXLE = Y_NOSE - SPEC["front_overhang"]      # +1.2775 m
Y_REAR_AXLE = Y_TAIL + SPEC["rear_overhang"]        # -1.2825 m
HALF_TRACK = SPEC["track"] * 0.5                    # 0.7970 m
WHEEL_R = SPEC["wheel_diameter"] * 0.5              # 0.3300 m
WHEEL_W = SPEC["wheel_width"]                       # 0.2450 m
RIM_R = SPEC["rim_diameter"] * 0.5                  # 0.2285 m
ARCH_R = SPEC["arch_radius"]                        # 0.3800 m
CLEARANCE = SPEC["ground_clearance"]                # 0.1400 m

assert abs((Y_FRONT_AXLE - Y_REAR_AXLE) - SPEC["wheelbase"]) < 1e-6


def y_st(z_mm):
    """Convert longitudinal station (mm from front bumper) to Blender +Y (m)."""
    return (1997.5 - z_mm) / 1000.0


# 15 longitudinal hull stations from brief-completo-diseno-exacto.md
# Tuple: (z_station_mm, base_half_width_m, shoulder_z_m, waist_z_m, deck_z_m)
# Base body narrows between axles (0.875 m) while box flares project to 0.9375 m.
HULL_STATIONS_MM = [
    (3995.0, 0.7400, 0.680, 0.720, 0.740),  # 15 Rear bumper tip
    (3820.0, 0.8400, 0.820, 0.945, 0.960),  # 14 Rear lamps / diffuser
    (3580.0, 0.8900, 0.835, 0.940, 0.965),  # 13 Hatch / spoiler base
    (3280.0, 0.9250, 0.840, 0.930, 0.945),  # 12 Rear axle (flare base)
    (2980.0, 0.9200, 0.840, 0.928, 0.942),  # 11 Rear flare mid
    (2650.0, 0.8950, 0.835, 0.922, 0.935),  # 10 Rear flare start
    (2300.0, 0.8750, 0.830, 0.915, 0.925),  # 09 B-pillar / roof peak
    (2000.0, 0.8720, 0.825, 0.905, 0.915),  # 08 Door center
    (1720.0, 0.8750, 0.820, 0.895, 0.910),  # 07 Windshield top station
    (1450.0, 0.8800, 0.815, 0.885, 0.912),  # 06 A-pillar / mirrors
    (1120.0, 0.9000, 0.805, 0.898, 0.935),  # 05 Cowl / windshield base
    (720.0,  0.9250, 0.780, 0.860, 0.900),  # 04 Front axle (flare base)
    (420.0,  0.8850, 0.750, 0.810, 0.845),  # 03 Front flare leading edge
    (160.0,  0.7900, 0.680, 0.695, 0.725),  # 02 Hood front / headlamps
    (0.0,    0.6600, 0.520, 0.540, 0.545),  # 01 Nose tip
]

WIDTH_KEYS = [(y_st(s[0]), s[1]) for s in HULL_STATIONS_MM]
SHOULDER_KEYS = [(y_st(s[0]), s[2]) for s in HULL_STATIONS_MM]
WAIST_KEYS = [(y_st(s[0]), s[3]) for s in HULL_STATIONS_MM]
DECK_KEYS = [(y_st(s[0]), s[4]) for s in HULL_STATIONS_MM]

# Greenhouse longitudinal sections (rear to front in Blender +Y)
# Straight-raked A-pillar (1120 -> 1720) and crisp hatchback C-pillar (3320 -> 3760)
CABIN_STATIONS_MM = [
    (3760.0, 0.965, 0.650, 0.805),  # Base of rear hatch glass
    (3540.0, 1.190, 0.605, 0.820),  # Mid rear hatch glass
    (3320.0, 1.410, 0.570, 0.830),  # End of roof / C-pillar top
    (2980.0, 1.438, 0.580, 0.832),  # Rear quarter roof
    (2650.0, 1.455, 0.590, 0.832),  # Rear door roof
    (2300.0, 1.465, 0.595, 0.828),  # B-pillar / roof peak
    (2150.0, 1.465, 0.598, 0.825),  # Highest roof station
    (1720.0, 1.435, 0.610, 0.820),  # Windshield top header
    (1420.0, 1.185, 0.685, 0.832),  # Mid A-pillar (collinear rake)
    (1120.0, 0.935, 0.760, 0.845),  # Cowl / windshield base
]

CABIN_Z_KEYS = [(y_st(s[0]), s[1]) for s in CABIN_STATIONS_MM]
CABIN_RW_KEYS = [(y_st(s[0]), s[2]) for s in CABIN_STATIONS_MM]
CABIN_BW_KEYS = [(y_st(s[0]), s[3]) for s in CABIN_STATIONS_MM]


# ---------------------------------------------------------------------------
# 2. Math and Curve Helpers
# ---------------------------------------------------------------------------

def clamp(x, lo=0.0, hi=1.0):
    return hi if x > hi else lo if x < lo else x


def mix(a, b, t):
    return a + (b - a) * t


def smoothstep(a, b, t):
    if abs(b - a) < 1e-9:
        return 0.0
    u = clamp((t - a) / (b - a), 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)


def seq(a, b, n):
    return [mix(a, b, i / n) for i in range(n + 1)]


def curve_eval(y, keys):
    """Monotone-safe cubic Hermite interpolation over sorted (y, value) keys."""
    if y <= keys[0][0]:
        return keys[0][1]
    if y >= keys[-1][0]:
        return keys[-1][1]
    for i in range(len(keys) - 1):
        y0, v0 = keys[i]
        y1, v1 = keys[i + 1]
        if y0 <= y <= y1:
            ya, va = keys[max(i - 1, 0)]
            yb, vb = keys[min(i + 2, len(keys) - 1)]
            d = y1 - y0
            t = (y - y0) / d
            m0 = (v1 - va) / max(1e-6, y1 - ya) * d
            m1 = (vb - v0) / max(1e-6, yb - y0) * d
            dv = v1 - v0
            if abs(dv) < 1e-6:
                m0 *= 0.2
                m1 *= 0.2
            h00 = 2.0 * t**3 - 3.0 * t**2 + 1.0
            h10 = t**3 - 2.0 * t**2 + t
            h01 = -2.0 * t**3 + 3.0 * t**2
            h11 = t**3 - t**2
            return h00 * v0 + h10 * m0 + h01 * v1 + h11 * m1
    return keys[-1][1]


def srgb_to_linear(hex_str):
    """Convert #RRGGBB hex string to linear RGBA tuple for Blender PBR."""
    h = hex_str.lstrip("#")
    vals = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        lin = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        vals.append(lin)
    return (vals[0], vals[1], vals[2], 1.0)


# ---------------------------------------------------------------------------
# 3. Materials Factory (9 Dynamic-Livery PBR Slots)
# ---------------------------------------------------------------------------

MATERIAL_SPECS = [
    ("mat_body_primary",   "#D8C39E", 0.05, 0.20, 0.80, 0.10, None,      0.0, 1.00),
    ("mat_body_secondary", "#2F5241", 0.05, 0.20, 0.80, 0.10, None,      0.0, 1.00),
    ("mat_body_accent",    "#C8232C", 0.05, 0.45, 0.25, 0.20, None,      0.0, 1.00),
    ("mat_glass_dark",     "#0F1419", 0.10, 0.06, 0.90, 0.05, None,      0.0, 0.88),
    ("mat_trim_black",     "#1E1E1E", 0.08, 0.75, 0.00, 0.30, None,      0.0, 1.00),
    ("mat_lamp_front",     "#FFF4D6", 0.00, 0.10, 0.60, 0.08, "#FFF4D6", 2.5, 1.00),
    ("mat_lamp_rear",      "#FF1E1E", 0.00, 0.10, 0.60, 0.08, "#FF1E1E", 2.2, 1.00),
    ("mat_tire",           "#18191B", 0.00, 0.82, 0.00, 0.40, None,      0.0, 1.00),
    ("mat_rim",            "#F4F4F4", 0.15, 0.35, 0.20, 0.20, None,      0.0, 1.00),
]


def create_materials():
    """Create the 9 required named Principled BSDF materials (Blender 5.2 clean)."""
    mats = {}
    for (
        name, hex_col, metallic, roughness,
        coat_w, coat_r, emit_hex, emit_strength, alpha
    ) in MATERIAL_SPECS:
        mat = bpy.data.materials.new(name=name)
        if mat.node_tree is None:
            mat.use_nodes = True
        rgba = srgb_to_linear(hex_col)
        mat.diffuse_color = (rgba[0], rgba[1], rgba[2], alpha)
        mat.metallic = metallic
        mat.roughness = roughness

        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = coat_w
        if "Coat Roughness" in bsdf.inputs:
            bsdf.inputs["Coat Roughness"].default_value = coat_r
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emit_hex is not None and emit_strength > 0.0:
            emit_rgba = srgb_to_linear(emit_hex)
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = emit_rgba
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = emit_strength
        if alpha < 1.0:
            if hasattr(mat, "surface_render_method"):
                mat.surface_render_method = "BLENDED"
            elif hasattr(mat, "blend_method"):
                mat.blend_method = "BLEND"
        mats[name] = mat
    return mats


# ---------------------------------------------------------------------------
# 4. Mesh / BMesh Hard-Surface Primitives Builder
# ---------------------------------------------------------------------------

class PartBuilder:
    """Accumulates clean hard-surface sub-meshes with per-face material tags."""

    def __init__(self, name, materials):
        self.name = name
        self.materials = materials
        self.mat_order = []
        self.mat_to_idx = {}
        self.bm = bmesh.new()
        self.oriented_faces = set()

    def _mat_idx(self, mat_name):
        if mat_name not in self.mat_to_idx:
            self.mat_to_idx[mat_name] = len(self.mat_order)
            self.mat_order.append(mat_name)
        return self.mat_to_idx[mat_name]

    def add_grid(
        self,
        rows,
        mat_fn,
        close_u=False,
        close_v=False,
        reverse=False,
        cap_start=False,
        cap_end=False,
        outward_hint=None,
    ):
        """Add a structured quad grid. rows[v][u] = (x, y, z).

        If outward_hint is a Vector or callable(center_vec) -> Vector, each face
        normal is verified to have positive dot product with the hint.
        """
        nv = len(rows)
        nu = len(rows[0])
        vgrid = []
        for row in rows:
            vgrid.append([self.bm.verts.new(Vector(p)) for p in row])

        def resolve_mat(iv, iu, verts):
            if callable(mat_fn):
                c = sum((v.co for v in verts), Vector((0.0, 0.0, 0.0))) / len(verts)
                return self._mat_idx(mat_fn(iv, iu, c))
            return self._mat_idx(mat_fn)

        v_limit = nv if close_v else nv - 1
        u_limit = nu if close_u else nu - 1
        for iv in range(v_limit):
            iv2 = (iv + 1) % nv
            for iu in range(u_limit):
                iu2 = (iu + 1) % nu
                quad = (
                    vgrid[iv][iu],
                    vgrid[iv][iu2],
                    vgrid[iv2][iu2],
                    vgrid[iv2][iu],
                )
                if reverse:
                    quad = quad[::-1]
                if len({v for v in quad}) < 3:
                    continue
                try:
                    f = self.bm.faces.new(quad)
                    f.material_index = resolve_mat(iv, iu, quad)
                    f.smooth = True
                    if outward_hint is not None:
                        f.normal_update()
                        ctr = f.calc_center_median()
                        hint = outward_hint(ctr) if callable(outward_hint) else Vector(outward_hint)
                        if f.normal.dot(hint) < 0.0:
                            f.normal_flip()
                        self.oriented_faces.add(f)
                except ValueError:
                    pass

        if cap_start and close_u and nu >= 3:
            ring = vgrid[0][::-1] if not reverse else vgrid[0]
            try:
                f = self.bm.faces.new(ring)
                f.material_index = resolve_mat(0, 0, ring)
                f.smooth = False
            except ValueError:
                pass

        if cap_end and close_u and nu >= 3:
            ring = vgrid[-1] if not reverse else vgrid[-1][::-1]
            try:
                f = self.bm.faces.new(ring)
                f.material_index = resolve_mat(nv - 1, 0, ring)
                f.smooth = False
            except ValueError:
                pass

    def add_box(self, center, size, mat_name, rot=(0.0, 0.0, 0.0), bevel_amt=0.0):
        """Add an oriented rectangular prism, optionally beveled."""
        sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        rot_m = Euler(rot, "XYZ").to_matrix()
        ctr = Vector(center)
        corners = [
            rot_m @ Vector((ix * sx, iy * sy, iz * sz)) + ctr
            for iz in (-1, 1)
            for iy in (-1, 1)
            for ix in (-1, 1)
        ]
        vs = [self.bm.verts.new(p) for p in corners]
        face_defs = [
            (0, 2, 3, 1),  # -Z bottom
            (4, 5, 7, 6),  # +Z top
            (0, 1, 5, 4),  # -Y rear
            (1, 3, 7, 5),  # +X right
            (3, 2, 6, 7),  # +Y front
            (2, 0, 4, 6),  # -X left
        ]
        midx = self._mat_idx(mat_name)
        created_edges = set()
        for fdef in face_defs:
            f = self.bm.faces.new([vs[i] for i in fdef])
            f.material_index = midx
            f.smooth = False
            for e in f.edges:
                created_edges.add(e)

        if bevel_amt > 1e-5:
            bmesh.ops.bevel(
                self.bm,
                geom=list(created_edges),
                offset=bevel_amt,
                segments=2,
                affect="EDGES",
                clamp_overlap=True,
            )

    def add_cylinder(
        self,
        p0,
        p1,
        r0,
        r1,
        mat_name,
        segments=16,
        cap_start=True,
        cap_end=True,
    ):
        """Add a frustum/cylinder from p0 (radius r0) to p1 (radius r1)."""
        v0 = Vector(p0)
        v1 = Vector(p1)
        axis = v1 - v0
        length = axis.length
        if length < 1e-6:
            return
        z_dir = axis / length
        ref = Vector((0.0, 0.0, 1.0)) if abs(z_dir.z) < 0.9 else Vector((1.0, 0.0, 0.0))
        x_dir = z_dir.cross(ref).normalized()
        y_dir = z_dir.cross(x_dir).normalized()

        ring0 = []
        ring1 = []
        for i in range(segments):
            ang = 2.0 * math.pi * i / segments
            ca, sa = math.cos(ang), math.sin(ang)
            radial = x_dir * ca + y_dir * sa
            ring0.append(v0 + radial * r0)
            ring1.append(v1 + radial * r1)

        self.add_grid(
            [ring0, ring1],
            mat_name,
            close_u=True,
            close_v=False,
            reverse=False,
            cap_start=cap_start,
            cap_end=cap_end,
        )

    def add_tube(self, points, radius, mat_name, sides=8, closed=False):
        """Sweep a circular cross-section along a polyline."""
        pts = [Vector(p) for p in points]
        n = len(pts)
        if n < 2:
            return
        rows = []
        prev_up = None
        for i, p in enumerate(pts):
            if closed:
                tang = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
            elif i == 0:
                tang = (pts[1] - pts[0]).normalized()
            elif i == n - 1:
                tang = (pts[-1] - pts[-2]).normalized()
            else:
                tang = (pts[i + 1] - pts[i - 1]).normalized()
            if prev_up is None:
                ref = Vector((0.0, 0.0, 1.0)) if abs(tang.z) < 0.9 else Vector((1.0, 0.0, 0.0))
                u = tang.cross(ref).normalized()
            else:
                u = prev_up.cross(tang).normalized()
                if u.length < 1e-5:
                    u = tang.orthogonal().normalized()
            v = tang.cross(u).normalized()
            prev_up = v
            r = radius[i] if isinstance(radius, (list, tuple)) else radius
            ring = []
            for k in range(sides):
                ang = 2.0 * math.pi * k / sides
                ring.append(p + (u * math.cos(ang) + v * math.sin(ang)) * r)
            rows.append(ring)

        self.add_grid(
            rows,
            mat_name,
            close_u=True,
            close_v=closed,
            reverse=False,
            cap_start=not closed,
            cap_end=not closed,
        )

    def add_lathe_x(self, origin, profile, mat_name, segments=32, reverse=False):
        """Lathe a list of (x_local, radius) pairs around the X axis."""
        ox, oy, oz = origin
        rows = []
        for x_off, rad in profile:
            ring = []
            for i in range(segments):
                ang = 2.0 * math.pi * i / segments
                ring.append((ox + x_off, oy + rad * math.cos(ang), oz + rad * math.sin(ang)))
            rows.append(ring)
        self.add_grid(
            rows,
            mat_name,
            close_u=True,
            close_v=False,
            reverse=reverse,
            cap_start=False,
            cap_end=False,
        )

    def finalize(self, parent=None, location=(0.0, 0.0, 0.0), sharp_angle_deg=36.0, recalc_normals=True):
        """Weld seams, orient normals outward, split sharp edges, return Object."""
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-4)
        deg = [f for f in self.bm.faces if f.calc_area() < 1e-9]
        if deg:
            bmesh.ops.delete(self.bm, geom=deg, context="FACES")

        if recalc_normals:
            free_faces = [f for f in self.bm.faces if f.is_valid and f not in self.oriented_faces]
            if free_faces:
                bmesh.ops.recalc_face_normals(self.bm, faces=free_faces)

        # Split hard-surface crease edges (> sharp_angle_deg) for crisp WebGL normals
        rad_thresh = math.radians(sharp_angle_deg)
        sharp_edges = []
        for e in self.bm.edges:
            if len(e.link_faces) == 2:
                ang = e.calc_face_angle(0.0)
                if ang > rad_thresh or e.link_faces[0].material_index != e.link_faces[1].material_index:
                    e.smooth = False
                    sharp_edges.append(e)
            else:
                e.smooth = False
        if sharp_edges:
            bmesh.ops.split_edges(self.bm, edges=sharp_edges)

        mesh_data = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh_data)
        self.bm.free()

        for mname in self.mat_order:
            mesh_data.materials.append(self.materials[mname])

        mesh_data.update()
        mesh_data.validate(verbose=False)

        obj = bpy.data.objects.new(self.name, mesh_data)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = Vector(location)
        if parent is not None:
            obj.parent = parent
        return obj


# ---------------------------------------------------------------------------
# 5. Analytic Hot Hatch Hull Surface Functions
# ---------------------------------------------------------------------------

def underbody_z(y):
    """Smooth ground clearance curve (0.140 m mid, 0.165 m rear exit)."""
    return CLEARANCE + 0.025 * smoothstep(-1.45, Y_TAIL, y) + 0.010 * smoothstep(1.55, Y_NOSE, y)


def arch_clearance_z(y):
    """Return lower body Z at longitudinal coordinate y, cutting circular wheel arches."""
    z_floor = underbody_z(y)
    for axle_y in (Y_REAR_AXLE, Y_FRONT_AXLE):
        dy = abs(y - axle_y)
        if dy < ARCH_R:
            z_arch = WHEEL_R + math.sqrt(max(0.0, ARCH_R * ARCH_R - dy * dy))
            if z_arch > z_floor:
                z_floor = z_arch
    return z_floor


def side_x(y, z):
    """Compute crisp Group B/A side half-width X(y, z) with box flares peaking at 0.9375 m."""
    w_base = curve_eval(y, WIDTH_KEYS)
    z_sh = curve_eval(y, SHOULDER_KEYS)
    z_wa = curve_eval(y, WAIST_KEYS)

    # Distance to nearest wheel arch perimeter in YZ
    d_rear = math.hypot(y - Y_REAR_AXLE, max(0.0, z - WHEEL_R)) - ARCH_R
    d_front = math.hypot(y - Y_FRONT_AXLE, max(0.0, z - WHEEL_R)) - ARCH_R
    d_arch = min(d_rear, d_front)

    # Door region between front and rear box flares
    door_band = smoothstep(Y_REAR_AXLE + 0.42, Y_REAR_AXLE + 0.65, y) * smoothstep(
        Y_FRONT_AXLE - 0.42, Y_FRONT_AXLE - 0.65, y
    )

    if z >= z_sh:
        span = max(0.015, z_wa - z_sh)
        t = clamp((z - z_sh) / span, 0.0, 1.0)
        inward = (0.045 + 0.025 * (1.0 - door_band)) * (t ** 1.55)
        return w_base - inward

    drop = z_sh - z
    tuck = 0.042 * smoothstep(0.30, 0.04, z - CLEARANCE)
    # Crisp flat-sided Group B box flare lip (+12.5 mm over 0.925 base -> 0.9375 m exact!)
    flare_shelf = 0.0125 * smoothstep(0.16, 0.03, d_arch) * smoothstep(0.0, 0.035, drop)
    door_undercut = (0.020 * smoothstep(0.06, 0.28, drop) + 0.010 * smoothstep(0.36, 0.60, drop)) * door_band
    return min(SPEC["width_body"] * 0.5, max(0.38, w_base + flare_shelf - tuck - door_undercut))


def top_deck_z(y, u_norm):
    """Upper surface Z across normalized width u_norm in [-1, 1]."""
    z_wa = curve_eval(y, WAIST_KEYS)
    z_dk = curve_eval(y, DECK_KEYS)
    a = abs(u_norm)
    hood_zone = smoothstep(Y_NOSE, Y_NOSE - 0.18, y) * smoothstep(y_st(1180.0), y_st(960.0), y)
    bulge = 0.014 * hood_zone * (1.0 - smoothstep(0.30, 0.65, a))
    return mix(z_dk, z_wa, a ** 1.75) + bulge


def plan_wrap_y(y, u_norm):
    """Plan-view taper at nose (+Y) and tail (-Y), clamped strictly inside [Y_TAIL, Y_NOSE]."""
    a = abs(u_norm)
    front_t = smoothstep(Y_FRONT_AXLE + 0.18, Y_NOSE, y)
    rear_t = smoothstep(Y_REAR_AXLE - 0.18, Y_TAIL, y)
    dy_front = -0.105 * (a ** 2.4) * front_t
    dy_rear = +0.075 * (a ** 2.4) * rear_t
    return clamp(y + dy_front + dy_rear, Y_TAIL, Y_NOSE)


def end_face_pt(is_front, u_norm, v_frac):
    """Structured quad point on front (+Y) or rear (-Y) bumper face.

    u_norm in [-1, 1] left-to-right, v_frac in [0, 1] bottom-to-top.
    """
    y0 = Y_NOSE if is_front else Y_TAIL
    z_bot = underbody_z(y0)
    z_top = top_deck_z(y0, u_norm)
    z = mix(z_bot, z_top, v_frac)
    x_max = side_x(y0, z)
    x = u_norm * x_max
    # Slight vertical bumper lip bulge mid-height while staying within [Y_TAIL, Y_NOSE]
    yw = plan_wrap_y(y0, u_norm)
    if is_front:
        recess = 0.045 * (1.0 - math.sin(math.pi * clamp(v_frac, 0.0, 1.0)))
        y = min(Y_NOSE - 0.012, yw - recess - 0.012)
    else:
        # Step lower rear diffuser bay slightly forward so diffuser & exhausts sit flush
        rake = 0.070 * smoothstep(0.55, 1.0, v_frac) + 0.075 * smoothstep(0.32, 0.0, v_frac)
        y = max(Y_TAIL + 0.025, yw + rake + 0.025)
    return (x, y, z)


def build_y_stations():
    """Generate longitudinal Y stations dense around wheel arches and nose/tail."""
    pts = [Y_TAIL, Y_TAIL + 0.06, Y_TAIL + 0.14, Y_TAIL + 0.24]
    for deg in range(-90, 91, 15):
        rad = math.radians(deg)
        pts.append(Y_REAR_AXLE + (ARCH_R + 0.012) * math.sin(rad))
    pts.extend([Y_REAR_AXLE - ARCH_R - 0.035, Y_REAR_AXLE + ARCH_R + 0.035])
    for y in seq(Y_REAR_AXLE + ARCH_R + 0.12, Y_FRONT_AXLE - ARCH_R - 0.12, 12):
        pts.append(y)
    pts.extend([Y_FRONT_AXLE - ARCH_R - 0.035, Y_FRONT_AXLE + ARCH_R + 0.035])
    for deg in range(-90, 91, 15):
        rad = math.radians(deg)
        pts.append(Y_FRONT_AXLE + (ARCH_R + 0.012) * math.sin(rad))
    pts.extend([Y_NOSE - 0.24, Y_NOSE - 0.14, Y_NOSE - 0.06, Y_NOSE])

    pts = sorted(clamp(p, Y_TAIL, Y_NOSE) for p in pts)
    cleaned = [pts[0]]
    for p in pts[1:]:
        if p - cleaned[-1] > 0.014:
            cleaned.append(p)
    if abs(cleaned[-1] - Y_NOSE) > 1e-4:
        cleaned.append(Y_NOSE)
    return cleaned


def hull_base_material(iv, iu, c):
    """Clean zone material assignment (no jagged diagonal steps on orthogonal grid)."""
    if c.z < CLEARANCE + 0.022:
        return "mat_trim_black"
    # Horizontal lower rocker band along flanks (aligned cleanly with horizontal rows)
    if abs(c.x) > 0.65 and c.z < 0.255 and Y_REAR_AXLE - 0.42 <= c.y <= Y_FRONT_AXLE + 0.42:
        return "mat_body_secondary"
    return "mat_body_primary"


# ---------------------------------------------------------------------------
# 6. Build Major Vehicle Components
# ---------------------------------------------------------------------------

def build_chassis_hull(pb):
    """Build main widebody hull with structured quad end caps, box flares, and liners."""
    ys = build_y_stations()
    side_levels = 7
    top_u = seq(-1.0, 1.0, 12)

    rows = []
    for y in ys:
        z_bot = arch_clearance_z(y)
        z_sh = curve_eval(y, SHOULDER_KEYS)
        z_wa = curve_eval(y, WAIST_KEYS)

        # Left side bottom -> waist
        left_pts = []
        for k in range(side_levels):
            t = k / side_levels
            if t < 0.72:
                z = mix(z_bot, z_sh, t / 0.72)
            else:
                z = mix(z_sh, z_wa, (t - 0.72) / 0.28)
            x = side_x(y, z)
            yw = plan_wrap_y(y, -1.0)
            left_pts.append((-x, yw, z))

        # Top deck across left (-1) -> right (+1)
        w_belt = side_x(y, z_wa)
        top_pts = []
        for u in top_u:
            x = u * w_belt
            yw = plan_wrap_y(y, u)
            z = top_deck_z(y, u)
            top_pts.append((x, yw, z))

        # Right side waist -> bottom
        right_pts = [(-p[0], p[1], p[2]) for p in reversed(left_pts)]

        # Match front and rear end rings seamlessly with structured end caps
        if abs(y - Y_TAIL) < 1e-5 or abs(y - Y_NOSE) < 1e-5:
            is_front = y > 0.0
            left_pts = [end_face_pt(is_front, -1.0, k / side_levels) for k in range(side_levels)]
            top_pts = [end_face_pt(is_front, u, 1.0) for u in top_u]
            right_pts = [(-p[0], p[1], p[2]) for p in reversed(left_pts)]

        # Underbody floor strip
        y_bot_w = plan_wrap_y(y, 0.0)
        z_u = underbody_z(y)
        fx = min(0.54, right_pts[-1][0] - 0.04)
        ring = left_pts + top_pts + right_pts + [(fx, y_bot_w, z_u), (-fx, y_bot_w, z_u)]
        rows.append(ring)

    # Main continuous longitudinal loft (no n-gon end caps!)
    pb.add_grid(rows, hull_base_material, close_u=True, close_v=False, reverse=False)

    # Structured quad end-caps for front nose and rear hatch/bumper (zero diagonal folds!)
    v_levels = [k / side_levels for k in range(side_levels + 1)]
    for is_front in (False, True):
        cap_rows = []
        for vf in v_levels:
            cap_rows.append([end_face_pt(is_front, u, vf) for u in top_u])
        pb.add_grid(
            cap_rows,
            "mat_body_primary",
            close_u=False,
            close_v=False,
            reverse=is_front,
        )

    # Clean conformal livery panels (zero stair-stepping!)
    # 1. Hood matte black center trapezoid + twin olive green accent stripes
    y_hf, y_hr = y_st(185.0), y_st(1100.0)
    hood_ys = seq(y_hr, y_hf, 8)
    hood_us = seq(-1.0, 1.0, 8)
    black_hood_rows = []
    for y in hood_ys:
        t = (y - y_hr) / (y_hf - y_hr)
        hw = mix(0.455, 0.335, t)
        w_belt = side_x(y, curve_eval(y, WAIST_KEYS))
        row = []
        for u in hood_us:
            x = u * hw
            un = clamp(x / max(0.1, w_belt), -1.0, 1.0)
            row.append((x, plan_wrap_y(y, un), top_deck_z(y, un) + 0.0035))
        black_hood_rows.append(row)
    pb.add_grid(black_hood_rows, "mat_trim_black", outward_hint=(0.0, 0.0, 1.0))

    for side in (-1.0, 1.0):
        stripe_rows = []
        for y in hood_ys:
            t = (y - y_hr) / (y_hf - y_hr)
            hw_in = mix(0.460, 0.340, t)
            hw_out = hw_in + 0.072
            w_belt = side_x(y, curve_eval(y, WAIST_KEYS))
            row = []
            for x_val in (side * hw_in, side * hw_out):
                un = clamp(x_val / max(0.1, w_belt), -1.0, 1.0)
                row.append((x_val, plan_wrap_y(y, un), top_deck_z(y, un) + 0.005))
            stripe_rows.append(row)
        pb.add_grid(stripe_rows, "mat_body_secondary", outward_hint=(0.0, 0.0, 1.0))

    # 2. Razor-sharp conformal diagonal olive rally stripe along both flanks
    for side in (-1.0, 1.0):
        stripe_ts = seq(0.0, 1.0, 24)
        ribbon_rows = []
        for st in stripe_ts:
            y_c = mix(0.76, -1.25, st)
            z_lo = mix(0.19, 0.66, st)
            z_hi = mix(0.36, 0.83, st)
            z_arch = arch_clearance_z(y_c) + 0.018
            z_lo = max(z_lo, z_arch)
            z_hi = max(z_hi, z_lo + 0.04)
            col_pts = []
            for z_val in seq(z_lo, z_hi, 4):
                x_surf = side_x(y_c, z_val) + 0.009
                col_pts.append((side * x_surf, y_c, z_val))
            ribbon_rows.append(col_pts)
        pb.add_grid(ribbon_rows, "mat_body_secondary", outward_hint=(side, 0.0, 0.0))

    # 3. Sculpted Group B/A Box-Flare Lips & Inner Wheel-Well Liners
    for side in (-1.0, 1.0):
        for axle_y in (Y_REAR_AXLE, Y_FRONT_AXLE):
            ang_list = seq(-0.48 * math.pi, 0.48 * math.pi, 18)
            flare_top = []
            flare_edge = []
            lip_inner = []
            liner_deep = []
            for a in ang_list:
                y_p = axle_y + (ARCH_R + 0.008) * math.sin(a)
                z_p = max(CLEARANCE + 0.01, WHEEL_R + (ARCH_R + 0.008) * math.cos(a))
                x_base = side_x(y_p, z_p)
                # Crisp Group B outer box-flare ridge capped strictly at 0.9375 m
                x_peak = min(SPEC["width_body"] * 0.5, x_base + 0.018)
                flare_top.append((side * (x_base - 0.005), y_p, min(curve_eval(y_p, SHOULDER_KEYS), z_p + 0.055)))
                flare_edge.append((side * x_peak, y_p, z_p))
                lip_inner.append((side * (x_base - 0.035), y_p, z_p - 0.004))
                liner_deep.append((side * 0.50, y_p, max(CLEARANCE + 0.02, z_p - 0.01)))

            pb.add_grid([flare_top, flare_edge], "mat_body_primary", reverse=(side < 0.0))
            pb.add_grid([flare_edge, lip_inner], "mat_body_primary", reverse=(side > 0.0))
            pb.add_grid([lip_inner, liner_deep], "mat_trim_black", reverse=(side > 0.0))
            bulk_bot = [(side * 0.50, p[1], CLEARANCE + 0.01) for p in liner_deep]
            pb.add_grid([liner_deep, bulk_bot], "mat_trim_black", reverse=(side < 0.0))

        # Front box-flare trailing extraction louver (flush with flare trailing edge)
        pb.add_box(
            center=(side * 0.875, Y_FRONT_AXLE - 0.425, 0.425),
            size=(0.032, 0.048, 0.240),
            mat_name="mat_trim_black",
            rot=(0.0, 0.0, side * 0.12),
            bevel_amt=0.003,
        )


def build_greenhouse_and_glass(pb_body, pb_glass):
    """Build crisp hatchback greenhouse roof, A/B/C pillars, and dark glazing."""
    def cabin_pt(y, u_norm):
        z_roof = curve_eval(y, CABIN_Z_KEYS)
        rw = curve_eval(y, CABIN_RW_KEYS)
        bw = curve_eval(y, CABIN_BW_KEYS)
        z_belt = curve_eval(y, WAIST_KEYS) - 0.020
        a = abs(u_norm)
        s = -1.0 if u_norm < 0.0 else 1.0
        if a <= 1.0:
            crown = 0.016 * (1.0 - a * a)
            return (s * rw * a, y, z_roof + crown)
        t = a - 1.0
        bow = 0.016 * math.sin(math.pi * t)
        return (s * (mix(rw, bw, t) + bow), y, mix(z_roof, z_belt, t))

    # 1. Roof skin (matte black center + primary color outer rails)
    roof_u = seq(-1.0, 1.0, 10)
    roof_ys = seq(y_st(3320.0), y_st(1720.0), 10)
    roof_rows = [[cabin_pt(y, u) for u in roof_u] for y in roof_ys]
    roof_under = [[(p[0] * 0.96, p[1], p[2] - 0.028) for p in row] for row in roof_rows]

    def roof_mat(iv, iu, c):
        rw = curve_eval(c.y, CABIN_RW_KEYS)
        return "mat_trim_black" if abs(c.x) < rw * 0.84 else "mat_body_primary"

    pb_body.add_grid(roof_rows, roof_mat, reverse=False)
    pb_body.add_grid(roof_under, "mat_trim_black", reverse=True)
    pb_body.add_grid([roof_rows[0], roof_under[0]], "mat_trim_black", reverse=True)
    pb_body.add_grid([roof_rows[-1], roof_under[-1]], "mat_trim_black", reverse=False)

    # 2. Structural A, B, and C pillars
    for side in (-1.0, 1.0):
        # Straight-raked A-pillar (no mid-height kink)
        p_a0 = Vector(cabin_pt(y_st(1120.0), side * 1.92))
        p_a1 = Vector(cabin_pt(y_st(1720.0), side * 1.02))
        a_pts = [mix(p_a0, p_a1, t) for t in seq(0.0, 1.0, 4)]
        pb_body.add_tube(a_pts, [0.036, 0.034, 0.032, 0.030, 0.028], "mat_body_primary", sides=8)

        # Roof side rail
        rail_pts = [cabin_pt(y, side * 1.02) for y in seq(y_st(1720.0), y_st(3320.0), 6)]
        pb_body.add_tube(rail_pts, 0.028, "mat_body_primary", sides=8)

        # Blackout B-pillar
        b_pts = [
            cabin_pt(y_st(2300.0), side * 1.98),
            cabin_pt(y_st(2300.0), side * 1.50),
            cabin_pt(y_st(2300.0), side * 1.02),
        ]
        pb_body.add_tube(b_pts, 0.028, "mat_trim_black", sides=6)

        # Solid closed sculpted C-pillar wedge joining roof cleanly into rear haunch
        c_front_out = [
            cabin_pt(y_st(3100.0), side * 1.02),
            cabin_pt(y_st(3040.0), side * 1.48),
            cabin_pt(y_st(2980.0), side * 1.98),
        ]
        c_rear_out = [
            cabin_pt(y_st(3320.0), side * 1.02),
            cabin_pt(y_st(3550.0), side * 1.48),
            cabin_pt(y_st(3760.0), side * 1.98),
        ]
        c_mid_out = [tuple(mix(Vector(a), Vector(b), 0.5)) for a, b in zip(c_front_out, c_rear_out)]
        c_outer = [c_front_out, c_mid_out, c_rear_out]
        c_inner = [[(p[0] - side * 0.055, p[1] + 0.012, p[2] - 0.012) for p in row] for row in c_outer]
        pb_body.add_grid(c_outer, "mat_body_primary", reverse=(side < 0.0))
        pb_body.add_grid(c_inner, "mat_trim_black", reverse=(side > 0.0))
        pb_body.add_grid([c_outer[0], c_inner[0]], "mat_trim_black", reverse=(side > 0.0))
        pb_body.add_grid([c_outer[-1], c_inner[-1]], "mat_body_primary", reverse=(side < 0.0))

        # Side window lower sill seal
        sill_pts = [cabin_pt(y, side * 1.98) for y in seq(y_st(1140.0), y_st(3020.0), 8)]
        pb_body.add_tube(sill_pts, 0.014, "mat_trim_black", sides=6)

    # 3. Dark Glass Panes (dedicated chassis_glass mesh, outward normals verified!)
    # 3a. Windshield (straight rake matching A-pillars)
    ws_ys = seq(y_st(1720.0), y_st(1120.0), 8)
    ws_us = seq(-0.96, 0.96, 10)
    ws_rows = []
    for y in ws_ys:
        t = (y - y_st(1720.0)) / (y_st(1120.0) - y_st(1720.0))
        half_w = mix(curve_eval(y_st(1720.0), CABIN_RW_KEYS) * 0.98,
                     curve_eval(y_st(1120.0), CABIN_BW_KEYS) * 0.92, t)
        z_c = mix(1.430, 0.932, t)
        row = []
        for u in ws_us:
            a = abs(u)
            y_bow = y + 0.038 * (1.0 - a * a) * (0.45 + 0.55 * t)
            z_bow = z_c + 0.014 * (1.0 - a * a)
            row.append((u * half_w, y_bow, z_bow))
        ws_rows.append(row)
    pb_glass.add_grid(ws_rows, "mat_glass_dark", outward_hint=(0.0, 0.7, 0.7))

    # 3b. Rear Hatch Glass (flush between C-pillars, outward facing -Y/+Z)
    rg_ys = seq(y_st(3760.0), y_st(3320.0), 6)
    rg_us = seq(-0.95, 0.95, 10)
    rg_rows = []
    for y in rg_ys:
        t = (y - y_st(3760.0)) / (y_st(3320.0) - y_st(3760.0))
        half_w = mix(0.720, 0.575, t)
        z_c = mix(0.970, 1.402, t)
        row = []
        for u in rg_us:
            a = abs(u)
            y_bow = y - 0.025 * (1.0 - a * a)
            z_bow = z_c + 0.012 * (1.0 - a * a)
            row.append((u * half_w, y_bow, z_bow))
        rg_rows.append(row)
    pb_glass.add_grid(rg_rows, "mat_glass_dark", outward_hint=(0.0, -0.7, 0.7))

    # 3c. Side Windows (inset cleanly inside A/B/C pillars, outward facing +-X)
    for side in (-1.0, 1.0):
        sw_ys = seq(y_st(3040.0), y_st(1200.0), 10)
        sw_ts = seq(0.03, 0.96, 5)
        sw_rows = []
        for y in sw_ys:
            z_top_lim = curve_eval(y, CABIN_Z_KEYS) - 0.020
            z_bot = curve_eval(y, WAIST_KEYS) - 0.015
            z_top_lim = max(z_top_lim, z_bot + 0.02)
            row = []
            for t in sw_ts:
                p = cabin_pt(y, side * (1.0 + t))
                row.append((p[0] - side * 0.010, p[1], mix(z_top_lim, z_bot, t)))
            sw_rows.append(row)
        pb_glass.add_grid(sw_rows, "mat_glass_dark", outward_hint=(side, 0.0, 0.15))


def build_interior_silhouette(pb):
    """Build basic interior silhouette (dark tub, 2 bucket seats, red rally rollcage)."""
    pb.add_box(center=(0.0, -0.15, 0.42), size=(1.32, 1.90, 0.06), mat_name="mat_trim_black")
    pb.add_box(center=(0.0, 0.65, 0.78), size=(1.38, 0.42, 0.24), mat_name="mat_trim_black", bevel_amt=0.02)
    pb.add_box(center=(0.0, -1.20, 0.80), size=(1.28, 0.65, 0.10), mat_name="mat_trim_black")

    for side in (-1.0, 1.0):
        sx = side * 0.345
        pb.add_box(center=(sx, -0.05, 0.56), size=(0.44, 0.48, 0.12), mat_name="mat_trim_black", bevel_amt=0.02)
        pb.add_box(
            center=(sx, -0.30, 0.88),
            size=(0.44, 0.11, 0.58),
            mat_name="mat_trim_black",
            rot=(-0.22, 0.0, 0.0),
            bevel_amt=0.02,
        )
        pb.add_box(
            center=(sx, -0.37, 1.17),
            size=(0.28, 0.11, 0.20),
            mat_name="mat_trim_black",
            rot=(-0.15, 0.0, 0.0),
            bevel_amt=0.02,
        )

    # Red tubular 6-point rally rollcage (clean X-brace visible through rear glass)
    cage_r = 0.020
    hoop = [
        (-0.56, -0.35, 0.45),
        (-0.56, -0.35, 1.05),
        (-0.48, -0.35, 1.36),
        ( 0.48, -0.35, 1.36),
        ( 0.56, -0.35, 1.05),
        ( 0.56, -0.35, 0.45),
    ]
    pb.add_tube(hoop, cage_r, "mat_body_accent", sides=8)

    for side in (-1.0, 1.0):
        pb.add_cylinder(
            (side * 0.48, -0.35, 1.34),
            (side * 0.50, -1.32, 0.84),
            cage_r, cage_r, "mat_body_accent", segments=8,
        )
        pb.add_tube(
            [
                (side * 0.48, -0.35, 1.35),
                (side * 0.50,  0.22, 1.34),
                (side * 0.62,  0.72, 0.88),
                (side * 0.62,  0.72, 0.46),
            ],
            cage_r, "mat_body_accent", sides=8,
        )
    pb.add_cylinder((-0.50, -1.32, 0.86), (0.50, -1.32, 0.86), cage_r, cage_r, "mat_body_accent", segments=8)
    pb.add_cylinder((-0.47, -0.38, 1.32), (0.49, -1.30, 0.86), cage_r * 0.85, cage_r * 0.85, "mat_body_accent", segments=8)
    pb.add_cylinder(( 0.47, -0.38, 1.32), (-0.49, -1.30, 0.86), cage_r * 0.85, cage_r * 0.85, "mat_body_accent", segments=8)


def build_front_and_rear_aero_details(pb_body, pb_lamp_front, pb_lamp_rear):
    """Build flush front/rear aero, intakes, lamps, diffuser, exhausts, mudflaps, mirrors."""
    # 1. Front Splitter (width 1.820 m, 25 mm thick, bottom at Z = 0.140 m, front edge <= Y_NOSE)
    # Tapered front splitter planform following nose curve
    sp_us = seq(-1.0, 1.0, 12)
    sp_top_f = [(u * 0.910, min(Y_NOSE - 0.008, plan_wrap_y(Y_NOSE, u) + 0.015), CLEARANCE + 0.025) for u in sp_us]
    sp_top_r = [(u * 0.910, Y_NOSE - 0.240, CLEARANCE + 0.025) for u in sp_us]
    sp_bot_f = [(p[0], p[1], CLEARANCE) for p in sp_top_f]
    sp_bot_r = [(p[0], p[1], CLEARANCE) for p in sp_top_r]
    pb_body.add_grid([sp_top_r, sp_top_f], "mat_trim_black", reverse=False)
    pb_body.add_grid([sp_bot_r, sp_bot_f], "mat_trim_black", reverse=True)
    pb_body.add_grid([sp_bot_f, sp_top_f], "mat_body_accent", reverse=False)  # Red 25 mm front lip accent!
    pb_body.add_grid([sp_bot_r, sp_top_r], "mat_trim_black", reverse=True)
    # Close splitter side ends
    pb_body.add_grid([[sp_bot_r[0], sp_bot_f[0]], [sp_top_r[0], sp_top_f[0]]], "mat_trim_black", reverse=True)
    pb_body.add_grid([[sp_bot_r[-1], sp_bot_f[-1]], [sp_top_r[-1], sp_top_f[-1]]], "mat_trim_black", reverse=False)

    # Twin splitter struts, front canards, symmetric red tow eyes
    for side in (-1.0, 1.0):
        pb_body.add_cylinder(
            (side * 0.40, Y_NOSE - 0.035, CLEARANCE + 0.025),
            (side * 0.39, Y_NOSE - 0.075, CLEARANCE + 0.140),
            0.0055, 0.0055, "mat_rim", segments=8,
        )
        pb_body.add_box(
            center=(side * 0.805, Y_NOSE - 0.225, 0.310),
            size=(0.075, 0.200, 0.014),
            mat_name="mat_trim_black",
            rot=(0.14, side * -0.18, side * 0.26),
        )
        pb_body.add_box(
            center=(side * 0.44, Y_NOSE - 0.035, 0.285),
            size=(0.058, 0.035, 0.014),
            mat_name="mat_body_accent",
            bevel_amt=0.002,
        )

    # 2. Flush Curved Front Central Grille + Intercooler + Brake Ducts
    gr_us = seq(-1.0, 1.0, 10)
    gr_zs = [0.185, 0.465]
    gr_outer = []
    for z in gr_zs:
        row = []
        for u in gr_us:
            x = u * 0.490
            un = clamp(x / max(0.1, side_x(Y_NOSE, z)), -1.0, 1.0)
            y_surf = end_face_pt(True, un, (z - underbody_z(Y_NOSE)) / (top_deck_z(Y_NOSE, un) - underbody_z(Y_NOSE)))[1]
            row.append((x, y_surf + 0.010, z))
        gr_outer.append(row)
    pb_body.add_grid(gr_outer, "mat_trim_black", outward_hint=(0.0, 1.0, 0.0))
    # Recessed intercooler face slightly proud of grille lower center
    ic_rows = []
    for z in (0.205, 0.345):
        row = []
        for u in seq(-1.0, 1.0, 6):
            x = u * 0.340
            un = clamp(x / max(0.1, side_x(Y_NOSE, z)), -1.0, 1.0)
            y_surf = end_face_pt(True, un, (z - underbody_z(Y_NOSE)) / (top_deck_z(Y_NOSE, un) - underbody_z(Y_NOSE)))[1]
            row.append((x, y_surf + 0.014, z))
        ic_rows.append(row)
    pb_body.add_grid(ic_rows, "mat_rim", outward_hint=(0.0, 1.0, 0.0))
    # Horizontal black grille slats over intercooler
    for z_slat in (0.235, 0.285, 0.335, 0.385, 0.430):
        slat_pts = []
        for u in seq(-1.0, 1.0, 8):
            x = u * 0.480
            un = clamp(x / max(0.1, side_x(Y_NOSE, z_slat)), -1.0, 1.0)
            y_surf = end_face_pt(True, un, (z_slat - underbody_z(Y_NOSE)) / (top_deck_z(Y_NOSE, un) - underbody_z(Y_NOSE)))[1]
            slat_pts.append((x, y_surf + 0.018, z_slat))
        pb_body.add_tube(slat_pts, 0.007, "mat_trim_black", sides=6)

    # Side brake ducts flush on bumper corners
    for side in (-1.0, 1.0):
        bd_rows = []
        for z in (0.215, 0.425):
            row = []
            for x_val in (side * 0.535, side * 0.675):
                un = clamp(x_val / max(0.1, side_x(Y_NOSE, z)), -1.0, 1.0)
                y_surf = end_face_pt(True, un, (z - underbody_z(Y_NOSE)) / (top_deck_z(Y_NOSE, un) - underbody_z(Y_NOSE)))[1]
                row.append((x_val, y_surf + 0.012, z))
            bd_rows.append(row)
        pb_body.add_grid(bd_rows, "mat_trim_black", outward_hint=(side * 0.35, 1.0, 0.0))

    # 3. Recessed AeroCatch Hood Pins (z_st = 240 mm, X = +-0.420 m)
    for side in (-1.0, 1.0):
        yp = y_st(240.0)
        un = clamp(side * 0.420 / side_x(yp, curve_eval(yp, WAIST_KEYS)), -1.0, 1.0)
        zp = top_deck_z(yp, un) + 0.005
        pb_body.add_box(
            center=(side * 0.420, yp, zp),
            size=(0.042, 0.090, 0.010),
            mat_name="mat_trim_black",
            rot=(-0.18, 0.0, 0.0),
        )

    # 4. Flush Curved Front Main Headlamps (wrapped cleanly across nose corners!)
    for side in (-1.0, 1.0):
        # Evaluate directly on the nose-to-fender corner surface so nothing clips
        hl_us = [side * u for u in seq(0.46, 0.96, 8)]
        bezel_rows = []
        lens_rows = []
        for z_frac in (0.0, 1.0):
            b_row = []
            l_row = []
            for u in hl_us:
                frac = (abs(u) - 0.46) / 0.50
                # Angled rally brow: slightly higher outboard on fender, lower inboard
                z_lo = mix(0.515, 0.555, frac)
                z_hi = mix(0.615, 0.665, frac)
                z_b = mix(z_lo, z_hi, z_frac)
                z_l = mix(z_lo + 0.014, z_hi - 0.014, z_frac)
                # Follow nose wrap at y_st(0..180)
                y_surf = mix(y_st(15.0), y_st(195.0), frac ** 1.35)
                x_surf = abs(u) * side_x(y_surf, z_b)
                y_w = plan_wrap_y(y_surf, u)
                b_row.append((side * (x_surf + 0.018), y_w + 0.018, z_b))
                l_row.append((side * (x_surf + 0.024), y_w + 0.025, z_l))
            bezel_rows.append(b_row)
            lens_rows.append(l_row)
        pb_body.add_grid(bezel_rows, "mat_trim_black", outward_hint=(side * 0.45, 0.88, 0.15))
        pb_lamp_front.add_grid(lens_rows, "mat_lamp_front", outward_hint=(side * 0.45, 0.88, 0.15))

    # 5. Flush Rear Diffuser (width 1.240 m, Z 0.165..0.345, cleanly proud of rear recess)
    pb_body.add_box(
        center=(0.0, Y_TAIL + 0.095, 0.255),
        size=(1.240, 0.160, 0.175),
        mat_name="mat_trim_black",
        rot=(0.12, 0.0, 0.0),
        bevel_amt=0.006,
    )
    for x_fin in (-0.390, -0.130, 0.130, 0.390):
        pb_body.add_box(
            center=(x_fin, Y_TAIL + 0.085, 0.245),
            size=(0.018, 0.170, 0.160),
            mat_name="mat_trim_black",
            rot=(0.12, 0.0, 0.0),
        )
        if abs(x_fin) > 0.30:
            pb_body.add_box(
                center=(x_fin, Y_TAIL + 0.008, 0.238),
                size=(0.018, 0.014, 0.138),
                mat_name="mat_body_accent",
                rot=(0.12, 0.0, 0.0),
            )
    # Central rear rain/fog LED light in diffuser
    pb_lamp_rear.add_box(
        center=(0.0, Y_TAIL + 0.014, 0.255),
        size=(0.085, 0.018, 0.055),
        mat_name="mat_lamp_rear",
        bevel_amt=0.004,
    )
    # Twin exhaust tips (diameter 105 mm at X = +-0.460 m, Z = 0.250 m, flush at Y_TAIL)
    for side in (-1.0, 1.0):
        pb_body.add_cylinder(
            (side * 0.460, Y_TAIL + 0.160, 0.250),
            (side * 0.460, Y_TAIL + 0.004, 0.250),
            0.0525, 0.0525, "mat_rim", segments=16, cap_start=True, cap_end=False,
        )
        pb_body.add_cylinder(
            (side * 0.460, Y_TAIL + 0.140, 0.250),
            (side * 0.460, Y_TAIL + 0.007, 0.250),
            0.044, 0.044, "mat_trim_black", segments=16, cap_start=True, cap_end=True,
        )

    # 6. Flush Full-Width Rear Light Bar & Bold Brake Clusters (chase-camera signature!)
    rl_us = seq(-0.96, 0.96, 18)
    bar_rows = []
    for z in (0.785, 0.915):
        row = []
        for u in rl_us:
            vf = (z - underbody_z(Y_TAIL)) / max(0.05, top_deck_z(Y_TAIL, u) - underbody_z(Y_TAIL))
            p = end_face_pt(False, u, clamp(vf, 0.0, 1.0))
            row.append((p[0] * 1.012, p[1] - 0.012, z))
        bar_rows.append(row)
    pb_body.add_grid(bar_rows, "mat_trim_black", outward_hint=(0.0, -1.0, 0.0))

    # Left and Right bright red optical brake clusters on lamp_rear (facing outward -Y / +-X!)
    for side in (-1.0, 1.0):
        opt_us = [side * u for u in seq(0.42, 0.96, 8)]
        opt_rows = []
        for z in (0.805, 0.895):
            row = []
            for u in opt_us:
                vf = (z - underbody_z(Y_TAIL)) / max(0.05, top_deck_z(Y_TAIL, u) - underbody_z(Y_TAIL))
                p = end_face_pt(False, u, clamp(vf, 0.0, 1.0))
                row.append((p[0] * 1.018, p[1] - 0.020, z))
            opt_rows.append(row)
        pb_lamp_rear.add_grid(opt_rows, "mat_lamp_rear", outward_hint=(side * 0.25, -1.0, 0.0))

    # Rear hatch white dorsal #7 plate (260 x 170 mm, cleanly proud of hatch)
    pl_rows = []
    for z in (0.545, 0.715):
        row = []
        for x_val in (-0.130, 0.130):
            un = x_val / side_x(Y_TAIL, z)
            vf = (z - underbody_z(Y_TAIL)) / max(0.05, top_deck_z(Y_TAIL, un) - underbody_z(Y_TAIL))
            p = end_face_pt(False, un, clamp(vf, 0.0, 1.0))
            row.append((p[0], p[1] - 0.012, z))
        pl_rows.append(row)
    pb_body.add_grid(pl_rows, "mat_rim", outward_hint=(0.0, -1.0, 0.0))

    # 7. Four Rigid Rally Mudflaps (mat_body_accent red, Z_min = 0.055 m)
    for side in (-1.0, 1.0):
        for axle_y in (Y_FRONT_AXLE, Y_REAR_AXLE):
            y_flap = axle_y - ARCH_R - 0.015
            x_center = side * (0.915 - 0.270 * 0.5)
            z_center = 0.055 + 0.260 * 0.5
            pb_body.add_box(
                center=(x_center, y_flap, z_center),
                size=(0.270, 0.008, 0.260),
                mat_name="mat_body_accent",
                rot=(-0.05, 0.0, 0.0),
                bevel_amt=0.002,
            )

    # 8. Compact Rally Side Mirrors (total width with mirrors = 2.075 m -> +-1.0375 m exact!)
    y_mir = y_st(1380.0)
    for side in (-1.0, 1.0):
        pb_body.add_cylinder(
            (side * 0.835, y_mir, 0.915),
            (side * 0.915, y_mir - 0.015, 0.955),
            0.014, 0.012, "mat_trim_black", segments=8,
        )
        # Sized and positioned so outer rotated corner reaches X = +-1.0375 m exactly
        pb_body.add_box(
            center=(side * 0.964, y_mir - 0.025, 0.965),
            size=(0.132, 0.105, 0.082),
            mat_name="mat_trim_black",
            rot=(0.0, 0.0, side * -0.14),
            bevel_amt=0.016,
        )
        pb_body.add_box(
            center=(side * 0.964, y_mir - 0.020, 0.990),
            size=(0.120, 0.092, 0.030),
            mat_name="mat_body_primary",
            rot=(0.0, 0.0, side * -0.14),
            bevel_amt=0.008,
        )


def build_rear_wing(pb_wing):
    """Build Group B/A double-plane rear rally wing anchored cleanly into upper hatch."""
    # Anchored right behind the roof trailing edge (z_st 3320..3880)
    y_lo_f, y_lo_r = y_st(3380.0), y_st(3660.0)
    pb_wing.add_box(
        center=(0.0, 0.5 * (y_lo_f + y_lo_r), 1.435),
        size=(1.420, abs(y_lo_f - y_lo_r), 0.024),
        mat_name="mat_body_secondary",
        rot=(-0.08, 0.0, 0.0),
        bevel_amt=0.006,
    )

    y_hi_f, y_hi_r = y_st(3500.0), y_st(3840.0)
    pb_wing.add_box(
        center=(0.0, 0.5 * (y_hi_f + y_hi_r), 1.545),
        size=(1.460, abs(y_hi_f - y_hi_r), 0.028),
        mat_name="mat_body_primary",
        rot=(-0.14, 0.0, 0.0),
        bevel_amt=0.008,
    )
    # Gurney flap along upper wing trailing edge
    pb_wing.add_box(
        center=(0.0, y_hi_r + 0.014, 1.574),
        size=(1.450, 0.016, 0.020),
        mat_name="mat_trim_black",
    )

    # Sculpted side endplates at X = +-0.730 m (Z = 1.380..1.590 m, height 210 mm)
    for side in (-1.0, 1.0):
        pb_wing.add_box(
            center=(side * 0.730, 0.5 * (y_lo_f + y_hi_r), 1.485),
            size=(0.014, abs(y_lo_f - y_hi_r) + 0.030, 0.210),
            mat_name="mat_trim_black",
            bevel_amt=0.004,
        )
        pb_wing.add_box(
            center=(side * 0.734, y_hi_r - 0.004, 1.485),
            size=(0.010, 0.022, 0.195),
            mat_name="mat_body_accent",
        )

    # Twin central support pylons at X = +-0.340 m anchored firmly into roof/hatch header
    for side in (-1.0, 1.0):
        pb_wing.add_box(
            center=(side * 0.340, y_st(3460.0), 1.415),
            size=(0.024, 0.220, 0.250),
            mat_name="mat_trim_black",
            rot=(-0.16, 0.0, 0.0),
            bevel_amt=0.004,
        )


def build_roof_scoop(pb_scoop):
    """Build tapered rally roof air scoop (z_st 1780..2240, Z 1.465..1.545 m)."""
    y_f = y_st(1780.0)
    y_r = y_st(2240.0)
    stations = [
        (y_f,                 0.130, 0.076),
        (mix(y_f, y_r, 0.22), 0.128, 0.078),
        (mix(y_f, y_r, 0.60), 0.112, 0.054),
        (y_r,                 0.090, 0.012),
    ]
    rows = []
    for y, hw, h in stations:
        z_base = curve_eval(y, CABIN_Z_KEYS) + 0.008
        z_top = z_base + h
        ring = [
            (-hw,        y, z_base),
            (-hw * 0.92, y, z_top - 0.014 * (h / 0.078)),
            (-hw * 0.72, y, z_top),
            ( hw * 0.72, y, z_top),
            ( hw * 0.92, y, z_top - 0.014 * (h / 0.078)),
            ( hw,        y, z_base),
        ]
        rows.append(ring)

    pb_scoop.add_grid(rows, "mat_trim_black", close_u=True, close_v=False, cap_start=True, cap_end=True)
    z_m = curve_eval(y_f, CABIN_Z_KEYS) + 0.044
    pb_scoop.add_box(
        center=(0.0, y_f + 0.004, z_m),
        size=(0.220, 0.020, 0.050),
        mat_name="mat_trim_black",
    )


def build_lightpod(pb_pod, pb_lamp_front):
    """Build hood-mounted 4-lamp auxiliary rally pod sitting cleanly on the hood."""
    y_pod = y_st(350.0)
    z_hood = top_deck_z(y_pod, 0.0)
    # Aerodynamic fiberglass pod casing seated flush on top of the hood
    pb_pod.add_box(
        center=(0.0, y_pod - 0.075, z_hood + 0.068),
        size=(0.810, 0.230, 0.155),
        mat_name="mat_trim_black",
        rot=(-0.20, 0.0, 0.0),
        bevel_amt=0.032,
    )
    # Four circular rally lamp barrels (Ø165 mm, 190 mm center-to-center) facing +Y
    lamp_r = 0.0825
    for x_c in (-0.285, -0.095, 0.095, 0.285):
        z_c = z_hood + (0.092 if abs(x_c) < 0.15 else 0.082)
        y_face = y_pod + 0.055 - 0.022 * (abs(x_c) / 0.285)
        pb_pod.add_cylinder(
            (x_c, y_face - 0.110, z_c),
            (x_c, y_face + 0.010, z_c),
            lamp_r + 0.006, lamp_r + 0.004, "mat_trim_black", segments=20,
            cap_start=True, cap_end=False,
        )
        pb_lamp_front.add_cylinder(
            (x_c, y_face - 0.004, z_c),
            (x_c, y_face + 0.016, z_c),
            lamp_r - 0.003, lamp_r - 0.012, "mat_lamp_front", segments=20,
            cap_start=False, cap_end=True,
        )


def build_brake_calipers(pb_body):
    """Add 4 stationary red rally brake calipers inside chassis_body behind the rims."""
    for side in (-1.0, 1.0):
        for axle_y, y_dir in ((Y_FRONT_AXLE, -1.0), (Y_REAR_AXLE, 1.0)):
            pb_body.add_box(
                center=(side * (HALF_TRACK - 0.018), axle_y + y_dir * 0.125, WHEEL_R),
                size=(0.064, 0.072, 0.155),
                mat_name="mat_body_accent",
                bevel_amt=0.008,
            )


def build_wheel_object(name, side, location, materials, parent):
    """Build an independent rally wheel with pivot centered at local (0, 0, 0).

    side: -1.0 for Left wheels (outer face at -X), +1.0 for Right wheels (outer face at +X).
    No negative object scale is used; geometry is authored with verified outward normals.
    """
    pb = PartBuilder(name, materials)
    hw = WHEEL_W * 0.5  # 0.1225 m
    r_out = WHEEL_R     # 0.3300 m
    r_rim = RIM_R       # 0.2285 m

    raw_tire = [
        (-hw * 0.84, r_rim - 0.004),
        (-hw * 0.96, r_rim + 0.020),
        (-hw * 1.00, r_out - 0.032),
        (-hw * 0.94, r_out - 0.012),
        (-hw * 0.80, r_out),
        (-hw * 0.42, r_out),
        (-hw * 0.39, r_out - 0.006),
        (-hw * 0.33, r_out - 0.006),
        (-hw * 0.30, r_out),
        (-hw * 0.04, r_out),
        (-hw * 0.02, r_out - 0.006),
        ( hw * 0.02, r_out - 0.006),
        ( hw * 0.04, r_out),
        ( hw * 0.30, r_out),
        ( hw * 0.33, r_out - 0.006),
        ( hw * 0.39, r_out - 0.006),
        ( hw * 0.42, r_out),
        ( hw * 0.80, r_out),
        ( hw * 0.94, r_out - 0.012),
        ( hw * 1.00, r_out - 0.032),
        ( hw * 0.96, r_rim + 0.020),
        ( hw * 0.84, r_rim - 0.004),
    ]
    tire_prof = [(side * x, r) for x, r in raw_tire]
    pb.add_lathe_x((0.0, 0.0, 0.0), tire_prof, "mat_tire", segments=32, reverse=(side < 0.0))

    raw_rim = [
        (-hw * 0.84, r_rim - 0.004),
        (-hw * 0.82, r_rim - 0.020),
        ( hw * 0.68, r_rim - 0.022),
        ( hw * 0.86, r_rim - 0.012),
        ( hw * 0.94, r_rim + 0.003),
        ( hw * 0.95, r_rim - 0.008),
        ( hw * 0.88, r_rim - 0.020),
        ( hw * 0.72, r_rim - 0.026),
        (-hw * 0.80, r_rim - 0.024),
        (-hw * 0.84, r_rim - 0.004),
    ]
    rim_prof = [(side * x, r) for x, r in raw_rim]
    pb.add_lathe_x((0.0, 0.0, 0.0), rim_prof, "mat_rim", segments=32, reverse=(side < 0.0))

    pb.add_cylinder(
        (side * (hw * 0.15), 0.0, 0.0),
        (side * (hw * 0.74), 0.0, 0.0),
        0.072, 0.058, "mat_rim", segments=20,
    )
    pb.add_cylinder(
        (side * (hw * 0.72), 0.0, 0.0),
        (side * (hw * 0.82), 0.0, 0.0),
        0.028, 0.022, "mat_trim_black", segments=12,
    )

    spoke_count = SPEC["rim_spokes"]
    x_hub = side * (hw * 0.62)
    x_lip = side * (hw * 0.78)
    for k in range(spoke_count):
        ang = 2.0 * math.pi * k / spoke_count
        cy, cz = math.cos(ang), math.sin(ang)
        ty, tz = -cz, cy
        r0 = 0.052
        r1 = r_rim - 0.016
        w0 = 0.011
        w1 = 0.0085
        d_spoke = 0.014
        ring_in = [
            (x_hub + side * d_spoke * 0.5, r0 * cy - w0 * ty, r0 * cz - w0 * tz),
            (x_hub + side * d_spoke * 0.5, r0 * cy + w0 * ty, r0 * cz + w0 * tz),
            (x_hub - side * d_spoke * 0.5, r0 * cy + w0 * ty, r0 * cz + w0 * tz),
            (x_hub - side * d_spoke * 0.5, r0 * cy - w0 * ty, r0 * cz - w0 * tz),
        ]
        ring_out = [
            (x_lip + side * d_spoke * 0.5, r1 * cy - w1 * ty, r1 * cz - w1 * tz),
            (x_lip + side * d_spoke * 0.5, r1 * cy + w1 * ty, r1 * cz + w1 * tz),
            (x_lip - side * d_spoke * 0.5, r1 * cy + w1 * ty, r1 * cz + w1 * tz),
            (x_lip - side * d_spoke * 0.5, r1 * cy - w1 * ty, r1 * cz - w1 * tz),
        ]
        pb.add_grid(
            [ring_in, ring_out],
            "mat_rim",
            close_u=True,
            close_v=False,
            reverse=(side < 0.0),
            cap_start=True,
            cap_end=True,
        )

    pb.add_cylinder(
        (side * (hw * 0.05), 0.0, 0.0),
        (side * (hw * 0.22), 0.0, 0.0),
        0.1775, 0.1775, "mat_trim_black", segments=24,
    )

    return pb.finalize(parent=parent, location=location, sharp_angle_deg=42.0)


# ---------------------------------------------------------------------------
# 7. Scene Assembly, Validation, and GLB Export
# ---------------------------------------------------------------------------

def create_empty(name, parent=None, location=(0.0, 0.0, 0.0)):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.35
    obj.location = Vector(location)
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def compute_world_bounds(objects):
    """Compute axis-aligned bounding box in Blender world space (meters)."""
    mins = Vector((float("inf"), float("inf"), float("inf")))
    maxs = Vector((float("-inf"), float("-inf"), float("-inf")))
    for obj in objects:
        if obj.type != "MESH":
            continue
        mw = obj.matrix_world
        for v in obj.data.vertices:
            p = mw @ v.co
            mins.x = min(mins.x, p.x)
            mins.y = min(mins.y, p.y)
            mins.z = min(mins.z, p.z)
            maxs.x = max(maxs.x, p.x)
            maxs.y = max(maxs.y, p.y)
            maxs.z = max(maxs.z, p.z)
    return mins, maxs


def audit_and_report(root_obj, out_glb):
    """Print deterministic console diagnostics for Phase 3 validation."""
    bpy.context.view_layer.update()
    mesh_objs = [o for o in bpy.data.objects if o.type == "MESH"]

    total_verts = 0
    total_tris = 0
    used_mats = set()

    print("=== HOT HATCH #7 BUILD REPORT ===")
    print(f"Root node: {root_obj.name}")
    print("Node hierarchy and mesh statistics:")
    for obj in sorted(bpy.data.objects, key=lambda o: o.name):
        parent_name = obj.parent.name if obj.parent else "SCENE_ROOT"
        loc = obj.location
        if obj.type == "MESH":
            me = obj.data
            me.calc_loop_triangles()
            nv = len(me.vertices)
            nt = len(me.loop_triangles)
            total_verts += nv
            total_tris += nt
            for m in me.materials:
                if m:
                    used_mats.add(m.name)
            print(
                f"  [MESH]  {obj.name:<22} parent={parent_name:<16} "
                f"loc=({loc.x:+.4f}, {loc.y:+.4f}, {loc.z:+.4f}) "
                f"verts={nv:<6} tris={nt:<6}"
            )
        else:
            print(
                f"  [EMPTY] {obj.name:<22} parent={parent_name:<16} "
                f"loc=({loc.x:+.4f}, {loc.y:+.4f}, {loc.z:+.4f})"
            )

    mins, maxs = compute_world_bounds(mesh_objs)
    dims = maxs - mins

    print("Bounding Box (Blender space: X=Width, Y=Length [+Y Forward], Z=Height):")
    print(f"  X range: [{mins.x:+.4f}, {maxs.x:+.4f}] -> Width  = {dims.x:.4f} m (sym err = {abs(mins.x + maxs.x):.6f} m)")
    print(f"  Y range: [{mins.y:+.4f}, {maxs.y:+.4f}] -> Length = {dims.y:.4f} m")
    print(f"  Z range: [{mins.z:+.4f}, {maxs.z:+.4f}] -> Height = {dims.z:.4f} m")

    fl = bpy.data.objects["wheel_FL"]
    fr = bpy.data.objects["wheel_FR"]
    rl = bpy.data.objects["wheel_RL"]
    rr = bpy.data.objects["wheel_RR"]
    wb_l = fl.location.y - rl.location.y
    wb_r = fr.location.y - rr.location.y
    trk_f = fr.location.x - fl.location.x
    trk_r = rr.location.x - rl.location.x
    print(f"Wheelbase check: L={wb_l:.4f} m, R={wb_r:.4f} m (target {SPEC['wheelbase']:.4f} m)")
    print(f"Track check:     F={trk_f:.4f} m, R={trk_r:.4f} m (target {SPEC['track']:.4f} m)")
    print(f"Total vertices:  {total_verts}")
    print(f"Total triangles: {total_tris}")
    print(f"Materials ({len(used_mats)}): {', '.join(sorted(used_mats))}")

    expected_mats = {spec[0] for spec in MATERIAL_SPECS}
    missing = expected_mats - used_mats
    if missing:
        raise RuntimeError(f"Missing expected materials on exported geometry: {sorted(missing)}")

    assert abs(wb_l - SPEC["wheelbase"]) < 1e-4, f"Left wheelbase mismatch: {wb_l}"
    assert abs(wb_r - SPEC["wheelbase"]) < 1e-4, f"Right wheelbase mismatch: {wb_r}"
    assert abs(mins.x + maxs.x) < 1e-4, f"X symmetry error: {mins.x} vs {maxs.x}"
    assert abs(mins.z) < 2e-3, f"Ground contact error: min Z = {mins.z}"

    if not out_glb.exists() or out_glb.stat().st_size == 0:
        raise RuntimeError(f"Exported GLB missing or empty: {out_glb}")
    print(f"Exported GLB:    {out_glb} ({out_glb.stat().st_size} bytes)")
    print("=== VALIDATION PASSED ===")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Hot_Hatch_07"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    materials = create_materials()

    root = create_empty(SPEC["car_id"], parent=None, location=(0.0, 0.0, 0.0))
    body_sprung = create_empty("body_sprung", parent=root, location=(0.0, 0.0, 0.0))

    pb_body = PartBuilder("chassis_body", materials)
    pb_glass = PartBuilder("chassis_glass", materials)
    pb_wing = PartBuilder("chassis_aero_wing", materials)
    pb_scoop = PartBuilder("chassis_roof_scoop", materials)
    pb_pod = PartBuilder("props_lightpod", materials)
    pb_lamp_front = PartBuilder("lamp_front", materials)
    pb_lamp_rear = PartBuilder("lamp_rear", materials)

    build_chassis_hull(pb_body)
    build_greenhouse_and_glass(pb_body, pb_glass)
    build_interior_silhouette(pb_body)
    build_front_and_rear_aero_details(pb_body, pb_lamp_front, pb_lamp_rear)
    build_brake_calipers(pb_body)
    build_rear_wing(pb_wing)
    build_roof_scoop(pb_scoop)
    build_lightpod(pb_pod, pb_lamp_front)

    pb_body.finalize(parent=body_sprung, sharp_angle_deg=36.0)
    pb_glass.finalize(parent=body_sprung, sharp_angle_deg=45.0)
    pb_wing.finalize(parent=body_sprung, sharp_angle_deg=36.0)
    pb_scoop.finalize(parent=body_sprung, sharp_angle_deg=36.0)
    pb_pod.finalize(parent=body_sprung, sharp_angle_deg=40.0)
    pb_lamp_front.finalize(parent=body_sprung, sharp_angle_deg=42.0)
    pb_lamp_rear.finalize(parent=body_sprung, sharp_angle_deg=42.0)

    wheel_defs = [
        ("wheel_FL", -1.0, (-HALF_TRACK, Y_FRONT_AXLE, WHEEL_R)),
        ("wheel_FR", +1.0, (+HALF_TRACK, Y_FRONT_AXLE, WHEEL_R)),
        ("wheel_RL", -1.0, (-HALF_TRACK, Y_REAR_AXLE,  WHEEL_R)),
        ("wheel_RR", +1.0, (+HALF_TRACK, Y_REAR_AXLE,  WHEEL_R)),
    ]
    for w_name, side, loc in wheel_defs:
        build_wheel_object(w_name, side, loc, materials, parent=root)

    script_dir = Path(__file__).resolve().parent
    out_dir = script_dir / "out"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_glb = out_dir / "hot_hatch.glb"

    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
        use_selection=False,
    )

    audit_and_report(root, out_glb)


if __name__ == "__main__":
    main()
