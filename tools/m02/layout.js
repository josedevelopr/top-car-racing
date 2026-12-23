// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Layout del M02 Red Canyon (Blueprint A) trazado sobre el plano.
 *
 * Los vértices están en píxeles de `docs/mapas/M02/vista-aerea-tipo-plano.jpeg`
 * (2688×1512). Cada vértice lleva un radio de empalme en METROS: el trazado son
 * rectas y arcos exactos, así los radios de la especificación (Curva del Silo
 * R≈40, horquilla R=14, curva final R≈52) salen por construcción. La escala
 * px/m se ajusta para que la vuelta por la Ruta A mida ≈2 980 m.
 *
 * Sin espejo: mundo x este, z sur (como la imagen) y giro positivo a la derecha.
 * El sentido es el de las flechas del plano: la recta sube al norte, la Curva
 * del Silo gira a la derecha y el puente se cruza hacia el oeste.
 */
export const START_PX={x:430,y:1075}
export const TARGET_LENGTH=2980

// [id, x px, y px, radio m]. Orden = sentido de marcha.
export const MAIN=[
  ['start',430,1075,0],
  ['silo',430,117,40],      // Curva del Silo, a la derecha
  ['a1',1288,500,165],      // arco amplio de la Ruta A (cañón)
  ['a2',1808,120,75],
  ['a3',1970,120,60],       // alto del cañón, vuelve al sur
  ['hp',2136,696,14],       // horquilla técnica R=14
  ['s3',1836,1080,30],      // bajada -11% y contracurva
  ['u1',2390,1080,40],      // zona de derrape: media vuelta
  ['u2',2390,1272,40],
  ['br',1330,1173,150],     // salida del puente hacia la recta de polvo
  ['final',430,1315,52]     // curva final hacia la recta de meta
]

// Puntos que fijan el ramal (Ruta B) en el plano. El plano baja el ramal más al
// sur y lo alarga; aquí se recoge en una V para que quede ≈35 m más corto que el
// cañón, como pide la especificación («recorte más directo»), y los dos caminos
// sigan separados ≥30 m para que entre ellos quepa el macizo de roca.
export const BRANCH_GUIDES={
  entry:{through:[945,520],heading:135,radius:55},   // sale a la derecha del cañón
  low:null,                                          // sin tramo sur intermedio
  tunnel:{through:[1344,560],heading:67,radius:80},  // galería minera, recta
  // La galería gira lejos de la principal y entra en ángulo suave, como un
  // carril de incorporación: así en la nariz ambos caminos van casi a la par.
  merge:{through:[2060,480],angle:28,turn:40,radius:60}
}
// Bocas del túnel en metros de la Ruta B. La boca va adelantada respecto al
// plano para que se vea desde la bifurcación, como en la imagen del sector 2.
export const TUNNEL_M=[124,293]
// Apoyos del puente, por x en el plano.
export const BRIDGE_X=[1945,1540]

const D=Math.PI/180
export const dirOf=heading=>({x:Math.sin(heading*D),z:-Math.cos(heading*D)})
export const headingOf=(dx,dz)=>(Math.atan2(dx,-dz)/D+360)%360

/** Intersección de dos rectas dadas por punto y rumbo (grados). */
export function cross(p,h,q,k){
  const a=dirOf(h),b=dirOf(k)
  const den=a.x*b.z-a.z*b.x
  const t=((q.x-p.x)*b.z-(q.z-p.z)*b.x)/den
  return {x:p.x+a.x*t,z:p.z+a.z*t}
}

/**
 * Recorre los vértices con empalmes circulares. `closed` cierra el lazo en el
 * primero; si no, los extremos quedan como están. Devuelve puntos cada pocos
 * metros, los segmentos y las marcas «id:in / id:mid / id:out».
 */
