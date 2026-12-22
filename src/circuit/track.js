// Muestrea un TrackDef a ~1 m para dibujarlo: centro, normal lateral, ancho,
// bermas, peralte y ramales. La física no usa esto; usa la ruta del mapa, que
// sale de la misma curva y los mismos perfiles.
//
// Convención del TrackDef: d>0 es el lado izquierdo y el peralte positivo lo
// levanta. El ramal mide su `s` como progreso equivalente del bucle principal.
import {CatmullRomCurve3,Vector3} from 'three'
import {profileAt,shoulderAt} from '../maps/profile.js'

function sampleCurve(curve,count,closed){
  const out=[]
  for(let i=0;i<(closed?count:count+1);i++){
    const u=i/count
    const pos=curve.getPointAt(Math.min(u,1))
    const tan=curve.getTangentAt(Math.min(u,1))
    tan.y=0;tan.normalize()
    out.push({u,pos,tan})
  }
  return out
}
function slopes(samples,closed){
  const n=samples.length
  for(let i=0;i<n;i++){
    const a=samples[closed?(i-1+n)%n:Math.max(i-1,0)]
    const b=samples[closed?(i+1)%n:Math.min(i+1,n-1)]
    samples[i].slope=(b.y-a.y)/(Math.hypot(b.x-a.x,b.z-a.z)||1)
  }
}
const curveOf=(points,closed)=>new CatmullRomCurve3(points.map(p=>new Vector3(p.x,p.y,p.z)),closed,'centripetal')
const inRange=(list,u,side)=>(list??[]).some(c=>u>=c.from&&u<c.to&&(c.side===0||c.side===side))

function bakeMain(def){
  const curve=curveOf(def.controlPoints,def.closed)
  const length=curve.getLength()
  const samples=sampleCurve(curve,Math.round(length),def.closed).map(({u,pos,tan})=>({
    s:u*length,x:pos.x,y:pos.y,z:pos.z,tx:tan.x,tz:tan.z,nx:tan.z,nz:-tan.x,
    halfWidth:profileAt(def.widthProfile,u,'width',def.width)/2,
    surface:(def.surfaces??[]).find(r=>u>=r.from&&u<r.to)?.surface??'asphalt',
    shoulder:def.shoulder?.width??0,
    shoulderNeg:shoulderAt(def,u,-1),shoulderPos:shoulderAt(def,u,1),
    banking:Math.atan(profileAt(def.bankingProfile,u,'percent',0)/100),slope:0,
    curbNeg:inRange(def.curbs,u,-1),curbPos:inRange(def.curbs,u,1),seg:'main',
    heading:Math.atan2(tan.x,tan.z)
  }))
  slopes(samples,def.closed)
  return {length,samples}
}
function bakeBranch(def,branch,mainLength){
  const curve=curveOf(branch.controlPoints,false)
  const length=curve.getLength()
  const splitS=branch.splitAt*mainLength,mergeS=branch.mergeAt*mainLength
  const shoulder=def.shoulder?.width??0
  const samples=sampleCurve(curve,Math.max(8,Math.round(length)),false).map(({u,pos,tan})=>({
    s:splitS+u*(mergeS-splitS),sLocal:u*length,
    x:pos.x,y:pos.y,z:pos.z,tx:tan.x,tz:tan.z,nx:tan.z,nz:-tan.x,
    halfWidth:branch.width/2,surface:branch.surface??'asphalt',
    shoulder,shoulderNeg:shoulder,shoulderPos:shoulder,banking:0,slope:0,
    curbNeg:false,curbPos:false,seg:branch.id,heading:Math.atan2(tan.x,tan.z)
  }))
  slopes(samples,false)
  return {id:branch.id,length,samples,splitS,mergeS,width:branch.width}
}

export class Track{
  // `grid` son las casillas de salida {s,d}; las pone quien conoce la carrera.
  constructor(def,{grid=[]}={}){
    const {length,samples}=bakeMain(def)
    Object.assign(this,{def,length,samples,closed:def.closed,
      branches:(def.branches??[]).map(b=>bakeBranch(def,b,length)),startGrid:grid})
  }
  sampleAt(s){
    const n=this.samples.length
    const wrapped=((s%this.length)+this.length)%this.length
    return this.samples[Math.floor(wrapped/this.length*n)%n]
  }
  pointAt(s,d=0){
    const m=this.sampleAt(s)
    return {x:m.x+m.nx*d,y:m.y,z:m.z+m.nz*d,heading:m.heading}
  }
  branchById(id){return this.branches.find(b=>b.id===id)}
  gridSlot(i){
    const slot=this.startGrid[i]
    return {...this.pointAt(slot.s,slot.d),s:slot.s,d:slot.d}
  }
}
