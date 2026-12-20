import * as THREE from 'three';

/**
 * Builder procedural semi realista (PBR, D-03) desde el VehicleDef.
 * Carrocería y cabina por loft de estaciones (secciones transversales),
 * silueta primero y paneles/ADN después. Referencia visual del Hot
 * Hatch: docs/autos/hot-hatch/ (plano de Jose; paleta vigente: biblia).
 * Interfaz estable: {group, body, wheels:{fl,fr,rl,rr}, materials}.
 * Metros, +Y arriba, +Z hacia el morro, origen en el centro al suelo.
 */
const paint = (color) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.32, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.25,
});
const standard = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.55, metalness: 0.08, ...opts,
});
function box(w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true;
  return m;
}
/** Loft cerrado de estaciones {z,hw,tw,y0,y1,y2} con normales suaves. */
function loft(stations, material) {
  const ring = (s) => [
    [-s.hw * 0.82, s.y0], [-s.hw, s.y0 + (s.y1 - s.y0) * 0.35],
    [-s.hw, s.y1], [-s.tw, s.y2], [s.tw, s.y2], [s.hw, s.y1],
    [s.hw, s.y0 + (s.y1 - s.y0) * 0.35], [s.hw * 0.82, s.y0],
  ];
  const positions = [], indices = [], n = 8;
  stations.forEach((s) => ring(s).forEach(([x, y]) => positions.push(x, y, s.z)));
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + (j + 1) % n;
      const c = (i + 1) * n + j, d = (i + 1) * n + (j + 1) % n;
      indices.push(a, c, b, b, c, d);
    }
  }
  const cap = (idx, flip) => {
    const s = stations[idx], center = positions.length / 3;
    positions.push(0, (s.y0 + s.y2) / 2, s.z);
    for (let j = 0; j < n; j++) {
      const a = idx * n + j, b = idx * n + (j + 1) % n;
      if (flip) indices.push(center, b, a); else indices.push(center, a, b);
    }
  };
  cap(0, true); cap(stations.length - 1, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function doorNumber(def) {
  let material = standard('#f7f7f2');
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f7f7f2'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#14181f'; ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.fillStyle = '#14181f';
    ctx.font = '900 158px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(def.number), 128, 134);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4; tex.colorSpace = THREE.SRGBColorSpace;
    material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), material);
}
function makeWheel(def, materials) {
  const r = def.dims.tireDiameter / 2, w = def.dims.tireWidth;
  const steer = new THREE.Group(); const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 36), materials.tire);
  tire.rotation.z = Math.PI / 2; tire.castShadow = true;
  const sidewall = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.82, r * 0.2, 10, 36), materials.tire);
  sidewall.rotation.y = Math.PI / 2;
  const brake = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.42, r * 0.42, w * 0.5, 24), materials.brake);
  brake.rotation.z = Math.PI / 2;
  spin.add(tire, sidewall, brake);
  for (const side of [-1, 1]) { // rin multipalo blanco: 10 palos + buje
    for (let i = 0; i < 10; i++) {
      const holder = new THREE.Group();
      holder.rotation.x = (i / 10) * Math.PI * 2;
      holder.add(box(0.035, r * 0.52, 0.045, materials.rim,
        side * (w / 2 + 0.004), r * 0.3, 0));
      spin.add(holder);
    }
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.03, 18), materials.rim);
    hub.rotation.z = Math.PI / 2; hub.position.x = side * (w / 2 + 0.006);
    spin.add(hub);
  }
  steer.add(spin);
  return { steer, spin };
}

