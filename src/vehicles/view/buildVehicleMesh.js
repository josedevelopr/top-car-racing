import * as THREE from 'three';

/**
 * Builder procedural semi realista (PBR, D-03) desde el VehicleDef.
 * Carrocería y cabina por loft de estaciones con secciones redondeadas
 * (12 puntos), librea por calcomanías canvas y detalle de paneles/ADN.
 * Referencia visual del Hot Hatch: docs/autos/hot-hatch/ (plano de
 * Jose; paleta vigente: la biblia, D-04).
 * Interfaz estable: {group, body, wheels:{fl,fr,rl,rr}, materials}.
 * Metros, +Y arriba, +Z hacia el morro, origen en el centro al suelo.
 */
const paint = (color) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.2, metalness: 0.05, clearcoat: 0.8,
  clearcoatRoughness: 0.18, envMapIntensity: 0.9,
});
const standard = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.7, ...opts,
});
function box(w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true;
  return m;
}
/** Loft cerrado de estaciones {z,hw,tw,y0,y1,y2}, sección redondeada. */
function loft(stations, material) {
  const ring = (s) => {
    const ym = s.y0 + (s.y1 - s.y0) * 0.45;
    return [
      [-s.hw * 0.78, s.y0], [-s.hw * 0.97, s.y0 + 0.05], [-s.hw, ym],
      [-s.hw * 0.99, s.y1 - 0.06], [-s.hw * 0.9, s.y1 + 0.03],
      [-s.tw, s.y2], [s.tw, s.y2], [s.hw * 0.9, s.y1 + 0.03],
      [s.hw * 0.99, s.y1 - 0.06], [s.hw, ym],
      [s.hw * 0.97, s.y0 + 0.05], [s.hw * 0.78, s.y0],
    ];
  };
  const positions = [], indices = [], n = 12;
  stations.forEach((s) => ring(s).forEach(([x, y]) => positions.push(x, y, s.z)));
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + (j + 1) % n;
      const c = (i + 1) * n + j, d = (i + 1) * n + (j + 1) % n;
      indices.push(a, b, c, b, d, c);
    }
  }
  const cap = (idx, flip) => {
    const s = stations[idx], center = positions.length / 3;
    positions.push(0, (s.y0 + s.y2) / 2, s.z);
    for (let j = 0; j < n; j++) {
      const a = idx * n + j, b = idx * n + (j + 1) % n;
      if (flip) indices.push(center, a, b); else indices.push(center, b, a);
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
function canvasDecal(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({
      map: tex, transparent: true, roughness: 0.35,
      polygonOffset: true, polygonOffsetFactor: -2,
    }));
}
/** Librea lateral: barrido verde, acento rojo, dorsal y bloques ficticios. */
function sideDecal(def, liv) {
  const mesh = canvasDecal(1024, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = liv.stripe;
    ctx.beginPath(); // barrido bajo que sube por la aleta trasera (plano)
    ctx.moveTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.5, h * 0.84, w * 0.78, h * 0.52);
    ctx.quadraticCurveTo(w * 0.9, h * 0.38, w, h * 0.34);
    ctx.lineTo(w, h * 0.58);
    ctx.quadraticCurveTo(w * 0.72, h * 0.78, w * 0.45, h * 0.98);
    ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = liv.accent;
    ctx.beginPath(); // filete rojo sobre el barrido
    ctx.moveTo(0, h * 0.84);
    ctx.quadraticCurveTo(w * 0.5, h * 0.8, w * 0.78, h * 0.48);
    ctx.quadraticCurveTo(w * 0.9, h * 0.34, w, h * 0.3);
    ctx.lineTo(w, h * 0.34);
    ctx.quadraticCurveTo(w * 0.9, h * 0.38, w * 0.78, h * 0.52);
    ctx.quadraticCurveTo(w * 0.5, h * 0.84, 0, h * 0.88);
    ctx.closePath(); ctx.fill();
    // dorsal blanco con número, sobre la puerta
    ctx.fillStyle = '#f7f7f2'; ctx.fillRect(w * 0.42, h * 0.1, w * 0.17, h * 0.56);
    ctx.strokeStyle = '#14181f'; ctx.lineWidth = 6;
    ctx.strokeRect(w * 0.42, h * 0.1, w * 0.17, h * 0.56);
    ctx.fillStyle = '#14181f';
    ctx.font = `900 ${h * 0.46}px Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(def.number), w * 0.505, h * 0.4);
    // nombre grande en la aleta trasera, como el KAZEKAGE del plano
    ctx.font = `900 ${h * 0.17}px Arial, sans-serif`;
    ctx.fillStyle = liv.stripe;
    ctx.fillText(liv.side, w * 0.8, h * 0.2);
    // bloques ficticios pequeños en el guardabarros delantero
    ctx.font = `700 ${h * 0.09}px Arial, sans-serif`;
    ctx.fillStyle = 'rgba(20,24,31,0.8)';
    ctx.fillText('TOP CAR', w * 0.16, h * 0.22);
    ctx.fillStyle = liv.accent;
    ctx.fillText('RALLY TEAM', w * 0.16, h * 0.34);
  });
  return mesh;
}
function numberPlate(def, size = 0.4) {
  const mesh = canvasDecal(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f7f7f2'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#14181f'; ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#14181f';
    ctx.font = `900 ${h * 0.62}px Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(def.number), w / 2, h / 2 + 6);
  });
  if (mesh) mesh.scale.set(size, size, 1);
  return mesh;
}
function makeWheel(def, materials) {
  const r = def.dims.tireDiameter / 2, w = def.dims.tireWidth;
  const steer = new THREE.Group(); const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 40), materials.tire);
  tire.rotation.z = Math.PI / 2; tire.castShadow = true;
  const brake = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.44, r * 0.44, w * 0.55, 28), materials.brake);
  brake.rotation.z = Math.PI / 2;
  spin.add(tire, brake);
  for (const side of [-1, 1]) { // rin multipalo blanco del plano
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.62, 0.022, 8, 36), materials.rim);
    lip.rotation.y = Math.PI / 2; lip.position.x = side * (w / 2 - 0.01);
    spin.add(lip);
    for (let i = 0; i < 12; i++) {
      const holder = new THREE.Group();
      holder.rotation.x = (i / 12) * Math.PI * 2;
      holder.add(box(0.03, r * 0.58, 0.035, materials.rim,
        side * (w / 2 - 0.012), r * 0.32, 0));
      spin.add(holder);
    }
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.15, r * 0.15, 0.035, 18), materials.rim);
    hub.rotation.z = Math.PI / 2; hub.position.x = side * (w / 2 - 0.005);
    spin.add(hub);
  }
  steer.add(spin);
  return { steer, spin };
}

