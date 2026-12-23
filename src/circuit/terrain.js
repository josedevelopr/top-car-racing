// Relieve del circuito: una malla de alturas que sigue la cota de la calzada y,
// fuera de ella, la geografía del mapa (costa, playas, colinas y laguna).
import * as T from 'three'
import {samples,branches} from './frame.js'
import {clamp,lerp,smooth,fbm,noise2} from './noise.js'
import {horizonOcclusion} from './occlusion.js'

const CELL=3.2
const X0=-920,Z0=-640,X1=520,Z1=520
const NX=Math.round((X1-X0)/CELL)+1,NZ=Math.round((Z1-Z0)/CELL)+1
const TILE=20 // celdas por loseta

function segmentDistance(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
}
function inside(x,z,poly){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
  }
  return hit
}

// Distancia y cota de la calzada más cercana para toda la rejilla, repartiendo
// cada muestra sobre sus vecinas. Entre dos tramos la cota se mezcla suave.
function roadField(aprons){
  const edge=new Float32Array(NX*NZ).fill(1e3)
  const height=new Float32Array(NX*NZ),weight=new Float32Array(NX*NZ)
  // Las franjas llanas ensanchan el corredor por un lado.
  const all=samples.map(q=>{
    const pads=aprons.filter(a=>a.from<=a.to?q.s>=a.from&&q.s<=a.to:q.s>=a.from||q.s<=a.to)
    if(!pads.length)return q
    const reach=[...q.reach]
    for(const a of pads)reach[a.side<0?0:1]+=a.width
    return {...q,reach}
  })
  for(const b of branches)for(let i=0;i<b.points.length;i++){
    const q=b.points[i],reach=b.width/2+2.6
    all.push({x:q.p.x,y:q.p.y,z:q.p.z,rx:q.n.x,rz:q.n.z,half:b.width/2,reach:[reach,reach],bank:0})
  }
  const R=64,span=Math.ceil(R/CELL)
  for(const q of all){
    const ci=Math.round((q.x-X0)/CELL),ck=Math.round((q.z-Z0)/CELL)
    for(let k=Math.max(0,ck-span);k<=Math.min(NZ-1,ck+span);k++){
      const dz=Z0+k*CELL-q.z
      for(let i=Math.max(0,ci-span);i<=Math.min(NX-1,ci+span);i++){
        const dx=X0+i*CELL-q.x,d=Math.sqrt(dx*dx+dz*dz)
        if(d>R)continue
        const l=dx*q.rx+dz*q.rz,reach=l>0?q.reach[1]:q.reach[0]
        const j=k*NX+i,e=d-reach
        if(e<edge[j])edge[j]=e
        const m=Math.max(d-q.half,.7),w=1/(m*m*m*m*m)*(1-d/R)
        height[j]+=(q.y+clamp(l,-reach,reach)*q.bank)*w
        weight[j]+=w
      }
    }
  }
  for(let j=0;j<height.length;j++)height[j]=weight[j]>0?height[j]/weight[j]:8
  return {edge,height}
}

