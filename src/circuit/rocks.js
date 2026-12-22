// Roca del circuito con el material de acantilado de STRADA: paredes de la costa,
// farallones, laderas rocosas y el arco natural sobre la Ruta B.
// Cada vértice lleva info=(3, sombra propia, brillo, altura) y uv.x = humedad.
import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {branches,lap,wrap,at,rail,right} from './frame.js'
import {instances} from './geometry.js'
import {clamp,lerp,smooth,fbm,fbm3,noise3} from './noise.js'

const hash=seed=>{let n=seed;return ()=>((n=(n*16807)%2147483647)-1)/2147483646}

/** Bloque calizo de radio 1 con grietas y estratos; `wet` oscurece el pie. */
export function boulderGeometry(seed,detail=3,{wet=false,rough=.42}={}){
  const g=new T.IcosahedronGeometry(1,detail)
  const p=g.attributes.position,count=p.count
  const info=new Float32Array(count*4),uv=new Float32Array(count*2)
  const v=new T.Vector3()
  for(let i=0;i<count;i++){
    v.fromBufferAttribute(p,i)
    const broad=fbm3(v.x*1.3+seed,v.y*1.3,v.z*1.3-seed)-.5
    const fine=noise3(v.x*4.6-seed,v.y*5.8,v.z*4.6)-.5
    // Fractura por bloques (referencia de Jose): celdas con desplazamiento
    // propio y bancos de estrato con escalón, para que la silueta se lea
    // roca rota y no una superficie suave con textura encima.
    const block=noise3(Math.floor((v.x+1.3)*2.3+seed),Math.floor((v.y+1.3)*3.2),Math.floor((v.z+1.3)*2.3-seed))-.5
    const band=Math.floor((v.y+1.15)*4.4+seed*.7)
    const step=noise3(band,seed*1.7,3.1)-.5
    const ridge=1-Math.abs(2*fbm3(v.x*2.6-seed,v.y*3.4,v.z*2.6+seed)-1)
    // Grietas verticales y bancos horizontales.
    const crack=Math.abs(noise3(v.x*3.4+seed*3,v.y*.62,v.z*3.4)-.5)
    const ledgeFrac=((v.y+1.15)*4.4+seed*.7)%1
    const ledge=Math.sin(v.y*13+broad*8+seed)
    let r=1+broad*rough*1.9+fine*rough*.55+block*rough*.85+step*.11
      +(ridge-.72)*rough*.55-(crack<.09?(.09-crack)*3.4:0)+ledge*.04
      -(ledgeFrac<.14?(.14-ledgeFrac)*.55:0)
    r*=1-.12*smooth(.55,1,v.y)
    const y=clamp(v.y*r,-1.02,1.15)
    p.setXYZ(i,v.x*r,y,v.z*r)
    info[i*4]=3
    // AO horneado: grietas, bajo repisa y celdas hundidas quedan en sombra.
    info[i*4+1]=clamp(.3+.58*smooth(-.85,.65,v.y)+(r-1)*1.25+block*.34
      -(crack<.09?.24:0)-(ledgeFrac<.16?.18:0),.1,1)
    info[i*4+2]=.82+noise3(v.x*2.2,v.y*2.2+seed,v.z*2.2)*.42+step*.16
    info[i*4+3]=clamp((y+1)/2,0,1)
    uv[i*2]=wet?1-smooth(-.72,-.18,y):0
  }
  g.setAttribute('info',new T.BufferAttribute(info,4))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  soften(g,.16) // caras casi planas: aristas vivas de fractura
  g.computeBoundingSphere()
  return g
}

// Mezcla la normal de cada cara con la suavizada: aristas vivas sin el aspecto
// de poliedro.
function soften(g,amount){
  g.computeVertexNormals()
  const only=new T.BufferGeometry()
  only.setAttribute('position',g.attributes.position.clone())
  const welded=mergeVertices(only,1e-3)
  welded.computeVertexNormals()
  const lookup=welded.index,normal=welded.attributes.normal,flat=g.attributes.normal
  const a=new T.Vector3(),b=new T.Vector3()
  for(let i=0;i<flat.count;i++){
    a.fromBufferAttribute(flat,i);b.fromBufferAttribute(normal,lookup.getX(i))
    a.lerp(b,amount).normalize()
    flat.setXYZ(i,a.x,a.y,a.z)
  }
}

