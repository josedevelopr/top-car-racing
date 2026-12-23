// Puente de hierro de la recta sur: cerchas oxidadas a los lados, arriostrado
// superior, vigas de piso, pretil de hormigón, pilas en el tajo y estribos.
import * as T from 'three'
import {def,lap,at} from '../frame.js'
import {Mesher,Sections} from '../geometry.js'
import {RUSTY,IRON,CONCRETE,DARK} from './common.js'

const SIDE=8.55,TOP=7.6,LOW=-.9,PANEL=12
const GIRDER=[.34,.19,.13]

export function canyonBridge(materials,terrain){
  const {from,to}=def.bridge
  const group=new T.Group()
  group.name='Puente'
  const steel=new Sections(lap,64,()=>new Mesher())
  const stone=new Sections(lap,64,()=>new Mesher())
  const P=(s,l,h)=>at(s,l,h)
  const panels=Math.round((to-from)/PANEL),step=(to-from)/panels

  // Viga de celosía: dos alas y el entramado en zigzag entre ambas.
  const girder=(m,a,b,across,width,bay,tone=GIRDER)=>{
    const off=across.clone().normalize().multiplyScalar(width/2)
    const a0=a.clone().add(off),b0=b.clone().add(off),a1=a.clone().sub(off),b1=b.clone().sub(off)
    m.tube(a0,b0,.085,.085,4,tone,.2,0,false)
    m.tube(a1,b1,.085,.085,4,tone,.2,0,false)
    const n=Math.max(1,Math.round(a.distanceTo(b)/bay))
    for(let k=0;k<n;k++){
      const p=a0.clone().lerp(b0,k/n),q=a1.clone().lerp(b1,(k+.5)/n),r=a0.clone().lerp(b0,(k+1)/n)
      m.tube(p,q,.033,.033,3,tone,.15,0,false)
      m.tube(q,r,.033,.033,3,tone,.15,0,false)
    }
  }
  const UP=new T.Vector3(0,1,0)
  for(let i=0;i<=panels;i++){
    const s=from+i*step,m=steel.at(s)
    const ahead=P(s+1,0,0).sub(P(s,0,0)).normalize()
    for(const side of [-1,1]){
      const l=side*SIDE
      girder(m,P(s,l,LOW),P(s,l,TOP),ahead,.46,.62)
      // Placas de unión en los nudos.
      for(const h of [LOW+.15,TOP-.1]){const p=P(s,l,h);m.box(p.x,p.y,p.z,.34,.75,.75,Math.atan2(ahead.x,ahead.z),IRON,.2,0,false)}
    }
    // Travesaño superior en celosía y acartelamiento.
    girder(m,P(s,-SIDE,TOP-.1),P(s,SIDE,TOP-.1),UP,.72,.9)
    for(const side of [-1,1])girder(m,P(s,side*SIDE,5.2),P(s,side*6.2,TOP-.45),UP,.22,.4)
    if(i===panels)break
    const next=s+step
    for(const side of [-1,1]){
      const l=side*SIDE
      girder(m,P(s,l,TOP),P(next,l,TOP),UP,.5,.85)
      girder(m,P(s,l,LOW),P(next,l,LOW),UP,.5,.85)
      // Diagonales que alternan de sentido en cada paño.
      const [low,high]=i%2?[next,s]:[s,next]
      const a=P(low,l,LOW),b=P(high,l,TOP),axis=b.clone().sub(a).normalize()
      girder(m,a,b,ahead.clone().addScaledVector(axis,-ahead.dot(axis)),.42,.7)
    }
    m.tube(P(s,-SIDE,TOP+.3),P(next,SIDE,TOP+.3),.06,.06,4,IRON,.2,0,false)
    m.tube(P(s,SIDE,TOP+.3),P(next,-SIDE,TOP+.3),.06,.06,4,IRON,.2,0,false)
  }

  // ----- Tablero: vigas, losa y pretiles -----
  const slab=Math.ceil((to-from)/4),ds=(to-from)/slab
  for(let i=0;i<slab;i++){
    const s0=from+i*ds,s1=s0+ds,m=stone.at(s0),deck=CONCRETE.map(c=>c*.7)
    m.face(P(s0,-SIDE+.2,-.55),P(s1,-SIDE+.2,-.55),P(s1,SIDE-.2,-.55),P(s0,SIDE-.2,-.55),DARK,.02,0)
    m.face(P(s0,-7.5,-.05),P(s0,7.5,-.05),P(s1,7.5,-.05),P(s1,-7.5,-.05),deck,.04,0)
    for(const side of [-1,1]){
      const inner=side*7.62,outer=side*8.28
      const tone=CONCRETE.map(c=>c*(i%2?.96:1.04))
      m.face(P(s0,inner,-.55),P(s1,inner,-.55),P(s1,inner,.32),P(s0,inner,.32),tone,.05,0)
      m.face(P(s0,inner,.32),P(s1,inner,.32),P(s1,outer,.32),P(s0,outer,.32),tone,.05,0)
      m.face(P(s0,outer,.32),P(s1,outer,.32),P(s1,outer,-1),P(s0,outer,-1),tone,.05,0)
    }
  }
  for(let s=from+3;s<to;s+=6){
    const m=steel.at(s)
    m.tube(P(s,-SIDE,-.8),P(s,SIDE,-.8),.22,.22,5,IRON,.15,0,false)
  }
  for(const l of [-5,0,5])for(let i=0;i<slab;i++){
    const s=from+i*ds
    steel.at(s).tube(P(s,l,-.85),P(s+ds,l,-.85),.2,.2,4,IRON,.15,0,false)
  }

  // ----- Pilas sobre el fondo del tajo -----
  for(let s=from+PANEL*2;s<to-PANEL;s+=PANEL*4){
    const m=stone.at(s)
    const feet=[-6,6].map(l=>{const p=P(s,l,0);return {l,p,ground:terrain.heightAt(p.x,p.z)}})
    if(feet[0].p.y-Math.min(feet[0].ground,feet[1].ground)<5)continue
    for(const {l,ground} of feet){
      const top=P(s,l,-1),foot=top.clone().setY(ground-1)
      m.tube(foot,top,1.35,1,9,CONCRETE,.05,0)
      m.tube(foot,foot.clone().setY(ground+1.4),2.1,1.7,9,CONCRETE.map(c=>c*.85),.05,0)
    }
    m.tube(P(s,-7.6,-1.35),P(s,7.6,-1.35),.55,.55,6,CONCRETE,.05,0)
    const low=Math.max(feet[0].ground,feet[1].ground)+2,high=P(s,0,-2).y
    if(high-low>8){
      const a=P(s,-6,0).setY(low),b=P(s,6,0).setY(high),c=P(s,6,0).setY(low),d=P(s,-6,0).setY(high)
      m.tube(a,b,.22,.22,5,RUSTY,.2,0,false);m.tube(c,d,.22,.22,5,RUSTY,.2,0,false)
    }
  }

  // ----- Estribos de hormigón en los dos extremos -----
  for(const [s,dir] of [[from,-1],[to,1]]){
    const m=stone.at(Math.min(lap-1,s))
    for(const side of [-1,1]){
      const p=P(s+dir*1.2,side*9.6,0),ground=terrain.heightAt(p.x,p.z)
      const low=Math.min(ground-1,p.y-4),high=p.y+.45
      const a=P(s,0,0),b=P(s+1,0,0),yaw=Math.atan2(b.x-a.x,b.z-a.z)
      m.box(p.x,(low+high)/2,p.z,1.7,high-low,3,yaw,CONCRETE.map(c=>c*.72),.05,0,false)
      m.box(p.x,high+.12,p.z,1.95,.24,3.25,yaw,CONCRETE.map(c=>c*.86),.05,0,false)
    }
  }
  for(const mesh of steel.meshes(materials.solid,0))group.add(mesh)
  for(const mesh of stone.meshes(materials.solid,0))group.add(mesh)
  return group
}
