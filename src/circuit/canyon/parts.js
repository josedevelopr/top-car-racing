// Piezas de obra: chapa ondulada, cubiertas, celosías y patas arriostradas.
import * as T from 'three'
import {noise2} from '../noise.js'
import {RUSTY,IRON,DARK,SHEET} from './common.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)

/** Marco local girado `yaw`: (lado, frente, altura) desde (x,y,z). */
export function local(x,y,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (a,b,h=0)=>V(x+a*c+b*s,y+h,z-a*s+b*c)
}

/** Paño de chapa ondulada de `a` a `b` (puntos del pie), con óxido a parches. */
export function corrugated(m,a,b,height,{tone=SHEET,rust=RUSTY,seed=1,rib=.42,depth=.09}={}){
  const along=b.clone().sub(a),length=along.length()
  const out=V(-along.z,0,along.x).normalize().multiplyScalar(depth)
  const n=Math.max(2,Math.round(length/rib))
  const foot=i=>a.clone().addScaledVector(along,i/n).addScaledVector(out,i%2)
  for(let i=0;i<n;i++){
    const p=foot(i),q=foot(i+1)
    const stain=noise2(i*.21+seed*3.7,seed*1.3)
    const color=stain>.6?rust:stain>.5?[(tone[0]+rust[0])/2,(tone[1]+rust[1])/2,(tone[2]+rust[2])/2]:tone.map(c=>c*(.9+stain*.24))
    m.face(p,q,q.clone().setY(q.y+height),p.clone().setY(p.y+height),color,.16,0)
  }
}

/** Nave de chapa: cuatro paños, cubierta a dos aguas y, si se pide, ventanas. */
export function shed(m,x,y,z,yaw,width,deep,height,{rise=1.8,seed=1,tone=SHEET,roof=[.5,.36,.28],windows=false,doors=0}={}){
  const p=local(x,y,z,yaw),w=width/2,d=deep/2
  const c=[p(-w,-d),p(w,-d),p(w,d),p(-w,d)]
  for(let i=0;i<4;i++)corrugated(m,c[i],c[(i+1)%4],height,{tone,seed:seed+i})
  // Faldones con vuelo y hastiales.
  for(const side of [-1,1]){
    const n=Math.round((deep+.8)/.55)
    for(let i=0;i<n;i++){
      const b0=-d-.4+(deep+.8)*i/n,b1=-d-.4+(deep+.8)*(i+1)/n,lift=(i%2)*.06
      const stain=noise2(i*.31+seed,side*2.1)
      m.face(p(side*(w+.45),b0,height-.12+lift),p(side*(w+.45),b1,height-.12+((i+1)%2)*.06),
        p(0,b1,height+rise+((i+1)%2)*.06),p(0,b0,height+rise+lift),stain>.55?RUSTY:roof,.2,0)
    }
  }
  for(const b of [-d,d])m.tri(m.point(p(-w,b,height),tone,.1,0),m.point(p(w,b,height),tone,.1,0),m.point(p(0,b,height+rise),tone,.1,0))
  if(windows)for(const [a,b,turn] of [[w,0,1],[-w,0,1],[0,d,0],[0,-d,0]]){
    const span=turn?deep:width
    for(let k=-span/2+2;k<span/2-1;k+=3.2){
      const at=p(turn?a+Math.sign(a)*.11:k,turn?k:b+Math.sign(b)*.11,height*.62)
      m.box(at.x,at.y,at.z,turn?.06:1.3,1.25,turn?1.3:.06,yaw,DARK,.7,0)
      m.box(at.x,at.y,at.z,turn?.08:.08,1.25,turn?.08:.08,yaw,IRON,.2,0)
    }
  }
  for(let i=0;i<doors;i++){
    const at=p(-w+width*(i+.5)/doors,d+.12,1.9)
    m.box(at.x,at.y,at.z,Math.min(4.2,width/doors-1),3.8,.08,yaw,DARK,.2,0)
  }
}

/** Celosía de cuatro cordones entre dos puntos. */
export function lattice(m,a,b,size,bay,tone=IRON,chord=.09){
  const axis=b.clone().sub(a),length=axis.length()
  axis.normalize()
  const u=V(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize()
  const v=V(0,0,0).crossVectors(axis,u)
  const corner=(i,d)=>{
    const [s,t]=[[-1,-1],[1,-1],[1,1],[-1,1]][i]
    return a.clone().addScaledVector(axis,d).addScaledVector(u,s*size/2).addScaledVector(v,t*size/2)
  }
  const n=Math.max(1,Math.round(length/bay))
  for(let i=0;i<4;i++){
    m.tube(corner(i,0),corner(i,length),chord,chord,4,tone,.18,0)
    const j=(i+1)%4
    for(let k=0;k<n;k++){
      const d0=length*k/n,d1=length*(k+1)/n
      m.tube(corner(k%2?i:j,d0),corner(k%2?j:i,d1),chord*.55,chord*.55,3,tone,.12,0,false)
      m.tube(corner(i,d0),corner(j,d0),chord*.55,chord*.55,3,tone,.12,0,false)
    }
  }
}

/** Cuatro columnas con vigas y cruces de San Andrés por pisos. */
export function legs(m,x,z,y0,y1,half,yaw=0,tone=IRON,storey=4.6){
  const p=local(x,0,z,yaw),corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const levels=Math.max(1,Math.round((y1-y0)/storey)),step=(y1-y0)/levels
  for(const [a,b] of corners)m.tube(p(a*half,b*half,y0-.6),p(a*half,b*half,y1),.24,.24,6,tone,.2,0)
  for(let k=0;k<levels;k++){
    const low=y0+k*step,high=low+step
    for(let i=0;i<4;i++){
      const [a,b]=corners[i],[c,d]=corners[(i+1)%4]
      m.tube(p(a*half,b*half,high),p(c*half,d*half,high),.13,.13,4,tone,.18,0,false)
      m.tube(p(a*half,b*half,low),p(c*half,d*half,high),.07,.07,3,tone,.12,0,false)
      m.tube(p(c*half,d*half,low),p(a*half,b*half,high),.07,.07,3,tone,.12,0,false)
    }
  }
}

export {V}
