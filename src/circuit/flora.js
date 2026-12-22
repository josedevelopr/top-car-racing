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
  constructor(geometry,material,capacity,radius,records,layer,kind,fadeRing=false){this.fadeRing=fadeRing
    // La capacidad pedida es la del perfil Auto; se reserva un 28 % más
    // para High/Ultra y Low recorta conteo y radio (densidad por perfil).
    this.baseCapacity=capacity;this.baseRadius=radius;this.density=1
    capacity=Math.ceil(capacity*1.28)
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
  setDensity(density){
    density=clamp(density,.62,1.28)
    if(Math.abs(density-this.density)>.001){this.density=density;this.x=1e9;this.z=1e9}
  }
  update(x,z){
    if(Math.hypot(x-this.x,z-this.z)<3)return
    this.x=x;this.z=z
    const {mesh}=this
    const radius=this.baseRadius*Math.sqrt(this.density)
    const capacity=Math.min(this.capacity,Math.round(this.baseCapacity*this.density))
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
      if(this.fadeRing){
        // Anillo exterior: la instancia crece al entrar en vez de aparecer
        // de golpe (contactos y guijarros no tienen fade en su shader).
        const t=clamp((radius-Math.sqrt(found[k][0]))/(radius*.18),0,1),f=t*t*(3-2*t)
        for(const e of [0,1,2,4,5,6,8,9,10])matrices[k*16+e]*=f
      }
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

// ----- Hoja ancha tropical: agave/yuca, arbusto de hoja grande y helecho
// gigante. Geometría propia de hojas curvadas con el material de palmera
// (tone/tint/flex); el atributo info deja que el pase de sombra de la flora
// (layer 3, plants.depth) las desvanezca por distancia como al sotobosque.
function broadleafGeometry(kind,seed){
  const rand=hash(seed)
  const P=[],uv=[],tone=[],tint=[],flex=[],info=[],index=[]
  const vertex=(p,u,v,color,bend)=>{
    P.push(p.x,p.y,p.z);uv.push(u,v);tone.push(...color);tint.push(1);flex.push(bend)
    info.push(4,.42+.58*v,1,bend)
    return P.length/3-1
  }
  const mix3=(a,b,t)=>a.map((c,i)=>c+(b[i]-c)*t)
  // Una hoja: nervadura central levantada y bordes caídos (sección en V).
  function blade(angle,length,width,lift,droop,base,tip,segments,originY=0,serrate=0){
    const dir=new T.Vector3(Math.cos(angle),0,Math.sin(angle))
    const side=new T.Vector3(-dir.z,0,dir.x)
    let previous=null
    for(let i=0;i<=segments;i++){
      const t=i/segments
      const reach=length*t
      const y=originY+length*(lift*t-droop*t*t)
      const w=width*Math.sin(Math.PI*Math.min(1,t*1.12))*(1-serrate*Math.abs(Math.sin(t*22)))
      const centre=dir.clone().multiplyScalar(reach).setY(y)
      const color=mix3(base,tip,t)
      const row=[-1,0,1].map(k=>{
        const p=centre.clone().addScaledVector(side,k*w)
        p.y-=Math.abs(k)*w*.5
        return vertex(p,(k+1)/2,t,color,t*t)
      })
      if(previous)for(let k=0;k<2;k++)
        index.push(previous[k],previous[k+1],row[k],row[k],previous[k+1],row[k+1])
      previous=row
    }
  }
  if(kind==='agave'){
    // Roseta rígida azul-verdosa, puntas secas: repisas y pie de roca.
    const base=[.05,.145,.09],tip=[.21,.33,.19]
    for(let i=0;i<17;i++){
      const inner=i>11
      blade(i*2.399+rand()*.35,(inner?.72:1.05)+rand()*.35,.085+rand()*.035,
        inner?.95:.48+rand()*.3,inner?.28:.42,base,
        rand()<.3?[.34,.28,.1]:tip,2)
    }
  }else if(kind==='broadleaf'){
    // Arbusto de hojas grandes y brillantes sobre tallos cortos.
    const base=[.042,.135,.042],tip=[.145,.29,.085]
    for(let i=0;i<13;i++)
      blade(i*2.399+rand()*.6,1.05+rand()*.65,.34+rand()*.2,.34+rand()*.42,.5+rand()*.35,
        base,rand()<.22?[.2,.24,.06]:tip,2,.18+rand()*.62)
  }else{
    // Helecho gigante: frondas arqueadas con borde dentado.
    const base=[.04,.125,.04],tip=[.13,.27,.075]
    for(let i=0;i<11;i++)
      blade(i*2.399+rand()*.45,1.45+rand()*.65,.27+rand()*.11,.62+rand()*.3,.78+rand()*.3,
        base,tip,4,.05,.34)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  g.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
  g.setAttribute('info',new T.Float32BufferAttribute(info,4))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// Mata alta barata (80 tris): el meadow de Strada pesa 147 tris por mata y
// aquí hacen falta cientos junto a pista y escapatorias.
function tallGrassGeometry(){
  const rand=hash(7331)
  const P=[],anatomy=[],index=[]
  for(let i=0;i<20;i++){
    const a=i*2.399+rand()*.7,c=Math.cos(a),s=Math.sin(a)
    const r=.05+rand()*.24,x=r*c,z=r*s
    const h=.8+rand()*.55,lean=.16+rand()*.34,w=.032+rand()*.032
    const shade=.88+rand()*.62
    let previous=null
    for(let k=0;k<=2;k++){
      const t=k/2,bend=lean*t*t
      const cx=x+c*bend,cz=z+s*bend,cy=h*(t-.18*t*t*t)
      const row=[-1,1].map(side=>{
        P.push(cx-s*w*side*(1-t*.72),cy,cz+c*w*side*(1-t*.72))
        anatomy.push(0,t,shade)
        return P.length/3-1
      })
      if(previous)index.push(previous[0],previous[1],row[0],row[0],previous[1],row[1])
      previous=row
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('anatomy',new T.Float32BufferAttribute(anatomy,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// Mata corta densa (24 tris): el césped de la referencia no es una alfombra
// texturizada, son matas bajas gastadas junto al piano y el guardarraíl.
// Mismo atributo anatomy que la mata alta para compartir material meadow.
function shortGrassGeometry(){
  const rand=hash(9182)
  const P=[],anatomy=[],index=[]
  for(let i=0;i<12;i++){
    const a=i*2.399+rand()*.8,c=Math.cos(a),s=Math.sin(a)
    const r=.04+rand()*.2,x=r*c,z=r*s
    const h=.3+rand()*.3,lean=.1+rand()*.22,w=.03+rand()*.03
    const shade=.85+rand()*.65
    let previous=null
    for(let k=0;k<=2;k++){
      const t=k/2,bend=lean*t*t
      const cx=x+c*bend,cz=z+s*bend,cy=h*(t-.15*t*t*t)
      const row=[-1,1].map(side=>{
        P.push(cx-s*w*side*(1-t*.7),cy,cz+c*w*side*(1-t*.7))
        anatomy.push(0,t,shade)
        return P.length/3-1
      })
      if(previous)index.push(previous[0],previous[1],row[0],row[0],previous[1],row[1])
      previous=row
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('anatomy',new T.Float32BufferAttribute(anatomy,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// Mancha de contacto instanciada (material skid): sombra propia barata bajo
// las plantas grandes, además de la sombra del sol del atlas.
function contactGeometry(){
  const P=[0,.02,0],tone=[.34,0,0],uv=[.5,0],index=[]
  for(let i=0;i<=14;i++){
    const a=i/14*Math.PI*2
    P.push(Math.cos(a),.02,Math.sin(a));tone.push(0,0,0);uv.push((Math.cos(a)+1)/2,0)
    if(i)index.push(0,i,i+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}


// Guijarro/piedra suelta aplastada (20 tris) para bordes de escapatoria y
// afloramientos de ladera: gravilla visible sin invadir la superficie útil.
function pebbleGeometry(){
  const rand=hash(4242)
  const g=new T.IcosahedronGeometry(1,0)
  const p=g.attributes.position,tone=[],tint=[],uv=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    p.setXYZ(i,x*(.82+rand()*.3),y*.42,z*(.82+rand()*.3))
    tone.push(.62,.58,.5);tint.push(1);uv.push(.08,0)
  }
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function buildFlora({materials,plants,habitat,terrain,scenery,tops,u}){
  const group=new T.Group()
  group.name='Vegetación'
  const rand=hash(20117)
  const trees=[[],[],[]],far=[],palms=[],shrubs=[],ferns=[],grass=[]
  const agaves=[],broadleaf=[],giantFerns=[],tallGrass=[],contacts=[],pebbles=[],shortGrass=[]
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
      [b*(.5+warm*.34),b*(.78+warm*.18),b*(.36+warm*.18)],[114,0,0,0]))
  }
  const fern=(x,z,size,y=terrain.heightAt(x,z))=>{
    const b=.62+rand()*.46,warm=rand()
    ferns.push(record(x,y-.04,z,rand()*7,size,size*(.8+rand()*.4),size,
      [b*(.48+warm*.3),b*(.82+warm*.16),b*(.34+warm*.16)],[74,0,0,0]))
  }

  // Hoja ancha con sombra de contacto; el rango en extra[0] alimenta el
  // desvanecido por distancia del pase de sombra de la flora.
  const tropical=(list,x,z,size,y=terrain.heightAt(x,z),range=100)=>{
    const b=.66+rand()*.44,warm=rand()
    list.push(record(x,y-.05,z,rand()*7,size*(.9+rand()*.35),size*(.82+rand()*.4),size*(.9+rand()*.35),
      [b*(.82+warm*.4),b,b*(.74+warm*.3)],[range,0,0,0]))
    if(size>.82)contacts.push(record(x,y+.01,z,rand()*7,size*1.25,1,size*1.25,[1,1,1]))
  }
  const agave=(x,z,size,y)=>tropical(agaves,x,z,size,y,97)
  const broad=(x,z,size,y)=>tropical(broadleaf,x,z,size,y,102)
  const giantFern=(x,z,size,y)=>tropical(giantFerns,x,z,size,y,89)
  const tall=(x,z,size=1,y=terrain.heightAt(x,z),dry=false)=>{
    const b=.62+rand()*.52,warm=rand()
    const color=dry?[b*(1.18+warm*.42),b*(1.02+warm*.3),b*(.5+warm*.22)]
      :[b*(.72+warm*.55),b,b*(.48+warm*.3)]
    tallGrass.push(record(x,y-.02,z,rand()*7,size*(.8+rand()*.5),size*(.75+rand()*.55),size*(.8+rand()*.5),color,[1,0,0,0]))
  }
  const pebble=(x,z,size,y=terrain.heightAt(x,z))=>{
    const b=.72+rand()*.5,warm=rand()
    pebbles.push(record(x,y+size*.08,z,rand()*7,size*(.8+rand()*.7),size*(.7+rand()*.6),size*(.8+rand()*.7),
      [b*(.96+warm*.18),b*(.9+warm*.1),b*(.78+warm*.08)]))
    if(size>.55)contacts.push(record(x,y+.015,z,rand()*7,size*1.7,1,size*1.7,[1,1,1]))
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
    // Bolsillo de tierra oscura en la repisa: las plantas no flotan sobre
    // la roca desnuda, arraigan en suelo acumulado entre bloques.
    contacts.push(record(top.x,top.y-.12,top.z,rand()*7,top.r*1.15,1,top.r*1.15,[1,1,1]))
    if(top.r>3&&rand()<.6)palm(top.x,top.z,.72,top.y)
    for(let i=0;i<3;i++){
      const a=rand()*7,r=rand()*top.r
      shrub(top.x+Math.cos(a)*r,top.z+Math.sin(a)*r,1.4+rand()*1.8,top.y-.2-r*.25)
    }
    // Repisa de roca: agaves y hoja ancha donde la referencia los pone.
    for(let i=0;i<4;i++){
      const a=rand()*7,r=rand()*top.r*.92
      const x=top.x+Math.cos(a)*r,z=top.z+Math.sin(a)*r,y=top.y-.25-r*.28
      if(rand()<.55)agave(x,z,.8+rand()*.7,y);else broad(x,z,.85+rand()*.8,y)
      if(rand()<.5)tall(x+(rand()-.5)*2,z+(rand()-.5)*2,.9,y)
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
      if(patch>.47&&rand()<.42&&e>2.2)shrub(jx,jz,.75+rand()*1.1,y)
      else if(rand()<.26+density*.3)fern(jx,jz,.7+rand()*.9,y)
      if(rand()<.72){const b=.68+rand()*.5,warm=rand();grass.push(record(jx,y-.03,jz,rand()*7,.5,.42+rand()*.42,.5,[b*(.72+warm*.5),b,b*(.5+warm*.3)]))}
      if(e>2.4&&rand()<.3)tall(jx+(rand()-.5)*1.6,jz+(rand()-.5)*1.6,.85+rand()*.5,y)
    }else if((density>.25||rocky)&&rand()<(rocky?.38:.28)+density*.24){
      shrub(jx,jz,1.1+rand()*2,y)
    }else if(density>.3&&rand()<.16)fern(jx,jz,1.1+rand(),y)
  }
  // ----- Pasto corto en los arcenes -----
  const gravel=(s,side)=>(def.escapes??[]).some(c=>-c.side===side&&within(s/lap,c.from,c.to))
  for(const side of [-1,1]){
    for(let s=0;s<lap;s+=.9){
      const inner=half(s)+1.7,outer=rail(s,side)-.2
      if(outer<inner||gravel(s,side)||noise2(s*.09,side*5.3)<.3)continue
      for(let i=0;i<3;i++){
        const p=at(s+rand()*.8,side*lerp(inner,outer,rand()),-.02)
        const onBranch=branches.some(b=>b.points.some(q=>(p.x-q.p.x)**2+(p.z-q.p.z)**2<(b.width/2+.6)**2))
        if(onBranch)continue
        const b=.66+rand()*.52,warm=rand()
        grass.push(record(p.x,p.y-.02,p.z,rand()*7,.38,.2+rand()*.22,.38,[b*(.7+warm*.55),b,b*(.48+warm*.3)]))
      }
    }
  }

  // ----- Mata corta densa en el arcén de césped -----
  // Semilla propia; densidad por perfil vía Near (Low ~0,76x, High 1,28x).
  // Junto al piano va seca/gastada, hacia el muro más verde, en manchas.
  const srand=hash(31415)
  for(const side of [-1,1]){
    for(let s=0;s<lap;s+=.55){
      if(gravel(s,side))continue
      const patch=fbm(s*.045,side*8.4)
      if(patch<.34)continue
      const inner=half(s)+1.35,outer=rail(s,side)-.35
      if(outer<inner)continue
      const tufts=patch>.58?3:2
      for(let i=0;i<tufts;i++){
        if(srand()<.22)continue
        const lateral=lerp(inner,outer,Math.pow(srand(),.8))
        const p=at(s+srand()*.5,side*lateral,-.02)
        const onBranch=branches.some(b=>b.points.some(q=>(p.x-q.p.x)**2+(p.z-q.p.z)**2<(b.width/2+.7)**2))
        if(onBranch)continue
        const worn=1-(lateral-inner)/Math.max(.1,outer-inner)
        const dry=srand()<.25+worn*.5
        const b=.78+srand()*.55,warm=srand()
        const color=dry?[b*(1.15+warm*.45),b*(1+warm*.32),b*(.48+warm*.22)]
          :[b*(.68+warm*.5),b,b*(.46+warm*.3)]
        const size=.9+srand()*.85
        shortGrass.push(record(p.x,p.y-.02,p.z,srand()*7,size,size*(.8+srand()*.5),size,color,[1,0,0,0]))
      }
    }
  }

  // ----- Hoja ancha donde la cámara la ve: borde de pista, pie de
  // acantilado, repisas, miradores y perímetro de escapatorias. Semilla
  // propia para no desplazar la flora ya aprobada al cambiar esta ronda.
  const trand=hash(90210)
  const plantCluster=(x,z,y,rocky)=>{
    const roll=trand()
    if(rocky&&roll<.48)agave(x,z,.85+trand()*.75,y)
    else if(roll<.72)broad(x,z,.95+trand()*.9,y)
    else giantFern(x,z,.95+trand()*.85,y)
    // Compañeros: la planta sola se lee puesta; en grupo se lee sotobosque.
    const companions=2+Math.floor(trand()*3)
    for(let i=0;i<companions;i++){
      const a=trand()*7,r=.9+trand()*2.1
      const cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r
      if(terrain.edgeAt(cx,cz)<2.3)continue
      const cy=terrain.heightAt(cx,cz)
      if(cy<1.2)continue
      const pick=trand()
      if(pick<.34)shrub(cx,cz,.8+trand()*1.2,cy)
      else if(pick<.58)fern(cx,cz,.8+trand()*.9,cy)
      else if(pick<.78)tall(cx,cz,.9+trand()*.6,cy)
      else if(rocky)agave(cx,cz,.65+trand()*.55,cy)
      else broad(cx,cz,.7+trand()*.65,cy)
    }
    if(trand()<.75)tall(x+(trand()-.5)*2.4,z+(trand()-.5)*2.4,1+trand()*.6,y)
  }
  // Orla de pista y pie de talud/acantilado, a ambos lados de la vuelta.
  for(const side of [-1,1])for(let s=0;s<lap;s+=2.3){
    if(trand()<.42)continue
    const back=2.7+trand()*7.5
    const p=at(s+trand()*2,side*(rail(s,side)+back),0)
    if(branches.some(b=>b.points.some(q=>(p.x-q.p.x)**2+(p.z-q.p.z)**2<(b.width/2+2.4)**2)))continue
    const y=terrain.heightAt(p.x,p.z)
    if(y<1.6||terrain.cleared(p.x,p.z)>.45)continue
    terrain.normalAt(p.x,p.z,up)
    const rocky=up.y<.84
    const patch=fbm(p.x*.055+7,p.z*.055-3)
    const density=terrain.densityAt(p.x,p.z)
    if(patch<.38&&density<.22&&!rocky)continue
    if(trand()<.72)plantCluster(p.x,p.z,y,rocky)
    else tall(p.x,p.z,1+trand()*.7,y)
  }
  // Sotobosque general cercano: manchas, no alfombra uniforme.
  for(let z=-535;z<440;z+=4.3)for(let x=-780;x<330;x+=4.3){
    const jx=x+(trand()-.5)*3.4,jz=z+(trand()-.5)*3.4
    const e=terrain.edgeAt(jx,jz)
    if(e<2.5||e>58)continue
    const y=terrain.heightAt(jx,jz)
    if(y<1.7||terrain.cleared(jx,jz)>.5)continue
    terrain.normalAt(jx,jz,up)
    const rocky=up.y<.84&&up.y>.3
    const density=terrain.densityAt(jx,jz)
    const patch=fbm(jx*.06-5,jz*.06+9)
    if(trand()<(rocky?.16:.07)+density*.13+(patch>.58?.08:0))plantCluster(jx,jz,y,rocky)
  }
  // Espinas de roca de horquilla y bifurcación: repisas con agave/hoja ancha.
  for(const spine of scenery.spines??[]){
    const [ax,az]=spine.from,[bx,bz]=spine.to
    const length=Math.hypot(bx-ax,bz-az)
    for(let d=0;d<length;d+=2.6){
      if(trand()<.3)continue
      const t=d/length,off=(trand()-.5)*(spine.width??7)*1.5
      const nx=-(bz-az)/length,nz=(bx-ax)/length
      const x=ax+(bx-ax)*t+nx*off,z=az+(bz-az)*t+nz*off
      if(terrain.edgeAt(x,z)<2.4)continue
      const y=terrain.heightAt(x,z)
      if(y<2)continue
      if(trand()<.62)agave(x,z,.8+trand()*.8,y)
      else broad(x,z,.85+trand()*.8,y)
      if(trand()<.55)tall(x+(trand()-.5)*2,z+(trand()-.5)*2,.9,y)
    }
  }
  // Miradores: anillo vegetal fuera de la plataforma del público.
  for(const view of scenery.viewpoints??[])for(let i=0;i<26;i++){
    const a=trand()*Math.PI*2,r=(view.radius??8)+1.2+trand()*4.5
    const x=view.x+Math.cos(a)*r,z=view.z+Math.sin(a)*r
    if(terrain.edgeAt(x,z)<2.4)continue
    const y=terrain.heightAt(x,z)
    if(y<1.5)continue
    if(trand()<.55)plantCluster(x,z,y,trand()<.4)
    else tall(x,z,1+trand()*.6,y)
  }
  // Perímetro de escapatorias y arcenes de arena: mata seca, guijarros y
  // agaves detrás del muro/neumáticos y en los extremos, nunca sobre la
  // superficie de escape que usa el coche. Ojo con las unidades: las
  // escapatorias del trazado van en fracción de vuelta y lado invertido;
  // los arcenes de arena del scenery van en metros y lado de simulación.
  const escapeZones=[
    ...(def.escapes??[]).map(z=>({from:z.from*lap,to:z.to*lap,side:-z.side})),
    ...(scenery.sandVerges??[])
  ]
  for(const zone of escapeZones){
    const side=zone.side
    for(let s=zone.from;s<zone.to;s+=1.35){
      if(trand()<.18)continue
      const p=at(s+trand(),side*(rail(s,side)+.9+trand()*3.8),0)
      const y=terrain.heightAt(p.x,p.z)
      if(y<1.2||terrain.cleared(p.x,p.z)>.6)continue
      tall(p.x,p.z,1.05+trand()*.8,y,trand()<.72)
      if(trand()<.42)tall(p.x+(trand()-.5)*2,p.z+(trand()-.5)*2,.9+trand()*.65,y,trand()<.7)
      if(trand()<.34)pebble(p.x+(trand()-.5)*2.4,p.z+(trand()-.5)*2.4,.22+trand()*.5,y)
      if(trand()<.12)agave(p.x,p.z,.7+trand()*.55,y)
    }
    // Extremos longitudinales: la colonización entra por las esquinas.
    for(const end of [zone.from-3,zone.to+3])for(let i=0;i<14;i++){
      const s=end+(trand()-.5)*7
      const p=at(s,side*(rail(s,side)+.8+trand()*3.2),0)
      const y=terrain.heightAt(p.x,p.z)
      if(y<1.2)continue
      if(trand()<.68)tall(p.x,p.z,1+trand()*.7,y,trand()<.65)
      else pebble(p.x,p.z,.25+trand()*.55,y)
    }
  }
  // Laderas abiertas: mata seca grande, arbustos y piedras en manchas donde
  // la selva no cierra (hacia el mar, taludes y claros), a escala legible
  // desde altura. Semilla propia; densidad por perfil vía Near.
  const orand=hash(77123)
  for(let z=-545;z<445;z+=5.1)for(let x=-790;x<335;x+=5.1){
    const jx=x+(orand()-.5)*4.2,jz=z+(orand()-.5)*4.2
    const e=terrain.edgeAt(jx,jz)
    if(e<3.6||e>92)continue
    const y=terrain.heightAt(jx,jz)
    if(y<2||terrain.cleared(jx,jz)>.62||terrain.pathAt(jx,jz)<3.2)continue
    terrain.normalAt(jx,jz,up)
    if(up.y<.48)continue
    const density=terrain.densityAt(jx,jz)
    const patch=fbm(jx*.035+13,jz*.035-7)
    const openSlope=(1-density)*.55+(1-up.y)*.75+Math.max(0,patch-.42)*.9
    if(orand()>openSlope*.62)continue
    const dry=orand()<.68
    tall(jx,jz,1.25+orand()*.85,y,dry)
    if(orand()<.55)tall(jx+(orand()-.5)*2.6,jz+(orand()-.5)*2.6,1.05+orand()*.7,y,orand()<.7)
    const pick=orand()
    if(pick<.2)shrub(jx+(orand()-.5)*2,jz+(orand()-.5)*2,.9+orand()*1.3,y)
    else if(pick<.34)agave(jx,jz,.75+orand()*.65,y)
    else if(pick<.62)pebble(jx+(orand()-.5)*2.4,jz+(orand()-.5)*2.4,.3+orand()*.75,y)
    if(orand()<.3)contacts.push(record(jx,y+.015,jz,orand()*7,2.1,1,2.1,[1,1,1]))
  }
  // Junto a las palmeras de cresta ya colocadas: sotobosque a su pie.
  for(const [x,z] of scenery.crestPalms??[])for(let i=0;i<7;i++){
    const a=trand()*7,r=1.4+trand()*4
    const cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r
    if(terrain.edgeAt(cx,cz)<2.4)continue
    const y=terrain.heightAt(cx,cz)
    if(y<1.5)continue
    if(trand()<.6)plantCluster(cx,cz,y,true)
    else tall(cx,cz,1,y)
  }


  // ----- Montaje -----
  const crowns=[0,1,2].map(i=>crownMesh(habitat[i]))
  const near=[
    ...crowns.map((geometry,i)=>new Near(geometry,plants.mat,270,56,trees[i],3,'tree')),
    new Near(growth(14),plants.mat,1350,108,shrubs,3,'shrub'),
    new Near(growth(11),plants.mat,760,70,ferns,3,'fern')
  ]
  const meadow=meadowMaterial(u,{coastal:true})
  near.push(new Near(meadowGeometry(),meadow,700,30,grass,4,'grass'))
  near.push(new Near(broadleafGeometry('agave',101),materials.palm,420,92,agaves,3,'agave'))
  near.push(new Near(broadleafGeometry('broadleaf',202),materials.palm,560,96,broadleaf,3,'broadleaf'))
  near.push(new Near(broadleafGeometry('fern',303),materials.palm,400,84,giantFerns,3,'giant-fern'))
  near.push(new Near(tallGrassGeometry(),meadow,1350,76,tallGrass,4,'tall-grass'))
  near.push(new Near(shortGrassGeometry(),meadow,2300,66,shortGrass,4,'short-grass'))
  near.push(new Near(pebbleGeometry(),materials.tinted,700,84,pebbles,3,'pebble',true))
  const contactNear=new Near(contactGeometry(),materials.skid,1080,90,contacts,4,'contact',true)
  contactNear.mesh.renderOrder=2
  near.push(contactNear)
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
  const variants=[5,17,29,41,53].map(seed=>[palmGeometry(seed,true),palmGeometry(seed,false)])
  const clusters=new Map()
  palms.forEach((item,i)=>{
    const key=Math.floor(item.x/120)+':'+Math.floor(item.z/120)+':'+i%5
    let c=clusters.get(key)
    if(!c)clusters.set(key,c={variant:i%5,items:[]})
    c.items.push(item)
  })
  const lods=[]
  for(const {variant,items} of clusters.values()){
    const [full,simple]=variants[variant].map(geometry=>instances(geometry,materials.palm,items,0))
    full.visible=false
    group.add(full,simple)
    const centre=items.reduce((c,p)=>c.add(new T.Vector3(p.x,p.y,p.z)),new T.Vector3()).divideScalar(items.length)
    const spread=Math.max(...items.map(p=>Math.hypot(p.x-centre.x,p.z-centre.z)))
    lods.push({full,simple,centre,spread})
  }

  let lodX=1e9,lodZ=1e9,density=1,anchor=null
  // Centro de streaming adelantado: el anillo de instancias se precarga
  // hacia donde va el auto (look-ahead ~1,15 s de marcha, tope por perfil),
  // suavizado para que en curvas y la horquilla no oscile ni se quede atrás
  // de golpe. Sin velocidad (órbita, foto) el ancla es el propio punto.
  function update(car,profileDensity=1,velocity=null){
    density=clamp(profileDensity,.62,1.28)
    const vx=velocity?.vx??0,vz=velocity?.vz??0,speed=Math.hypot(vx,vz)
    const lead=Math.min(speed*1.15,42*Math.sqrt(density))
    const tx=car.x+(speed>.1?vx/speed*lead:0),tz=car.z+(speed>.1?vz/speed*lead:0)
    if(!anchor||Math.hypot(car.x-anchor.x,car.z-anchor.z)>90)anchor={x:tx,z:tz}
    else{anchor.x+=(tx-anchor.x)*.06;anchor.z+=(tz-anchor.z)*.06}
    for(const n of near){n.setDensity(density);n.update(anchor.x,anchor.z)}
    meadow.uniforms.grassRange.value=Math.sqrt(density)
    plants.mat.uniforms.woodAnchor.value.set(anchor.x,anchor.z)
    plants.mat.uniforms.woodScale.value=1.7
    plants.mat.uniforms.woodRear.value=1e6
    plants.mat.uniforms.woodRange.value.set(14,32,50,1e6)
    if(Math.hypot(anchor.x-lodX,anchor.z-lodZ)<6)return
    lodX=anchor.x;lodZ=anchor.z
    for(const l of lods){
      // Histéresis y distancia al borde del cluster: el penacho detallado
      // entra a 155 m del borde y no sale hasta 185 m, sin parpadeo.
      const edge=Math.hypot(l.centre.x-anchor.x,l.centre.z-anchor.z)-l.spread
      const close=l.full.visible?edge<185*Math.sqrt(density):edge<155*Math.sqrt(density)
      l.full.visible=close;l.simple.visible=!close
    }
  }
  // `near`: lo que se instancia alrededor del auto, para poder revisarlo entero.
  return {group,update,near,counts:{trees:far.length,palms:palms.length,shrubs:shrubs.length,ferns:ferns.length,grass:grass.length,agaves:agaves.length,broadleaf:broadleaf.length,giantFerns:giantFerns.length,tallGrass:tallGrass.length,shortGrass:shortGrass.length,contacts:contacts.length,pebbles:pebbles.length}}
}