export function walk(V,{closed=true,spacing=6,arcStep=5}={}){
  const n=V.length,warn=[]
  const unit=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return {x:dx/l,z:dz/l,l}}
  const info=V.map((v,i)=>{
    if(!closed&&(i===0||i===n-1))return {t:0,theta:0,sign:0}
    const p=V[(i-1+n)%n],q=V[(i+1)%n],d1=unit(p,v),d2=unit(v,q)
    const c=d1.x*d2.z-d1.z*d2.x,dot=Math.max(-1,Math.min(1,d1.x*d2.x+d1.z*d2.z))
    const theta=Math.acos(dot),sign=c>0?1:-1 // +1 = giro a la derecha
    return {d1,d2,theta,sign,t:v.R>0?v.R*Math.tan(theta/2):0}
  })
  const last=closed?n:n-1
  for(let i=0;i<last;i++){
    const j=(i+1)%n,need=info[i].t+info[j].t,have=unit(V[i],V[j]).l
    if(need>have+.01)warn.push(`${V[i].id}→${V[j].id}: tangentes ${need.toFixed(0)} m > tramo ${have.toFixed(0)} m`)
  }
  const pts=[],segs=[],marks={}
  let s=0,cx=V[0].x,cz=V[0].z
  pts.push({x:cx,z:cz,s})
  const line=(tx,tz,id)=>{
    const len=Math.hypot(tx-cx,tz-cz),steps=Math.max(1,Math.round(len/spacing)),from=s
    for(let q=1;q<=steps;q++){s+=len/steps;pts.push({x:cx+(tx-cx)*q/steps,z:cz+(tz-cz)*q/steps,s})}
    segs.push({id,from,to:s,type:'S'})
    cx=tx;cz=tz
  }
  for(let k=1;k<=last;k++){
    const i=k%n,v=V[i],inf=info[i],prev=V[(i-1+n)%n]
    const end=!closed&&i===n-1
    const into=end?unit(prev,v):inf.d1??unit(prev,v)
    const t=end?0:inf.t
    const tx=v.x-into.x*t,tz=v.z-into.z*t
    line(tx,tz,`${prev.id}>${v.id}`)
    if(closed&&i===0)break
    if(!end&&v.R>0&&inf.theta>1e-3){
      marks[`${v.id}:in`]=s
      const rx=-into.z,rz=into.x // vector a la derecha del rumbo
      const ox=tx+rx*v.R*inf.sign,oz=tz+rz*v.R*inf.sign
      const a0=Math.atan2(tz-oz,tx-ox),steps=Math.max(2,Math.ceil(inf.theta/D/arcStep)),from=s
      for(let q=1;q<=steps;q++){
        s+=inf.theta*v.R/steps
        const a=a0+inf.sign*inf.theta*q/steps
        pts.push({x:ox+Math.cos(a)*v.R,z:oz+Math.sin(a)*v.R,s})
        if(q===Math.round(steps/2))marks[`${v.id}:mid`]=s
      }
      marks[`${v.id}:out`]=s
      segs.push({id:v.id,from,to:s,type:'A',R:v.R,turn:inf.sign*inf.theta/D})
      cx=pts[pts.length-1].x;cz=pts[pts.length-1].z
    }
  }
  if(closed)pts[pts.length-1]={...pts[0],s} // cierre exacto
  return {pts,segs,marks,L:s,warn}
}

/** Punto de una polilínea recorrida, por distancia. */
export function pointAt(path,s){
  const {pts}=path
  let lo=0,hi=pts.length-1
  while(hi-lo>1){const mid=(lo+hi)>>1;if(pts[mid].s<=s)lo=mid;else hi=mid}
  const a=pts[lo],b=pts[hi],t=Math.min(1,Math.max(0,(s-a.s)/((b.s-a.s)||1)))
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,heading:headingOf(b.x-a.x,b.z-a.z),s}
}
/** Distancia sobre la polilínea del punto más cercano a `p`. */
export function project(path,p,from=0,to=path.L){
  let best=from,score=Infinity
  for(let s=from;s<=to;s+=.5){
    const q=pointAt(path,s),d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<score){score=d;best=s}
  }
  return {s:best,distance:score}
}

/** Escala del plano (px/m) para que la vuelta mida TARGET_LENGTH. */
export function layout(){
  const world=(k,[x,y])=>({x:(x-START_PX.x)/k,z:(y-START_PX.y)/k})
  const build=k=>{
    const vertices=MAIN.map(([id,x,y,R])=>({id,R,...world(k,[x,y])}))
    return walk(vertices)
  }
  let lo=2,hi=7
  for(let i=0;i<40;i++){
    const mid=(lo+hi)/2
    if(build(mid).L>TARGET_LENGTH)lo=mid;else hi=mid
  }
  const k=(lo+hi)/2,main=build(k),at=p=>world(k,p)
  // Ramal: nace tangente al final de la Curva del Silo y vuelve a la bajada.
  const g=BRANCH_GUIDES
  const split=main.marks['silo:out'],nose=pointAt(main,split)
  const b1=cross(nose,nose.heading,at(g.entry.through),g.entry.heading)
  const lows=g.low?[
    {id:'b2',R:g.low.radius,...cross(at(g.entry.through),g.entry.heading,at([1100,g.low.y]),90)},
    {id:'b3',R:g.tunnel.radius,...cross(at([1100,g.low.y]),90,at(g.tunnel.through),g.tunnel.heading)}
  ]:[{id:'b2',R:g.tunnel.radius,...cross(at(g.entry.through),g.entry.heading,at(g.tunnel.through),g.tunnel.heading)}]
  // La unión es tangente a la principal: el rumbo sale de su propio trazado.
  const joint=project(main,at(g.merge.through),main.marks['a3:out'],main.marks['hp:in']).s
  const jp=pointAt(main,joint),mergeHeading=jp.heading,approach=mergeHeading-g.merge.angle
  const b4=cross(at(g.tunnel.through),g.tunnel.heading,jp,approach) // giro de la galería
  const b5={x:jp.x,z:jp.z}                                         // se acopla a la principal
  const out=dirOf(mergeHeading),t5=g.merge.radius*Math.tan(g.merge.angle*D/2)
  const merge=project(main,{x:b5.x+out.x*(t5+1),z:b5.z+out.z*(t5+1)},main.marks['a3:out'],main.marks['hp:in']).s
  const end=pointAt(main,merge)
  const branch=walk([
    {id:'b0',R:0,x:nose.x,z:nose.z},
    {id:'b1',R:g.entry.radius,...b1},
    ...lows,
    {id:'b4',R:g.merge.turn,...b4},
    {id:'b5',R:g.merge.radius,...b5},
    {id:'b6',R:0,x:end.x,z:end.z}
  ],{closed:false,spacing:4})
  return {k,main,branch,split,merge,world:at}
}
