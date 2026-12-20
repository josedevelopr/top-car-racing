/**
 * Flota de 6 autos (biblia de diseño + ficha técnica). Fuente de verdad
 * de números: docs/vehiculos-y-balance.md. Medidas en metros.
 * El Hot Hatch es el primer auto implementado; el resto ya tiene datos
 * para que el builder procedural los genere sin tocar código.
 */
const dna={lightPod:4,mudflaps:true,rollCage:true,windshieldBanner:true,doorNumber:true};
export const VEHICLES=[
 {id:'hot-hatch',name:'El Hot Hatch',number:7,carClass:'Compact',
  dims:{length:3.995,width:1.875,height:1.465,wheelbase:2.56,overhangFront:0.72,overhangRear:0.715,clearance:0.14,tireDiameter:0.66,tireWidth:0.245,halfTrack:0.797},
  tiers:{maxSpeed:3,acceleration:4,braking:3,handling:4,grip:4,driftControl:4,nitroCapacity:3},
  palette:{base:'#f4f4f0',stripe:'#00916e',accent:'#d7263d'},dna},
 {id:'coupe-ligero',name:'El Coupé Ligero',number:3,carClass:'Sport',
  dims:{length:4.05,width:1.82,height:1.32,wheelbase:2.5,overhangFront:0.78,overhangRear:0.77,clearance:0.12,tireDiameter:0.64,tireWidth:0.235,halfTrack:0.79},
  tiers:{maxSpeed:3,acceleration:3,braking:4,handling:5,grip:4,driftControl:3,nitroCapacity:3},
  palette:{base:'#f4f4f0',stripe:'#1450a0',accent:'#d7263d'},dna},
 {id:'gt-europeo',name:'El GT Europeo',number:5,carClass:'Sport',
  dims:{length:4.45,width:1.9,height:1.3,wheelbase:2.7,overhangFront:0.9,overhangRear:0.85,clearance:0.11,tireDiameter:0.68,tireWidth:0.265,halfTrack:0.82},
  tiers:{maxSpeed:5,acceleration:3,braking:3,handling:3,grip:3,driftControl:5,nitroCapacity:4},
  palette:{base:'#d7263d',stripe:'#f4f4f0',accent:'#14181f'},dna},
 {id:'sedan-turbo-awd',name:'El Sedán Turbo AWD',number:9,carClass:'Rally',
  dims:{length:4.55,width:1.88,height:1.42,wheelbase:2.72,overhangFront:0.93,overhangRear:0.9,clearance:0.14,tireDiameter:0.67,tireWidth:0.255,halfTrack:0.81},
  tiers:{maxSpeed:4,acceleration:4,braking:4,handling:3,grip:5,driftControl:3,nitroCapacity:3},
  palette:{base:'#1450a0',stripe:'#f4f4f0',accent:'#f2b705'},dna},
 {id:'muscle-rally',name:'El Muscle Car de Rally',number:12,carClass:'Muscle',
  dims:{length:4.75,width:1.96,height:1.36,wheelbase:2.85,overhangFront:0.98,overhangRear:0.92,clearance:0.13,tireDiameter:0.7,tireWidth:0.285,halfTrack:0.85},
  tiers:{maxSpeed:4,acceleration:5,braking:2,handling:2,grip:3,driftControl:4,nitroCapacity:5},
  palette:{base:'#f2b705',stripe:'#14181f',accent:'#d7263d'},dna},
 {id:'superauto-cuna',name:'El Superauto en Cuña',number:2,carClass:'Sport',
  dims:{length:4.3,width:1.98,height:1.18,wheelbase:2.65,overhangFront:0.85,overhangRear:0.8,clearance:0.1,tireDiameter:0.68,tireWidth:0.29,halfTrack:0.86},
  tiers:{maxSpeed:5,acceleration:5,braking:4,handling:4,grip:4,driftControl:2,nitroCapacity:4},
  palette:{base:'#14181f',stripe:'#f2b705',accent:'#d7263d'},dna},
];
export const vehicleById=(id)=>VEHICLES.find((v)=>v.id===id)??VEHICLES[0];