const TAN=[1.02,.95,.84],GREY=[.94,.92,.86],OCHRE=[1.08,.96,.78]
const tint=(rand,dark=0)=>{
  const k=rand(),base=k<.55?TAN:k<.83?GREY:OCHRE,b=.7+rand()*.36-dark
  return [base[0]*b,base[1]*b,base[2]*b]
}

/** Reparte instancias por losetas para descartar las que no se ven. */
export function tiled(geometry,material,list,size=96,layer=0){
  const tiles=new Map()
  for(const item of list){
    const key=Math.floor(item.x/size)+':'+Math.floor(item.z/size)
    let tile=tiles.get(key)
    if(!tile)tiles.set(key,tile=[])
    tile.push(item)
  }
  return [...tiles.values()].map(items=>instances(geometry,material,items,layer))
}

export function buildRocks(material,terrain,scenery,pass){
  const group=new T.Group()
  group.name='Roca'
  const rand=hash(7331)
  const tops=[] // cimas donde arraiga vegetación

  const hero=[1,2,3].map(i=>boulderGeometry(i*3.7,5))
  const shore=[1,2].map(i=>boulderGeometry(i*5.1+11,3,{wet:true}))
  const lists=new Map()
  const put=(geometry,item)=>{
    let list=lists.get(geometry)
    if(!list)lists.set(geometry,list=[])
    list.push(item)
  }
  const pick=set=>set[Math.floor(rand()*set.length)]

  // ----- Paredes de la costa -----
  const {coast}=scenery
  for(const range of scenery.cliffs??[]){
    for(let i=range.from;i<range.to;i++){
      const a=coast[i%coast.length],b=coast[(i+1)%coast.length]
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
      let nx=-dz/length,nz=dx/length
      // La normal apunta tierra adentro.
      if(terrain.coastAt((a[0]+b[0])/2+nx*12,(a[1]+b[1])/2+nz*12)<terrain.coastAt((a[0]+b[0])/2-nx*12,(a[1]+b[1])/2-nz*12)){nx=-nx;nz=-nz}
      for(let d=rand()*4;d<length;d+=6.5+rand()*2){
        const x=a[0]+dx*d/length,z=a[1]+dz*d/length
        const top=terrain.heightAt(x+nx*11,z+nz*11)
        if(top<3.4)continue
        const depth=4+rand()*2.5,width=5+rand()*3.5
        const cx=x+nx*(1.5+rand()*2),cz=z+nz*(1.5+rand()*2)
        const room=terrain.edgeAt(cx,cz)-1.5
        if(room<2)continue
        const sy=Math.max(3,top*.62+1.2)*(.85+rand()*.3)
        put(pick(shore),{x:cx,y:sy*.38-1.2,z:cz,yaw:Math.atan2(dx,dz)+(rand()-.5)*.7,
          sx:Math.min(depth,room),sy,sz:width,color:tint(rand),roll:(rand()-.5)*.14})
        if(rand()<.6){
          const s=1.2+rand()*2.6
          put(pick(shore),{x:x-nx*(2+rand()*7),y:-.3,z:z-nz*(2+rand()*7),yaw:rand()*7,
            sx:s*(1+rand()),sy:s*.8,sz:s,color:tint(rand,.12)})
        }
      }
    }
  }
  // ----- Escollos al pie de las playas -----
  for(let i=0;i<coast.length;i++){
    const a=coast[i],b=coast[(i+1)%coast.length]
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(let d=rand()*30;d<length;d+=26+rand()*40){
      const x=a[0]+(b[0]-a[0])*d/length+(rand()-.5)*14,z=a[1]+(b[1]-a[1])*d/length+(rand()-.5)*14
      if(terrain.edgeAt(x,z)<8||terrain.heightAt(x,z)>1.6)continue
      const s=.8+rand()*2.2
      put(pick(shore),{x,y:-.35,z,yaw:rand()*7,sx:s*(1+rand()*.6),sy:s*.75,sz:s,color:tint(rand,.15)})
    }
  }
  // ----- Farallones -----
  for(const [x,z,width,height] of scenery.stacks??[]){
    const sy=height*.78
    put(pick(shore),{x,y:sy*.42-.8,z,yaw:rand()*7,sx:width*.55,sy,sz:width*.46,color:tint(rand),roll:(rand()-.5)*.12})
    for(let i=0;i<3;i++){
      const a=rand()*7,r=width*(.45+rand()*.4),s=1+rand()*width*.18
      put(pick(shore),{x:x+Math.cos(a)*r,y:-.4,z:z+Math.sin(a)*r,yaw:a,sx:s*1.2,sy:s,sz:s,color:tint(rand,.1)})
    }
    if(height>9)tops.push({x,y:sy*.42-.8+sy*.82,z,r:width*.26})
  }
  // ----- Laderas empinadas: la roca asoma donde no agarra la selva -----
  const stones=[pass[5],pass[7]]
  const slope=[]
  const up=new T.Vector3()
  for(let z=-520;z<440;z+=6.6)for(let x=-780;x<330;x+=6.6){
    const jx=x+(rand()-.5)*5,jz=z+(rand()-.5)*5
    const h=terrain.heightAt(jx,jz)
    // Lejos de la pista la selva las tapa: allí no se siembran.
    const edge=terrain.edgeAt(jx,jz)
    if(h<2.4||edge<4.2||edge>95||terrain.cleared(jx,jz)>.4)continue
    terrain.normalAt(jx,jz,up)
    if(up.y>.73||rand()>.8)continue
    const steep=smooth(.73,.45,up.y)
    const s=1.7+rand()*2.3+steep*1.6
    const room=terrain.edgeAt(jx,jz)-1.4
    const size=Math.min(s,room)
    slope.push({x:jx-up.x*.6,y:h-size*.28,z:jz-up.z*.6,yaw:rand()*7,
      sx:size*(.85+rand()*.5),sy:size*(.8+rand()*.9),sz:size*(.85+rand()*.5),
      color:tint(rand),tilt:(rand()-.5)*.45,roll:(rand()-.5)*.45})
    // Peñascos grandes en las caras altas del cerro.
    if(h>13&&up.y<.68&&rand()<.16&&room>6){
      const big=Math.min(room,4.5+rand()*3.5)
      put(pick(hero),{x:jx-up.x*1.5,y:h-big*.3,z:jz-up.z*1.5,yaw:rand()*7,
        sx:big,sy:big*(1+rand()*.5),sz:big*.85,color:tint(rand),roll:(rand()-.5)*.25})
    }
    if(up.y>.6&&rand()<.13)tops.push({x:jx,y:h+size*.45,z:jz,r:size*.5})
  }
  // Afloramientos en ladera abierta/moderada: roca asomando entre mata seca
  // donde la selva no cierra. Semilla propia para no desplazar la roca ya
  // aprobada; siempre fuera del corredor y embebida en el talud.
  const orand=hash(91827)
  for(let z=-530;z<440;z+=7.4)for(let x=-785;x<330;x+=7.4){
    const jx=x+(orand()-.5)*5.6,jz=z+(orand()-.5)*5.6
    const h=terrain.heightAt(jx,jz),edge=terrain.edgeAt(jx,jz)
    if(h<2.3||edge<3.8||edge>112||terrain.cleared(jx,jz)>.55||terrain.pathAt(jx,jz)<3.4)continue
    terrain.normalAt(jx,jz,up)
    if(up.y<.52||up.y>.92)continue
    const patch=fbm(jx*.03-4,jz*.03+9)
    const density=terrain.densityAt(jx,jz)
    if(orand()>.16+Math.max(0,patch-.45)*.75+(1-density)*.22+(1-up.y)*.35)continue
    const room=edge-1.5
    const size=Math.min(.85+orand()*1.9+(1-up.y)*1.3,room)
    if(size<.55)continue
    slope.push({x:jx-up.x*.45,y:h-size*.34,z:jz-up.z*.45,yaw:orand()*7,
      sx:size*(.85+orand()*.55),sy:size*(.62+orand()*.65),sz:size*(.85+orand()*.55),
      color:tint(orand),tilt:(orand()-.5)*.4,roll:(orand()-.5)*.4})
    if(orand()<.34){
      const small=size*(.32+orand()*.3)
      slope.push({x:jx+(orand()-.5)*3.2,y:h-small*.3,z:jz+(orand()-.5)*3.2,yaw:orand()*7,
        sx:small*1.2,sy:small*.75,sz:small,color:tint(orand),tilt:(orand()-.5)*.5,roll:(orand()-.5)*.5})
    }
  }
  for(let i=0;i<stones.length;i++){
    const list=slope.filter((_,n)=>n%stones.length===i)
    for(const mesh of tiled(stones[i],material,list,220))group.add(mesh)
  }
  // ----- Arco natural -----
  const arch=scenery.arch
  const branch=arch&&branches.find(b=>b.id===arch.branch)
  if(branch){
    group.add(archMesh(branch,arch.at,material))
    const q=branch.points[Math.round((branch.points.length-1)*arch.at/branch.length)]
    const place=(l,y,s,sy=s)=>put(pick(hero),{x:q.p.x+q.n.x*l,y:q.p.y+y,z:q.p.z+q.n.z*l,
      yaw:rand()*7,sx:s,sy,sz:s,color:tint(rand),roll:(rand()-.5)*.2})
    place(-(branch.width/2+9),2,6,9)
    place(-(branch.width/2+13),-3,7,8)
    place(branch.width/2+12,-11,6.5,7)
    place(branch.width/2+16,-13,5,6)
    place(-(branch.width/2+7),13,4.5,3.5)
    for(const l of [-7,-2,3,8])tops.push({x:q.p.x+q.n.x*l,y:q.p.y+17-Math.abs(l-1)*.22,z:q.p.z+q.n.z*l,r:2.4})
  }

  // ----- Paredes de roca junto a la pista -----
  for(const wall of scenery.walls??[])group.add(wallMesh(wall,material,tops))

  // ----- Espinas de roca (isla de la horquilla): peñascos apilados -----
  for(const {from,to,width,height} of scenery.spines??[]){
    const length=Math.hypot(to[0]-from[0],to[1]-from[1])
    const dx=(to[0]-from[0])/length,dz=(to[1]-from[1])/length
    for(let d=0;d<=length;d+=2.6){
      const u=d/length,swell=.55+.45*Math.sin(Math.PI*(u*.86+.07))
      for(const [level,size] of [[0,.92],[.38,.7],[.7,.5]]){
        if(level>.3&&rand()<.2)continue
        const across=(rand()-.5)*width*(1-level)*1.1
        const x=from[0]+dx*d-dz*across,z=from[1]+dz*d+dx*across
        const room=terrain.edgeAt(x,z)-2.1
        const r=Math.min(width*size*swell*(.75+rand()*.5),room)
        if(r<1)continue
        const y=terrain.heightAt(x,z)+height*swell*level
        put(pick(hero),{x,y:y+r*.15,z,yaw:rand()*7,sx:r*(.85+rand()*.35),sy:r*(1+rand()*.55),sz:r*(.85+rand()*.35),
          color:tint(rand),roll:(rand()-.5)*.3,tilt:(rand()-.5)*.3})
        // Matorral en las grietas y, arriba, también palmeras.
        if(level>.6&&rand()<.7)tops.push({x,y:y+r*1.15,z,r:r>2.6?3.4:2})
        else if(level>.3&&rand()<.55)tops.push({x:x+(rand()-.5)*r,y:y+r*.95,z:z+(rand()-.5)*r,r:1.5})
      }
    }
  }

  // ----- Talud: bloques caídos al pie de pared, espinas, arco y costa -----
  // En la referencia el acantilado no nace limpio del suelo: hay una franja
  // de bloques desprendidos con tierra y plantas entre ellos.
  const trand=hash(551177)
  const talusSmall=boulderGeometry(8.9,1,{rough:.5})
  const talusBig=boulderGeometry(13.7,2,{rough:.5})
  const talus=[]
  const drop=(x,z,y,size)=>{
    if(terrain.edgeAt(x,z)<size*1.35+1.1)return
    talus.push({x,y:y+size*.22,z,yaw:trand()*7,
      sx:size*(.85+trand()*.6),sy:size*(.62+trand()*.55),sz:size*(.85+trand()*.6),
      color:tint(trand),tilt:(trand()-.5)*.55,roll:(trand()-.5)*.55})
  }
  for(const wall of scenery.walls??[]){
    const span=((wall.to-wall.from)%lap+lap)%lap
    for(let d=2;d<span-2;d+=1.9+trand()*1.6){
      const s=wrap(wall.from+d)
      const lateral=rail(s,wall.side)+2.2+trand()*(wall.offset-3.4)
      const p=at(s,wall.side*lateral,0)
      drop(p.x,p.z,Math.max(p.y,terrain.heightAt(p.x,p.z))-.25,.45+trand()*1.35)
      if(trand()<.4)drop(p.x+(trand()-.5)*3,p.z+(trand()-.5)*3,p.y-.3,.3+trand()*.7)
    }
  }
  for(const spine of scenery.spines??[]){
    const [ax,az]=spine.from,[bx,bz]=spine.to
    const length=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/length,nz=(bx-ax)/length
    for(let d=0;d<length;d+=1.7+trand()*1.5)for(const side of [-1,1]){
      if(trand()<.25)continue
      const off=side*(spine.width*(.75+trand()*.85))
      const x=ax+(bx-ax)*d/length+nx*off,z=az+(bz-az)*d/length+nz*off
      drop(x,z,terrain.heightAt(x,z)-.2,.4+trand()*1.25)
    }
  }
  if(branch){
    const q=branch.points[Math.round((branch.points.length-1)*arch.at/branch.length)]
    const w=branch.width/2
    for(let i=0;i<46;i++){
      const side=trand()<.5?-1:1
      const lateral=side*(w+3.2+trand()*7.5),along=(trand()-.5)*15
      const x=q.p.x+q.n.x*lateral+q.t.x*along,z=q.p.z+q.n.z*lateral+q.t.z*along
      drop(x,z,Math.max(-.6,terrain.heightAt(x,z))-.25,.5+trand()*1.7)
    }
  }
  for(const range of scenery.cliffs??[]){
    for(let i=range.from;i<range.to;i++){
      const a=coast[i%coast.length],b=coast[(i+1)%coast.length]
      const length=Math.hypot(b[0]-a[0],b[1]-a[1])
      for(let d=trand()*6;d<length;d+=4.5+trand()*4){
        const x=a[0]+(b[0]-a[0])*d/length+(trand()-.5)*5
        const z=a[1]+(b[1]-a[1])*d/length+(trand()-.5)*5
        if(terrain.heightAt(x,z)>7)continue
        drop(x,z,Math.max(-.7,terrain.heightAt(x,z))-.2,.45+trand()*1.5)
      }
    }
  }
  const talusLists=[talus.filter((_,n)=>n%3),talus.filter((_,n)=>!(n%3))]
  for(const mesh of tiled(talusSmall,material,talusLists[0],170))group.add(mesh)
  for(const mesh of tiled(talusBig,material,talusLists[1],170))group.add(mesh)

  for(const [geometry,list] of lists)for(const mesh of tiled(geometry,material,list,260))group.add(mesh)
  return {group,tops,talus:talus.length}
}

