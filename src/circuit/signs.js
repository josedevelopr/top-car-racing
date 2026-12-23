// Señalización y pórticos. Todos los rótulos salen de un atlas dibujado en un
// canvas; las marcas son ficticias.
import * as T from 'three'
import {at,forward,right,half,rail,bend,branches,lap,wrap,map} from './frame.js'
import {Mesher} from './geometry.js'
import {canvasTexture} from './textures.js'
import {onMain} from './road.js'

const SIZE=2048
const FONT='"Arial Narrow","Helvetica Neue",Arial,sans-serif'
const STEEL=[.47,.49,.5],DARK=[.09,.095,.1]

// Rectángulos del atlas en píxeles: [x, y, ancho, alto].
const RECTS={
  start:[0,0,1408,224],lights:[1408,0,320,224],screen:[1728,0,320,224],
  overA:[0,224,640,160],overB:[640,224,640,224],closed:[1280,224,512,160],
  brownA:[0,448,640,224],brownB:[640,448,640,224],beach:[1280,448,640,160],
  m130:[0,672,256,160],m100:[256,672,256,160],m10:[512,672,256,160],
  turnL:[768,672,512,160],turnR:[1280,672,512,160],
  veloce:[0,832,384,128],marea:[384,832,384,128],costa:[768,832,384,128],
  tcr:[1152,832,384,128],brisa:[1536,832,384,128],
  garage1:[0,960,512,64],garage2:[512,960,512,64],garage3:[1024,960,512,64],garage4:[1536,960,512,64]
}
export const SPONSORS=['veloce','marea','costa','tcr','brisa']

function text(g,value,x,y,size,color,{align='center',weight=800,max}={}){
  g.fillStyle=color
  g.font=`${weight} ${size}px ${FONT}`
  g.textAlign=align
  g.textBaseline='middle'
  g.fillText(value,x,y,max)
}

export function signAtlas(){
  return canvasTexture(SIZE,SIZE/2,g=>{
    const box=(name,fill,paint)=>{
      const [x,y,w,h]=RECTS[name]
      g.save()
      g.beginPath();g.rect(x,y,w,h);g.clip()
      g.fillStyle=fill;g.fillRect(x,y,w,h)
      g.translate(x,y);paint(w,h)
      g.restore()
    }
    const badge=(x,y,w,h,color,label,ink='#fff')=>{
      g.fillStyle=color;g.fillRect(x,y,w,h)
      text(g,label,x+w/2,y+h/2+2,h*.52,ink,{max:w-14})
    }
    box('start','#14181f',(w,h)=>{
      g.fillStyle='#eef0ee';g.fillRect(260,16,w-520,h-32)
      text(g,'START / FINISH',w/2,76,92,'#111',{max:w-560})
      text(g,'PACIFIC COAST',w/2,164,70,'#111',{max:w-560})
      badge(18,44,224,136,'#b81d1d','VELOCE OIL')
      badge(w-242,44,224,136,'#12507a','MAREA RS')
    })
    box('lights','#101215',(w,h)=>{
      for(let i=0;i<5;i++)for(let j=0;j<2;j++){
        g.fillStyle='#2a0c0c';g.beginPath();g.arc(36+i*62,66+j*92,25,0,Math.PI*2);g.fill()
        g.fillStyle=j?'#e8321f':'#4a1410';g.beginPath();g.arc(36+i*62,66+j*92,17,0,Math.PI*2);g.fill()
      }
    })
    box('screen','#0c0f13',(w,h)=>{
      text(g,'VUELTA 1/3',w/2,70,52,'#ffb02e')
      text(g,'TOP CAR RACING',w/2,152,38,'#cfd8e3')
    })
    box('overA','#111419',(w,h)=>{
      g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(9,9,w-18,h-18)
      text(g,'RUTA A - PRINCIPAL',w/2,h/2+3,66,'#fff',{max:w-48})
    })
    box('overB','#111419',(w,h)=>{
      g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(9,9,w-18,h-18)
      text(g,'RUTA B - ATAJO',w/2,74,72,'#fff',{max:w-48})
      text(g,'GÁLIBO 6.0m',w/2,162,56,'#fff')
    })
    box('closed','#b81d1d',(w,h)=>{
      text(g,'ATAJO CERRADO',w/2,h/2+3,64,'#fff',{max:w-30})
    })
    for(const [name,title,sub,arrow] of [['brownA','RUTA A','(VÍA PRINCIPAL)',-1],['brownB','RUTA B','(MIRADOR / ATAJO)',1]]){
      box(name,'#5b3a22',(w,h)=>{
        g.strokeStyle='#f2e9da';g.lineWidth=6;g.strokeRect(9,9,w-18,h-18)
        const cx=arrow<0?w/2+60:w/2-60
        text(g,title,cx,80,80,'#f7f1e6')
        text(g,sub,cx,164,42,'#f7f1e6',{max:w-170,weight:700})
        text(g,arrow<0?'↖':'↗',arrow<0?80:w-80,h/2,112,'#f7f1e6')
      })
    }
    box('beach','#0e5d6e',(w,h)=>{
      text(g,'PLAYA PACÍFICO',w/2,h/2+3,78,'#f4fbfb',{max:w-30})
    })
    for(const [name,label] of [['m130','130m'],['m100','100m'],['m10','10m']]){
      box(name,'#f1f1ee',(w,h)=>{
        g.strokeStyle='#111';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20)
        text(g,label,w/2,h/2+4,92,'#101010')
      })
    }
    for(const [name,dir] of [['turnL',-1],['turnR',1]]){
      box(name,'#b51c17',(w,h)=>{
        g.strokeStyle='#f4f1ea';g.lineWidth=34;g.lineJoin='miter'
        for(let i=0;i<3;i++){
          const x=110+i*146
          g.beginPath();g.moveTo(x-dir*30,22);g.lineTo(x+dir*34,h/2);g.lineTo(x-dir*30,h-22);g.stroke()
        }
      })
    }
    const sponsors={veloce:['#b81d1d','#fff','VELOCE OIL'],marea:['#12507a','#fff','MAREA TYRES'],
      costa:['#f1ede4','#16202b','COSTA NITRO'],tcr:['#14171c','#ffb02e','TOP CAR RACING'],brisa:['#0f7f72','#fff','BRISA COLA']}
    for(const [name,[fill,ink,label]] of Object.entries(sponsors)){
      box(name,fill,(w,h)=>{
        g.fillStyle=ink;g.globalAlpha=.85;g.fillRect(16,h-22,w-32,7);g.globalAlpha=1
        text(g,label,w/2,h/2-3,62,ink,{max:w-34})
      })
    }
    for(const [name,label] of [['garage1','VELOCE MOTORSPORT'],['garage2','TEAM MAREA'],['garage3','COSTA RACING 07'],['garage4','BRISA COMPETICIÓN']]){
      box(name,'#171b22',(w,h)=>{
        g.fillStyle='#b81d1d';g.fillRect(w-44,0,18,h)
        text(g,label,(w-50)/2,h/2+3,38,'#eef0f2',{max:w-76})
      })
    }
  })
}

