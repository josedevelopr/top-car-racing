// Vegetación tropical del circuito: selva con los árboles, arbustos y helechos
// de STRADA teñidos de verde costero, pasto en los arcenes y palmeras propias.
import * as T from 'three'
import {growth} from '../nature.js'
import {crownMesh} from '../nature-lod.js'
import {meadowGeometry,meadowMaterial} from '../meadow.js'
import {at,rail,half,lap,wrap,def,branches,nearest} from './frame.js'
import {instances} from './geometry.js'
import {clamp,lerp,smooth,noise2,fbm} from './noise.js'
import {within} from './road.js'

const hash=seed=>{let n=seed;return ()=>((n=(n*16807)%2147483647)-1)/2147483646}
const STRIDE=20
// Medidas de cada especie para su silueta lejana (ver scatter.js).
const CROWN=[[17.37,19.37],[18.54,19.09],[16.42,22.58]]
const HEIGHT=[17.37,17.39,20.26]
// Verde costero profundo y variado (referencias de Jose), no lima uniforme.
const HUES=[[.52,.72,.42],[.62,.8,.45],[.72,.84,.52]]

const matrix=new T.Matrix4(),quaternion=new T.Quaternion(),euler=new T.Euler()
const position=new T.Vector3(),scale=new T.Vector3()
// Un registro = matriz (con datos libres en la cuarta fila) + color.
function record(x,y,z,yaw,sx,sy,sz,color,extra=[0,0,0,0]){
  const out=new Float32Array(STRIDE)
  quaternion.setFromEuler(euler.set(0,yaw,0))
  matrix.compose(position.set(x,y,z),quaternion,scale.set(sx,sy,sz)).toArray(out,0)
  out[3]=extra[0];out[7]=extra[1];out[11]=extra[2];out[15]=extra[3]
  out[16]=color[0];out[17]=color[1];out[18]=color[2]
  return out
}

/** Instancias cercanas al auto: se rehacen al avanzar unos metros. */
class Near{
  constructor(geometry,material,capacity,radius,records,layer,kind){
    const mesh=this.mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,new T.Color(1,1,1))
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.count=0
    mesh.layers.set(layer)
    this.capacity=capacity;this.radius=radius
    this.records=records;this.kind=kind
    this.cells=new Map()
    for(const r of records){
      const key=this.key(r[12],r[14])
      let list=this.cells.get(key)
      if(!list)this.cells.set(key,list=[])
      list.push(r)
    }
    this.x=1e9;this.z=1e9
  }
  key(x,z){return (Math.floor(x/32)+256)*1024+Math.floor(z/32)+256}
  update(x,z){
    if(Math.hypot(x-this.x,z-this.z)<4)return
    this.x=x;this.z=z
    const {mesh,radius,capacity}=this
    const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array
    const span=Math.ceil(radius/32),limit=radius*radius
    const found=[]
    for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
      const list=this.cells.get(this.key(x+i*32,z+j*32))
      if(!list)continue
      for(const r of list){
        const d=(r[12]-x)**2+(r[14]-z)**2
        if(d<limit)found.push([d,r])
      }
    }
    if(found.length>capacity)found.sort((a,b)=>a[0]-b[0])
    const n=Math.min(found.length,capacity)
    for(let k=0;k<n;k++){
      const r=found[k][1]
      for(let e=0;e<16;e++)matrices[k*16+e]=r[e]
      colors[k*3]=r[16];colors[k*3+1]=r[17];colors[k*3+2]=r[18]
    }
    mesh.count=n
    mesh.instanceMatrix.clearUpdateRanges();mesh.instanceColor.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,n*16);mesh.instanceColor.addUpdateRange(0,n*3)
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
  }
}

