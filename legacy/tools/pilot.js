// @ts-nocheck — arnés headless: un piloto de persecución pura da una vuelta.
/**
 * Piloto de persecución pura sobre la simulación real. Recorre una vuelta con VehicleController + Track + clampToTrack y reporta tiempo, toques de muro y desviación máxima.
 * No es la IA de carrera: comprueba que el mapa se puede conducir de
 * principio a fin por cada ruta (lo usan tools/drive-lap.js y los tests).
 */
import {trackDefById} from '../src/tracks/registry.js';
import {Track} from '../src/tracks/Track.js';
import {vehicleById} from '../src/data/vehicles/index.js';
import {deriveParams} from '../src/vehicles/deriveParams.js';
import {VehicleController} from '../src/vehicles/VehicleController.js';
import {clampToTrack} from '../src/physics/Collision.js';
import {neutralInput} from '../src/input/InputManager.js';
import {angleDelta,clamp} from '../src/core/math.js';
export function driveLap(trackId='pacific-coast',route='a',carId='hot-hatch'){
const track=new Track(trackDefById(trackId));
const def=vehicleById(carId);
const ctl=new VehicleController(def,deriveParams(def));
/** Camino a seguir: la principal, con la Ruta B sustituyendo el tramo A. */
function buildPath(){
  const main=track.samples.map((m)=>({x:m.x,z:m.z,s:m.s}));
  if(route!=='b'||!track.branches.length)return main;
  const b=track.branches[0];
  return [...main.filter((p)=>p.s<b.splitS),...b.samples.map((m)=>({x:m.x,z:m.z,s:m.s})),
    ...main.filter((p)=>p.s>b.mergeS)];
}
const path=buildPath();
const slot=track.gridSlot(0);
const st=ctl.createState('pilot',{x:slot.x,z:slot.z,heading:slot.heading,s:slot.s,d:slot.d});
let proj=track.project(st.x,st.z),idx=path.reduce((a,p,i)=>(Math.hypot(p.x-st.x,p.z-st.z)<a[0]?[Math.hypot(p.x-st.x,p.z-st.z),i]:a),[1e9,0])[1];
const dt=1/120;let t=0,laps=0,walls=0,maxD=0,off=0,prevS=proj.s,crossed=true,slowT=0;
const maxT=420;let stuckAt=null;
const curvAt=(i,span)=>{const a=path[i%path.length],b=path[(i+span)%path.length],c=path[(i+2*span)%path.length];
  const h1=Math.atan2(b.x-a.x,b.z-a.z),h2=Math.atan2(c.x-b.x,c.z-b.z);
  return Math.abs(angleDelta(h1,h2))/(Math.hypot(c.x-a.x,c.z-a.z)/2+1e-6);};
while(t<maxT&&laps<1){
  // índice del camino más cercano (avance monótono)
  let best=1e9;for(let k=-6;k<=30;k++){const j=(idx+k+path.length)%path.length,p=path[j];
    const d=(p.x-st.x)**2+(p.z-st.z)**2;if(d<best){best=d;idx=j;}}
  const look=clamp(6+st.vf*0.55,8,34);
  let j=idx,acc=0;while(acc<look){const a=path[j%path.length],b=path[(j+1)%path.length];acc+=Math.hypot(b.x-a.x,b.z-a.z);j++;}
  const tg=path[j%path.length];
  const err=angleDelta(st.heading,Math.atan2(tg.x-st.x,tg.z-st.z));
  const k=Math.max(curvAt(idx+6,10),curvAt(idx+Math.round(st.vf*1.2),10));
  const vTarget=clamp(Math.sqrt(9.5/Math.max(k,1e-4)),9,def.maxSpeed??55);
  const input={...neutralInput(),steer:clamp(err*2.6,-1,1),
    throttle:st.vf<vTarget?1:0,brake:st.vf>vTarget+2?clamp((st.vf-vTarget)/12,0.3,1):0};
  ctl.step(st,input,proj.info,dt);
  proj=track.project(st.x,st.z,proj.index,proj.seg);
  if(clampToTrack(st,track,def,proj))walls++;
  st.s=proj.s;st.d=proj.d;maxD=Math.max(maxD,Math.abs(proj.d));
  if(proj.offTrack)off+=dt;
  if(st.vf<2)slowT+=dt;else slowT=0;
  if(prevS>track.length*0.85&&proj.s<track.length*0.15){if(crossed)laps++;crossed=true;}
  prevS=proj.s;t+=dt;
  if(slowT>6){stuckAt=+proj.s.toFixed(0);break;}
}
return ({stuckAt,track:trackId,route,car:carId,lapTime:+t.toFixed(1),completed:laps>=1,
  wallHitSteps:walls,secondsOffAsphalt:+off.toFixed(1),maxLateralOffset:+maxD.toFixed(1),
  avgSpeedKmh:+((track.length/t)*3.6).toFixed(0)});
}
