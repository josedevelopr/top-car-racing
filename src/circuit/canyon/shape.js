// Relieve del cañón: una sola función para la malla, las rocas, la vegetación y
// las obras, de modo que nada flote ni se meta en la pista. Dentro del corredor
// de cada ruta el suelo va bajo la calzada; fuera sube por bancos de arenisca,
// baja al tajo del puente y sube hasta cubrir la galería minera.
import {map,def,lap,at,right} from '../frame.js'
import {forkRoad,mainRoad} from '../../route.js'
import {fbm,noise2,smooth,clamp,lerp} from '../noise.js'

export const DOMAIN={x0:-330,x1:1240,z0:-720,z1:380}
const CELL=32
const key=(i,k)=>(i+512)*4096+k+512

// Muestras de las dos rutas con el ancho de su corredor, muros incluidos.
function collect(){
  const list=[],bridge=def.bridge
  for(let s=0;s<lap;s+=2){
    const p=at(s),r=right(s)
    list.push({x:p.x,y:p.y,z:p.z,rx:r.x,rz:r.z,left:mainRoad.walls(s,-1),right:mainRoad.walls(s,1),bank:mainRoad.bank(s),s,
      kind:bridge&&s>bridge.from+3&&s<bridge.to-3?'bridge':'main'})
  }
  if(forkRoad){
    const t=forkRoad.tunnel
    for(let m=0;m<=forkRoad.length;m+=2){
      const a=forkRoad.angle(m),p=forkRoad.point(m),s=forkRoad.split+forkRoad.back(m),wall=map.fork.rail(m)
      list.push({x:p.x,y:p.y,z:p.z,rx:Math.cos(a),rz:Math.sin(a),left:wall,right:wall,bank:forkRoad.bank(s),s,m,
        kind:t&&m>t.from-1&&m<t.to+1?'tunnel':'branch'})
    }
  }
  return list
}

// Zona blanda elíptica (girada `angle`): 1 en el centro, 0 fuera.
const blob=(zone,x,z)=>{
  const c=Math.cos(zone.angle??0),s=Math.sin(zone.angle??0),dx=x-zone.x,dz=z-zone.z
  return 1-smooth(.72,1.12,Math.hypot((dx*c+dz*s)/zone.rx,(dz*c-dx*s)/zone.rz))
}
// Bancos horizontales: repisas planas y escalones casi verticales.
function terrace(v,step,phase){
  if(v<=0)return v
  const shift=(phase-.5)*.9,t=v/step+shift,f=Math.floor(t)
  return Math.max(0,(f+smooth(.64,.9,t-f)-shift)*step)
}

