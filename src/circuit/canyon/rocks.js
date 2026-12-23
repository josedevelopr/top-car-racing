// Roca suelta del cañón: bloques en los cantiles, derrubios, guijarros en los
// arcenes y mesetas lejanas. Ninguna pieza entra en un corredor.
import * as T from 'three'
import {fbm3} from '../noise.js'
import {instances} from '../geometry.js'
import {lap,at,half} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {DOMAIN} from './shape.js'

export const rng=seed=>()=>((seed=(seed*16807)%2147483647)-1)/2147483646
const TINTS=[[1,1,1],[1.12,1.01,.9],[.85,.79,.77],[1.05,.95,.88],[.93,.89,.9]]

/** Bloque de arenisca: masa irregular, rota en lajas y con caras planas. */
export function boulderGeometry(seed,segments){
  const g=new T.BoxGeometry(2,2,2,segments,segments,segments).toNonIndexed()
  const p=g.attributes.position,v=new T.Vector3(),round=new T.Vector3()
  const noise=(k,f)=>fbm3(v.x*f+seed*k,v.y*f-seed,v.z*f+seed*3.3,3)-.5
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    round.copy(v).normalize().multiplyScalar(1.3)
    v.lerp(round,.66)
    v.multiplyScalar(1+noise(7.1,1.5)*1.25)
    // Sesgo y quiebres grandes: ninguna cara queda paralela a otra.
    const x=v.x+noise(2.3,.8)*.9+v.y*.22,z=v.z+noise(4.9,.8)*.9-v.y*.14
    const y=v.y*.5+Math.round(v.y*2.4)/2.4*.5+noise(1.7,1.1)*.45
    p.setXYZ(i,x,y*.8,z)
  }
  g.computeVertexNormals()
  g.setAttribute('tone',new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3))
  g.setAttribute('tint',new T.BufferAttribute(new Float32Array(p.count).fill(1),1))
  g.computeBoundingSphere()
  return g
}

// Meseta lejana: talud al pie, paredes verticales con repisas y techo plano.
function mesaGeometry(seed){
  const rand=rng(seed)
  const profile=[[1.5,0],[1.16,.24],[1.02,.34],[.99,.58],[.9,.61],[.87,.84],[.8,.87],[.77,1]]
  const sides=30
  const wobble=Array.from({length:sides},()=>.78+rand()*.44)
  const rings=profile.map(([r,y],k)=>Array.from({length:sides},(_,i)=>{
    const a=i/sides*Math.PI*2,w=r*wobble[i]*(1+(rand()-.5)*.08)
    return new T.Vector3(Math.cos(a)*w,y+(k===0?0:(rand()-.5)*.02),Math.sin(a)*w)
  }))
  const position=[]
  const push=(...points)=>{for(const p of points)position.push(p.x,p.y,p.z)}
  for(let k=1;k<rings.length;k++)for(let i=0;i<sides;i++){
    const j=(i+1)%sides,a=rings[k-1][i],b=rings[k-1][j],c=rings[k][j],d=rings[k][i]
    push(a,d,c);push(a,c,b)
  }
  const top=new T.Vector3(0,1.01,0),last=rings.at(-1)
  for(let i=0;i<sides;i++)push(top,last[(i+1)%sides],last[i])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  const count=position.length/3
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(count*2),2))
  g.setAttribute('tone',new T.Float32BufferAttribute(new Float32Array(count*3).fill(1),3))
  g.setAttribute('tint',new T.Float32BufferAttribute(new Float32Array(count).fill(1),1))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

