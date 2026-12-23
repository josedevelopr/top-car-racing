// Cambio de camino en las narices de un ramal. El auto conserva su posición y su
// rumbo en el mundo: solo cambian las coordenadas en las que se le mide.
import {Vector3} from 'three'
import {forkRoad,mainRoad,STAGE,clamp,smooth} from './route.js'

const p=new Vector3(),q=new Vector3()

// Anticipación de curva de la cámara de persecución, tal como la calcula ella.
const lead=(road,d,vel)=>road.heading(d+12+smooth(2,70,Math.abs(vel))*8)-road.heading(d)

function shift(s,delta,leadDelta=0){
  s.yaw+=delta
  if(s.camYaw!=null){
    s.camYaw+=delta
    // La cámara de persecución mezcla rumbo del camino y camYaw (0,42): al
    // cambiar de ramal los dos rumbos difieren ~21° y sin compensar la
    // cámara saltaba ~12° en un cuadro, con el auto barriéndose del
    // historial temporal. El offset cancela el salto y se deshace solo.
    s.camOffset=(s.camOffset||0)+delta*.58
    // A la salida pasa lo mismo con la anticipación de curva: el ramal viene
    // girando para reincorporarse y la vía principal va recta, así que la
    // mirada saltaba ~1,4° de golpe. Se compensa igual y se deshace solo.
    s.camLead=(s.camLead||0)+leadDelta
  }
}
// Deja el auto dentro del corredor de destino, por si estaba rozando un muro.
function settle(s,road){
  s.l=clamp(s.l,1-road.walls(s.d,-1),road.walls(s.d,1)-1)
}
function toFork(s,u){
  const f=forkRoad,a=mainRoad.heading(s.d),before=lead(mainRoad,s.d,s.vel)
  mainRoad.roadPoint(s.d,s.l,0,p)
  const d=s.d-u+f.split+f.back(f.nearestMetre(p)),b=f.heading(d)
  f.roadPoint(d,0,0,q)
  s.d=d
  s.l=(p.x-q.x)*Math.cos(b)+(p.z-q.z)*Math.sin(b)
  shift(s,a-b,before-lead(f,d,s.vel))
  s.alt=1
  settle(s,f)
}
function toMain(s){
  const a=forkRoad.heading(s.d),before=lead(forkRoad,s.d,s.vel)
  forkRoad.roadPoint(s.d,s.l,0,p)
  let d=s.d
  for(let i=0;i<3;i++){
    const h=mainRoad.heading(d)
    mainRoad.roadPoint(d,0,0,q)
    d+=(p.x-q.x)*Math.sin(h)-(p.z-q.z)*Math.cos(h)
  }
  const b=mainRoad.heading(d)
  mainRoad.roadPoint(d,0,0,q)
  s.d=d
  s.l=(p.x-q.x)*Math.cos(b)+(p.z-q.z)*Math.sin(b)
  shift(s,a-b,before-lead(mainRoad,d,s.vel))
  s.alt=0
  settle(s,mainRoad)
}

/** Se llama tras mover un auto: toma el ramal o vuelve a la vía principal. */
export function steerRoute(s){
  const f=forkRoad
  if(!f)return
  const u=((s.d%STAGE)+STAGE)%STAGE
  // En las bocas los dos caminos son uno: el auto es del eje más cercano.
  const half=()=>Math.abs(f.offset(u))*.5+.6
  if(!s.alt){
    if(u>f.split&&u<f.noseOut+9&&Math.abs(f.offset(u))>5&&s.l*f.side>half())toFork(s,u)
  }else{
    if(u<f.split||u>=f.merge-8)toMain(s)
    else if((u<f.noseOut||u>f.noseIn)&&s.l*f.side<-half())toMain(s)
  }
}
