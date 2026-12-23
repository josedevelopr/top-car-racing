// Escaneos CC0 del cañón (M02): pared de bloques en las bocas y entre las rutas,
// peñascos, cantos y matorral rooibos en la bifurcación. Sin el pack no se
// coloca nada y queda el decorado procedural.
import * as T from 'three'
import {at} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {instances} from '../geometry.js'
import {rng} from './rocks.js'

/** Medidas del escaneo de pared; su cara delantera está en z=0. */
export const CLIFF={width:20.2,height:7.2,depth:6.6}
const ROCK_TINTS=[[1,1,1],[1.1,1.02,.95],[.9,.85,.82],[1.05,.95,.86],[.95,.95,.98]]
const LEAF_TINTS=[[1,1,1],[1.18,1.06,.82],[.84,.92,.78],[1.1,.98,.86]]
/** Hasta dónde se dibuja cada escaneo (m); la pared de las bocas se ve siempre. */
const REACH={cliff:Infinity,cliff_lod:430,boulder_a:260,boulder_b:260,bush_d:100,bush_e:100,rock_a:90,rock_b:90}

/** ¿La planta de un tramo de pared queda libre? `free(x,z)` decide cada punto. */
export function cliffFits(x,z,yaw,sx,sz,free){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const across of [-.5,-.25,0,.25,.5])for(const back of [0,.5,1]){
    const a=across*CLIFF.width*sx,b=-back*CLIFF.depth*sz
    if(!free(x+a*c+b*s,z-a*s+b*c))return false
  }
  return true
}

/** Recoge las piezas y las entrega instanciadas por teselas. */
export function canyonScans(materials,scans){
  const lists=new Map(),rand=rng(5077)
  /** Una pieza: `size` es la escala y `sx/sy/sz` la deforman. */
  function add(name,x,y,z,{yaw=rand()*7,size=1,sx=size,sy=size,sz=size}={}){
    if(!scans?.[name])return
    let list=lists.get(name)
    if(!list)lists.set(name,list=[])
    const tints=name.startsWith('bush')?LEAF_TINTS:ROCK_TINTS
    list.push({x,y,z,yaw,sx,sy,sz,color:tints[Math.floor(rand()*tints.length)]})
  }
  function build(){
    const group=new T.Group(),tiles=[]
    group.name='Escaneos'
    for(const [name,list] of lists){
      const bush=name.startsWith('bush'),small=bush||name.startsWith('rock_')
      // Teselas anchas para lo grande: menos llamadas de dibujo.
      const buckets=new Map(),cell=small?90:150
      for(const item of list){
        const key=Math.floor(item.x/cell)+':'+Math.floor(item.z/cell)
        let bucket=buckets.get(key)
        if(!bucket)buckets.set(key,bucket=[])
        bucket.push(item)
      }
      // Matas y cantos no proyectan sombra (capa 1).
      for(const bucket of buckets.values()){
        const mesh=instances(scans[name],bush?materials.foliage:materials.scan,bucket,small?1:0)
        group.add(mesh)
        tiles.push({mesh,reach:REACH[name]})
      }
    }
    return {
      group,
      update(position,density=1){
        for(const {mesh,reach} of tiles){
          const s=mesh.boundingSphere
          mesh.visible=Math.hypot(s.center.x-position.x,s.center.z-position.z)-s.radius<reach*Math.max(.6,density)
        }
      }
    }
  }
  return {ready:!!scans,add,build}
}

/** La bifurcación (sector 2): pared entre las dos rutas, bancos de roca al pie
    de los paredones, y matas y piedra suelta en los arcenes.
    `area` = {bluffs,face,main:[s0,s1],branch:[m0,m1]}. */