export function canyonShape(scenery){
  const list=collect()
  const grid=new Map()
  for(const q of list){
    const k=key(Math.floor(q.x/CELL),Math.floor(q.z/CELL))
    let cell=grid.get(k)
    if(!cell)grid.set(k,cell=[])
    cell.push(q)
  }

  /** Corredor más cercano entre las rutas pedidas: `edge` es la distancia al
      muro (negativa dentro), `y` la cota de su suelo y `l` el lateral. */
  function query(x,z,only){
    const ci=Math.floor(x/CELL),ck=Math.floor(z/CELL)
    let edge=1e4,y=0,l=0,hit=null,floor=Infinity
    for(let r=0;r<=4;r++){
      for(let i=ci-r;i<=ci+r;i++)for(let k=ck-r;k<=ck+r;k++){
        if(Math.max(Math.abs(i-ci),Math.abs(k-ck))!==r)continue
        const cell=grid.get(key(i,k))
        if(!cell)continue
        for(const q of cell){
          if(!only.has(q.kind))continue
          const dx=x-q.x,dz=z-q.z,side=dx*q.rx+dz*q.rz,along=Math.abs(dz*q.rx-dx*q.rz)
          const out=Math.abs(side)-(side<0?q.left:q.right),long=along-1.5
          const d=out>0||long>0?Math.hypot(Math.max(0,out),Math.max(0,long)):out
          if(d>edge&&d>0)continue
          const level=q.y+clamp(side,-q.left,q.right)*q.bank
          // Donde dos tramos se solapan manda el más bajo: nada asoma.
          if(d<=0)floor=Math.min(floor,level)
          if(d<edge){edge=d;y=level;l=side;hit=q}
        }
      }
      if(hit&&edge<r*CELL-26)break
    }
    if(floor<Infinity)y=floor
    return {edge,y,l,hit}
  }
  const OPEN=new Set(['main','branch']),TUNNEL=new Set(['tunnel']),BRIDGE=new Set(['bridge'])
  const boundsOf=kind=>{
    const points=list.filter(q=>q.kind===kind)
    return points.length?{
      x0:Math.min(...points.map(q=>q.x))-40,x1:Math.max(...points.map(q=>q.x))+40,
      z0:Math.min(...points.map(q=>q.z))-40,z1:Math.max(...points.map(q=>q.z))+40}:null
  }
  const tunnelBox=boundsOf('tunnel'),bridgeBox=boundsOf('bridge')
  const boxed=(b,x,z)=>b&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1

  // Cota base del paisaje: la de las calzadas cercanas, suavizada.
  const STEP=20,cols=Math.ceil((DOMAIN.x1-DOMAIN.x0)/STEP)+2,rows=Math.ceil((DOMAIN.z1-DOMAIN.z0)/STEP)+2
  const coarse=list.filter((q,i)=>i%5===0)
  const poly=[]
  for(let s=0;s<lap;s+=12){const p=at(s);poly.push([p.x,p.z])}
  const inPolygon=(x,z)=>{
    let c=false
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [xi,zi]=poly[i],[xj,zj]=poly[j]
      if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c
    }
    return c
  }
  const levels=new Float32Array(cols*rows),within=new Float32Array(cols*rows)
  for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){
    const x=DOMAIN.x0+i*STEP,z=DOMAIN.z0+k*STEP
    let sum=0,total=0
    for(const q of coarse){
      const d2=(q.x-x)**2+(q.z-z)**2+400,w=1/(d2*d2)
      sum+=q.y*w;total+=w
    }
    levels[k*cols+i]=sum/total
    within[k*cols+i]=inPolygon(x,z)?1:0
  }
  const bilinear=(data,x,z)=>{
    const fx=clamp((x-DOMAIN.x0)/STEP,0,cols-1.001),fz=clamp((z-DOMAIN.z0)/STEP,0,rows-1.001)
    const i=Math.floor(fx),k=Math.floor(fz),u=fx-i,v=fz-k
    return lerp(lerp(data[k*cols+i],data[k*cols+i+1],u),lerp(data[(k+1)*cols+i],data[(k+1)*cols+i+1],u),v)
  }
  const level=(x,z)=>bilinear(levels,x,z)
  const inside=(x,z)=>bilinear(within,x,z)

  const zones=scenery.zones
  /** Cuánto es patio llano (mina, boxes) este punto. */
  const yard=(x,z)=>zones.flat.reduce((m,f)=>Math.max(m,blob(f,x,z)),0)

  /** Paisaje sin excavar: lo que quedaría si no hubiera calzada. */
  function natural(x,z,edge){
    const e=clamp(edge,0,200)
    const n1=fbm(x*.0095+3.1,z*.0095-1.7,3),n2=fbm(x*.031-7,z*.031+2.2,3),n3=fbm(x*.095,z*.095,2)
    const base=level(x,z),k=inside(x,z)
    // Fuera del trazado, pared alta pegada a la pista; dentro, lomas bajas.
    // El pie de la pared avanza a saltos: salen contrafuertes y entrantes.
    const block=Math.floor(noise2(x*.072+11,z*.072-4)*6)/6
    const start=lerp(2+n2*13,9+n2*18,k)+block*lerp(13,6,k),wall=lerp(14+n1*58,3+n1*14,k),run=lerp(17,30,k)
    let rise=smooth(start,start+run,e)*wall+(1-k)*smooth(55,130,e)*26*n2
    let h=base+terrace(rise+(n3-.5)*2.6,5.6,n1)
    for(const f of zones.flat){
      const m=blob(f,x,z)
      if(m>0)h=lerp(h,base+(f.lift??0)+(n3-.5)*.3,m)
    }
    for(const f of zones.massif){
      const m=blob(f,x,z)*smooth(1.5,11,e)
      if(m>0)h=Math.max(h,base+terrace(f.height*m*(.7+.6*n2),5.6,n1)+(n3-.5)*1.8*m)
    }
    for(const f of zones.gorge){
      const m=blob(f,x,z)
      if(m<=0)continue
      const floor=base-f.depth+(n2-.5)*6+(n3-.5)*1.6
      h=Math.min(h,lerp(h,floor,clamp(terrace(m*f.depth,5.6,n2)/f.depth,0,1)))
    }
    return h
  }

  /** Cota final del suelo y distancia al muro abierto más cercano. */
  function sample(x,z){
    const q=query(x,z,OPEN)
    let h=natural(x,z,q.edge)
    const blend=lerp(3.4,6.5,inside(x,z))
    if(q.edge<.8)h=q.y-.16
    else if(q.edge<.8+blend)h=lerp(q.y-.16,h,smooth(.8,.8+blend,q.edge))
    if(boxed(tunnelBox,x,z)){
      const t=query(x,z,TUNNEL)
      const lat=Math.abs(t.l)
      // La zanja de la galería: la tapan la bóveda y la losa de roca.
      if(t.hit&&t.edge<4&&lat<9.8){
        const floor=t.y-.16
        if(h>floor)h=lat<8?floor:lerp(floor,h,smooth(8,9.8,lat))
      }
    }
    if(boxed(bridgeBox,x,z)){
      const b=query(x,z,BRIDGE)
      const lat=Math.abs(b.l)
      // Bajo el tablero no puede quedar roca que lo atraviese.
      if(b.hit&&b.edge<14&&lat<20){
        const clear=b.hit.y-2.6
        if(h>clear)h=lat<12?clear:lerp(clear,h,smooth(12,20,lat))
      }
    }
    return {h,edge:q.edge}
  }

  /** Distancia lateral al eje de la galería o del puente, o null. */
  const tunnelAt=(x,z)=>{
    if(!boxed(tunnelBox,x,z))return null
    const t=query(x,z,TUNNEL)
    return t.hit&&t.edge<14?Math.abs(t.l):null
  }
  const bridgeAt=(x,z)=>{
    if(!boxed(bridgeBox,x,z))return null
    const b=query(x,z,BRIDGE)
    return b.hit&&b.edge<14?{lat:Math.abs(b.l),y:b.hit.y}:null
  }
  const ALL=new Set(['main','branch','tunnel','bridge'])
  return {query,sample,natural,level,inside,yard,tunnelAt,bridgeAt,samples:list,
    /** Distancia a cualquier corredor, galería y puente incluidos. */
    clearance:(x,z)=>query(x,z,ALL).edge}
}
