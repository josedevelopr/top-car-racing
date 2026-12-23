// Matorral seco y matas de paja del cañón, instanciados por teselas. Las matas
// altas proyectan sombra; ninguna invade un corredor.
import * as T from 'three'
import {lap,at} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {instances} from '../geometry.js'
import {noise2} from '../noise.js'
import {DOMAIN} from './shape.js'
import {rng} from './rocks.js'

const TINTS=[[1,1,1],[1.12,1.08,.86],[.82,.9,.8],[1.2,1,.8],[.9,.86,.82]]

function build(position,normal,tone){
  const count=position.length/3
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(count*2),2))
  g.setAttribute('tint',new T.Float32BufferAttribute(new Float32Array(count).fill(1),1))
  g.computeBoundingSphere()
  return g
}

/** Arbusto de ramillas y hojas menudas, de unos 0,8 m de radio. */
function shrubGeometry(seed,base){
  const rand=rng(seed),position=[],normal=[],tone=[]
  const triangle=(a,b,c,up,shade)=>{
    for(const p of [a,b,c]){
      position.push(p.x,p.y,p.z)
      normal.push(up.x,up.y,up.z)
      // Más oscuro por dentro y abajo.
      const deep=.55+.55*Math.min(1,p.length())
      tone.push(base[0]*shade*deep,base[1]*shade*deep,base[2]*shade*deep)
    }
  }
  for(let k=0;k<40;k++){
    const a=rand()*Math.PI*2,rise=.16+rand()*rand()*1.25,reach=.5+rand()*.42
    const dir=new T.Vector3(Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise))
    const side=new T.Vector3(-Math.sin(a),0,Math.cos(a))
    const foot=new T.Vector3((rand()-.5)*.22,.02,(rand()-.5)*.22)
    const tip=foot.clone().addScaledVector(dir,reach)
    const up=new T.Vector3(dir.x*.4,1,dir.z*.4).normalize()
    triangle(foot.clone().addScaledVector(side,.022),foot.clone().addScaledVector(side,-.022),tip,up,.72+rand()*.2)
    for(let j=0;j<3;j++){
      const c=foot.clone().lerp(tip,.45+rand()*.55)
      c.x+=(rand()-.5)*.16;c.y+=(rand()-.5)*.12;c.z+=(rand()-.5)*.16
      const spread=()=>new T.Vector3((rand()-.5)*.2,(rand()-.3)*.15,(rand()-.5)*.2).add(c)
      triangle(spread(),spread(),spread(),up,.85+rand()*.4)
    }
  }
  return build(position,normal,tone)
}

/** Arbusto seco: solo ramillas quebradas, sin hoja. */
function deadGeometry(seed){
  const rand=rng(seed),position=[],normal=[],tone=[]
  const twig=(from,to,width,shade)=>{
    const side=new T.Vector3(to.z-from.z,0,from.x-to.x).normalize().multiplyScalar(width)
    for(const p of [from.clone().add(side),from.clone().sub(side),to]){
      position.push(p.x,p.y,p.z)
      normal.push(from.x*.4,1,from.z*.4)
      tone.push(.5*shade,.39*shade,.27*shade)
    }
  }
  for(let k=0;k<22;k++){
    const a=rand()*Math.PI*2,rise=.25+rand()*1.1,reach=.45+rand()*.45
    const foot=new T.Vector3((rand()-.5)*.16,.02,(rand()-.5)*.16)
    const mid=foot.clone().add(new T.Vector3(Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise)).multiplyScalar(reach*.6))
    twig(foot,mid,.018,.7+rand()*.3)
    for(let j=0;j<3;j++){
      const tip=mid.clone().add(new T.Vector3((rand()-.5)*.5,rand()*.36-.06,(rand()-.5)*.5))
      twig(mid,tip,.009,.95+rand()*.45)
    }
  }
  return build(position,normal,tone)
}

/** Mata de paja seca. */
function tuftGeometry(seed){
  const rand=rng(seed),position=[],normal=[],tone=[]
  for(let k=0;k<22;k++){
    const a=rand()*Math.PI*2,foot=rand()*.14,lean=.06+rand()*.22,height=.18+rand()*.36
    const c=Math.cos(a),s=Math.sin(a),w=.016
    const root=[c*foot,0,s*foot],tip=[c*(foot+lean),height,s*(foot+lean)]
    position.push(root[0]-s*w,0,root[2]+c*w, root[0]+s*w,0,root[2]-c*w, ...tip)
    for(let i=0;i<3;i++){
      normal.push(c*.3,.95,s*.3)
      const shade=i<2?.62:1.12+rand()*.1
      tone.push(.66*shade,.54*shade,.31*shade)
    }
  }
  return build(position,normal,tone)
}

