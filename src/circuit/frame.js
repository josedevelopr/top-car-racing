// Geometría del circuito sobre la misma curva que usa la física (route.js): lo
// que se ve y lo que choca salen de los mismos números.
//
// Coordenadas: `s` es la distancia sobre la vuelta y `l` el desplazamiento
// lateral, con l>0 a la DERECHA (convención de la simulación). El TrackDef
// mide al revés (d>0 es la izquierda); `side` de sus datos se invierte aquí.
import {CatmullRomCurve3,Vector3} from 'three'
import {activeMap} from '../maps/registry.js'
import {roadPoint,heading,bank} from '../route.js'

export const map=activeMap
export const def=activeMap.circuit
export const lap=activeMap.loop.lap
export const wrap=s=>((s%lap)+lap)%lap
export const atU=u=>u*lap

export const at=(s,l=0,h=0,out=new Vector3())=>roadPoint(wrap(s),l,h,out)
export const forward=s=>{const a=heading(wrap(s));return new Vector3(Math.sin(a),0,-Math.cos(a))}
export const right=s=>{const a=heading(wrap(s));return new Vector3(Math.cos(a),0,Math.sin(a))}
export const half=s=>map.road.half(wrap(s))
export const rail=(s,side)=>map.road.rail(wrap(s),side)
export const tilt=s=>bank(wrap(s))
/** Ángulo de guiñada para orientar un objeto que mira hacia delante (+z local). */
export const yaw=s=>{const f=forward(s);return Math.atan2(f.x,f.z)}

const inRange=(list,u,side)=>(list??[]).some(c=>u>=c.from&&u<c.to&&(c.side===0||c.side===side))
/** ¿Hay piano en el lado dado? `side` en convención de simulación (+1 derecha). */
export const curbAt=(s,side)=>inRange(def.curbs,wrap(s)/lap,-side)

/** Curvatura con signo (+ gira a la derecha), suavizada sobre `span` metros. */
export function bend(s,span=12){
  const a=heading(wrap(s-span)),b=heading(wrap(s+span))
  return Math.atan2(Math.sin(b-a),Math.cos(b-a))/(2*span)
}

/** Desplazamiento de la trazada de carrera: abre antes de la curva y toca el vértice. */
export function racingLine(s){
  const apex=bend(s,8),entry=bend(s+38,18),exit=bend(s-38,18)
  const room=half(s)-2.2
  const v=apex*60-(entry+exit)*26
  return Math.max(-room,Math.min(room,v*room))
}

// Ramales (Ruta B): polilínea muestreada a ~1,5 m con su ancho.
export const branches=(def.branches??[]).map(b=>{
  const curve=new CatmullRomCurve3(b.controlPoints.map(p=>new Vector3(p.x,p.y,p.z)),false,'centripetal')
  const length=curve.getLength(),count=Math.round(length/1.5)
  const points=Array.from({length:count+1},(_,i)=>{
    const p=curve.getPointAt(i/count),t=curve.getTangentAt(i/count)
    t.y=0;t.normalize()
    return {s:length*i/count,p,t,n:new Vector3(-t.z,0,t.x)} // n apunta a la derecha
  })
  return {id:b.id,length,width:b.width,split:b.splitAt*lap,merge:b.mergeAt*lap,points}
})

// Rejilla espacial de la vuelta y de los ramales para preguntar "¿a qué
// distancia está la pista de este punto del mundo?" sin recorrerlo todo.
const CELL=24
const grid=new Map()
const key=(x,z)=>(Math.floor(x/CELL)+512)*4096+Math.floor(z/CELL)+512
function put(x,z,entry){
  const k=key(x,z)
  let list=grid.get(k)
  if(!list)grid.set(k,list=[])
  list.push(entry)
}
export const samples=[]
for(let s=0;s<lap;s+=2){
  const p=at(s),r=right(s),h=half(s)
  const sample={s,x:p.x,y:p.y,z:p.z,rx:r.x,rz:r.z,half:h,
    reach:[rail(s,-1),rail(s,1)],bank:tilt(s)}
  samples.push(sample)
  put(p.x,p.z,sample)
}
for(const b of branches)for(const q of b.points){
  put(q.p.x,q.p.z,{s:-1,x:q.p.x,y:q.p.y,z:q.p.z,rx:q.n.x,rz:q.n.z,half:b.width/2,
    reach:[b.width/2+2.6,b.width/2+2.6],bank:0})
}

/**
 * Muestra de pista más cercana a (x,z): `edge` es la distancia desde el muro
 * (negativa dentro del corredor), `y` la cota de la calzada en ese punto.
 */
export function nearest(x,z,radius=3){
  let best=null,score=Infinity
  const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL)
  for(let i=cx-radius;i<=cx+radius;i++)for(let j=cz-radius;j<=cz+radius;j++){
    const list=grid.get((i+512)*4096+j+512)
    if(!list)continue
    for(const q of list){
      const dx=x-q.x,dz=z-q.z
      const l=dx*q.rx+dz*q.rz,along=dx*-q.rz+dz*q.rx
      const reach=l>0?q.reach[1]:q.reach[0]
      const d=Math.hypot(Math.max(0,Math.abs(l)-reach),Math.max(0,Math.abs(along)-1.2))
      const inside=Math.abs(l)-reach
      const e=d>0?d:inside
      if(e<score){score=e;best={edge:e,l,y:q.y+Math.max(-reach,Math.min(reach,l))*q.bank,s:q.s,half:q.half}}
    }
  }
  return best??{edge:radius*CELL,l:0,y:10,s:-1,half:8}
}