export function buildTerrain(material,scenery){
  const {coast,beaches=[],lagoons=[],hills=[],terraces=[],clearings=[],aprons=[]}=scenery
  const paths=[...(scenery.paths??[]),...(scenery.dirtPaths??[])]
  const road=roadField(aprons)
  const H=new Float32Array(NX*NZ),shoreline=new Float32Array(NX*NZ)
  const beachness=new Float32Array(NX*NZ),lagoonness=new Float32Array(NX*NZ)

  function beachAt(x,z){
    let b=0
    for(const [bx,bz,r] of beaches){
      const d=Math.hypot(x-bx,z-bz)
      if(d<r*1.5)b=Math.max(b,1-smooth(r*.75,r*1.5,d))
    }
    return b
  }
  function hillsAt(x,z){
    let top=0
    for(const [cx,cz,rx,rz,h] of hills){
      const e=Math.hypot((x-cx)/rx,(z-cz)/rz)
      if(e>1.35)continue
      const rough=(fbm(x*.021+cx,z*.021+cz)-.5)*.55
      const v=h*(1-smooth(.34,1.28,e+rough*(.4+e*.6)))
      // Unión suave para que dos lomas vecinas formen una sola ladera.
      const k=7,m=Math.max(top,v),n=Math.min(top,v)
      top=m+Math.max(0,k-(m-n))**2/(4*k)*(n>0?1:0)
    }
    return top
  }

  for(let k=0;k<NZ;k++)for(let i=0;i<NX;i++){
    const j=k*NX+i,x=X0+i*CELL,z=Z0+k*CELL
    let d=1e9
    for(let a=0,b=coast.length-1;a<coast.length;b=a++)d=Math.min(d,segmentDistance(x,z,coast[b],coast[a]))
    if(!inside(x,z,coast))d=-d
    d+=(fbm(x*.045,z*.045)-.5)*9
    shoreline[j]=d
    // Tierra adentro: lomas, ondulación y laguna.
    let land=6.2+(fbm(x*.011+3,z*.011)-.5)*6+(noise2(x*.07,z*.07)-.5)*.9
    land=Math.max(land,hillsAt(x,z)+(noise2(x*.09,z*.09)-.5)*1.6)
    let lake=0
    for(const g of lagoons){
      const e=Math.hypot((x-g.x)/g.rx,(z-g.z)/g.rz)+(fbm(x*.03,z*.03+9)-.5)*.62
      if(e<1){land=Math.min(land,-.25-2.4*(1-e));lake=1}
      else if(e<1.75){
        const t=smooth(1,1.75,e)
        land=Math.min(land,lerp(-.2,9,t*t))
        lake=Math.max(lake,1-smooth(1,1.36,e))
      }
    }
    lagoonness[j]=lake
    // Perfil de la orilla: acantilado o playa.
    const beach=beachAt(x,z)
    beachness[j]=beach
    let h
    const floor=-3.4-fbm(x*.02,z*.02)*2.4
    const cliff=lerp(floor,land,smooth(-5,11,d+(noise2(x*.13,z*.13)-.5)*5))
    if(beach>0){
      const sand=lerp(-2.2,Math.min(land,2.7),smooth(-10,24,d))
      h=lerp(cliff,lerp(sand,land,smooth(22,52,d)),beach)
    }else h=cliff
    for(const [tx,tz,r,y] of terraces){
      const w=1-smooth(r,r+9,Math.hypot(x-tx,z-tz))
      if(w>0)h=lerp(h,y,w)
    }
    // La calzada manda: llana en su franja y con talud hacia la geografía.
    const e=road.edge[j]
    if(e<60){
      const base=road.height[j]-.42
      const rise=h>base
      const t=rise?smooth(1.8,15,e+(noise2(x*.16,z*.16)-.5)*4):smooth(1.6,19,e+(noise2(x*.12+4,z*.12)-.5)*5)
      h=e<=0?base:lerp(base,h,t)
    }
    H[j]=h
  }

  const O=horizonOcclusion(H,NX,NZ,CELL)
  const sample=(field,x,z)=>{
    const fx=clamp((x-X0)/CELL,0,NX-1.001),fz=clamp((z-Z0)/CELL,0,NZ-1.001)
    const i=fx|0,k=fz|0,u=fx-i,v=fz-k,j=k*NX+i
    return lerp(lerp(field[j],field[j+1],u),lerp(field[j+NX],field[j+NX+1],u),v)
  }
  const heightAt=(x,z)=>sample(H,x,z)
  const occAt=(x,z)=>sample(O,x,z)
  const normalAt=(x,z,out=new T.Vector3(),r=CELL)=>
    out.set(heightAt(x-r,z)-heightAt(x+r,z),2*r,heightAt(x,z-r)-heightAt(x,z+r)).normalize()
  const edgeAt=(x,z)=>sample(road.edge,x,z)
  const coastAt=(x,z)=>sample(shoreline,x,z)

  function cleared(x,z){
    let c=0
    for(const [cx,cz,rx,rz] of clearings){
      const e=Math.hypot((x-cx)/rx,(z-cz)/rz)
      c=Math.max(c,1-smooth(.82,1.12,e))
    }
    return c
  }
  const pathAt=(x,z)=>{
    let d=1e3
    for(const line of paths)for(let i=1;i<line.length;i++)d=Math.min(d,segmentDistance(x,z,line[i-1],line[i]))
    return d
  }
  // Cuánta selva admite un punto: 0 en agua, arena, calzada y claros.
  function densityAt(x,z){
    const h=heightAt(x,z)
    if(h<1.4)return 0
    const e=edgeAt(x,z)
    if(e<3.5)return 0
    const sand=sample(beachness,x,z)*(1-smooth(2.6,4.6,h))
    const patch=smooth(.3,.56,fbm(x*.022+11,z*.022-4))
    const high=smooth(9,24,h)
    const value=(.34+.66*Math.max(patch,high))*(1-sand)*(1-cleared(x,z))*(1-sample(lagoonness,x,z)*.7)
    return clamp(value*smooth(3.5,9,e)*(pathAt(x,z)<4?0:1),0,1)
  }

  // ----- Malla por losetas, fina junto a la pista y la costa -----
  const group=new T.Group()
  group.name='Terreno'
  const up=new T.Vector3()
  for(let tz=0;tz<NZ-1;tz+=TILE)for(let tx=0;tx<NX-1;tx+=TILE){
    const ex=Math.min(TILE,NX-1-tx),ez=Math.min(TILE,NZ-1-tz)
    let dry=false,close=false
    for(let k=0;k<=ez;k+=2)for(let i=0;i<=ex;i+=2){
      const j=(tz+k)*NX+tx+i
      if(H[j]>-.4)dry=true
      if(road.edge[j]<70||(Math.abs(shoreline[j])<26&&road.edge[j]<200)||
        pathAt(X0+(tx+i)*CELL,Z0+(tz+k)*CELL)<10)close=true
    }
    if(!dry)continue
    const step=close?1:4
    const cols=Math.ceil(ex/step),rows=Math.ceil(ez/step)
    const position=[],normal=[],weights=[],occ=[],index=[]
    const push=(i,k,drop=0)=>{
      const gi=tx+Math.min(ex,i*step),gk=tz+Math.min(ez,k*step),j=gk*NX+gi
      const x=X0+gi*CELL,z=Z0+gk*CELL,h=H[j]
      position.push(x,h-drop,z)
      normalAt(x,z,up,close?CELL:CELL*2.4)
      normal.push(up.x,up.y,up.z)
      const beach=beachness[j]*(1-smooth(2.5,4.4,h))
      const sandPatch=.84+.16*fbm(x*.018+6,z*.018-3)
      const sand=Math.max(beach*sandPatch,lagoonness[j]*(1-smooth(1.6,3.2,h)),1-smooth(.25,.9,h))
      const rock=(1-beachness[j])*(1-smooth(3,13,shoreline[j]))*smooth(-2,1,h)
      // Sendero de servicio: borde suave y roto por parches, no una cinta
      // de grava perfecta; el centro lo tapa el camino asfaltado si lo hay.
      const pathD=pathAt(x,z)
      const gravel=(1-smooth(2.1,4.1,pathD))*(.74+.26*fbm(x*.045-8,z*.045+5))
      weights.push(sand,gravel,rock,densityAt(x,z))
      occ.push(O[j])
      return position.length/3-1
    }
    for(let k=0;k<=rows;k++)for(let i=0;i<=cols;i++)push(i,k)
    const at=(i,k)=>k*(cols+1)+i
    for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){
      index.push(at(i,k),at(i,k+1),at(i+1,k),at(i+1,k),at(i,k+1),at(i+1,k+1))
    }
    // Faldones: tapan las rendijas entre losetas de distinta resolución.
    const skirt=(list)=>{
      const low=list.map(([i,k])=>push(i,k,close?2.5:6))
      for(let n=1;n<list.length;n++){
        const a=at(...list[n-1]),b=at(...list[n])
        index.push(a,b,low[n-1],b,low[n],low[n-1])
        index.push(a,low[n-1],b,b,low[n-1],low[n])
      }
    }
    skirt(Array.from({length:cols+1},(_,i)=>[i,0]))
    skirt(Array.from({length:cols+1},(_,i)=>[i,rows]))
    skirt(Array.from({length:rows+1},(_,k)=>[0,k]))
    skirt(Array.from({length:rows+1},(_,k)=>[cols,k]))
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    geometry.setAttribute('weights',new T.Float32BufferAttribute(weights,4))
    geometry.setAttribute('occ',new T.Float32BufferAttribute(occ,1))
    geometry.setIndex(index)
    const mesh=new T.Mesh(geometry,material)
    mesh.matrixAutoUpdate=false
    group.add(mesh)
  }

  return {group,heightAt,occAt,normalAt,edgeAt,coastAt,densityAt,cleared,pathAt,shore:shoreMap(H)}
}

