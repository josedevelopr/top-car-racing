// Paredes de estratos delante de las laderas empinadas del terreno: las capas
// duras salen como bancos de bloques y las blandas como derrubio con piedra
// suelta y matas. Se trazan por curvas de nivel, así que siguen cualquier forma
// y las capas quedan horizontales en todo el cañón.
import * as T from 'three'
import {noise2,clamp,lerp,smooth} from '../noise.js'
import {DOMAIN} from './shape.js'
import {rng} from './rocks.js'

const CELL=2.5,TILE=210
// Gruesos de los bancos (m) de abajo arriba y su tono: capas desiguales. Las de
// más de 4 m son duras.
const THICK=[5.6,3.4,6.4,2.8,4.8,7.2,3.8]
const TONES=[1,.9,1.08,.84,1.02,.93,1.1]
// Distancia al corredor: con costados, sin detalle y nada (queda la ladera).
const NEAR=75,MID=130,FAR=250

/** Los bancos de todo el cañón, por cota absoluta. */
export const courses=()=>{
  const list=[]
  for(let y=-38,i=0;y<80;i++){
    const h=THICK[i%THICK.length]
    list.push({y,h,tone:TONES[i%TONES.length]})
    y+=h
  }
  return list
}

// Cortes de cada celda según qué esquinas quedan por encima (aristas 0 abajo,
// 1 derecha, 2 arriba, 3 izquierda). Las sillas 5 y 10 toman el primer par.
const CUTS=[[],[[3,0]],[[0,1]],[[3,1]],[[1,2]],[[3,0],[1,2]],[[0,2]],[[3,2]],
  [[2,3]],[[2,0]],[[0,1],[2,3]],[[2,1]],[[1,3]],[[1,0]],[[0,3]],[]]

/** Curvas de nivel de las celdas empinadas, una lista de polilíneas por banco. */
function contours(height,nx,nz,bands){
  const links=bands.map(()=>new Map()),points=bands.map(()=>new Map())
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){
    const n=k*nx+i
    const a=height[n],b=height[n+1],c=height[n+nx+1],d=height[n+nx]
    const lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d)
    if(hi-lo<CELL*1.15)continue
    for(let level=0;level<bands.length;level++){
      const y=bands[level].y
      if(y<=lo||y>hi)continue
      const x=DOMAIN.x0+i*CELL,z=DOMAIN.z0+k*CELL
      const edge=e=>{
        const key=e===0?n*2:e===1?(n+1)*2+1:e===2?(n+nx)*2:n*2+1
        if(!points[level].has(key)){
          const [p,q,x0,z0,dx,dz]=e===0?[a,b,x,z,CELL,0]:e===1?[b,c,x+CELL,z,0,CELL]:
            e===2?[d,c,x,z+CELL,CELL,0]:[a,d,x,z,0,CELL]
          const t=(y-p)/(q-p)
          points[level].set(key,[x0+dx*t,z0+dz*t])
        }
        return key
      }
      for(const [from,to] of CUTS[(a>y)|(b>y)<<1|(c>y)<<2|(d>y)<<3]){
        const p=edge(from),q=edge(to),map=links[level]
        if(!map.has(p))map.set(p,[])
        if(!map.has(q))map.set(q,[])
        map.get(p).push(q);map.get(q).push(p)
      }
    }
  }
  return links.map((map,level)=>{
    const seen=new Set(),lines=[]
    const walk=start=>{
      const line=[]
      for(let key=start;key!==undefined;key=map.get(key).find(next=>!seen.has(next))){
        seen.add(key);line.push(points[level].get(key))
      }
      if(line.length>2)lines.push(line)
    }
    // Primero las abiertas, desde sus puntas; luego los anillos.
    for(const [key,near] of map)if(near.length===1&&!seen.has(key))walk(key)
    for(const key of map.keys())if(!seen.has(key))walk(key)
    return lines
  })
}