export function canyonRocks(material,shape,terrain,outcrops=[]){
  const rand=rng(70921)
  const big=[],middle=[],small=[]
  const clear=(x,z,size,margin)=>{
    // Las lajas sobresalen bastante de su tamaño nominal.
    if(shape.clearance(x,z)<size*1.7+margin)return false
    const tunnel=shape.tunnelAt(x,z)
    if(tunnel!==null&&tunnel<11+size)return false
    const bridge=shape.bridgeAt(x,z)
    return !bridge||bridge.lat>11+size*1.3
  }
  const rock=(list,x,y,z,size,squash=1,r=rand)=>list.push({x,y,z,yaw:r()*7,tilt:(r()-.5)*.24,roll:(r()-.5)*.24,
    sx:size*(.85+r()*.4),sy:size*(.7+r()*.55)*squash,sz:size*(.85+r()*.4),
    color:TINTS[Math.floor(r()*TINTS.length)]})

  // ----- Peñascos sueltos que separan las dos rutas -----
  for(const [x,z,radius] of outcrops){
    for(let i=0;i<9;i++){
      const a=rand()*Math.PI*2,reach=i===0?0:radius*(.35+rand()*.75)
      const qx=x+Math.cos(a)*reach,qz=z+Math.sin(a)*reach
      let size=i===0?radius*.72:radius*(.18+rand()*.34)
      // Encoge lo que no cabe entre los muros.
      while(size>.5&&!clear(qx,qz,size,.6))size*=.8
      if(clear(qx,qz,size,.6))rock(i<4?big:middle,qx,terrain.heightAt(qx,qz)-size*.16,qz,size,i===0?1.15:1)
    }
  }
  // ----- Cantiles: bloques que rompen el perfil, con su derrubio al pie -----
  for(let z=DOMAIN.z0+4;z<DOMAIN.z1;z+=6.5)for(let x=DOMAIN.x0+4;x<DOMAIN.x1;x+=6.5){
    const px=x+(rand()-.5)*5,pz=z+(rand()-.5)*5
    // Solo en taludes: en pared casi vertical cualquier bloque se lee como una
    // piedra flotando, y el relieve lo dan ya los estratos de la malla.
    const slope=terrain.slopeAt(px,pz)
    if(slope<.85||slope>1.6||rand()>.34)continue
    const size=1.2+rand()*rand()*3.6
    // Se empuja ladera adentro: asoma como saliente, no como un cubo pegado.
    const hx=terrain.heightAt(px+3,pz)-terrain.heightAt(px-3,pz),hz=terrain.heightAt(px,pz+3)-terrain.heightAt(px,pz-3)
    const grade=Math.hypot(hx,hz)||1
    const bx=px+hx/grade*size*.55,bz=pz+hz/grade*size*.55
    if(!clear(bx,bz,size,1.2))continue
    rock(big,bx,Math.min(terrain.heightAt(bx,bz),terrain.heightAt(px,pz)+size*.4)-size*.62,bz,size,.82)
    for(let i=0;i<2;i++){
      const qx=px+(rand()-.5)*size*5,qz=pz+(rand()-.5)*size*5,s=.35+rand()*.9
      if(clear(qx,qz,s,.9)&&terrain.slopeAt(qx,qz)<1.2)rock(middle,qx,terrain.heightAt(qx,qz)-s*.2,qz,s)
    }
  }
  // ----- Bloques sueltos en lomas y repisas -----
  for(let i=0;i<9000;i++){
    const x=DOMAIN.x0+rand()*(DOMAIN.x1-DOMAIN.x0),z=DOMAIN.z0+rand()*(DOMAIN.z1-DOMAIN.z0)
    const size=rand()<.06?1.1+rand()*1.4:.22+rand()*rand()*.9
    const edge=shape.clearance(x,z)
    if(edge>(shape.inside(x,z)>.5?180:75)||terrain.slopeAt(x,z)>.8||shape.yard(x,z)>.25||!clear(x,z,size,.8))continue
    rock(middle,x,terrain.heightAt(x,z)-size*.22,z,size)
  }
  // ----- Guijarros en los arcenes: bajos, no estorban -----
  const open=new Set(['main','branch'])
  const scatter=(point,inner,outer)=>{
    const l=inner+rand()*Math.max(.05,outer-inner),size=.035+rand()*rand()*.11
    const p=point(l)
    // En las horquillas se solapan dos cotas: el guijarro va en la más baja.
    const floor=Math.min(p.y,shape.query(p.x,p.z,open).y)
    small.push({x:p.x,y:floor+size*.2-.02,z:p.z,yaw:rand()*7,sx:size,sy:size*.75,sz:size*1.2,
      color:TINTS[Math.floor(rand()*TINTS.length)]})
  }
  for(let s=0;s<lap;s+=.55)for(const side of [-1,1]){
    if(rand()>.55)continue
    const inner=mainRoad.pave(s,side)+.2,outer=mainRoad.walls(s,side)-.15
    if(outer-inner<.5)continue
    scatter(l=>at(s,side*l,0),inner,outer)
  }
  if(forkRoad)for(let m=0;m<forkRoad.length;m+=1.1)for(const side of [-1,1]){
    if(rand()>.5)continue
    scatter(l=>forkRoad.point(m,side*l,0),5.7,6.6)
  }

  // ----- Derrubio al pie de las paredes: el suelo llano junto a un talud fuerte.
  // Con su propio azar, para no mover el resto del decorado.
  const fall=rng(1931)
  for(let z=DOMAIN.z0+3;z<DOMAIN.z1;z+=4.5)for(let x=DOMAIN.x0+3;x<DOMAIN.x1;x+=4.5){
    const px=x+(fall()-.5)*3,pz=z+(fall()-.5)*3
    if(shape.clearance(px,pz)>55||shape.yard(px,pz)>.25||terrain.slopeAt(px,pz)>.55)continue
    const h=terrain.heightAt(px,pz),turn=fall()*Math.PI/4
    let toWall=null
    for(let a=0;a<8&&!toWall;a++){
      const ax=Math.cos(turn+a*Math.PI/4),az=Math.sin(turn+a*Math.PI/4)
      if(terrain.heightAt(px+ax*4,pz+az*4)-h>3.5)toWall=[ax,az]
    }
    if(!toWall||fall()>.6)continue
    for(let i=0;i<4;i++){
      const reach=fall()*2.2,size=i===0?.4+fall()*fall()*1.1:.12+fall()*.3
      const qx=px+toWall[0]*reach+(fall()-.5)*3,qz=pz+toWall[1]*reach+(fall()-.5)*3
      if(clear(qx,qz,size,1.2))rock(i===0?middle:small,qx,terrain.heightAt(qx,qz)-size*.18,qz,size,1,fall)
    }
  }

  const group=new T.Group()
  group.name='Rocas'
  const add=(list,segments,seeds,tile,layer)=>{
    seeds.forEach((seed,v)=>{
      const geometry=boulderGeometry(seed,segments)
      const tiles=new Map()
      list.forEach((item,i)=>{
        if(i%seeds.length!==v)return
        const key=Math.floor(item.x/tile)+':'+Math.floor(item.z/tile)
        let bucket=tiles.get(key)
        if(!bucket)tiles.set(key,bucket=[])
        bucket.push(item)
      })
      for(const bucket of tiles.values())group.add(instances(geometry,material,bucket,layer))
    })
  }
  add(big,3,[2,9],450,0)
  add(middle,2,[11],450,1)
  add(small,1,[23],340,1)

  // ----- Mesetas y torreones al fondo, más allá de la malla -----
  const mesas=[]
  const cx=(DOMAIN.x0+DOMAIN.x1)/2,cz=(DOMAIN.z0+DOMAIN.z1)/2
  const hx=(DOMAIN.x1-DOMAIN.x0)/2,hz=(DOMAIN.z1-DOMAIN.z0)/2
  for(let i=0;i<34;i++){
    const a=i/34*Math.PI*2+(rand()-.5)*.12
    const c=Math.cos(a),s=Math.sin(a)
    const reach=Math.min(hx/Math.max(.001,Math.abs(c)),hz/Math.max(.001,Math.abs(s)))
    const r=reach+90+rand()*260,width=55+rand()*95
    mesas.push({x:cx+c*r,y:-42,z:cz+s*r,yaw:rand()*7,sx:width,sy:62+rand()*90,sz:width*(.7+rand()*.6),
      color:TINTS[i%TINTS.length]})
  }
  for(let v=0;v<3;v++)group.add(instances(mesaGeometry(101+v*37),material,mesas.filter((m,i)=>i%3===v),1))
  return {group}
}