export function canyonFlora(materials,shape,terrain,patches=[]){
  const rand=rng(31337)
  const shrubs=[],tufts=[]
  const fits=(x,z,radius)=>{
    if(shape.clearance(x,z)<radius+.45)return false
    const tunnel=shape.tunnelAt(x,z)
    if(tunnel!==null&&tunnel<12)return false
    const bridge=shape.bridgeAt(x,z)
    if(bridge&&bridge.lat<12)return false
    return terrain.slopeAt(x,z)<.75&&shape.yard(x,z)<.3
  }
  const put=(list,x,z,scale,radius,steep=false)=>{
    // En las lomas señaladas el matorral también agarra en pendiente.
    if(steep?shape.clearance(x,z)<radius+.45:!fits(x,z,radius))return
    list.push({x,y:terrain.heightAt(x,z)-.05,z,yaw:rand()*7,sx:scale,sy:scale*(.75+rand()*.5),sz:scale,
      color:TINTS[Math.floor(rand()*TINTS.length)]})
  }
  // Manchas de matorral por las lomas y al pie de las paredes.
  for(let i=0;i<26000;i++){
    const x=DOMAIN.x0+rand()*(DOMAIN.x1-DOMAIN.x0),z=DOMAIN.z0+rand()*(DOMAIN.z1-DOMAIN.z0)
    // El interior del circuito se ve entero desde la pista: matorral hasta el centro.
    if(noise2(x*.028+5,z*.028)<.52||shape.clearance(x,z)>(shape.inside(x,z)>.5?190:80))continue
    const scale=.45+rand()*rand()*.95
    put(shrubs,x,z,scale,scale*.95)
    if(rand()<.5)put(tufts,x+1+rand(),z+rand()-.5,.7+rand()*.8,.4)
  }
  for(const [cx,cz,radius,count] of patches)for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand())*radius,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r
    const scale=.5+rand()*.8
    put(shrubs,x,z,scale,scale*.95,true)
    if(rand()<.6)put(tufts,x+1+rand(),z+rand()-.5,.7+rand()*.8,.4,true)
  }
  // Paja en los arcenes, tras el cierre: en corros, como crece.
  const verge=(point,wall)=>{
    const out=wall+.9+rand()*rand()*6,p=point(out),scale=.6+rand()*.8
    put(tufts,p.x,p.z,scale,.35*scale)
    for(let i=0;i<2;i++)if(rand()<.5){
      const small=scale*(.5+rand()*.4)
      put(tufts,p.x+(rand()-.5)*1.7,p.z+(rand()-.5)*1.7,small,.35*small)
    }
    if(rand()<.2){const q=point(out+1.5),s=.4+rand()*.7;put(shrubs,q.x,q.z,s,s*.95)}
  }
  for(let s=0;s<lap;s+=1.3)for(const side of [-1,1])if(rand()<.55)verge(l=>at(s,side*l),mainRoad.walls(s,side))
  if(forkRoad)for(let m=0;m<forkRoad.length;m+=2)for(const side of [-1,1])if(rand()<.35)verge(l=>forkRoad.point(m,side*l),7)

  const group=new T.Group()
  group.name='Vegetación'
  const tiles=[]
  const add=(list,geometries,tile,layer)=>{
    geometries.forEach((geometry,v)=>{
      const buckets=new Map()
      list.forEach((item,i)=>{
        if(i%geometries.length!==v)return
        const key=Math.floor(item.x/tile)+':'+Math.floor(item.z/tile)
        let bucket=buckets.get(key)
        if(!bucket)buckets.set(key,bucket=[])
        bucket.push(item)
      })
      for(const bucket of buckets.values()){
        const mesh=instances(geometry,materials.tinted,bucket,layer)
        group.add(mesh)
        tiles.push({mesh,reach:layer?190:430})
      }
    })
  }
  // Dos variantes de matorral, como pide la especificación, una seca y la paja.
  add(shrubs,[shrubGeometry(7,[.4,.42,.27]),shrubGeometry(19,[.52,.44,.3]),deadGeometry(5)],230,0)
  add(tufts,[tuftGeometry(3)],200,1)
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