/** Malla de rótulos: `place` añade un panel mirando hacia `facing`. */
export class Board{
  face=new Mesher()
  frame=new Mesher()
  contact=new Mesher()
  /** `rects` es el atlas propio de cada mapa. */
  constructor(rects=RECTS){this.rects=rects}
  place(name,center,facing,width,height,{glow=0,back=true}={}){
    const [x,y,w,h]=this.rects[name]
    const u0=x/SIZE,u1=(x+w)/SIZE,v0=1-(y+h)/(SIZE/2),v1=1-y/(SIZE/2)
    const n=new T.Vector3(facing.x,0,facing.z).normalize()
    const across=new T.Vector3(n.z,0,-n.x) // derecha de quien mira el panel
    const corner=(a,b,u,v)=>{
      const p=center.clone().addScaledVector(across,a*width/2)
      return this.face.v(p.x,p.y+b*height/2,p.z,[glow,0,0],u,v)
    }
    this.face.quad(corner(-1,-1,u0,v0),corner(1,-1,u1,v0),corner(1,1,u1,v1),corner(-1,1,u0,v1))
    if(back){
      const p=center.clone().addScaledVector(n,-.05)
      this.frame.box(p.x,p.y,p.z,width+.08,height+.08,.07,Math.atan2(n.x,n.z),DARK,.2,0,false)
    }
  }
  /** Poste vertical; el pie se hunde para no flotar fuera del arcén. */
  post(p,height,radius=.07,{base=true}={}){
    this.frame.tube(new T.Vector3(p.x,p.y-.5,p.z),new T.Vector3(p.x,p.y+height,p.z),radius,radius,6,STEEL,.3,0)
    if(base)this.contact.contact(p.x,p.y-.45,p.z,.6,.6,0,.4)
  }
  /** Viga o torre en celosía entre dos puntos. */
  truss(a,b,size=.7,bay=1.2){
    const axis=new T.Vector3().subVectors(b,a),length=axis.length()
    axis.normalize()
    const u=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const corner=(i,d)=>{
      const [s,t]=[[-1,-1],[1,-1],[1,1],[-1,1]][i]
      return a.clone().addScaledVector(axis,d).addScaledVector(u,s*size/2).addScaledVector(v,t*size/2)
    }
    const n=Math.max(1,Math.round(length/bay))
    for(let i=0;i<4;i++){
      this.frame.tube(corner(i,0),corner(i,length),.05,.05,4,STEEL,.45,0)
      for(let k=0;k<n;k++){
        const d0=length*k/n,d1=length*(k+1)/n,j=(i+1)%4
        this.frame.tube(corner(i,d0),corner(k%2?i:j,d1),.028,.028,3,STEEL,.35,0,false)
        this.frame.tube(corner(j,d0),corner(i,d0),.028,.028,3,STEEL,.35,0,false)
      }
    }
  }
  meshes(materials){
    const out=[]
    if(this.face.count)out.push(this.face.mesh(materials.sign,1))
    if(this.frame.count)out.push(this.frame.mesh(materials.solid,0))
    if(this.contact.count){const m=this.contact.mesh(materials.skid,4);m.renderOrder=2;out.push(m)}
    return out
  }
}