/** Quita el diente de sierra de la rejilla sin mover las puntas. */
function smoothLine(line){
  let out=line
  for(let pass=0;pass<3;pass++){
    out=out.map((p,i)=>i===0||i===out.length-1?p:
      [(out[i-1][0]+p[0]*2+out[i+1][0])/4,(out[i-1][1]+p[1]*2+out[i+1][1])/4])
  }
  return out
}

// Columnas: la roca se parte por las mismas juntas verticales en todas las
// capas y cada columna sobresale más o menos. Así salen contrafuertes y
// entrantes, no una fila tras otra de ladrillos.
const column=(x,z)=>Math.floor(noise2(x*.052+4.2,z*.052-9.1)*6+noise2(x*.19-3,z*.19+8)*.7)
const relief=id=>{const u=Math.sin(id*91.7)*43758.5453;return (u-Math.floor(u))**2*2.3}

const spot=(line,arc,t)=>{
  let i=1
  while(i<arc.length-1&&arc[i]<t)i++
  const u=clamp((t-arc[i-1])/(arc[i]-arc[i-1]||1),0,1)
  return [lerp(line[i-1][0],line[i][0],u),lerp(line[i-1][1],line[i][1],u)]
}
/** Cuánto se separa la curva de la recta que une los extremos del tramo. */
const bend=(line,arc,from,to)=>{
  const [ax,az]=spot(line,arc,from),[bx,bz]=spot(line,arc,to)
  const length=Math.hypot(bx-ax,bz-az)||1
  let worst=0
  for(const u of [.25,.5,.75]){
    const [x,z]=spot(line,arc,lerp(from,to,u))
    worst=Math.max(worst,Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/length)
  }
  return worst
}

/** Construye las paredes con `material` (el atributo `rubble` marca el
    derrubio). `lid(x,z)` es la losa del túnel, que también es ladera;
    `scatter(name,x,y,z,size)` deja escaneos y sin él todo sale como bancos. */