// Acantilado continuo a lo largo de la pista: cara quebrada en bancos, que se
// echa hacia atrás al subir, y una cornisa arriba donde arraiga la vegetación.
function wallMesh({from,to,side,offset,height},material,tops){
  const span=((to-from)%lap+lap)%lap
  const columns=Math.ceil(span/1.35),rows=19
  const position=[],info=[],uv=[],index=[]
  for(let i=0;i<=columns;i++){
    const s=wrap(from+span*i/columns)
    const taper=smooth(0,22,span*i/columns)*smooth(0,22,span*(1-i/columns))
    const crest=height*(.3+.7*taper)*(.72+.56*fbm3(s*.045,3.1,offset))
    const foot=at(s,side*(rail(s,side)+offset),0),r=right(s)
    for(let j=0;j<=rows+3;j++){
      // Las tres últimas filas forman la cornisa que cae hacia atrás.
      const back=Math.max(0,j-rows)
      const v=Math.min(1,j/rows)
      const x=foot.x+r.x*side*(v*v*3.6+back*3.2),z=foot.z+r.z*side*(v*v*3.6+back*3.2)
      const y=foot.y-2+v*(crest+2)-back*back*.7
      const big=fbm3(x*.11,y*.09,z*.11)-.5,fine=noise3(x*.62,y*.8,z*.62)-.5
      // Bloques y bancos con escalón: la pared se fractura en la silueta.
      const block=noise3(Math.floor(x*.24),Math.floor(y*.34),Math.floor(z*.24))-.5
      const band=Math.floor(y*.34+big*2.6)
      const step=noise3(band,offset*1.3,7.7)-.5
      const ledgeFrac=((y*.34+big*2.6)%1+1)%1
      const ledge=Math.sin(y*1.9+big*10)
      const relief=big*5.2+fine*1.5+block*3.3+step*.7+ledge*.35
        -(ledgeFrac<.15?(.15-ledgeFrac)*1.7:0)
      const amount=back?.25:smooth(0,.12,v)
      position.push(x+r.x*side*relief*amount,y+fine*.5,z+r.z*side*relief*amount)
      const hollow=clamp(.6-relief*.17,0,1)
      info.push(3,clamp(.92-hollow*.55+fine*.3+block*.22-(ledgeFrac<.17?.16:0)
          -(1-smooth(0,.25,v))*.22,.16,1),
        .86+noise3(x*.21,y*.6,z*.21)*.38+step*.18,clamp(v,0,1))
      uv.push(0,0)
    }
    if(i%5===2&&taper>.6)tops.push({x:foot.x+r.x*side*8.2,y:foot.y+crest-.9,z:foot.z+r.z*side*8.2,r:i%15===2?3.4:2.4})
  }
  const step=rows+4
  for(let i=0;i<columns;i++)for(let j=0;j<step-1;j++){
    const a=i*step+j,b=a+step
    if(side>0)index.push(a,a+1,b,b,a+1,b+1)
    else index.push(a,b,a+1,b,b+1,a+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('info',new T.Float32BufferAttribute(info,4))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  const faceted=g.toNonIndexed()
  soften(faceted,.14)
  g.dispose()
  return instances(faceted,material,[{x:0,y:0,z:0,color:[1.06,.99,.86]}],0)
}

// Arco: un tubo rocoso que nace junto al cerro, pasa sobre la calzada (gálibo
// de más de 6 m) y apoya su otra pata en el mar.
function archMesh(branch,at,material){
  const q=branch.points[Math.round((branch.points.length-1)*at/branch.length)]
  const w=branch.width/2
  const node=(l,y)=>new T.Vector3(q.p.x+q.n.x*l,y,q.p.z+q.n.z*l)
  const h=q.p.y
  const path=new T.CatmullRomCurve3([
    node(-(w+6.5),h-4),node(-(w+5),h+7),node(-(w-1),h+12.6),node(1,h+14),
    node(w+2,h+12.4),node(w+6.5,h+7),node(w+8.5,h-5),node(w+9.5,-3)
  ],false,'centripetal')
  const rings=84,sides=40
  const position=[],info=[],uv=[],index=[]
  const depth=new T.Vector3(q.t.x,0,q.t.z),normal=new T.Vector3(),centre=node(0,h+2)
  for(let i=0;i<=rings;i++){
    const u=i/rings,c=path.getPointAt(u),tangent=path.getTangentAt(u)
    normal.crossVectors(tangent,depth).normalize()
    if(normal.dot(c.clone().sub(centre))<0)normal.negate() // hacia fuera del arco
    const foot=Math.abs(u-.45)*2
    const across=3.7+foot*foot*2.3,along=5.6+foot*2.4
    for(let j=0;j<=sides;j++){
      const t=j/sides*Math.PI*2,cos=Math.cos(t),sin=Math.sin(t)
      const p=c.clone().addScaledVector(normal,cos*across).addScaledVector(depth,sin*along)
      const n=fbm3(p.x*.19,p.y*.19,p.z*.19)-.5
      const fine=noise3(p.x*.71,p.y*.93,p.z*.71)-.5
      const block=noise3(Math.floor(p.x*.26),Math.floor(p.y*.36),Math.floor(p.z*.26))-.5
      const band=Math.floor(p.y*.38+n*2.8)
      const step=noise3(band,4.9,2.3)-.5
      const ledgeFrac=((p.y*.38+n*2.8)%1+1)%1
      const ledge=Math.sin(p.y*2.05+n*7)*.2
      // Hacia dentro se esculpe poco para no invadir el gálibo.
      const relief=(n*4.4+fine*1.35+block*2.9+step*.65+ledge
        -(ledgeFrac<.15?(.15-ledgeFrac)*1.5:0))*(cos<-.25?.3:1)
      p.addScaledVector(normal,cos*relief).addScaledVector(depth,sin*relief*.8)
      position.push(p.x,p.y,p.z)
      const under=smooth(.1,-.9,cos)
      info.push(3,clamp(.88+n*.75+block*.24-under*.48-(ledgeFrac<.17?.15:0),.14,1),
        .86+noise3(p.x*.3,p.y*.3,p.z*.3)*.36+step*.16,clamp((p.y+2)/(h+18),0,1))
      uv.push(1-smooth(.2,4.2,p.y),0)
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1
    index.push(a,b,a+1,a+1,b,b+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('info',new T.Float32BufferAttribute(info,4))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  // Fractura caliza: caras casi planas, aristas vivas.
  const faceted=g.toNonIndexed()
  soften(faceted,.14)
  g.dispose()
  const mesh=instances(faceted,material,[{x:0,y:0,z:0,color:[1.06,.99,.86]}],0)
  return mesh
}
