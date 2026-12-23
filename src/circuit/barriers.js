// Cierres del circuito, todos sobre el muro que respeta la física: baranda de
// STRADA (doble onda), bloques rojo/blanco, muro de hormigón, neumáticos y
// malla de protección. La boca de un ramal cerrado queda tapada con bloques.
import * as T from 'three'
import {beamProfile} from '../road-hardware.js'
import {at,forward,rail,branches,lap,wrap} from './frame.js'
import {Mesher,Sections,instances} from './geometry.js'
import {canvasTexture} from './textures.js'
import {onMain,within,INK} from './road.js'

const ZINC=[.302,.314,.322],RIDGE=[.178,.177,.167],LIP=[.436,.438,.433]
const CONCRETE=[.66,.635,.585],STEEL=[.45,.47,.49]

/** Malla de simple torsión para las vallas. */
export function wireTexture(){
  return canvasTexture(128,128,(g,w,h)=>{
    g.clearRect(0,0,w,h)
    g.strokeStyle='rgba(255,255,255,1)'
    g.lineWidth=3.5
    for(let x=-w;x<=w*2;x+=32){
      g.beginPath();g.moveTo(x,0);g.lineTo(x+h,h);g.stroke()
      g.beginPath();g.moveTo(x,0);g.lineTo(x-h,h);g.stroke()
    }
  },{repeat:true})
}

// Un "camino" lateral: punto(u,l,h) con l hacia fuera del muro, y su rumbo.
function mainPath(side){
  return {
    point:(u,l,h)=>at(wrap(u),side*(rail(wrap(u),side)+l),h),
    yaw:u=>{const f=forward(u);return Math.atan2(f.x,f.z)}
  }
}
function branchPath(b,side){
  const step=b.length/(b.points.length-1)
  const lerped=(u)=>{
    const f=Math.max(0,Math.min(b.points.length-1.001,u/step)),i=Math.floor(f),t=f-i
    const p=b.points[i],q=b.points[i+1]
    return {p:p.p.clone().lerp(q.p,t),n:p.n.clone().lerp(q.n,t).normalize(),t:p.t.clone().lerp(q.t,t).normalize()}
  }
  return {
    point:(u,l,h)=>{const s=lerped(u);return s.p.addScaledVector(s.n,side*(b.width/2+2.6+l)).setY(s.p.y+h)},
    yaw:u=>{const s=lerped(u);return Math.atan2(s.t.x,s.t.z)}
  }
}

export function beam(m,P,a,b,alongA,alongB,lift){
  for(let i=1;i<beamProfile.length;i++){
    const [l0,h0]=beamProfile[i-1],[l1,h1]=beamProfile[i]
    const tone=i===6?RIDGE:i===11?LIP:ZINC
    const j=m.point(P(a,l0,h0+lift),tone,2048+alongA,h0)
    m.point(P(a,l1,h1+lift),tone,2048+alongA,h1)
    m.point(P(b,l1,h1+lift),tone,2048+alongB,h1)
    m.point(P(b,l0,h0+lift),tone,2048+alongB,h0)
    m.quad(j,j+1,j+2,j+3)
  }
}