export const LIVERIES = {
  sunagakure: { base: '#d8c39e', stripe: '#2f5241', accent: '#c8232c',
    roof: '#1e1e1e', banner: 'SUNAGAKURE RACING', side: 'KAZEKAGE' },
  tricolor: { base: '#f4f4f0', stripe: '#00916e', accent: '#d7263d',
    roof: '#f4f4f0', banner: 'VIENTO RACING', side: 'VIENTO' },
};
/** @param {import('../../core/contracts.js').VehicleDef} def @param {{livery?:string}} [opts] */
export function buildVehicleMesh(def, { livery } = {}) {
  const liv = def.id === 'hot-hatch'
    ? (LIVERIES[livery] ?? LIVERIES.sunagakure)
    : { ...def.palette, roof: def.palette.base, banner: 'TOP CAR RACING', side: '' };
  const { length: L, width: W, height: H, wheelbase: WB, clearance } = def.dims;
  const hw = W / 2, zF = L / 2, zR = -L / 2;
  const bw = hw * 0.94; // ancho de carrocería sin flares
  const materials = {
    base: paint(liv.base), stripe: paint(liv.stripe),
    accent: paint(liv.accent),
    roofMatte: standard(liv.roof, { roughness: 0.75, metalness: 0.05 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#0f1419', roughness: 0.05, metalness: 0.1, clearcoat: 1,
      clearcoatRoughness: 0.06, envMapIntensity: 1.4,
      transparent: true, opacity: 0.94, depthWrite: false }),
    dark: standard('#14181f', { roughness: 0.85, metalness: 0 }),
    carbon: standard('#1b1f26', { roughness: 0.42, metalness: 0.25 }),
    tire: standard('#161616', { roughness: 0.94 }),
    rim: standard('#f4f4f4', { roughness: 0.35, metalness: 0.15 }),
    brake: standard('#9aa0a8', { roughness: 0.32, metalness: 0.75 }),
    lamp: standard('#fff4d6', { emissive: '#fff4d6', emissiveIntensity: 1.6, roughness: 0.1, metalness: 0 }),
    headlamp: standard('#dfe9f2', { emissive: '#cfe4ff', emissiveIntensity: 0.55, roughness: 0.12 }),
    tail: standard('#8f1020', { emissive: '#ff1e1e', emissiveIntensity: 1.0, roughness: 0.1, metalness: 0 }),
    chrome: standard('#c9ced4', { roughness: 0.18, metalness: 0.9 }),
  };
  const group = new THREE.Group(); group.name = def.id;
  const body = new THREE.Group(); body.name = 'chassis_body';
  group.add(body);
  const belt = H * 0.6;

  // Carrocería: morro bajo y redondeado, cadera trasera marcada y
  // cola que cae hacia el portón (sin cubierta plana tipo pick-up).
  body.add(loft([
    { z: zF,        hw: bw * 0.74, tw: bw * 0.48, y0: clearance + 0.1,  y1: H * 0.36, y2: H * 0.44 },
    { z: zF - 0.22, hw: bw * 0.92, tw: bw * 0.68, y0: clearance + 0.01, y1: H * 0.45, y2: H * 0.53 },
    { z: WB / 2 + 0.28, hw: bw * 0.99, tw: bw * 0.8, y0: clearance,     y1: H * 0.54, y2: H * 0.61 },
    { z: WB / 2,    hw: bw,           tw: bw * 0.82, y0: clearance,        y1: belt,     y2: H * 0.64 },
    { z: 0.55,      hw: bw * 0.96, tw: bw * 0.82, y0: clearance,        y1: belt,     y2: H * 0.65 },
    { z: -0.35,     hw: bw * 0.97, tw: bw * 0.83, y0: clearance,        y1: belt,     y2: H * 0.65 },
    { z: -WB / 2 + 0.2, hw: bw * 1.01, tw: bw * 0.84, y0: clearance,     y1: belt,     y2: H * 0.65 },
    { z: -WB / 2,   hw: bw,           tw: bw * 0.82, y0: clearance,        y1: belt,     y2: H * 0.63 },
    { z: zR + 0.3,  hw: bw * 0.94, tw: bw * 0.72, y0: clearance + 0.04, y1: H * 0.55, y2: H * 0.6 },
    { z: zR,        hw: bw * 0.84, tw: bw * 0.58, y0: clearance + 0.16, y1: H * 0.5,  y2: H * 0.56 },
  ], materials.base));
  // Cabina hatchback: el cristal llega hasta el portón trasero con
  // luneta inclinada continua; no queda cubierta trasera plana.
  body.add(loft([
    { z: 1.02,  hw: hw * 0.64, tw: hw * 0.4,  y0: H * 0.6,  y1: H * 0.66, y2: H * 0.7 },
    { z: 0.6,   hw: hw * 0.75, tw: hw * 0.55, y0: H * 0.6,  y1: H * 0.83, y2: H * 0.94 },
    { z: 0.08,  hw: hw * 0.78, tw: hw * 0.59, y0: H * 0.6,  y1: H * 0.89, y2: H * 0.99 },
    { z: -0.55, hw: hw * 0.78, tw: hw * 0.59, y0: H * 0.6,  y1: H * 0.89, y2: H * 0.995 },
    { z: -1.08, hw: hw * 0.76, tw: hw * 0.54, y0: H * 0.6,  y1: H * 0.86, y2: H * 0.95 },
    { z: -1.48, hw: hw * 0.72, tw: hw * 0.46, y0: H * 0.6,  y1: H * 0.8,  y2: H * 0.86 },
    { z: -1.82, hw: hw * 0.66, tw: hw * 0.38, y0: H * 0.6,  y1: H * 0.7,  y2: H * 0.74 },
  ], materials.glass));
  // Techo mate como loft fino que sigue la curva de la cabina,
  // sin losa rectangular que sobresalga por los lados.
  const roof = loft([
    { z: 0.58,  hw: hw * 0.58, tw: hw * 0.5,  y0: H * 0.925, y1: H * 0.94,  y2: H * 0.955 },
    { z: 0.08,  hw: hw * 0.62, tw: hw * 0.55, y0: H * 0.975, y1: H * 0.99,  y2: H * 1.0 },
    { z: -0.55, hw: hw * 0.62, tw: hw * 0.55, y0: H * 0.98,  y1: H * 0.995, y2: H * 1.005 },
    { z: -1.08, hw: hw * 0.57, tw: hw * 0.48, y0: H * 0.935, y1: H * 0.95,  y2: H * 0.965 },
    { z: -1.34, hw: hw * 0.5,  tw: hw * 0.4,  y0: H * 0.885, y1: H * 0.9,   y2: H * 0.915 },
  ], materials.roofMatte);
  roof.name = 'chassis_glass';
  body.add(roof);
  const banner = canvasDecal(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1e1e1e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${h * 0.52}px Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(liv.banner, w / 2, h / 2);
  });
  if (banner) {
    banner.scale.set(W * 0.58, 0.14, 1);
    banner.position.set(0, H * 0.895, 0.72);
    banner.rotation.x = -0.72;
    body.add(banner);
  }
  for (const side of [-1, 1]) {
    // Pilar B negro a ras del cristal y pilar C ancho en color
    // carrocería cerrando la luneta, como en el plano.
    body.add(box(0.025, H * 0.3, 0.07, materials.dark, side * hw * 0.775, H * 0.76, -0.18));
    const cPillar = box(0.035, H * 0.24, 0.2, materials.base,
      side * hw * 0.685, H * 0.72, -1.6);
    cPillar.rotation.x = 0.5; body.add(cPillar);
    // librea lateral por calcomanía entre ejes
    const decal = sideDecal(def, liv);
    if (decal) {
      decal.scale.set(WB * 0.94, 0.72, 1);
      decal.position.set(side * (bw + 0.006), H * 0.42, -0.02);
      decal.rotation.y = side * Math.PI / 2;
      body.add(decal);
    }
    // línea de puerta + manija + espejo pegado a la carrocería
    body.add(box(0.01, H * 0.3, 0.014, materials.dark, side * (bw + 0.002), H * 0.44, 0.52));
    body.add(box(0.01, H * 0.3, 0.014, materials.dark, side * (bw + 0.002), H * 0.44, -0.62));
    body.add(box(0.02, 0.03, 0.16, materials.dark, side * (bw + 0.008), H * 0.57, -0.45));
    const mirror = box(0.14, 0.08, 0.07, materials.base, side * (bw + 0.01), H * 0.69, 0.72);
    mirror.rotation.y = side * -0.12; body.add(mirror);
    body.add(box(0.015, 0.06, 0.055, materials.glass, side * (bw + 0.01), H * 0.69, 0.682));
    body.add(box(0.12, 0.03, 0.04, materials.dark, side * (bw - 0.04), H * 0.655, 0.72));
    // zócalo negro
    body.add(box(0.025, 0.1, WB * 0.88, materials.carbon,
      side * (bw - 0.03), clearance + 0.04, 0));
  }
  // capó: centro mate + emblema (spec) pegados a su inclinación
  const hoodPanel = box(W * 0.36, 0.01, L * 0.26, materials.roofMatte,
    0, H * 0.615, L * 0.3);
  hoodPanel.rotation.x = 0.13; body.add(hoodPanel);
  const emblem = canvasDecal(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = liv.base; ctx.lineWidth = 14;
    ctx.beginPath(); // reloj de arena
    ctx.moveTo(w * 0.28, h * 0.16); ctx.lineTo(w * 0.72, h * 0.16);
    ctx.lineTo(w * 0.38, h * 0.5); ctx.lineTo(w * 0.72, h * 0.84);
    ctx.lineTo(w * 0.28, h * 0.84); ctx.lineTo(w * 0.62, h * 0.5);
    ctx.closePath(); ctx.stroke();
  });
  if (emblem) {
    emblem.scale.set(0.42, 0.42, 1);
    emblem.position.set(0, H * 0.628, L * 0.32);
    emblem.rotation.x = -Math.PI / 2 + 0.1;
    body.add(emblem);
  }
  // dorsal de techo orientado a vista superior (spec)
  const roofPlate = numberPlate(def, 0.44);
  if (roofPlate) {
    roofPlate.position.set(0, H * 1.012, -0.62);
    roofPlate.rotation.x = -Math.PI / 2;
    roofPlate.rotation.z = Math.PI;
    body.add(roofPlate);
  }
  // interior_kit: jaula en acento + 2 buckets con arneses (spec)
  const interior = new THREE.Group(); interior.name = 'interior_kit';
  const tube = (x1, y1, z1, x2, y2, z2) => {
    const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 10),
      materials.accent);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
      b.sub(a).normalize());
    interior.add(m);
  };
  for (const side of [-1, 1]) {
    tube(side * 0.5, H * 0.62, -0.55, side * 0.5, H * 0.9, -0.55);
    tube(side * 0.5, H * 0.9, -0.55, side * 0.48, H * 0.68, 0.72);
    const seat = box(0.46, 0.62, 0.12, materials.dark, side * 0.34, H * 0.72, -0.28, -0.18);
    const base = box(0.46, 0.1, 0.44, materials.dark, side * 0.34, H * 0.6, -0.08);
    interior.add(seat, base);
    for (const s2 of [-1, 1]) {
      interior.add(box(0.07, 0.5, 0.02, materials.accent,
        side * 0.34 + s2 * 0.11, H * 0.74, -0.2, -0.18));
    }
  }
  tube(-0.5, H * 0.9, -0.55, 0.5, H * 0.9, -0.55);
  body.add(interior);
  // Frente integrado: paragolpes envolvente, parrilla trapezoidal
  // hundida y faros rasgados con carcasa oscura, como el plano.
  const bumper = box(W * 0.84, H * 0.26, 0.16, materials.base, 0, H * 0.28, zF - 0.07);
  bumper.rotation.x = 0.06; body.add(bumper);
  const grille = box(W * 0.5, H * 0.16, 0.05, materials.dark, 0, H * 0.22, zF + 0.005);
  grille.rotation.x = 0.1; body.add(grille);
  body.add(box(W * 0.44, 0.025, 0.02, materials.carbon, 0, H * 0.3, zF + 0.03));
  // splitter pegado al paragolpes, sin flotar bajo el morro
  body.add(box(W * 0.78, 0.03, 0.3, materials.carbon, 0, clearance - 0.015, zF - 0.08));
  body.add(box(W * 0.72, H * 0.09, 0.1, materials.carbon, 0, clearance + 0.03, zF - 0.06));
  for (const side of [-1, 1]) {
    const housing = box(W * 0.23, H * 0.075, 0.07, materials.dark,
      side * W * 0.315, H * 0.5, zF - 0.1);
    housing.rotation.set(-0.12, side * 0.28, side * -0.03); body.add(housing);
    const head = box(W * 0.19, H * 0.045, 0.03, materials.headlamp,
      side * W * 0.315, H * 0.5, zF - 0.065);
    head.rotation.set(-0.12, side * 0.28, side * -0.03); body.add(head);
    const intake = box(W * 0.15, H * 0.12, 0.05, materials.dark,
      side * W * 0.35, H * 0.24, zF - 0.005);
    intake.rotation.y = side * 0.18; body.add(intake);
    const canard = box(0.16, 0.018, 0.22, materials.carbon,
      side * (hw - 0.09), H * 0.2, zF - 0.04);
    canard.rotation.z = side * -0.18; body.add(canard);
  }
  // Pod de 4 faros auxiliares: carcasas redondas individuales sobre
  // una base baja, apoyado en el morro (no una losa rectangular).
  const pod = new THREE.Group();
  pod.position.set(0, H * 0.47, zF - 0.02);
  pod.rotation.x = -0.1;
  pod.add(box(W * 0.46, 0.05, 0.12, materials.carbon, 0, -0.085, -0.01));
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * W * 0.115;
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.08, 0.11, 24), materials.carbon);
    shell.rotation.x = Math.PI / 2; shell.position.set(x, 0, 0);
    shell.castShadow = true; pod.add(shell);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 28), materials.dark);
    ring.position.set(x, 0, 0.056); pod.add(ring);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.076, 0.03, 24), materials.lamp);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(x, 0, 0.05);
    pod.add(lamp);
  }
  body.add(pod);
  // Cola hatchback: alerón doble plano naciendo del borde del
  // portón (a la altura del techo, no flotando sobre una cubierta),
  // barra de luces negra continua y difusor con escapes.
  const wingTop = box(W * 0.8, 0.03, 0.34, materials.carbon, 0, H * 0.945, zR + 0.14);
  wingTop.rotation.x = -0.16; body.add(wingTop);
  const wingLow = box(W * 0.76, 0.025, 0.24, materials.carbon, 0, H * 0.845, zR + 0.13);
  wingLow.rotation.x = -0.16; body.add(wingLow);
  for (const side of [-1, 1]) {
    const endplate = box(0.025, H * 0.11, 0.36, materials.carbon,
      side * W * 0.4, H * 0.9, zR + 0.14);
    endplate.rotation.x = -0.1; body.add(endplate);
    const support = box(0.045, H * 0.16, 0.07, materials.dark,
      side * W * 0.24, H * 0.8, zR + 0.22);
    support.rotation.x = 0.45; body.add(support);
    const exhaust = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.047, 0.15, 18), materials.chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * W * 0.22, clearance + 0.09, zR - 0.02);
    body.add(exhaust);
  }
  // portón inclinado + barra de luces negra con extremos rojos
  const tailgate = box(W * 0.8, H * 0.3, 0.08, materials.base, 0, H * 0.44, zR + 0.02);
  tailgate.rotation.x = 0.1; body.add(tailgate);
  body.add(box(W * 0.78, H * 0.075, 0.04, materials.dark, 0, H * 0.585, zR - 0.01));
  for (const side of [-1, 1]) {
    const tailLamp = box(W * 0.24, H * 0.055, 0.045, materials.tail,
      side * W * 0.26, H * 0.585, zR - 0.015);
    tailLamp.rotation.y = side * -0.08; body.add(tailLamp);
  }
  body.add(box(W * 0.76, H * 0.15, 0.12, materials.carbon, 0, clearance + 0.1, zR + 0.03));
  for (let i = 0; i < 5; i++) {
    body.add(box(0.022, H * 0.12, 0.18, materials.dark,
      (i - 2) * W * 0.13, clearance + 0.09, zR - 0.01, 0.16));
  }
  const rearPlate = numberPlate(def, 0.36);
  if (rearPlate) {
    rearPlate.position.set(0, H * 0.4, zR - 0.035);
    rearPlate.rotation.y = Math.PI;
    body.add(rearPlate);
  }
  // Techo: toma de aire perfilada + aleta
  const scoop = box(W * 0.2, 0.045, 0.3, materials.carbon, 0, H * 1.005, 0.18, -0.04);
  body.add(scoop);
  body.add(box(W * 0.17, 0.03, 0.025, materials.dark, 0, H * 1.01, 0.335));
  // Ruedas, pasos ensanchados y faldones
  const wheels = {}, r = def.dims.tireDiameter / 2;
  const zFrontAxle = L / 2 - def.dims.overhangFront;   // +1.2775 en el Hot Hatch
  const zRearAxle = -(L / 2 - def.dims.overhangRear);  // -1.2825
  const positions = {
    fl: [-def.dims.halfTrack, zFrontAxle], fr: [def.dims.halfTrack, zFrontAxle],
    rl: [-def.dims.halfTrack, zRearAxle], rr: [def.dims.halfTrack, zRearAxle],
  };
  const nodeNames = { fl: 'wheel_FL', fr: 'wheel_FR', rl: 'wheel_RL', rr: 'wheel_RR' };
  for (const [key, [x, z]] of Object.entries(positions)) {
    const side = Math.sign(x);
    const liner = new THREE.Mesh(new THREE.CircleGeometry(r * 1.13, 32), materials.dark);
    liner.position.set(side * (bw + 0.004), r, z);
    liner.rotation.y = side * Math.PI / 2;
    body.add(liner);
    const flare = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.1, 0.042, 8, 24, Math.PI), materials.base);
    flare.position.set(side * (hw - 0.01), r, z);
    flare.rotation.y = Math.PI / 2;
    flare.scale.set(1, 1, 1.45);
    flare.castShadow = true;
    body.add(flare);
    body.add(box(0.27, 0.3, 0.035, materials.accent,
      x, 0.22, z - def.dims.tireDiameter * 0.6));
    const wheel = makeWheel(def, materials);
    wheel.steer.name = nodeNames[key];
    wheel.steer.position.set(x, r, z);
    group.add(wheel.steer);
    wheels[key] = wheel;
  }
  return { group, body, wheels, materials, livery: liv };
}
