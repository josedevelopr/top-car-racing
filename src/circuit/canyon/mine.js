// Complejo minero: silos oxidados, torres de tolva, cintas transportadoras,
// galpones, volquetes, excavadora, acopios, contenedores y vehículos.
import {noise2} from '../noise.js'
import {V,local,corrugated,shed,lattice,legs} from './parts.js'
import {RUST,RUSTY,IRON,DARK,BLACK,STEEL,CONCRETE} from './common.js'

const ORE=[.43,.39,.34],EARTH=[.55,.32,.2],MACHINE=[.8,.55,.08]

export function canyonMine(kit,terrain,scenery){
  const data=scenery.mine
  const M=(x,z)=>kit.solid.at(x,z)
  const ground=(x,z)=>terrain.heightAt(x,z)
  const shade=(x,z,rx,rz,yaw=0,alpha=.5)=>kit.contact.at(x,z).contact(x,ground(x,z)+.04,z,rx,rz,yaw,alpha)

  // ----- Silos -----
  const tops=[]
  for(const [x,z,radius=8,body=19] of data.silos){
    const m=M(x,z),base=ground(x,z),floor=base+8.4,top=floor+body
    const ring=(a,r,y)=>V(x+Math.cos(a)*r,y,z+Math.sin(a)*r)
    for(let i=0;i<8;i++){
      const a=i/8*Math.PI*2,b=(i+1)/8*Math.PI*2
      m.tube(ring(a,radius*.92,base-.5),ring(a,radius*.92,floor+.4),.28,.28,6,IRON,.2,0)
      for(const y of [base+4.2,floor])m.tube(ring(a,radius*.92,y),ring(b,radius*.92,y),.16,.16,4,IRON,.15,0,false)
      m.tube(ring(a,radius*.92,base+.3),ring(b,radius*.92,base+4.2),.08,.08,3,IRON,.1,0,false)
      m.tube(ring(b,radius*.92,base+4.2),ring(a,radius*.92,floor),.08,.08,3,IRON,.1,0,false)
    }
    const sheet=kit.iron.at(x,z)
    sheet.tube(V(x,base+2.6,z),V(x,floor,z),1.3,radius,32,[.62,.4,.32],.2,0,false)
    m.tube(V(x,base+.6,z),V(x,base+2.6,z),.75,.75,10,IRON,.2,0,false)
    const courses=Math.round(body/3.1),step=body/courses
    for(let k=0;k<courses;k++){
      const tone=[.64,.42,.33].map((c,i)=>c*(.86+noise2(k*1.7+x,i*.3)*.34))
      sheet.tube(V(x,floor+k*step,z),V(x,floor+(k+1)*step,z),radius,radius,34,k%4===2?[.74,.52,.4]:tone,.22,0,false)
      m.tube(V(x,floor+(k+1)*step-.18,z),V(x,floor+(k+1)*step+.02,z),radius+.13,radius+.13,34,IRON,.2,0,false)
    }
    // Refuerzos verticales.
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2+.13
      m.tube(ring(a,radius+.08,floor),ring(a,radius+.08,top),.09,.09,4,IRON,.2,0,false)
    }
    sheet.tube(V(x,top,z),V(x,top+3.6,z),radius+.4,.9,34,[.55,.38,.3],.3,0)
    m.tube(V(x,top+3.6,z),V(x,top+4.6,z),.9,.9,12,IRON,.2,0)
    // Baranda de remate y escala hacia la pista.
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2
      m.tube(ring(a,radius+.5,top),ring(a,radius+.5,top+1.05),.04,.04,3,IRON,.2,0,false)
      m.tube(ring(a,radius+.5,top+1.05),ring(b,radius+.5,top+1.05),.04,.04,3,IRON,.2,0,false)
    }
    const face=2.6
    for(const off of [-.045,.045])m.tube(ring(face+off,radius+.3,floor-5),ring(face+off,radius+.3,top+1),.05,.05,4,STEEL,.3,0,false)
    for(let y=floor-4.7;y<top+.8;y+=.55)m.tube(ring(face-.045,radius+.3,y),ring(face+.045,radius+.3,y),.025,.025,3,STEEL,.3,0,false)
    shade(x,z,radius+2.5,radius+2.5,0,.45)
    tops.push(V(x,top+4.6,z))
  }
  // Pasarela entre los remates de los silos.
  for(let i=1;i<tops.length;i++){
    const a=tops[i-1],b=tops[i],m=M(a.x,a.z)
    lattice(m,a.clone().setY(a.y-.9),b.clone().setY(b.y-.9),1.3,1.5,IRON,.07)
    const side=V(-(b.z-a.z),0,b.x-a.x).normalize()
    for(const k of [-.7,.7]){
      const p=a.clone().addScaledVector(side,k),q=b.clone().addScaledVector(side,k)
      m.tube(p.clone().setY(p.y+.85),q.clone().setY(q.y+.85),.035,.035,3,STEEL,.3,0,false)
    }
  }

  // ----- Torres de tolva con casa de máquinas -----
  const heads=[]
  for(const tower of data.towers){
    const {x,z,yaw=0,deck=14,width=8,depth=8,height=7}=tower
    const m=M(x,z),base=ground(x,z),y=base+deck
    legs(m,x,z,base,y,Math.min(width,depth)/2-.6,yaw)
    const p=local(x,0,z,yaw)
    const wide=Math.min(width,depth)/2-.8,narrow=.75,low=base+deck*.46
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
    for(let i=0;i<4;i++){
      const [a,b]=corners[i],[c,d]=corners[(i+1)%4]
      m.face(p(a*narrow,b*narrow,low),p(c*narrow,d*narrow,low),p(c*wide,d*wide,y-.5),p(a*wide,b*wide,y-.5),
        i%2?RUST:RUSTY,.2,0)
    }
    m.tube(V(x,base+1.3,z),V(x,low,z),.5,.7,8,IRON,.2,0)
    m.box(x,y-.25,z,width+.9,.45,depth+.9,yaw,IRON,.2,0,false)
    shed(m,x,y,z,yaw,width,depth,height,{windows:true,seed:x*.13+z*.07,rise:1.5,tone:[.56,.45,.38]})
    // Barandilla de la plataforma.
    for(let i=0;i<4;i++){
      const [a,b]=corners[i],[c,d]=corners[(i+1)%4]
      const u=p(a*(width/2+.4),b*(depth/2+.4),y),w=p(c*(width/2+.4),d*(depth/2+.4),y)
      m.tube(u.clone().setY(y+1.05),w.clone().setY(y+1.05),.04,.04,3,STEEL,.3,0,false)
      for(let k=0;k<=4;k++){
        const q=u.clone().lerp(w,k/4)
        m.tube(q,q.clone().setY(y+1.05),.035,.035,3,STEEL,.3,0,false)
      }
    }
    shade(x,z,width*.8,depth*.8,yaw,.45)
    heads.push(V(x,y+height*.6,z))
  }

  // ----- Cintas transportadoras -----
  const anchor=end=>{
    if(end.tower!==undefined)return heads[end.tower].clone()
    if(end.silo!==undefined)return tops[end.silo].clone().setY(tops[end.silo].y-.8)
    return V(end.x,ground(end.x,end.z)+(end.y??1.2),end.z)
  }
  for(const belt of data.conveyors){
    const a=anchor(belt[0]),b=anchor(belt[1]),m=M((a.x+b.x)/2,(a.z+b.z)/2)
    lattice(m,a,b,1.6,2.6,IRON,.1)
    m.tube(a.clone().setY(a.y+.92),b.clone().setY(b.y+.92),.66,.66,10,[.47,.3,.21],.3,0,false)
    const run=Math.hypot(b.x-a.x,b.z-a.z),supports=Math.floor(run/24)
    for(let i=1;i<=supports;i++){
      const q=a.clone().lerp(b,i/(supports+1)),base=ground(q.x,q.z)
      // Sin pilares donde la cinta cruza una calzada.
      if(q.y-base<3||terrain.edgeAt(q.x,q.z)<3)continue
      legs(M(q.x,q.z),q.x,q.z,base,q.y-.8,.9,Math.atan2(b.x-a.x,b.z-a.z),IRON,5)
    }
  }

  // ----- Galpones -----
  for(const s of data.sheds){
    const {x,z,yaw=0,width=18,depth=10,height=5.5,doors=0}=s
    shed(M(x,z),x,ground(x,z),z,yaw,width,depth,height,{windows:!doors,doors,seed:x*.11+z*.05,rise:1.7})
    shade(x,z,width*.6,depth*.7,yaw,.45)
  }

  // ----- Volquetes mineros -----
  for(const [x,z,yaw] of data.trucks){
    const m=M(x,z),y=ground(x,z),p=local(x,y,z,yaw)
    const block=(a,b,h,sx,sy,sz,tone,gloss=.3)=>{const q=p(a,b,h);m.box(q.x,q.y,q.z,sx,sy,sz,yaw,tone,gloss,0,false)}
    block(0,0,1.55,2.4,.65,7.4,IRON,.2)
    block(0,-1.2,2.15,4,.3,4.7,MACHINE)
    block(-2.05,-1.2,2.95,.24,1.55,4.7,MACHINE);block(2.05,-1.2,2.95,.24,1.55,4.7,MACHINE)
    block(0,1.18,3.35,4.3,2.3,.26,MACHINE);block(0,1.85,4.55,4.3,.22,1.6,MACHINE)
    block(0,-3.55,2.6,4,.85,.22,MACHINE)
    block(0,-1.2,2.55,3.7,.55,4.1,ORE,.05)
    block(-1.05,2.55,2.75,1.6,1.55,1.5,MACHINE)
    block(-1.05,3.33,2.95,1.35,.85,.06,BLACK,.9)
    block(.95,2.9,2.3,2,1,1.7,MACHINE);block(.95,3.78,2.3,1.6,.75,.08,DARK,.2)
    for(const b of [2.5,-1.9])for(const a of [-1,1]){
      m.tube(p(a*1.35,b,1.18),p(a*2.3,b,1.18),1.18,1.18,18,BLACK,.15,0)
      m.tube(p(a*2.3,b,1.18),p(a*2.36,b,1.18),.55,.5,12,[.62,.45,.12],.35,0)
      m.tube(p(a*1.35,b,1.18),p(a*1.3,b,1.18),1,1,14,BLACK,.1,0)
    }
    shade(x,z,3,4.6,yaw,.5)
  }

  // ----- Excavadora -----
  for(const [x,z,yaw] of data.excavators){
    const m=M(x,z),y=ground(x,z),p=local(x,y,z,yaw)
    const block=(a,b,h,sx,sy,sz,tone,gloss=.3)=>{const q=p(a,b,h);m.box(q.x,q.y,q.z,sx,sy,sz,yaw,tone,gloss,0,false)}
    for(const a of [-1.35,1.35]){
      block(a,0,.55,.7,.8,4.8,BLACK,.1)
      for(const b of [-2.4,2.4])m.tube(p(a-.36,b,.55),p(a+.36,b,.55),.48,.48,12,BLACK,.1,0)
    }
    block(0,-.2,1.25,3,.45,3.8,IRON,.2)
    block(-.25,-1,2.25,2.9,1.6,2.1,MACHINE)
    block(-.9,.75,2.35,1.15,1.7,1.35,MACHINE);block(-.9,1.45,2.55,.95,1,.06,BLACK,.9)
    block(0,-2.25,2,3,1.2,.7,DARK,.15)
    const foot=p(.75,.6,1.9),elbow=p(.75,4.1,4.6),wrist=p(.75,6.4,1.7)
    m.tube(foot,elbow,.34,.28,6,MACHINE,.3,0)
    m.tube(elbow,wrist,.26,.2,6,MACHINE,.3,0)
    m.tube(p(.75,1.6,1.8),p(.75,3.1,3.6),.12,.12,6,STEEL,.6,0)
    block(.75,6.55,1.05,1.5,.95,1.05,IRON,.2)
    shade(x,z,2.6,4.4,yaw,.5)
  }

  // ----- Acopios de mineral y tierra -----
  for(const [x,z,radius,height,earth] of data.piles){
    const m=M(x,z),base=ground(x,z),sides=26,rings=7
    const tone=earth?EARTH:ORE
    let previous=null
    for(let k=0;k<=rings;k++){
      const t=k/rings
      const row=Array.from({length:sides},(_,i)=>{
        const a=i/sides*Math.PI*2
        const bumpy=.82+noise2(i*.9+x,k*.8+z)*.36
        const r=radius*Math.pow(1-t,.92)*(k===rings?0:bumpy)+(k===rings?.15:0)
        const shadeTone=.82+noise2(i*2.3+k,x*.1+k*1.7)*.36
        return m.v(x+Math.cos(a)*r,base-.25+height*t*(.9+noise2(i*.5,z)*.14),z+Math.sin(a)*r,tone.map(c=>c*shadeTone),.02,0)
      })
      if(previous)for(let i=0;i<sides;i++){const j=(i+1)%sides;m.quad(previous[j],previous[i],row[i],row[j])}
      previous=row
    }
    shade(x,z,radius*1.15,radius*1.15,0,.4)
  }

  // ----- Contenedores -----
  const paints=[[.5,.2,.12],[.16,.26,.36],[.22,.32,.24],[.68,.62,.52],[.6,.36,.1]]
  data.containers.forEach(([x,z,yaw,stacked],index)=>{
    const m=M(x,z),base=ground(x,z)
    for(let k=0;k<(stacked?2:1);k++){
      const y=base+k*2.62,p=local(x,y,z,yaw),tone=paints[(index+k*2)%paints.length]
      const c=[p(-1.22,-3.05),p(1.22,-3.05),p(1.22,3.05),p(-1.22,3.05)]
      for(let i=0;i<4;i++)corrugated(m,c[i],c[(i+1)%4],2.6,{tone,rust:tone.map(v=>v*.7),seed:index+i,rib:.32,depth:.05})
      m.box(x,y+2.63,z,2.5,.08,6.16,yaw,tone,.2,0,false)
    }
    shade(x,z,2,3.8,yaw,.5)
  })

  // ----- Depósitos pequeños y aljibe elevado -----
  for(const [x,z,radius,height] of data.tanks){
    const m=M(x,z),base=ground(x,z)
    const sheet=kit.iron.at(x,z)
    sheet.tube(V(x,base,z),V(x,base+height,z),radius,radius,22,[.74,.52,.4],.25,0,false)
    sheet.tube(V(x,base+height,z),V(x,base+height+radius*.45,z),radius+.12,.4,22,[.62,.4,.32],.3,0)
    for(let y=1.4;y<height;y+=1.5)m.tube(V(x,base+y,z),V(x,base+y+.12,z),radius+.08,radius+.08,22,IRON,.2,0,false)
    shade(x,z,radius+1,radius+1,0,.45)
  }
  for(const [x,z,deck] of data.waterTowers){
    const m=M(x,z),base=ground(x,z)
    legs(m,x,z,base,base+deck,2.1,0,IRON,4)
    const sheet=kit.iron.at(x,z)
    sheet.tube(V(x,base+deck,z),V(x,base+deck+4.2,z),3,3,24,[.78,.56,.42],.25,0,false)
    sheet.tube(V(x,base+deck+4.2,z),V(x,base+deck+5.6,z),3.2,.3,24,[.62,.4,.32],.3,0)
    for(const y of [.2,1.4,2.8])m.tube(V(x,base+deck+y,z),V(x,base+deck+y+.14,z),3.08,3.08,24,IRON,.2,0,false)
    shade(x,z,3.5,3.5,0,.4)
  }

  // ----- Losa del patio de la mina -----
  for(const [x,z,w,d,yaw=0] of data.slabs??[]){
    M(x,z).box(x,ground(x,z)-.06,z,w,.18,d,yaw,CONCRETE,.04,0,false)
  }
  // Camiones y coches del patio, con modelos si están cargados.
  data.vehicles.forEach(([model,x,z,yaw,color],i)=>{
    kit.model(model,{x,y:ground(x,z)+.02,z,yaw,color:color??[[.76,.74,.7],[.55,.1,.07],[.1,.2,.4],[.3,.32,.3],[.66,.5,.14]][i%5]})
    const long=model.startsWith('trailer')?7:model==='luton'?4:2.5
    shade(x,z,1.6,long,yaw,.45)
  })
}