// ----- Palmera: tronco curvo anillado y penachos de foliolos -----
function palmGeometry(seed,detail){
  const rand=hash(seed)
  const P=[],N=[],uv=[],tone=[],tint=[],flex=[],index=[]
  const vertex=(p,u,v,color,isLeaf,bend)=>{
    P.push(p.x,p.y,p.z);uv.push(u,v);tone.push(...color);tint.push(isLeaf);flex.push(bend)
    return P.length/3-1
  }
  const lean=.9+rand()*1.5,height=9.2
  const trunkAt=t=>new T.Vector3(lean*t*t,height*t,lean*.3*Math.sin(t*3.1)*t)
  const sides=detail?7:5,segments=detail?12:4
  const bark=[.37,.31,.23]
  let previous=null
  for(let i=0;i<=segments;i++){
    const t=i/segments,c=trunkAt(t)
    const radius=lerp(.27,.15,t)*(1+(detail&&i%2?.16:0))+(i===0?.1:0)
    const ring=Array.from({length:sides+1},(_,k)=>{
      const a=k/sides*Math.PI*2
      return vertex(new T.Vector3(c.x+Math.cos(a)*radius,c.y-(i===0?.4:0),c.z+Math.sin(a)*radius),
        k/sides*2,-40+t*6,bark,0,t*t*.45)
    })
    if(previous)for(let k=0;k<sides;k++)index.push(previous[k],ring[k],previous[k+1],previous[k+1],ring[k],ring[k+1])
    previous=ring
  }
  const crown=trunkAt(1)
  const fronds=detail?11:8
  for(let f=0;f<fronds;f++){
    const a=f*2.399+rand()*.5,lift=f<3?1.25:f<7?.62:.18
    const dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),side=new T.Vector3(-dir.z,0,dir.x)
    const reach=3.6+rand()*1.5
    const spine=t=>crown.clone().addScaledVector(dir,t*reach).setY(crown.y+t*reach*lift-t*t*reach*(.62+lift*.55))
    const green=[.055+rand()*.055,.16+rand()*.09,.028+rand()*.03]
    const dry=f>fronds-3&&rand()<.55?[.3,.23,.07]:green
    if(!detail){
      let last=null
      for(let i=0;i<=5;i++){
        const t=i/5,p=spine(t),w=.95*Math.sin(Math.PI*(t*.86+.07))
        const row=[-1,0,1].map(k=>vertex(p.clone().addScaledVector(side,k*w).setY(p.y-Math.abs(k)*w*.42),
          t,(k+1)/2,dry,1,.3+t*.9))
        if(last)for(let k=0;k<2;k++)index.push(last[k],last[k+1],row[k],row[k],last[k+1],row[k+1])
        last=row
      }
      continue
    }
    // Raquis
    let last=null
    for(let i=0;i<=8;i++){
      const t=i/8,p=spine(t),w=lerp(.07,.012,t)
      const row=[-1,1].map(k=>vertex(p.clone().addScaledVector(side,k*w),t,.5,[.22,.23,.07],1,.2+t*.7))
      if(last)index.push(last[0],last[1],row[0],row[0],last[1],row[1])
      last=row
    }
    for(let i=0;i<17;i++){
      const t=.07+i/17*.9
      const p=spine(t),q=spine(t+.05),along=q.clone().sub(p).normalize()
      const long=1.35*Math.sin(Math.PI*(t*.82+.14))*(.85+rand()*.3)
      for(const k of [-1,1]){
        const tip=p.clone().addScaledVector(side,k*long*.86).addScaledVector(along,long*.5)
        tip.y-=long*(.3+t*.3)
        const mid=p.clone().lerp(tip,.45).addScaledVector(along,.14)
        mid.y+=long*.09
        const a0=vertex(p,t,.5,dry,1,.25+t*.8),a1=vertex(p.clone().addScaledVector(along,.17),t+.04,.5,dry,1,.25+t*.8)
        const m=vertex(mid,t,.5+k*.3,dry,1,.4+t),e=vertex(tip,t,.5+k*.5,dry,1,.6+t)
        index.push(a0,a1,m,a0,m,e)
      }
    }
  }
  // Cocos
  for(let i=0;i<(detail?4:0);i++){
    const a=i*1.7,c=crown.clone().add(new T.Vector3(Math.cos(a)*.27,-.3,Math.sin(a)*.27))
    const tips=[[.2,0,0],[-.2,0,0],[0,.22,0],[0,-.22,0],[0,0,.2],[0,0,-.2]]
      .map(([x,y,z])=>vertex(c.clone().add(new T.Vector3(x,y,z)),.3,-38,[.5,.36,.16],0,.45))
    const [r,l,u,d,f,b]=tips
    index.push(r,u,f, f,u,l, l,u,b, b,u,r, f,d,r, l,d,f, b,d,l, r,d,b)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  g.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function buildFlora({materials,plants,habitat,terrain,scenery,tops,u}){
  const group=new T.Group()
  group.name='Vegetación'
  const rand=hash(20117)
  const trees=[[],[],[]],far=[],palms=[],shrubs=[],ferns=[],grass=[]
  const up=new T.Vector3()

  const palm=(x,z,size=1,y=terrain.heightAt(x,z))=>{
    const s=size*(.8+rand()*.42),b=.78+rand()*.34,warm=rand()
    const item={x,y:y-.15,z,yaw:rand()*7,sx:s,sy:s*(.9+rand()*.25),sz:s,color:[b*(.88+warm*.24),b,b*(.72+warm*.18)]}
    // Venga de donde venga el dato, ninguna palmera arraiga en el corredor de la
    // pista: a menos de 2,5 m del muro solo puede estar en alto, sobre la roca.
    const road=nearest(x,z)
    if(road.edge>=2.5||y>road.y+6)palms.push(item)
  }
  const tree=(x,z,y,species,height)=>{
    const k=height/HEIGHT[species],girth=k*(.9+rand()*.25),b=.72+rand()*.42,h=HUES[species],warm=rand()
    const color=[b*h[0]*(.86+warm*.34),b*h[1]*(.92+warm*.16),b*h[2]*(.82+warm*.2)]
    trees[species].push(record(x,y-.25,z,rand()*7,girth,k,girth,color,[rand()*7.4-3.7,0,0,0]))
    const [w,H]=CROWN[species]
    const tile=Math.floor(rand()*4)+species*4
    far.push({x,y:y-.25,z,matrix:record(x,y-.25,z,0,girth*w,k*H,k,color,[0,tile,0,0])})
  }
  const shrub=(x,z,size,y=terrain.heightAt(x,z))=>{
    const b=.58+rand()*.5,warm=rand()
    shrubs.push(record(x,y-.08,z,rand()*7,size*(1+rand()*.4),size*(.75+rand()*.4),size*(1+rand()*.4),
      [b*(.5+warm*.34),b*(.78+warm*.18),b*(.36+warm*.18)],[95,0,0,0]))
  }
  const fern=(x,z,size,y=terrain.heightAt(x,z))=>{
    const b=.62+rand()*.46,warm=rand()
    ferns.push(record(x,y-.04,z,rand()*7,size,size*(.8+rand()*.4),size,
      [b*(.48+warm*.3),b*(.82+warm*.16),b*(.34+warm*.16)],[52,0,0,0]))
  }

  // ----- Selva: rejilla con desorden sobre todo el terreno que la admite -----
  for(let z=-560;z<460;z+=6.4)for(let x=-800;x<345;x+=6.4){
    const jx=x+(rand()-.5)*4.6,jz=z+(rand()-.5)*4.6
    const density=terrain.densityAt(jx,jz)
    if(rand()>density*.96)continue
    const e=terrain.edgeAt(jx,jz)
    if(e<6.2)continue
    terrain.normalAt(jx,jz,up,4)
    if(up.y<.56)continue
    const y=terrain.heightAt(jx,jz)
    if(rand()<(e<22?.2:.075)){palm(jx,jz,1.05,y);continue}
    const n=noise2(jx*.031,jz*.031)
    const species=n<.42?0:n<.66?1:2
    tree(jx,jz,y,species,(e<11?6.5:8.5)+rand()*(e<11?4:7))
  }
  // ----- Palmeras en hilera: datos del trazado, playas, laguna y cimas -----
  for(const zone of def.zones??[]){
    if(zone.kind!=='palms')continue
    const side=-zone.side,from=zone.from*lap,span=((zone.to-zone.from+1)%1)*lap
    for(let d=0;d<span;d+=zone.gap){
      const s=wrap(from+d),p=at(s,side*(rail(s,side)+5.5+rand()*3.5),0)
      if(terrain.edgeAt(p.x,p.z)>2.6)palm(p.x,p.z,1)
    }
  }
  const {coast}=scenery
  for(let i=0;i<coast.length;i++){
    const a=coast[i],b=coast[(i+1)%coast.length]
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(let d=rand()*8;d<length;d+=7+rand()*5){
      let x=a[0]+(b[0]-a[0])*d/length,z=a[1]+(b[1]-a[1])*d/length
      if(!(scenery.beaches??[]).some(([bx,bz,r])=>Math.hypot(x-bx,z-bz)<r*1.15))continue
      // Avanza tierra adentro hasta pisar arena firme.
      let nx=-(b[1]-a[1])/length,nz=(b[0]-a[0])/length
      if(terrain.coastAt(x+nx*14,z+nz*14)<terrain.coastAt(x-nx*14,z-nz*14)){nx=-nx;nz=-nz}
      const inland=15+rand()*17
      x+=nx*inland+(rand()-.5)*5;z+=nz*inland+(rand()-.5)*5
      const y=terrain.heightAt(x,z)
      if(y>.9&&y<7&&terrain.edgeAt(x,z)>5&&terrain.cleared(x,z)<.4)palm(x,z,1,y)
    }
  }
  for(const g of scenery.lagoons??[]){
    for(let a=0;a<Math.PI*2;a+=.07+rand()*.05){
      const x=g.x+Math.cos(a)*g.rx*(1.08+rand()*.12),z=g.z+Math.sin(a)*g.rz*(1.2+rand()*.25)
      const y=terrain.heightAt(x,z)
      if(y>.8&&y<7.5&&terrain.edgeAt(x,z)>5&&terrain.cleared(x,z)<.4&&rand()<.7)palm(x,z,.95,y)
    }
  }
  for(const top of tops){
    if(top.r>3&&rand()<.6)palm(top.x,top.z,.72,top.y)
    for(let i=0;i<3;i++){
      const a=rand()*7,r=rand()*top.r
      shrub(top.x+Math.cos(a)*r,top.z+Math.sin(a)*r,1.4+rand()*1.8,top.y-.2-r*.25)
    }
  }
  // Palmeras de las islas rocosas (horquilla y bifurcación).
  for(const [x,z] of scenery.crestPalms??[])palm(x,z,.9)

  // ----- Sotobosque -----
  for(let z=-540;z<445;z+=3.1)for(let x=-785;x<335;x+=3.1){
    const jx=x+(rand()-.5)*2.6,jz=z+(rand()-.5)*2.6
    const e=terrain.edgeAt(jx,jz)
    if(e<1.1||e>62)continue
    const y=terrain.heightAt(jx,jz)
    if(y<1.7||terrain.cleared(jx,jz)>.5)continue
    const density=terrain.densityAt(jx,jz)
    terrain.normalAt(jx,jz,up)
    const rocky=up.y<.82&&up.y>.3
    const patch=fbm(jx*.07,jz*.07)
    if(e<9){
      // Orla junto al muro: matas, helechos y pasto alto.
      if(patch>.47&&rand()<.34&&e>2.2)shrub(jx,jz,.75+rand()*1.1,y)
      else if(rand()<.2+density*.25)fern(jx,jz,.7+rand()*.9,y)
      if(rand()<.55){const b=.68+rand()*.5,warm=rand();grass.push(record(jx,y-.03,jz,rand()*7,.42,.3+rand()*.34,.42,[b*(.72+warm*.5),b,b*(.5+warm*.3)]))}
    }else if((density>.25||rocky)&&rand()<(rocky?.3:.22)+density*.2){
      shrub(jx,jz,1.1+rand()*2,y)
    }else if(density>.3&&rand()<.1)fern(jx,jz,1.1+rand(),y)
  }
  // ----- Pasto corto en los arcenes -----
  const gravel=(s,side)=>(def.escapes??[]).some(c=>-c.side===side&&within(s/lap,c.from,c.to))
  for(const side of [-1,1]){
    for(let s=0;s<lap;s+=.9){
      const inner=half(s)+1.7,outer=rail(s,side)-.2
      if(outer<inner||gravel(s,side)||noise2(s*.09,side*5.3)<.3)continue
      for(let i=0;i<2;i++){
        const p=at(s+rand()*.8,side*lerp(inner,outer,rand()),-.02)
        const onBranch=branches.some(b=>b.points.some(q=>(p.x-q.p.x)**2+(p.z-q.p.z)**2<(b.width/2+.6)**2))
        if(onBranch)continue
        const b=.66+rand()*.52,warm=rand()
        grass.push(record(p.x,p.y-.02,p.z,rand()*7,.3,.14+rand()*.16,.3,[b*(.7+warm*.55),b,b*(.48+warm*.3)]))
      }
    }
  }

  // ----- Montaje -----
  const crowns=[0,1,2].map(i=>crownMesh(habitat[i]))
  const near=[
    ...crowns.map((geometry,i)=>new Near(geometry,plants.mat,230,44,trees[i],3,'tree')),
    new Near(growth(14),plants.mat,950,82,shrubs,3,'shrub'),
    new Near(growth(11),plants.mat,520,48,ferns,3,'fern')
  ]
  const meadow=meadowMaterial(u,{coastal:true})
  near.push(new Near(meadowGeometry(),meadow,900,30,grass,4,'grass'))
  for(const n of near)group.add(n.mesh)

  // Siluetas lejanas de todos los árboles, por losetas.
  const poster=growth(17)
  const tiles=new Map()
  for(const t of far){
    const key=Math.floor(t.x/150)+':'+Math.floor(t.z/150)
    let tile=tiles.get(key)
    if(!tile)tiles.set(key,tile=[])
    tile.push(t.matrix)
  }
  for(const records of tiles.values()){
    const mesh=new T.InstancedMesh(poster,plants.mat,records.length)
    const box=new T.Box3(),point=new T.Vector3()
    records.forEach((r,i)=>{
      for(let e=0;e<16;e++)mesh.instanceMatrix.array[i*16+e]=r[e]
      mesh.setColorAt(i,new T.Color(r[16],r[17],r[18]))
      box.expandByPoint(point.set(r[12],r[13],r[14]))
    })
    // La cuarta fila lleva datos: la esfera se calcula a partir de las bases.
    mesh.boundingSphere=box.getBoundingSphere(new T.Sphere())
    mesh.boundingSphere.radius+=20
    mesh.matrixAutoUpdate=false
    mesh.layers.set(3)
    mesh.renderOrder=6
    group.add(mesh)
  }

  // Palmeras: cercanas con foliolos, lejanas como penachos simples.
  const variants=[5,17,29].map(seed=>[palmGeometry(seed,true),palmGeometry(seed,false)])
  const clusters=new Map()
  palms.forEach((item,i)=>{
    const key=Math.floor(item.x/90)+':'+Math.floor(item.z/90)+':'+i%3
    let c=clusters.get(key)
    if(!c)clusters.set(key,c={variant:i%3,items:[]})
    c.items.push(item)
  })
  const lods=[]
  for(const {variant,items} of clusters.values()){
    const [full,simple]=variants[variant].map(geometry=>instances(geometry,materials.palm,items,0))
    full.visible=false
    group.add(full,simple)
    const centre=items.reduce((c,p)=>c.add(new T.Vector3(p.x,p.y,p.z)),new T.Vector3()).divideScalar(items.length)
    lods.push({full,simple,centre})
  }

  let lodX=1e9,lodZ=1e9
  function update(car,odometer){
    for(const n of near)n.update(car.x,car.z)
    meadow.uniforms.grassRange.value=1
    plants.mat.uniforms.woodAnchor.value.set(car.x,car.z)
    plants.mat.uniforms.woodScale.value=1
    plants.mat.uniforms.woodRear.value=1e6
    plants.mat.uniforms.woodRange.value.set(10,24,40,1e6)
    if(Math.hypot(car.x-lodX,car.z-lodZ)<6)return
    lodX=car.x;lodZ=car.z
    for(const l of lods){
      const close=Math.hypot(l.centre.x-car.x,l.centre.z-car.z)<130
      l.full.visible=close;l.simple.visible=!close
    }
  }
  // `near`: lo que se instancia alrededor del auto, para poder revisarlo entero.
  return {group,update,near,counts:{trees:far.length,palms:palms.length,shrubs:shrubs.length,ferns:ferns.length,grass:grass.length}}
}