export function canyonStrata(material,shape,terrain,{lid,scatter}={}){
  const {x0,x1,z0,z1}=DOMAIN
  const nx=Math.floor((x1-x0)/CELL)+1,nz=Math.floor((z1-z0)/CELL)+1
  const height=new Float32Array(nx*nz)
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const x=x0+i*CELL,z=z0+k*CELL
    height[k*nx+i]=Math.max(terrain.heightAt(x,z),lid?.(x,z)?.top??-1e4)
  }
  const sample=(x,z)=>{
    const fx=clamp((x-x0)/CELL,0,nx-1.001),fz=clamp((z-z0)/CELL,0,nz-1.001)
    const i=Math.floor(fx),k=Math.floor(fz),u=fx-i,v=fz-k,n=k*nx+i
    return lerp(lerp(height[n],height[n+1],u),lerp(height[n+nx],height[n+nx+1],u),v)
  }
  const bands=courses(),rand=rng(3571)
  const tiles=new Map()
  const tile=(x,z)=>{
    const key=Math.floor(x/TILE)+':'+Math.floor(z/TILE)
    let data=tiles.get(key)
    if(!data)tiles.set(key,data={p:[],t:[],o:[],r:[],i:[]})
    return data
  }
  const vertex=(data,x,y,z,tone,occ,rubble=0)=>{
    data.p.push(x,y,z);data.t.push(tone,tone,tone);data.o.push(occ);data.r.push(rubble)
    return data.p.length/3-1
  }
  // Une filas de vértices con el mismo número de columnas.
  const strip=(data,grid)=>{
    for(let r=1;r<grid.length;r++)for(let j=1;j<grid[r].length;j++){
      const a=grid[r-1][j-1],c=grid[r][j]
      data.i.push(a,grid[r-1][j],c,a,c,grid[r][j-1])
    }
  }

  const open=(x,z,margin)=>{
    if(shape.clearance(x,z)<margin)return false
    const tunnel=shape.tunnelAt(x,z)
    if(tunnel!==null&&tunnel<10)return false
    const bridge=shape.bridgeAt(x,z)
    return !bridge||bridge.lat>11
  }

  // Al pie de la pared no queda ladera desnuda: donde el terreno deja de caer,
  // la pieza baja hasta el suelo.
  const footing=({on,dx,dz,depth,band},low)=>{
    // Sobre la losa no: al borde de la boca taparía el portal y su rótulo.
    if(on.some(([x,z])=>lid?.(x,z)||lid?.(x-dx*1.5,z-dz*1.5)))return low
    let ground=low,drop=0
    for(const [x,z] of on){
      const near=sample(x+dx*(depth+.8),z+dz*(depth+.8))
      drop=Math.max(drop,near-sample(x+dx*(depth+4.8),z+dz*(depth+4.8)))
      ground=Math.min(ground,near-.4)
    }
    return drop<1.6?Math.max(ground,band.y-6.5):low
  }

  /** Un tramo de una curva de nivel: banco de roca o derrubio según su capa. */
  function stretch(line,arc,from,to,level){
    const band=bands[level],hard=band.h>4
    const middle=spot(line,arc,(from+to)/2),distance=shape.clearance(middle[0],middle[1])
    if(distance>FAR)return
    const m=distance<MID?clamp(Math.round((to-from)/2.6)+1,2,5):to-from>9?3:2
    const on=Array.from({length:m},(_,j)=>spot(line,arc,from+(to-from)*j/(m-1)))
    // Hacia dónde cae la ladera en este tramo.
    let dx=0,dz=0
    for(const [x,z] of on){
      dx-=sample(x+CELL,z)-sample(x-CELL,z)
      dz-=sample(x,z+CELL)-sample(x,z-CELL)
    }
    const steep=Math.hypot(dx,dz)
    if(steep<.6*m*2*CELL)return
    dx/=steep;dz/=steep
    const chord=j=>[lerp(on[0][0],on[m-1][0],j/(m-1)),lerp(on[0][1],on[m-1][1],j/(m-1))]
    // La cara es plana y va por delante de la curva, para que la ladera no asome.
    let front=0
    for(let j=0;j<m;j++){
      const c=chord(j)
      front=Math.max(front,(on[j][0]-c[0])*dx+(on[j][1]-c[1])*dz)
    }

    // Lejos de las rutas nada puede asomarse a la pista, y sobre la losa los
    // bancos pasan por encima de la galería, claros del rótulo.
    const overhead=(x,z)=>{const roof=lid?.(x,z);return roof&&band.y-.8>roof.floor+9.6}
    const clear=distance>24?()=>true:(x,z,margin)=>overhead(x,z)||open(x,z,margin)
    // A veces un bloque duro se come también la capa de encima.
    const above=bands[level+1]
    const merged=hard&&above&&distance<MID&&rand()<.16
    const jut=relief(column(middle[0],middle[1]))
    let push=hard?.15+rand()*rand()*.7+jut+(merged?.6:0):.5+rand()*.5+jut*.8
    // Todo el ancho de la cara, no solo sus columnas.
    const fits=depth=>{
      for(let j=0;j<=2*(m-1);j++){
        const c=chord(j/2)
        if(!clear(c[0]+dx*(depth+.4),c[1]+dz*(depth+.4),1.3))return false
      }
      return true
    }
    while(push>.15&&!fits(front+push))push*=.6
    const depth=front+push
    if(!fits(depth)||on.some(([x,z])=>!clear(x,z,1.3)))return

    // Nada asoma sobre la cresta: no se sube más que el terreno de atrás.
    let crest=-1e4
    for(const [x,z] of on)for(let r=1;r<=6;r+=2.5)crest=Math.max(crest,sample(x-dx*r,z-dz*r))
    const span={on,chord,dx,dz,m,front,depth,crest,distance,band,middle}
    if(hard||!scatter)bench(span,merged?above.h*.85:0)
    else rubble(span)
  }

  /** Banco de bloques: cara con panza, canto redondeado, repisa y costados. */
  function bench(span,extra){
    const {on,chord,dx,dz,m,front,depth,crest,distance,band,middle}=span
    // Altura, inclinación y panza propias: sin ellas parece sillería. De lejos
    // las juntas casi no se marcan, para que se lean bancos continuos.
    const h=band.h+extra,low=footing(span,band.y-.8)
    const overhead=(x,z)=>{const roof=lid?.(x,z);return roof&&band.y-.8>roof.floor+9.6}
    // Los cantos de una capa quedan casi a la misma cota: así se lee corrida.
    const high=Math.min(band.y+h*(.94+rand()*.12),crest+.5)
    if(high-low<2.2)return
    const tilt=(rand()-.5)*Math.min(.7,h*.12),bulge=rand()*1.1-.45
    const far=smooth(10,45,distance),joint=lerp(.45,.12,far),shade=lerp(.14,.03,far)
    const tone=band.tone*(1+(rand()-.5)*lerp(.24,.08,far))
    const data=tile(middle[0],middle[1])
    // Cuánto hay que retroceder para llegar al banco de arriba.
    const run=on.map(([x,z])=>{
      // Sin pasar de la cresta: detrás la ladera vuelve a bajar.
      let r=0,y=sample(x,z)
      while(r<6&&y<high-.2){
        const next=sample(x-dx*(r+.6),z-dz*(r+.6))
        if(next<y-.1)break
        r+=.6;y=next
      }
      // La repisa tampoco se asoma a la ruta que haya al otro lado de la loma.
      while(r>0&&distance<24&&!overhead(x-dx*(r+.5),z-dz*(r+.5))&&!open(x-dx*(r+.5),z-dz*(r+.5),1.3))r-=.6
      return Math.max(0,r)
    })
    const rows=distance<MID?
      [[low,-.45,.55],[band.y+h*.14,-.04,.2],[lerp(band.y,high,.6),bulge,0],[high-.6,-.14,0],[high,-1,0]]:
      [[low,-.45,.55],[lerp(band.y,high,.55),bulge,0],[high,-.5,0]]
    const jag=Array.from({length:m},()=>(rand()-.5)*lerp(.95,.5,far))
    const grid=rows.map(([y,off,occ],r)=>Array.from({length:m},(_,j)=>{
      const c=chord(j),end=j===0||j===m-1
      const rough=r===0?0:(noise2(c[0]*.71+y*.53,c[1]*.71-y*.37)-.5)*1.5+(noise2(c[0]*1.9-y,c[1]*1.9+y*1.3)-.5)*.6+jag[j]
      const out=Math.max(front+.08,depth+off+rough)-(end&&r>0?joint:0)
      // Esquinas gastadas: en las puntas el canto de arriba cae.
      const top=r===rows.length-1,worn=end?(top?.7:r===rows.length-2?.3:0):0
      const lift=r<2?0:tilt*(j/(m-1)-.5)+(top?(noise2(c[0]*.43,c[1]*.43)-.5)*.9:0)-worn*lerp(1,.4,far)
      return vertex(data,c[0]+dx*out,y+lift,c[1]+dz*out,tone,occ+(end?shade:0))
    }))
    // Repisa: hasta donde arranca el banco siguiente, bajando hasta la ladera si
    // esta no llega a su altura.
    grid.push(on.map(([x,z],j)=>{
      const bx=x-dx*(run[j]+.5),bz=z-dz*(run[j]+.5)
      return vertex(data,bx,Math.min(high-.14+tilt*(j/(m-1)-.5),sample(bx,bz)+.35),bz,tone,.3)
    }))
    strip(data,grid)
    if(distance>=NEAR)return
    // Costados: cierran la junta siguiendo la ladera.
    for(const j of [0,m-1]){
      const [x,z]=on[j]
      const sides=rows.map(([y],r)=>{
        const reach=Math.max(.5,run[j]*clamp((y-band.y)/h,0,1)),p=grid[r][j]*3
        return [vertex(data,data.p[p],data.p[p+1],data.p[p+2],tone,.4),
          vertex(data,x-dx*reach,y,z-dz*reach,tone,.6)]
      })
      strip(data,sides)
    }
    if(scatter&&distance<45&&rand()<.06){
      const j=Math.floor(rand()*m),[x,z]=on[j],r=rand()*run[j]*.6
      scatter('bush_e',x-dx*r,high-.25+tilt*(j/(m-1)-.5),z-dz*r,2.4+rand()*2.2)
    }
  }

  /** Capa blanda: rampa de derrubio con cantos y matas. */
  function rubble(span){
    const {chord,dx,dz,m,depth,crest,distance,band,middle}=span
    const low=footing(span,band.y-.7),high=Math.min(band.y+band.h+.35,crest+.35)
    if(high-low<1.4)return
    const data=tile(middle[0],middle[1])
    const tone=.9+noise2(middle[0]*.11,middle[1]*.11)*.22
    // De canto a canto se tiende hacia la ladera: el extremo de arriba queda
    // detrás del banco siguiente y el de abajo, sobre el anterior.
    const back=-2.1,across=distance<MID?(m-1)*2:m-1
    const at=(j,v)=>{
      const c=chord(j),y=lerp(low,high,v)
      const rough=v>0&&v<1?(noise2(c[0]*.55+y,c[1]*.55-y)-.5)*1.5+(noise2(c[0]*1.7-y,c[1]*1.7+y)-.5)*.6:0
      const out=lerp(depth,back,v**.8)+rough
      return [c[0]+dx*out,y+rough*.45,c[1]+dz*out]
    }
    strip(data,[0,.25,.5,.75,1].map(v=>Array.from({length:across+1},(_,j)=>
      vertex(data,...at(j*(m-1)/across,v),tone,v===0?.3:v===1?.15:.03,1))))
    if(distance>=70)return
    // Sobre la rampa, a una altura al azar.
    const rest=()=>{
      const v=.1+rand()*.6,c=chord(rand()*(m-1)),out=lerp(depth,back,v**.8)
      return [c[0]+dx*out,lerp(low,high,v),c[1]+dz*out]
    }
    if(rand()<.35){const [x,y,z]=rest();scatter('rock_a',x,y-.2,z,1.4+rand()*2.2)}
    if(distance<50&&rand()<.13){const [x,y,z]=rest();scatter('bush_e',x,y-.1,z,2.4+rand()*2.2)}
  }

  const lines=contours(height,nx,nz,bands)
  bands.forEach((band,level)=>{
    for(const raw of lines[level]){
      const line=smoothLine(raw),arc=[0]
      for(let i=1;i<line.length;i++)arc.push(arc[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
      const total=arc.at(-1),inset=band.h>4?.08:0
      for(let a=0;a<total-2;){
        const here=spot(line,arc,a),away=shape.clearance(here[0],here[1])>NEAR
        const id=column(...spot(line,arc,Math.min(total,a+2)))
        // Hasta la junta de la columna, o antes si la curva o el largo lo piden.
        const longest=away?20:5+rand()*8
        let b=Math.min(total,a+2.2)
        while(b<total&&b-a<longest&&column(...spot(line,arc,b+.5))===id)b+=.7
        if(total-b<2)b=total
        while(b-a>6&&bend(line,arc,a,b)>(away?2.2:1.4))b=a+(b-a)*.6
        if(b-a>1.6)stretch(line,arc,a+(away?0:inset),b-(away?0:inset),level)
        a=b
      }
    }
  })

  const group=new T.Group()
  group.name='Estratos'
  for(const data of tiles.values()){
    if(!data.i.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data.p,3))
    g.setAttribute('tone',new T.Float32BufferAttribute(data.t,3))
    g.setAttribute('occ',new T.Float32BufferAttribute(data.o,1))
    g.setAttribute('rubble',new T.Float32BufferAttribute(data.r,1))
    g.setIndex(data.i)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.matrixAutoUpdate=false
    group.add(mesh)
  }
  return {group}
}
