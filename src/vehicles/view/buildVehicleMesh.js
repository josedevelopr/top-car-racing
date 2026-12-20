import * as THREE from 'three';
/**
 * Builder procedural v0 (silueta + ADN común de la biblia) para los 6
 * autos desde su VehicleDef. La v1 (paneles, estaciones, librea por
 * máscara RGB) reemplaza el interior de esta función sin cambiar la
 * interfaz: {group, body, wheels:{fl,fr,rl,rr}} con pivotes de dirección
 * delanteros y giro independiente por rueda.
 */
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:0.42,metalness:0.08,...opts});
function box(w,h,d,material,x=0,y=0,z=0,rx=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;return m;
}
function makeWheel(def,materials){
  const r=def.dims.tireDiameter/2,w=def.dims.tireWidth;
  const steer=new THREE.Group();const spin=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,28),materials.tire);
  tire.rotation.z=Math.PI/2;tire.castShadow=true;
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(r*0.58,r*0.58,w+0.012,18),materials.rim);
  rim.rotation.z=Math.PI/2;
  spin.add(tire,rim);steer.add(spin);
  return {steer,spin};
}
export function buildVehicleMesh(def){
  const {length:L,width:W,height:H,wheelbase:WB,clearance}=def.dims;
  const materials={
    base:mat(def.palette.base,{roughness:0.3,metalness:0.12}),
    stripe:mat(def.palette.stripe,{roughness:0.32}),
    accent:mat(def.palette.accent,{roughness:0.4}),
    glass:mat('#10161f',{roughness:0.12,metalness:0.35}),
    dark:mat('#14181f',{roughness:0.7}),
    tire:mat('#151515',{roughness:0.92}),
    rim:mat('#f4f4f4',{roughness:0.35,metalness:0.25}),
    lamp:mat('#fff6d8',{emissive:'#ffedb0',emissiveIntensity:1.6}),
    tail:mat('#8f1020',{emissive:'#c1122a',emissiveIntensity:0.9}),
  };
  const group=new THREE.Group();const body=new THREE.Group();group.add(body);
  const beltY=clearance+H*0.34;
  body.add(box(W*0.96,H*0.34,L*0.98,materials.base,0,beltY,0));                 // carrocería baja
  body.add(box(W*0.9,H*0.2,L*0.3,materials.base,0,beltY+H*0.14,L*0.31,-0.1));    // morro
  body.add(box(W*0.78,H*0.36,L*0.46,materials.glass,0,beltY+H*0.32,-L*0.04));   // cabina
  body.add(box(W*0.82,H*0.07,L*0.4,materials.base,0,beltY+H*0.53,-L*0.05));     // techo
  body.add(box(W*0.2,0.035,L*0.86,materials.stripe,-W*0.16,beltY+H*0.19,0));    // franjas
  body.add(box(W*0.2,0.035,L*0.86,materials.stripe,W*0.16,beltY+H*0.19,0));
  body.add(box(W*0.72,H*0.2,0.06,materials.dark,0,beltY,L*0.5));                // parrilla
  body.add(box(W*0.8,H*0.12,0.06,materials.tail,0,beltY+H*0.1,-L*0.5));         // luces traseras
  // ADN común: pod de 4 faros auxiliares
  const pod=new THREE.Group();pod.position.set(0,beltY+H*0.12,L*0.52);
  pod.add(box(W*0.62,H*0.2,0.09,materials.dark));
  for(let i=0;i<4;i++){
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.085,0.05,20),materials.lamp);
    lamp.rotation.x=Math.PI/2;lamp.position.set((i-1.5)*W*0.16,0,0.06);pod.add(lamp);
  }
  body.add(pod);
  // alerón trasero doble plano + toma de techo + espejos
  body.add(box(W*0.86,0.045,0.3,materials.dark,0,H*0.98,-L*0.47,-0.12));
  body.add(box(W*0.86,0.04,0.22,materials.accent,0,H*0.86,-L*0.48,-0.12));
  body.add(box(0.06,H*0.24,0.08,materials.dark,-W*0.32,H*0.82,-L*0.46));
  body.add(box(0.06,H*0.24,0.08,materials.dark,W*0.32,H*0.82,-L*0.46));
  body.add(box(W*0.3,0.09,L*0.16,materials.dark,0,H*0.99,L*0.08));
  body.add(box(0.16,0.09,0.06,materials.accent,-W*0.52,beltY+H*0.3,L*0.16));
  body.add(box(0.16,0.09,0.06,materials.accent,W*0.52,beltY+H*0.3,L*0.16));
  // pasos de rueda ensanchados + faldones guardabarros
  const wheels={};const r=def.dims.tireDiameter/2;
  const positions={fl:[-def.dims.halfTrack,WB/2],fr:[def.dims.halfTrack,WB/2],
    rl:[-def.dims.halfTrack,-WB/2],rr:[def.dims.halfTrack,-WB/2]};
  for(const [key,[x,z]] of Object.entries(positions)){
    body.add(box(0.14,H*0.3,def.dims.tireDiameter*1.18,materials.base,
      Math.sign(x)*(W/2-0.02),r+0.08,z));
    body.add(box(0.3,0.34,0.04,materials.accent,x,0.24,z-def.dims.tireDiameter*0.62));
    const wheel=makeWheel(def,materials);
    wheel.steer.position.set(x,r,z);group.add(wheel.steer);wheels[key]=wheel;
  }
  return {group,body,wheels,materials};
}