export function buildBarriers(materials,scenery){
  const group=new T.Group()
  group.name='Cierres'
  const steel=new Sections(lap,220,()=>new Mesher({enamel:true}))
  const solid=new Sections(lap,220,()=>new Mesher())
  const wire=new Sections(lap,220,()=>new Mesher())
  const contact=new Sections(lap,220,()=>new Mesher())
  const tyres=[]

  // Franja oscura al pie del cierre (material skid): sin ella la barrera flota.
  function contactStrip(path,a,b,key,offset,width,alpha){
    const m=contact.at(key),P=(u,l)=>path.point(u,l,.015)
    const j=m.point(P(a,offset-width/2),[alpha,0,0],0,0)
    m.point(P(a,offset+width/2),[alpha,0,0],1,0)
    m.point(P(b,offset+width/2),[alpha,0,0],1,0)
    m.point(P(b,offset-width/2),[alpha,0,0],0,0)
    m.quad(j,j+1,j+2,j+3)
  }
  function guardrail(path,a,b,key,offset=0){
    const m=steel.at(key),P=(u,l,h)=>path.point(u,l+offset,h)
    beam(m,P,a,b,a,b,0)
    beam(m,P,a,b,a,b,-.36)
    contactStrip(path,a,b,key,offset+.3,1.35,.3)
    if(Math.floor(a/4)!==Math.floor((a-2)/4)){
      const p=P(a,.15,.41)
      m.box(p.x,p.y,p.z,.12,.96,.1,path.yaw(a),ZINC,.31,0)
    }
  }
  // Sección en trapecio extruida de a hasta b; `l` medido desde la cara.
  const JERSEY=[[0,-.05],[.02,.2],[.14,.36],[.18,.92],[.44,.92],[.5,.36],[.62,.2],[.62,-.05]]
  function prism(path,a,b,key,tone,caps,profile=JERSEY){
    const m=solid.at(key)
    const ends=[a,b].map(u=>profile.map(([l,h])=>path.point(u,l,h)))
    for(let i=1;i<profile.length;i++)m.face(ends[0][i-1],ends[0][i],ends[1][i],ends[1][i-1],tone,.07,0)
    if(caps)for(const ring of ends){
      const base=m.point(ring[0],tone,.07,0)
      let previous=m.point(ring[1],tone,.07,0)
      for(let i=2;i<ring.length;i++){const next=m.point(ring[i],tone,.07,0);m.tri(base,previous,next);previous=next}
    }
  }
  function tyreRow(path,a,b,color){
    for(let u=a;u<b-1e-6;u+=.83){
      const p=path.point(u,.43,-.03)
      const n=Math.floor(u/1.66)
      const tone=color==='black'?[.045,.043,.043]:n%2?[.8,.79,.76]:[.6,.065,.045]
      tyres.push({x:p.x,y:p.y,z:p.z,yaw:u*2.1,color:tone})
    }
  }

  // ----- Calzada principal, ambos lados de la vuelta -----
  const mouth=(s,side)=>{
    const p=at(wrap(s),side*(rail(wrap(s),side)+.3),0)
    return branches.some(b=>b.points.some(q=>(p.x-q.p.x)**2+(p.z-q.p.z)**2<(b.width/2+.9)**2))
  }
  const overrides=scenery.barriers??[]
  const count=Math.ceil(lap/2),ds=lap/count
  for(const side of [-1,1]){
    const path=mainPath(side)
    const kinds=Array.from({length:count},(_,i)=>{
      const s=(i+.5)*ds
      if(mouth(s,side))return {kind:'blocks'}
      return overrides.find(o=>o.side===side&&within(s,o.from,o.to))??{kind:'rail'}
    })
    kinds.forEach((o,i)=>{
      const a=i*ds,b=a+ds,key=a
      if(o.kind==='blocks'||o.kind==='wall'){
        const end=o.kind==='blocks'||kinds[(i+count-1)%count].kind!=='wall'||kinds[(i+1)%count].kind!=='wall'
        const base=o.kind==='blocks'?(i%2?INK.white:INK.red):CONCRETE
        const wear=.93+(i%3)*.045 // cada bloque envejece distinto
        prism(path,a+(o.kind==='blocks'?.03:0),b-(o.kind==='blocks'?.03:0),key,base.map(c=>c*wear),end)
        prism(path,a,b,key,[.32,.28,.22],false,[[-.015,-.02],[-.015,.17],[.035,.17],[.035,-.02]]) // salpicadura
        contactStrip(path,a,b,key,.32,1.55,.4)
      }else if(o.kind==='tyres'){
        tyreRow(path,a,b,o.color)
        contactStrip(path,a,b,key,.43,1.35,.42)
        guardrail(path,a,b,key,.92)
      }else guardrail(path,a,b,key)
    })
  }
  // ----- Ramales: baranda a ambos lados mientras no pisen la principal -----
  for(const br of branches){
    for(const side of [-1,1]){
      const path=branchPath(br,side)
      const n=Math.ceil(br.length/2),step=br.length/n
      for(let i=0;i<n;i++){
        const a=i*step,b=a+step
        const clash=[a,b].some(u=>{
          const p=path.point(u,0,0),m=onMain(p.x,p.z)
          return m.distance<m.half+7&&Math.abs(m.l)<rail(wrap(m.s),Math.sign(m.l)||1)+.8
        })
        if(!clash)guardrail(path,a,b,br.split+(br.merge-br.split)*a/br.length)
      }
    }
  }

  // ----- Mallas de protección: postes curvos hacia la pista y paños -----
  function fence(path,from,length,back,key,keep=()=>true){
    const n=Math.max(1,Math.ceil(length/4)),step=length/n
    const profile=[[0,.02],[0,3],[-.17,3.42],[-.52,3.64]]
    const ring=u=>profile.map(([l,h])=>path.point(u,back+l,h))
    for(let i=0;i<=n;i++){
      const u=from+i*step
      if(!keep(u))continue
      const points=ring(u),m=solid.at(key(u))
      for(let k=1;k<points.length;k++)m.tube(points[k-1],points[k],.048,.042,5,STEEL,.25,0,k===points.length-1)
      if(i===n||!keep(u+step))continue
      const next=ring(u+step),w=wire.at(key(u))
      for(let k=1;k<points.length;k++){
        const h0=k===1?.14:profile[k-1][1],h1=profile[k][1]
        const a=k===1?path.point(u,back,.14):points[k-1],b=k===1?path.point(u+step,back,.14):next[k-1]
        const j=w.point(a,STEEL,i*step*1.7,h0*1.7)
        w.point(b,STEEL,(i+1)*step*1.7,h0*1.7)
        w.point(next[k],STEEL,(i+1)*step*1.7,h1*1.7)
        w.point(points[k],STEEL,i*step*1.7,h1*1.7)
        w.quad(j,j+1,j+2,j+3)
      }
      // Cables tensores.
      for(const h of [1.1,2.15,3]){
        m.tube(path.point(u,back-.03,h),path.point(u+step,back-.03,h),.014,.014,3,STEEL,.25,0,false)
      }
    }
  }
  for(const f of scenery.fences??[]){
    const length=((f.to-f.from)%lap+lap)%lap
    fence(mainPath(f.side),f.from,length,f.back??.75,u=>wrap(u),u=>!mouth(u,f.side))
  }
  for(const br of branches){
    for(const side of scenery.branchFences??[]){
      const path=branchPath(br,side)
      const clear=u=>{const p=path.point(u,.75,0),m=onMain(p.x,p.z);return !(m.distance<m.half+9&&Math.abs(m.l)<m.half+5)}
      fence(path,0,br.length,.75,u=>br.split+(br.merge-br.split)*Math.min(1,u/br.length),clear)
    }
  }

  for(const mesh of steel.meshes(materials.hard,0))group.add(mesh)
  for(const mesh of solid.meshes(materials.solid,0))group.add(mesh)
  for(const mesh of wire.meshes(materials.fence,1))group.add(mesh)
  for(const mesh of contact.meshes(materials.skid,4)){mesh.renderOrder=2;group.add(mesh)}
  if(tyres.length)group.add(instances(tyreStack(),materials.tinted,tyres,0))
  return group
}

/** Pila de cuatro neumáticos; el color de cada instancia la pinta. */
export function tyreStack(high=4){
  const rings=Array.from({length:high},(_,k)=>{
    const ring=new T.TorusGeometry(.285,.128,6,12)
    ring.rotateX(Math.PI/2)
    ring.rotateY(k*.4)
    ring.translate(0,.13+k*.236,0)
    return ring
  })
  const position=[],normal=[],uv=[],index=[]
  let base=0
  for(const ring of rings){
    position.push(...ring.attributes.position.array)
    normal.push(...ring.attributes.normal.array)
    for(let i=0;i<ring.attributes.position.count;i++)uv.push(.12,0)
    for(const i of ring.index.array)index.push(i+base)
    base+=ring.attributes.position.count
    ring.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tone',new T.Float32BufferAttribute(new Float32Array(base*3).fill(1),3))
  g.setAttribute('tint',new T.Float32BufferAttribute(new Float32Array(base).fill(1),1))
  g.setIndex(index)
  return g
}
