// Cierres del cañón sobre el muro que respeta la física: baranda de doble onda,
// bloques rojo y blanco, neumáticos (rojo/blanco o negros), malla alta, y los
// bidones y galones amarillos de las narices de la bifurcación.
import * as T from 'three'
import {map,lap,wrap,at,forward} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {Mesher,Sections,instances} from '../geometry.js'
import {within} from '../road.js'
import {beam} from '../barriers.js'
import {forkNose,frameAt,STEEL,DARK,YELLOW,BLACK} from './common.js'

const ZINC=[.36,.355,.35]
// Pila de tres neumáticos como un solo sólido de revolución: banda de rodadura
// plana, juntas oscuras entre ruedas y el hueco de arriba. [radio, altura,
// sombra, pintado]; lo no pintado queda negro aunque la pila sea de color.
const TYRES=[
  ...[0,.25,.5].flatMap(y=>[[.33,y+.004,.35,1],[.42,y+.05,.86,1],[.42,y+.2,1,1],[.33,y+.246,.55,1]]),
  [.215,.752,.92,1],[.18,.6,.05,0],[0,.59,.03,0]
]
function lowStack(sides=10){
  const position=[],normal=[],uv=[],tone=[],tint=[],index=[]
  for(let band=1;band<TYRES.length;band++){
    const [r0,y0]=TYRES[band-1],[r1,y1]=TYRES[band]
    // Normal propia de cada franja: los cantos de la goma quedan marcados.
    const length=Math.hypot(r1-r0,y1-y0)||1,out=(y1-y0)/length,up=(r0-r1)/length
    const base=position.length/3
    for(const [r,y,shade,paint] of [TYRES[band-1],TYRES[band]])for(let i=0;i<sides;i++){
      const a=i/sides*Math.PI*2,c=Math.cos(a),d=Math.sin(a)
      position.push(c*r,y,d*r)
      normal.push(c*out,up,d*out)
      uv.push(.12,0)
      // Tacos de la banda y color propio de las partes sin pintar.
      const v=paint?shade*(r===.42&&i%2?.9:1):shade
      tone.push(v,v,v)
      tint.push(paint)
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,p=base+i,q=base+j
      index.push(p,p+sides,q+sides,p,q+sides,q)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}
const JERSEY=[[0,-.05],[.02,.2],[.14,.36],[.18,.92],[.44,.92],[.5,.36],[.62,.2],[.62,-.05]]

export function canyonBarriers(materials,kit,scenery){
  const group=new T.Group()
  group.name='Cierres'
  const steel=new Sections(lap,430,()=>new Mesher({enamel:true}))
  const solid=new Sections(lap,430,()=>new Mesher())
  const fine=new Sections(lap,600,()=>new Mesher())
  const wire=new Sections(lap,600,()=>new Mesher())
  const contact=new Sections(lap,750,()=>new Mesher())
  const tyres=[]

  const mainPath=side=>({
    point:(u,l,h)=>at(wrap(u),side*(mainRoad.walls(wrap(u),side)+l),h),
    yaw:u=>{const f=forward(wrap(u));return Math.atan2(f.x,f.z)},
    key:u=>wrap(u)
  })
  const branchPath=side=>({
    point:(m,l,h)=>{
      const s=forkRoad.split+forkRoad.back(m)
      // Por fuera nunca queda más adentro que el muro de la principal: así
      // ambos cierres empalman en la boca.
      const wall=side===forkRoad.side?Math.max(map.fork.rail(m),map.road.rail(s,side)-side*forkRoad.offset(s)):map.fork.rail(m)
      const x=side*(wall+l)
      const p=forkRoad.point(m,x,h)
      p.y+=x*forkRoad.bank(s)
      return p
    },
    yaw:m=>Math.atan2(Math.sin(forkRoad.angle(m)),-Math.cos(forkRoad.angle(m))),
    key:m=>wrap(forkRoad.split+forkRoad.back(m))
  })

  // Sombra al pie: sin ella el cierre flota.
  function foot(path,a,b,offset,width,alpha){
    const m=contact.at(path.key(a)),P=(u,l)=>path.point(u,l,.02)
    const j=m.point(P(a,offset-width/2),[alpha,0,0],0,0)
    m.point(P(a,offset+width/2),[alpha,0,0],1,0)
    m.point(P(b,offset+width/2),[alpha,0,0],1,0)
    m.point(P(b,offset-width/2),[alpha,0,0],0,0)
    m.quad(j,j+1,j+2,j+3)
  }
  function guardrail(path,a,b,offset=0){
    const m=steel.at(path.key(a)),P=(u,l,h)=>path.point(u,l+offset,h)
    beam(m,P,a,b,a,b,0)
    beam(m,P,a,b,a,b,-.36)
    const post=P(a,.15,.36)
    solid.at(path.key(a)).box(post.x,post.y,post.z,.11,.9,.09,path.yaw(a),ZINC,.3,0)
    foot(path,a,b,offset+.3,1.2,.3)
  }
  function prism(path,a,b,tone,caps){
    const m=solid.at(path.key(a))
    const ends=[a,b].map(u=>JERSEY.map(([l,h])=>path.point(u,l,h)))
    for(let i=1;i<JERSEY.length;i++)m.face(ends[0][i-1],ends[0][i],ends[1][i],ends[1][i-1],tone,.06,0)
    if(caps)for(const ring of ends){
      const base=m.point(ring[0],tone,.06,0)
      let previous=m.point(ring[1],tone,.06,0)
      for(let i=2;i<ring.length;i++){const next=m.point(ring[i],tone,.06,0);m.tri(base,previous,next);previous=next}
    }
  }
  function tyreRow(path,a,b,color,back=.45){
    for(let u=Math.ceil(a/.86)*.86;u<b-1e-6;u+=.86){
      const p=path.point(u,back,-.03)
      const tone=color==='black'?BLACK:Math.floor(u/2.58)%2?[.7,.66,.6]:[.56,.09,.06]
      tyres.push({x:p.x,y:p.y,z:p.z,yaw:u*2.3,color:tone})
    }
  }

  // Boca abierta: el muro exterior del ramal ya asoma por el de la principal.
  const beyond=(s,m)=>forkRoad.side*forkRoad.offset(s)+map.fork.rail(m)>map.road.rail(s,forkRoad.side)-.5
  const mouthOpen=s=>{
    const u=wrap(s),{split,merge,noseOut,noseIn}=forkRoad
    return (u>=split&&u<noseOut||u>noseIn&&u<=merge)&&beyond(u,forkRoad.metres(u))
  }

  // ----- Calzada principal -----
  const overrides=scenery.barriers??[]
  const count=Math.ceil(lap/2),ds=lap/count
  for(const side of [-1,1]){
    const path=mainPath(side)
    for(let i=0;i<count;i++){
      const a=i*ds,b=a+ds
      // Donde la boca se cierra de golpe no se tiende ningún paño.
      if(Math.abs(mainRoad.walls(wrap(a),side)-mainRoad.walls(wrap(b),side))>1.2)continue
      const s=a+ds/2
      // Con la boca abierta, el cierre exterior lo traza la propia Ruta B: el
      // muro ensanchado de la principal la cortaría al abrirse en ángulo.
      if(side===forkRoad?.side&&mouthOpen(s))continue
      const rule=overrides.find(o=>o.side===side&&within(s,o.from,o.to))
      const kind=rule?.kind??'rail'
      if(kind==='jersey'){
        const block=Math.floor(a/3.2),base=block%2?[.8,.76,.69]:[.66,.13,.09]
        const wear=.92+(block*7%5)*.035
        const edge=Math.floor(b/3.2)!==block||Math.floor((a-ds)/3.2)!==block
        prism(path,a+(edge?.04:0),b,base.map(c=>c*wear),edge)
        foot(path,a,b,.32,1.5,.4)
      }else if(kind==='tyres'){
        tyreRow(path,a,b,rule.color)
        guardrail(path,a,b,.95)
        foot(path,a,b,.45,1.4,.44)
      }else if(kind==='railTyres'){
        // Baranda delante y neumáticos negros detrás, como en la salida.
        guardrail(path,a,b)
        tyreRow(path,a,b,rule.color,.62)
      }else if(kind!=='none')guardrail(path,a,b)
    }
  }

  // ----- Ruta B: baranda a cielo abierto -----
  if(forkRoad){
    const t=forkRoad.tunnel,length=forkRoad.length
    const n=Math.ceil(length/2),step=length/n
    for(const side of [-1,1]){
      const path=branchPath(side)
      for(let i=0;i<n;i++){
        const a=i*step,b=a+step,s=forkRoad.split+forkRoad.back(a)
        if(b>t.from-1&&a<t.to+1)continue
        // Sin paño donde el muro salta al ancho de la mina.
        if(map.fork.rail(a-.7)!==map.fork.rail(b+.7))continue
        if(side===forkRoad.side){
          // Por fuera, desde que su muro sale del de la principal hasta que vuelve.
          if(!beyond(s,a))continue
        }else{
          // Por dentro, solo entre las narices.
          if(s<forkRoad.noseOut-1||s>forkRoad.noseIn+1)continue
          const inner=forkRoad.side*forkRoad.offset(s)-map.fork.rail(a)
          if(inner<mainRoad.walls(s,forkRoad.side)-.3)continue
        }
        guardrail(path,a,b)
      }
    }
  }

  // ----- Mallas altas: postes curvos hacia la pista y paños -----
  function fence(path,from,length,back){
    const n=Math.max(1,Math.ceil(length/3.6)),step=length/n
    const profile=[[0,.02],[0,2.9],[-.16,3.3],[-.48,3.52]]
    const ring=u=>profile.map(([l,h])=>path.point(u,back+l,h))
    for(let i=0;i<=n;i++){
      const u=from+i*step,points=ring(u),m=fine.at(path.key(u))
      for(let k=1;k<points.length;k++)m.tube(points[k-1],points[k],.05,.045,5,STEEL,.25,0,k===points.length-1)
      if(i===n)continue
      const next=ring(u+step),w=wire.at(path.key(u))
      for(let k=1;k<points.length;k++){
        const h0=k===1?.14:profile[k-1][1],h1=profile[k][1]
        const a=k===1?path.point(u,back,.14):points[k-1],b=k===1?path.point(u+step,back,.14):next[k-1]
        const j=w.point(a,STEEL,i*step*1.7,h0*1.7)
        w.point(b,STEEL,(i+1)*step*1.7,h0*1.7)
        w.point(next[k],STEEL,(i+1)*step*1.7,h1*1.7)
        w.point(points[k],STEEL,i*step*1.7,h1*1.7)
        w.quad(j,j+1,j+2,j+3)
      }
      for(const h of [1.05,2.05,2.9])m.tube(path.point(u,back-.03,h),path.point(u+step,back-.03,h),.016,.016,3,STEEL,.25,0,false)
    }
  }
  for(const f of scenery.fences??[]){
    const length=((f.to-f.from)%lap+lap)%lap
    fence(mainPath(f.side),f.from,length,f.back??1.1)
  }

  // ----- Narices de la bifurcación: bidones y galones amarillos -----
  const barrel=(p)=>{
    const m=solid.at(wrap(forkRoad.split))
    const top=p.clone().setY(p.y+1.02)
    m.tube(p,top,.36,.34,14,YELLOW,.3,0)
    for(const h of [.04,.36,.72,.98])m.tube(p.clone().setY(p.y+h),p.clone().setY(p.y+h+.07),.385,.385,14,DARK,.2,0,false)
    contact.at(wrap(forkRoad.split)).contact(p.x,p.y,p.z,.62,.62,0,.5)
  }
  for(const merging of [false,true]){
    const nose=forkNose(merging)
    if(!nose)continue
    const dir=merging?-1:1
    for(const [along,out] of [[0,0],[.95*dir,-.48],[.95*dir,.48]])barrel(frameAt(wrap(nose.s+along),nose.l+out).origin)
    const base=frameAt(wrap(nose.s+1.1*dir),nose.l)
    for(const side of [-1,1]){
      const centre=base.point(.2*dir,side*1.45,.62)
      // Cada galón mira a quien llega y señala hacia su lado.
      const facing=base.f.clone().multiplyScalar(-dir).addScaledVector(base.r,side*.5).normalize()
      kit.board.place(side<0?'chevL':'chevR',centre,facing,1.5,.78,{glow:.04})
      for(const k of [-.55,.55]){
        const leg=centre.clone().addScaledVector(new T.Vector3(facing.z,0,-facing.x),k)
        solid.at(wrap(nose.s)).box(leg.x,leg.y-.42,leg.z,.1,.45,.4,Math.atan2(facing.x,facing.z),DARK,.1,0)
      }
    }
  }

  for(const mesh of steel.meshes(materials.hard,0))group.add(mesh)
  for(const mesh of solid.meshes(materials.solid,0))group.add(mesh)
  for(const mesh of fine.meshes(materials.solid,1))group.add(mesh)
  for(const mesh of wire.meshes(materials.fence,1))group.add(mesh)
  for(const mesh of contact.meshes(materials.skid,4)){mesh.renderOrder=2;group.add(mesh)}
  if(tyres.length){
    const stack=lowStack(),tiles=new Map()
    for(const t of tyres){
      const key=Math.floor(t.x/380)+':'+Math.floor(t.z/380)
      let list=tiles.get(key)
      if(!list)tiles.set(key,list=[])
      list.push(t)
    }
    for(const list of tiles.values())group.add(instances(stack,materials.tinted,list,0))
  }
  return group
}
