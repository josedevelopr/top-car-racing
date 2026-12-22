// Recinto junto a la recta: calle de boxes, naves de chapa con persiana,
// tribuna cubierta con público, torres de focos, banderas, miradores sobre la
// roca y gente tras las vallas.
import {noise2,fbm} from '../noise.js'
import {V,local,corrugated,lattice} from './parts.js'
import {RUSTY,IRON,DARK,STEEL,WOOD,WHITE,SHEET} from './common.js'

const ASPHALT=[.17,.155,.14],CANVAS=[.86,.84,.79]

export function canyonVenue(kit,terrain,scenery){
  const data=scenery.venue
  const M=(x,z)=>kit.solid.at(x,z)
  const fine=(x,z)=>kit.fine.at(x,z)
  const ground=(x,z)=>terrain.heightAt(x,z)
  const shade=(x,y,z,rx,rz,yaw=0,alpha=.5)=>kit.contact.at(x,z).contact(x,y,z,rx,rz,yaw,alpha)

  // ----- Calle de boxes -----
  for(const lane of data.pitLanes){
    const {x0,x1,z0,z1,y=0}=lane
    const n=Math.ceil((z1-z0)/8),step=(z1-z0)/n
    for(let i=0;i<n;i++){
      const a=z0+i*step,b=a+step
      M((x0+x1)/2,a).face(V(x0,y-.03,b),V(x1,y-.03,b),V(x1,y-.03,a),V(x0,y-.03,a),ASPHALT,.08,0)
      // Líneas blancas de la calle.
      for(const x of [x0+.5,x1-.5])fine(x,a).face(V(x-.09,y-.01,b),V(x+.09,y-.01,b),V(x+.09,y-.01,a),V(x-.09,y-.01,a),WHITE,.1,0)
    }
  }

  // ----- Naves de boxes: chapa, persianas abiertas y rótulos -----
  for(const garage of data.garages){
    const {x,z0,z1,depth=8.5,y=0}=garage
    const bays=Math.round((z1-z0)/5.6),bay=(z1-z0)/bays,height=4.9
    const back=x-depth,m=M(x,(z0+z1)/2)
    corrugated(m,V(back,y,z0),V(back,y,z1),height,{seed:2,tone:SHEET})
    corrugated(m,V(back,y,z0),V(x,y,z0),height,{seed:5,tone:SHEET})
    corrugated(m,V(x,y,z1),V(back,y,z1),height,{seed:8,tone:SHEET})
    // Cubierta inclinada con vuelo sobre la calle.
    const n=Math.round((z1-z0+1)/.6)
    for(let i=0;i<n;i++){
      const a=z0-.5+(z1-z0+1)*i/n,b=z0-.5+(z1-z0+1)*(i+1)/n,up=(i%2)*.07,next=((i+1)%2)*.07
      const tone=noise2(i*.27,x*.3)>.58?RUSTY:[.47,.35,.28]
      m.face(V(x+1.7,y+height+.15+up,b),V(x+1.7,y+height+.15+up,a),V(back-.5,y+height+1.15+next,a),V(back-.5,y+height+1.15+next,b),tone,.22,0)
    }
    for(let i=0;i<bays;i++){
      const za=z0+i*bay,zb=za+bay,zc=(za+zb)/2
      const open=i%4!==2
      m.box(x-.05,y+height/2,za,.3,height,.34,0,IRON,.2,0,false)
      // Interior en penumbra, o persiana bajada.
      if(open){
        m.face(V(x-3.2,y,za+.2),V(x-3.2,y,zb-.2),V(x-3.2,y+3.6,zb-.2),V(x-3.2,y+3.6,za+.2),[.03,.028,.027],.02,0)
        m.box(x-2.4,y+.55,za+1.1,.9,1.1,1.5,0,[.45,.08,.05],.45,0,false)
        m.box(x-2.6,y+1,zb-1,.5,2,1.1,0,STEEL,.3,0,false)
      }
      const shutter=open?.75:3.6
      m.box(x-.12,y+3.6-shutter/2,zc,.08,shutter,bay-.5,0,[.44,.42,.39],.32,0,false)
      for(let k=0;k<shutter/.22;k++)m.box(x-.06,y+3.6-shutter+.11+k*.22,zc,.05,.05,bay-.55,0,[.2,.19,.18],.2,0,false)
      // Rótulo de equipo sobre la puerta.
      kit.board.place('garage'+(1+((i%4)+4)%4),V(x+.14,y+4.22,zc),V(1,0,0),bay-.7,(bay-.7)/8,{back:false,glow:.02})
      shade(x+.4,y+.03,zc,1.4,bay*.55,0,.3)
    }
    m.box(x-.05,y+height/2,z1,.3,height,.34,0,IRON,.2,0,false)
    m.box(x-.05,y+3.72,(z0+z1)/2,.24,.24,z1-z0,0,IRON,.2,0,false)
    shade(back+depth/2,y+.02,(z0+z1)/2,depth*.62,(z1-z0)*.55,0,.3)
    for(const [dz,model] of [[4,'mechanic'],[13,'rb-mechanic-a'],[z1-z0-6,'rb-mechanic-b']]){
      if(dz<z1-z0)kit.person(model,x+1.2,y,z0+dz,Math.PI/2+(dz%3-1)*.6)
    }
    for(let dz=7;dz<z1-z0;dz+=9){
      const z=z0+dz
      m.tube(V(x+.9,y,z),V(x+.9,y+.85,z),.3,.3,10,dz%2?[.62,.1,.07]:[.12,.2,.4],.3,0)
      for(let k=0;k<3;k++)kit.tyre(x+.7,y+.17+k*.31,z+1.1,0,true)
    }
  }

  // ----- Tribuna cubierta, de madera y chapa -----
  const stand=data.grandstand
  {
    const {x,z0,z1,rows=9,y=0}=stand
    const length=z1-z0,zc=(z0+z1)/2,m=M(x,zc)
    const rise=.52,run=.86,base=1.15
    const rowX=i=>x-i*run,rowY=i=>y+base+i*rise
    const deepest=rowX(rows)-.8,top=rowY(rows)+3.1
    // Frente y graderío.
    corrugated(m,V(x+.5,y,z0),V(x+.5,y,z1),base-.1,{seed:4,tone:[.42,.36,.3]})
    m.box(x+.5,y+base-.06,zc,.14,.12,length,0,IRON,.2,0,false)
    for(let i=0;i<rows;i++){
      const shadeTone=WOOD.map(c=>c*(1+noise2(i*1.3,2)*.25))
      m.box(rowX(i)-run/2+.43,rowY(i)-.06,zc,run,.12,length,0,shadeTone,.1,0,false)
      m.box(rowX(i)-run/2,rowY(i)+.26,zc,.05,.52,length,0,WOOD.map(c=>c*.55),.08,0,false)
      m.box(rowX(i)-.12,rowY(i)+.42,zc,.34,.07,length-.6,0,WOOD.map(c=>c*1.2),.12,0,false)
    }
    corrugated(m,V(deepest,y,z0),V(deepest,y,z1),top-y-.3,{seed:9,tone:[.5,.4,.32]})
    for(const z of [z0,z1]){
      for(let i=0;i<rows;i+=1)m.box(rowX(i)-run/2,(y+rowY(i))/2,z,run,rowY(i)-y,.14,0,WOOD.map(c=>c*.8),.1,0,false)
    }
    // Columnas y cubierta blanca.
    const posts=Math.round(length/11)
    for(let i=0;i<=posts;i++){
      const z=z0+length*i/posts
      m.tube(V(x+.45,y,z),V(x+.45,top-.55,z),.13,.13,8,IRON,.25,0)
      m.tube(V(deepest+.2,y,z),V(deepest+.2,top+.35,z),.15,.15,8,IRON,.25,0)
      m.tube(V(x+1.5,top-.6,z),V(deepest+.2,top+.35,z),.09,.09,4,IRON,.2,0,false)
      m.tube(V(deepest+.2,top-1.4,z),V(x-rows*run*.5,top-.02,z),.06,.06,3,IRON,.2,0,false)
    }
    const panels=Math.round(length/1.4)
    for(let i=0;i<panels;i++){
      const a=z0-.6+(length+1.2)*i/panels,b=z0-.6+(length+1.2)*(i+1)/panels
      const tone=i%9===4?[.6,.45,.32]:CANVAS.map(c=>c*(.92+noise2(i*.7,5)*.14))
      m.face(V(x+1.6,top-.55,b),V(x+1.6,top-.55,a),V(deepest-.4,top+.45,a),V(deepest-.4,top+.45,b),tone,.3,0)
      // Cara inferior, en sombra.
      m.face(V(deepest-.4,top+.4,b),V(deepest-.4,top+.4,a),V(x+1.6,top-.6,a),V(x+1.6,top-.6,b),[.24,.19,.15],.04,0)
    }
    m.box(x+1.6,top-.72,zc,.14,.34,length+1.2,0,IRON,.25,0,false)
    // Barandilla y pancartas al frente.
    for(let z=z0;z<=z1;z+=2.4)m.tube(V(x+.55,y+base,z),V(x+.55,y+base+.95,z),.035,.035,4,STEEL,.3,0,false)
    m.tube(V(x+.55,y+base+.95,z0),V(x+.55,y+base+.95,z1),.045,.045,5,STEEL,.3,0,false)
    const names=['veloce','tcr','ocre','mina','cobre','brisa']
    for(let i=0,z=z0+4.5;z<z1-3;z+=9.4,i++)kit.board.place(names[i%names.length],V(x+.62,y+base*.52,z),V(1,0,0),8.6,.92,{back:false})
    // Público sentado, con huecos.
    let n=0
    for(let i=0;i<rows-1;i++)for(let z=z0+.8;z<z1-.8;z+=.78,n++){
      const pick=fbm(z*.19+i*3.1,i*.7,2)
      if(noise2(z*2.3,i*9.1)<.34||pick<.3)continue
      // El origen del modelo sentado está en sus pies.
      // Solo la primera fila usa el modelo detallado.
      const kinds=i===0?['rb-fan-sit-a','rb-fan-sit-b','rb-fan-sit-c']:['sit-a','sit-b','sit-c']
      kit.person(kinds[n%3],rowX(i)-.34,rowY(i),z+(noise2(n,i)-.5)*.2,Math.PI/2+(noise2(n*1.7,i)-.5)*.3,true)
    }
    shade(x-rows*run*.45,y+.02,zc,rows*run*.66,length*.53,0,.34)
  }


  // ----- Torres de focos -----
  for(const [x,z,height=24] of data.lights){
    const m=M(x,z),y=ground(x,z)
    lattice(m,V(x,y-.4,z),V(x,y+height,z),.9,1.8,[.42,.4,.37],.08)
    const toward=x<0?1:-1
    for(const dy of [0,-.95,-1.9]){
      m.box(x,y+height+dy,z,.18,.16,4.2,0,IRON,.2,0,false)
      for(let k=-1.6;k<=1.6;k+=.8){
        m.box(x+toward*.14,y+height+dy,z+k,.2,.55,.62,0,DARK,.2,0,false)
        m.box(x+toward*.26,y+height+dy,z+k,.05,.42,.48,0,[1,.95,.82],.9,.35)
      }
    }
  }

  // ----- Banderas de pluma -----
  data.flags.forEach(([x,z],i)=>{
    const m=fine(x,z),y=ground(x,z)
    m.tube(V(x,y,z),V(x,y+5.4,z),.045,.03,6,STEEL,.3,0)
    m.tube(V(x,y+5.4,z),V(x,y+5.55,z+.75),.028,.015,4,STEEL,.3,0)
    kit.board.place(i%2?'flag2':'flag1',V(x,y+3.35,z+.5),V(1,0,0),.95,3.9,{glow:.03,back:false})
    kit.board.place(i%2?'flag2':'flag1',V(x-.02,y+3.35,z+.5),V(-1,0,0),.95,3.9,{glow:.03,back:false})
  })

  // ----- Miradores de roca con público, y gente de pie tras las vallas -----
  for(const ledge of data.ledges){
    const {x,z,yaw=0,width=16,height=3.4,count=14}=ledge
    const y=ground(x,z),p=local(x,y,z,yaw),m=M(x,z)
    // Tarima de piedra escalonada: dos niveles y un borde de madera.
    for(const [depth,h,back] of [[5,height,0],[3,height+1.1,3.6]]){
      const q=p(0,-back,0)
      m.box(q.x,y+h/2-.6,q.z,width-back,h+1.2,depth,yaw,[.5,.27,.17],.04,0,false)
      m.box(q.x,y+h+.05,q.z,width-back+.3,.14,depth+.3,yaw,[.66,.42,.28],.04,0,false)
    }
    for(let a=-width/2;a<=width/2;a+=2){
      const q=p(a,2.6,height)
      m.tube(q,q.clone().setY(q.y+1),.05,.05,4,WOOD,.1,0,false)
    }
    m.tube(p(-width/2,2.6,height+1),p(width/2,2.6,height+1),.06,.06,4,WOOD,.1,0,false)
    const kinds=['rb-fan-stand-a','rb-fan-stand-b','rb-fan-stand-c']
    for(let i=0;i<count;i++){
      const a=(noise2(i*3.3,x)-.5)*(width-2),row=i%3===0?-3.4:1.2+noise2(i,z)*.8
      const q=p(a,row,i%3===0?height+1.12:height+.12)
      kit.person(kinds[i%3],q.x,q.y,q.z,yaw+(noise2(i*5,3)-.5)*.9)
    }
  }
  for(const [x,z,yaw,count=8,spread=12] of data.crowds){
    const kinds=['rb-fan-stand-a','rb-fan-stand-b','rb-fan-stand-c','rb-marshal-a']
    const p=local(x,0,z,yaw)
    for(let i=0;i<count;i++){
      const q=p((noise2(i*2.7,x)-.5)*spread,(noise2(i*1.9,z)-.5)*2.4)
      // Nadie de pie en un paredón: ahí parecería flotar.
      if(terrain.slopeAt(q.x,q.z)>.6)continue
      kit.person(kinds[i%kinds.length],q.x,ground(q.x,q.z),q.z,yaw+(noise2(i,x+z)-.5)*.8)
    }
  }

  // ----- Vehículos aparcados del paddock -----
  data.vehicles.forEach(([model,x,z,yaw,color],i)=>{
    kit.model(model,{x,y:ground(x,z)+.02,z,yaw,color:color??[[.8,.79,.76],[.62,.09,.06],[.09,.18,.42],[.72,.5,.1],[.25,.27,.28]][i%5]})
    const long=model.startsWith('trailer')?7:model==='luton'?4:2.5
    shade(x,ground(x,z)+.05,z,1.6,long,yaw,.45)
  })
  for(const [x,z,yaw] of data.tents??[]){
    const m=M(x,z),y=ground(x,z),p=local(x,y,z,yaw)
    const tone=noise2(x,z)>.5?[.75,.72,.66]:[.58,.1,.07]
    for(const a of [-2.4,2.4])for(const b of [-2.4,2.4])m.tube(p(a,b,0),p(a,b,2.6),.05,.05,5,STEEL,.3,0)
    const tip=p(0,0,3.9),c=[p(-2.7,-2.7,2.55),p(2.7,-2.7,2.55),p(2.7,2.7,2.55),p(-2.7,2.7,2.55)]
    for(let i=0;i<4;i++){
      const a=c[i],b=c[(i+1)%4]
      m.face(a,b,tip,tip,tone,.3,0)
    }
    shade(x,y+.04,z,2.8,2.8,yaw,.4)
  }
}