export function buildSigns(materials,scenery){
  const group=new T.Group()
  group.name='Señalización'
  const board=new Board()
  const LINE=map.line??0
  const toward=s=>forward(s).multiplyScalar(-1) // de cara a quien se acerca
  const ground=(s,l)=>at(wrap(s),l,0)
  const lift=(p,h)=>new T.Vector3(p.x,p.y+h,p.z)

  // ----- Pórtico de salida y meta: torre a la derecha y viga en voladizo -----
  {
    const s=LINE,side=rail(s,1)+1.7
    const base=ground(s,side)
    board.truss(lift(base,-.3),lift(base,8.3),.9,1.1)
    board.frame.box(base.x,base.y+.2,base.z,1.5,.5,1.5,0,[.6,.59,.55],.05,0)
    const beam=h=>[lift(ground(s,side),h),lift(ground(s,-3.4),h)]
    board.truss(...beam(7.75),.75,1.25)
    const facing=toward(s),front=facing.clone().multiplyScalar(.46)
    const panel=(name,l,h,w,height,glow)=>board.place(name,lift(ground(s,l),h).add(front),facing,w,height,{glow})
    panel('start',3.9,7.7,11.4,1.82,.06)
    panel('lights',.1,6.25,2.2,1.05,.35)
    panel('screen',6.6,6.25,2.9,1.05,.3)
    for(const l of [.1,6.6])board.post(lift(ground(s,l),6.7),.6,.04,{base:false})
    // Carteles del pórtico visibles también desde atrás.
    board.place('tcr',lift(ground(s,3.9),7.7).addScaledVector(facing,-.46),facing.clone().multiplyScalar(-1),4.5,1.4,{back:false})
  }

  // ----- Bifurcación: señales marrones en la isla y voladizos sobre cada ruta -----
  for(const br of branches){
    const nose=noseOf(br)
    if(nose){
      const facing=toward(nose.s),across=new T.Vector3(facing.z,0,-facing.x) // derecha del conductor
      const p=nose.point
      board.post(p,4.4,.1)
      board.place('brownA',lift(p,3.75).addScaledVector(across,-1.85).addScaledVector(facing,.1),facing,3.3,1.15)
      board.place('brownB',lift(p,3.75).addScaledVector(across,1.85).addScaledVector(facing,.1),facing,3.3,1.15)
    }
    // "Ruta B - Atajo": mástil a la izquierda del ramal y brazo sobre la calzada.
    const q=br.points[Math.round(br.points.length*64/br.length)]
    const out=-(br.width/2+3)
    const foot=q.p.clone().addScaledVector(q.n,out)
    board.truss(lift(foot,-.2),lift(foot,7.4),.45,.9)
    board.truss(lift(foot,7.1),lift(q.p.clone().addScaledVector(q.n,.5),7.1),.4,.9)
    const back=q.t.clone().multiplyScalar(-1)
    board.place('overB',lift(q.p.clone().addScaledVector(q.n,-1),6.45).addScaledVector(back,.28),back,4.4,1.5)
    // Aviso de ramal cerrado, justo detrás de los bloques que tapan la boca.
    const mouth=br.points.find(q=>{const m=onMain(q.p.x,q.p.z);return m.l>=rail(wrap(m.s),1)+.9})??br.points[20]
    const under=onMain(mouth.p.x,mouth.p.z).s
    const m=at(under,rail(under,1)+1.2,0),face=mouth.t.clone().multiplyScalar(-1)
    for(const k of [-1.6,1.6])board.post(m.clone().addScaledVector(mouth.n,k),1.9,.05)
    board.place('closed',lift(m,1.65).addScaledVector(face,.08),face,3.8,1.18,{glow:.08})
  }
  {
    const s=scenery.overheadA??900
    const side=rail(s,1)+.9,base=ground(s,side)
    board.truss(lift(base,-.2),lift(base,7.6),.45,.9)
    board.truss(lift(base,7.3),lift(ground(s,-1.5),7.3),.4,.9)
    board.place('overA',lift(ground(s,1.4),6.75).addScaledVector(toward(s),.3),toward(s),5.6,1.4)
  }

  // ----- Distancias antes de la horquilla -----
  for(const item of scenery.boards??[]){
    const s=item.s,p=ground(s,item.side*(rail(s,item.side)+.95))
    board.post(p,1.5,.05)
    board.place(item.name,lift(p,1.95).addScaledVector(toward(s),.08),toward(s),1.6,1)
  }
  // ----- Galones rojos y blancos al exterior de las curvas cerradas -----
  for(const zone of scenery.turns??[]){
    for(let s=zone.from;s<=zone.to;s+=zone.step??14){
      const turn=zone.turn??(bend(s,10)>0?1:-1)
      const side=-turn
      const l=side*(rail(s,side)+(zone.back??1.3))
      const p=ground(s,l)
      const facing=toward(s).addScaledVector(right(wrap(s)),-side*.85).normalize()
      board.post(p,1.6,.06)
      board.place(turn<0?'turnL':'turnR',lift(p,zone.height??2.05).addScaledVector(facing,.08),facing,2.7,.85,{glow:.05})
    }
  }
  // ----- Vallas publicitarias sobre los cierres -----
  let n=0
  for(const zone of scenery.banners??[]){
    const span=((zone.to-zone.from)%lap+lap)%lap
    for(let d=0;d<=span;d+=zone.step??16,n++){
      const s=wrap(zone.from+d),side=zone.side,width=zone.width??3
      // Donde el muro se abre de golpe hacia un escape no cuelga ninguna valla; en
      // el resto se apoya por sus dos puntas en la barrera y gira con ella.
      if(Math.abs(rail(wrap(s+width/2),side)-rail(wrap(s-width/2),side))>1)continue
      const on=u=>ground(u,side*(rail(wrap(u),side)+(zone.back??-.04)))
      const a=on(s-width/2),b=on(s+width/2)
      const facing=new T.Vector3(a.z-b.z,0,b.x-a.x).normalize()
      if(facing.dot(right(s))*side>0)facing.negate()
      // Por fuera de una curva cerrada la cuerda se mete hacia la pista: ahí el
      // cartel se apoya por su centro; por dentro, por las puntas.
      const middle=a.add(b).multiplyScalar(.5),centre=on(s)
      const outward=q=>q.clone().sub(ground(s,0)).dot(right(s))*side
      const p=outward(middle)>outward(centre)?middle:centre
      board.place(zone.name??SPONSORS[n%SPONSORS.length],lift(p,zone.height??.52),facing,width,zone.tall??.66,{back:!!zone.back})
    }
  }
  // Pancarta de la playa.
  if(scenery.beachBanner){
    const {s,side}=scenery.beachBanner
    const p=ground(s,side*(rail(s,side)+2.5)),facing=toward(s).addScaledVector(right(s),-side*.5).normalize()
    for(const k of [-2.3,2.3])board.post(p.clone().addScaledVector(new T.Vector3(facing.z,0,-facing.x),k),3.6,.07)
    board.place('beach',lift(p,3.2).addScaledVector(facing,.1),facing,4.6,1.15)
  }

  for(const mesh of board.meshes(materials))group.add(mesh)
  return group
}

/** Nariz de la isla entre la principal y el ramal, donde van bidones y
 *  señales: el primer punto con `room` metros libres a cada lado, tras la
 *  barrera de la principal y antes del asfalto del ramal. */
export function noseOf(branch,room=3.8){
  let side=0
  for(const q of branch.points){
    const m=onMain(q.p.x,q.p.z)
    if(!side&&Math.abs(m.l)>m.half)side=Math.sign(m.l)
    // La isla empieza cuando el ramal ya pasó más allá del punto buscado.
    if(!side||side*m.l<=rail(wrap(m.s),side)+room)continue
    for(let d=m.s;d<m.s+160;d++){
      const s=wrap(d),point=at(s,side*(rail(s,side)+room),0)
      if(branch.points.every(p=>Math.hypot(p.p.x-point.x,p.p.z-point.z)>=branch.width/2+room))return {s,point}
    }
    break
  }
  return null
}