export function dressFork({ready,add},shape,terrain,area){
  if(!ready||!forkRoad)return
  const rand=rng(2207)
  const free=(x,z,margin)=>{
    const tunnel=shape.tunnelAt(x,z)
    return shape.clearance(x,z)>margin&&(tunnel===null||tunnel>12)
  }
  const bush=()=>rand()<.6?'bush_e':'bush_d'
  const stone=()=>rand()<.5?'rock_a':'rock_b'
  const boulder=()=>rand()<.5?'boulder_a':'boulder_b'
  const plant=(x,z,size)=>{
    if(free(x,z,1.2)&&terrain.slopeAt(x,z)<1.1)add(bush(),x,terrain.heightAt(x,z)-.1,z,{size})
  }

  for(const [x,z,radius] of area.bluffs){
    const yaw=area.face+(rand()-.5)*.8
    // Se encoge hasta caber entre los muros.
    let size=radius/9
    const front=s=>[x+Math.sin(yaw)*CLIFF.depth*s/2,z+Math.cos(yaw)*CLIFF.depth*s/2]
    while(size>.32&&!cliffFits(...front(size),yaw,size,size,(px,pz)=>free(px,pz,1.2)))size*=.86
    if(size>.32){
      const [px,pz]=front(size)
      add('cliff_lod',px,terrain.heightAt(x,z)-.9*size,pz,{yaw,sx:size,sy:size*1.25,sz:size})
    }
    for(let i=0;i<5;i++){
      const a=rand()*Math.PI*2,r=radius*(.5+rand()*.7),qx=x+Math.cos(a)*r,qz=z+Math.sin(a)*r
      const scale=.8+rand()*1.5
      if(free(qx,qz,scale*1.7+1))add(boulder(),qx,terrain.heightAt(qx,qz)-scale*.3,qz,{size:scale})
    }
    for(let i=0;i<9;i++){
      const a=rand()*Math.PI*2,r=radius*(.4+rand()*1.1)
      plant(x+Math.cos(a)*r,z+Math.sin(a)*r,2.8+rand()*1.8)
    }
  }

  // ----- Bancos de roca al pie del paredón y una segunda hilada más arriba -----
  // El paredón sube casi vertical: la cara del banco se adelanta al arranque de
  // la ladera para que no quede enterrada.
  const bank=(point,side,wall)=>{
    const road=point(0)
    const rise=(from,height)=>{
      for(let l=from;l<52;l+=1){
        const p=point(side*l)
        if(terrain.heightAt(p.x,p.z)-road.y>height)return l
      }
      return null
    }
    const foot=rise(wall+3,1.2)
    if(foot===null)return
    const wallPiece=(l,size,base,tall,turn)=>{
      const edge=point(side*l),yaw=Math.atan2(road.x-edge.x,road.z-edge.z)+turn
      if(!cliffFits(edge.x,edge.z,yaw,size,size,(x,z)=>free(x,z,1.5)))return false
      add('cliff_lod',edge.x,base??terrain.heightAt(edge.x,edge.z)-4*size,edge.z,{yaw,sx:size,sy:size*tall,sz:size})
      return true
    }
    let size=1+rand()*.4
    while(size>.5&&!wallPiece(foot-2.6*size,size,road.y-1.2-rand(),1.3+rand()*.5,(rand()-.5)*.3))size*=.82
    const high=rise(foot,11)
    if(high!==null&&rand()<.7)wallPiece(high-2.5,.75+rand()*.45,null,1.2+rand()*.3,(rand()-.5)*.5)
    if(rand()<.7){
      const p=point(side*(foot-3-rand()*4)),scale=.8+rand()*1.4
      const x=p.x+(rand()-.5)*12,z=p.z+(rand()-.5)*12
      if(free(x,z,scale*1.7+1))add(boulder(),x,terrain.heightAt(x,z)-scale*.3,z,{size:scale})
    }
    for(let i=0;i<2;i++){
      const p=point(side*(foot-1-rand()*7))
      plant(p.x+(rand()-.5)*16,p.z+(rand()-.5)*16,2.6+rand()*1.8)
    }
  }
  for(let s=area.main[0];s<area.main[1];s+=18)
    bank(l=>at(s,l,0),-1,mainRoad.walls(s,-1))
  for(let m=area.branch[0]+24;m<area.branch[1]-14;m+=17)
    bank(l=>forkRoad.point(m,l,0),1,7)

  // Junto a la separación, el arcén de una ruta puede ser asfalto de la otra.
  const line=(from,to,point)=>{
    const list=[]
    for(let u=from;u<to;u+=2)list.push({u,p:point(u)})
    return list
  }
  const nearest=(list,p)=>list.reduce((best,q)=>{
    const d=Math.hypot(p.x-q.p.x,p.z-q.p.z)
    return d<best.d?{d,u:q.u}:best
  },{d:Infinity,u:0})
  const mainLine=line(area.main[0]-30,area.main[1]+30,s=>at(s,0,0))
  const forkLine=line(0,area.branch[1]+30,m=>forkRoad.point(m,0,0))
  const offMain=p=>{
    const {d,u}=nearest(mainLine,p)
    return d>Math.max(mainRoad.pave(u,-1),mainRoad.pave(u,1))+.4
  }
  const offFork=p=>nearest(forkLine,p).d>6

  // ----- Arcenes: cantos bajos junto al asfalto; detrás, piedra, peñascos y matas -----
  const verge=(point,pave,wall,clear)=>{
    if(wall-pave>.8&&rand()<.55){
      const p=point(pave+.3+rand()*(wall-pave-.6))
      if(clear(p))add(stone(),p.x,p.y-.03,p.z,{size:.6+rand()*.7})
    }
    if(rand()<.24){
      const p=point(wall+1.1+rand()*rand()*9)
      plant(p.x,p.z,2.6+rand()*2)
    }
    for(let i=0;i<2;i++)if(rand()<.4){
      const p=point(wall+.8+rand()*6),size=1.2+rand()*rand()*3.2
      if(free(p.x,p.z,.5+size*.2))add(stone(),p.x,terrain.heightAt(p.x,p.z)-.03*size,p.z,{size})
    }
    if(rand()<.04){
      const p=point(wall+3+rand()*7),size=.7+rand()*1.1
      if(free(p.x,p.z,size*1.7+1))add(boulder(),p.x,terrain.heightAt(p.x,p.z)-size*.3,p.z,{size})
    }
  }
  for(let s=area.main[0];s<area.main[1];s+=2.5)for(const side of [-1,1])
    verge(l=>at(s,side*l,0),mainRoad.pave(s,side),mainRoad.walls(s,side),offFork)
  for(let m=area.branch[0];m<area.branch[1];m+=2.5)for(const side of [-1,1])
    verge(l=>forkRoad.point(m,side*l,0),5.6,7,offMain)
}