// Distancia de cada punto del mar a la tierra: el sombreador del mar la usa
// para aclarar los bajos y dibujar la rompiente.
function shoreMap(H){
  const step=2,w=Math.floor((NX-1)/step)+1,h=Math.floor((NZ-1)/step)+1
  const size=CELL*step,far=1e4
  const d=new Float32Array(w*h)
  for(let k=0;k<h;k++)for(let i=0;i<w;i++)d[k*w+i]=H[k*step*NX+i*step]>0?0:far
  const relax=(j,from,cost)=>{if(d[from]+cost<d[j])d[j]=d[from]+cost}
  const straight=size,slant=size*Math.SQRT2
  for(let k=0;k<h;k++)for(let i=0;i<w;i++){
    const j=k*w+i
    if(i)relax(j,j-1,straight)
    if(k){relax(j,j-w,straight);if(i)relax(j,j-w-1,slant);if(i<w-1)relax(j,j-w+1,slant)}
  }
  for(let k=h-1;k>=0;k--)for(let i=w-1;i>=0;i--){
    const j=k*w+i
    if(i<w-1)relax(j,j+1,straight)
    if(k<h-1){relax(j,j+w,straight);if(i<w-1)relax(j,j+w+1,slant);if(i)relax(j,j+w-1,slant)}
  }
  const data=new Uint8Array(w*h*4)
  for(let j=0;j<d.length;j++){
    data[j*4]=Math.min(255,Math.round(d[j]/90*255))
    data[j*4+3]=255
  }
  const texture=new T.DataTexture(data,w,h)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return {texture,frame:new T.Vector4(X0,Z0,1/((w-1)*size),1/((h-1)*size))}
}