export function buildVehicleMesh(def) {
  const { length: L, width: W, height: H, wheelbase: WB, clearance } = def.dims;
  const hw = W / 2, zF = L / 2, zR = -L / 2, belt = H * 0.62;
  const materials = {
    base: paint(def.palette.base), stripe: paint(def.palette.stripe),
    accent: paint(def.palette.accent),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#0d141d', roughness: 0.08, metalness: 0.2,
      clearcoat: 1, clearcoatRoughness: 0.08 }),
    dark: standard('#14181f', { roughness: 0.72 }),
    carbon: standard('#1b1f26', { roughness: 0.45, metalness: 0.25 }),
    tire: standard('#131313', { roughness: 0.95 }),
    rim: standard('#f4f4f4', { roughness: 0.32, metalness: 0.3 }),
    brake: standard('#8a8f96', { roughness: 0.35, metalness: 0.7 }),
    lamp: standard('#fff6d8', { emissive: '#ffedb0', emissiveIntensity: 1.8 }),
    headlamp: standard('#dfe9f2', { emissive: '#cfe4ff', emissiveIntensity: 0.7, roughness: 0.15 }),
    tail: standard('#8f1020', { emissive: '#c1122a', emissiveIntensity: 1.1 }),
    chrome: standard('#c9ced4', { roughness: 0.2, metalness: 0.85 }),
  };
  const group = new THREE.Group(); const body = new THREE.Group();
  group.add(body);

  // Carrocería por estaciones (proporciones del plano del Hot Hatch)
  body.add(loft([
    { z: zF,        hw: hw * 0.86, tw: hw * 0.62, y0: clearance + 0.1,  y1: H * 0.42, y2: H * 0.5 },
    { z: zF - 0.32, hw: hw * 0.98, tw: hw * 0.8,  y0: clearance,        y1: H * 0.5,  y2: H * 0.58 },
    { z: WB / 2,    hw,           tw: hw * 0.86, y0: clearance,        y1: belt,     y2: H * 0.66 },
    { z: 0.35,      hw: hw * 0.97, tw: hw * 0.84, y0: clearance,        y1: belt,     y2: H * 0.68 },
    { z: -0.55,     hw: hw * 0.98, tw: hw * 0.85, y0: clearance,        y1: belt,     y2: H * 0.68 },
    { z: -WB / 2,   hw,           tw: hw * 0.86, y0: clearance,        y1: belt,     y2: H * 0.67 },
    { z: zR + 0.3,  hw: hw * 0.97, tw: hw * 0.8,  y0: clearance + 0.04, y1: H * 0.6,  y2: H * 0.66 },
    { z: zR,        hw: hw * 0.88, tw: hw * 0.66, y0: clearance + 0.16, y1: H * 0.55, y2: H * 0.62 },
  ], materials.base));
  // Cabina de cristal hatchback + techo + banner + pilares
  body.add(loft([
    { z: 0.95,  hw: hw * 0.72, tw: hw * 0.5,  y0: H * 0.64, y1: H * 0.72, y2: H * 0.78 },
    { z: 0.45,  hw: hw * 0.8,  tw: hw * 0.62, y0: H * 0.64, y1: H * 0.88, y2: H * 0.985 },
    { z: -0.35, hw: hw * 0.81, tw: hw * 0.64, y0: H * 0.64, y1: H * 0.9,  y2: H },
    { z: -0.95, hw: hw * 0.78, tw: hw * 0.58, y0: H * 0.64, y1: H * 0.86, y2: H * 0.96 },
    { z: -1.45, hw: hw * 0.7,  tw: hw * 0.42, y0: H * 0.64, y1: H * 0.74, y2: H * 0.8 },
  ], materials.glass));
  body.add(box(W * 0.58, 0.035, 1.15, materials.base, 0, H * 0.995, -0.32, 0.015));
  body.add(box(W * 0.62, 0.16, 0.02, materials.stripe, 0, H * 0.9, 0.72, -0.62));
  for (const side of [-1, 1]) {
    body.add(box(0.07, H * 0.42, 0.09, materials.base, side * hw * 0.76, H * 0.82, 0.62, -0.62));
    body.add(box(0.09, H * 0.4, 0.12, materials.base, side * hw * 0.74, H * 0.82, -1.12, 0.5));
    // franjas biblia: capó, barrido lateral, zócalo, dorsal, manija, espejo
    body.add(box(W * 0.17, 0.02, L * 0.34, materials.stripe,
      side * W * 0.17, H * 0.645, L * 0.31, -0.07));
    body.add(box(0.02, H * 0.16, L * 0.52, materials.stripe,
      side * (hw + 0.004), H * 0.34, -L * 0.08));
    const swoosh = box(0.02, H * 0.13, L * 0.3, materials.stripe,
      side * (hw + 0.004), H * 0.47, -L * 0.3);
    swoosh.rotation.x = -0.32; body.add(swoosh);
    body.add(box(0.03, 0.09, WB * 0.92, materials.dark,
      side * (hw - 0.02), clearance + 0.05, 0));
    const plate = doorNumber(def);
    plate.position.set(side * (hw + 0.012), H * 0.52, -0.05);
    plate.rotation.y = side * Math.PI / 2;
    body.add(plate);
    body.add(box(0.025, 0.035, 0.18, materials.dark, side * (hw + 0.01), H * 0.6, -0.42));
    body.add(box(0.16, 0.1, 0.07, materials.accent, side * (hw + 0.05), H * 0.72, 0.72));
    body.add(box(0.1, 0.04, 0.04, materials.dark, side * (hw + 0.01), H * 0.69, 0.72));
  }
  // Frente: paragolpes, toma de aire, splitter, faros, canards, ganchos
  body.add(box(W * 0.94, H * 0.3, 0.16, materials.base, 0, H * 0.36, zF - 0.02));
  body.add(box(W * 0.72, H * 0.2, 0.06, materials.dark, 0, H * 0.3, zF + 0.05));
  body.add(box(W * 0.8, 0.045, 0.34, materials.carbon, 0, clearance - 0.03, zF + 0.08));
  for (const side of [-1, 1]) {
    body.add(box(W * 0.2, H * 0.09, 0.05, materials.headlamp,
      side * W * 0.33, H * 0.55, zF - 0.04, -0.15, side * 0.18));
    const canard = box(0.22, 0.025, 0.3, materials.carbon,
      side * (hw - 0.05), H * 0.26, zF + 0.02);
    canard.rotation.z = side * -0.25; body.add(canard);
    body.add(box(0.05, H * 0.14, 0.04, materials.accent,
      side * W * 0.3, H * 0.16, zF + 0.07));
  }
  // Pod de 4 faros auxiliares (ADN biblia + plano)
  const pod = new THREE.Group();
  pod.position.set(0, H * 0.52, zF + 0.1);
  pod.add(box(W * 0.56, H * 0.17, 0.1, materials.carbon));
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * W * 0.135;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 10, 24), materials.dark);
    ring.position.set(x, 0, 0.055); pod.add(ring);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.082, 0.05, 24), materials.lamp);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(x, 0, 0.045);
    pod.add(lamp);
  }
  body.add(pod);
  // Cola: alerón doble plano, barra de luces, difusor, escapes, dorsal
  body.add(box(W * 0.88, 0.04, 0.34, materials.carbon, 0, H * 1.02, zR + 0.16, -0.14));
  body.add(box(W * 0.84, 0.035, 0.24, materials.accent, 0, H * 0.9, zR + 0.14, -0.14));
  for (const side of [-1, 1]) {
    body.add(box(0.035, H * 0.24, 0.4, materials.carbon, side * W * 0.43, H * 0.94, zR + 0.15));
    body.add(box(0.06, H * 0.22, 0.09, materials.dark, side * W * 0.3, H * 0.8, zR + 0.2, 0.25));
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.05, 0.16, 18), materials.chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * W * 0.24, clearance + 0.08, zR - 0.03);
    body.add(exhaust);
  }
  body.add(box(W * 0.78, H * 0.1, 0.05, materials.tail, 0, H * 0.58, zR - 0.01));
  body.add(box(W * 0.8, H * 0.16, 0.14, materials.carbon, 0, clearance + 0.1, zR + 0.02));
  for (let i = 0; i < 5; i++) {
    body.add(box(0.025, H * 0.13, 0.2, materials.dark,
      (i - 2) * W * 0.14, clearance + 0.09, zR - 0.02, 0.18));
  }
  const rearPlate = doorNumber(def);
  rearPlate.scale.setScalar(0.72);
  rearPlate.position.set(0, H * 0.42, zR - 0.045);
  rearPlate.rotation.y = Math.PI;
  body.add(rearPlate);
  // Techo: toma de aire + aleta
  body.add(box(W * 0.3, 0.09, 0.42, materials.carbon, 0, H * 1.03, 0.18, -0.06));
  body.add(box(W * 0.24, 0.05, 0.04, materials.dark, 0, H * 1.035, 0.38));
  body.add(box(0.03, 0.11, 0.24, materials.accent, 0, H * 1.04, -0.78, 0.3));
  // Ruedas, box flares y faldones guardabarros
  const wheels = {}, r = def.dims.tireDiameter / 2;
  const positions = {
    fl: [-def.dims.halfTrack, WB / 2], fr: [def.dims.halfTrack, WB / 2],
    rl: [-def.dims.halfTrack, -WB / 2], rr: [def.dims.halfTrack, -WB / 2],
  };
  for (const [key, [x, z]] of Object.entries(positions)) {
    const side = Math.sign(x);
    const liner = new THREE.Mesh(new THREE.CircleGeometry(r * 1.14, 28), materials.dark);
    liner.position.set(side * (hw - 0.06), r, z);
    liner.rotation.y = side * Math.PI / 2;
    body.add(liner);
    const flare = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.12, 0.075, 8, 22, Math.PI), materials.base);
    flare.position.set(side * (hw + 0.01), r, z);
    flare.rotation.y = Math.PI / 2;
    flare.scale.set(1, 1, 1.5);
    flare.castShadow = true;
    body.add(flare);
    body.add(box(0.34, 0.4, 0.045, materials.accent,
      x, 0.26, z - def.dims.tireDiameter * 0.64));
    const wheel = makeWheel(def, materials);
    wheel.steer.position.set(x, r, z);
    group.add(wheel.steer);
    wheels[key] = wheel;
  }
  return { group, body, wheels, materials };
}
