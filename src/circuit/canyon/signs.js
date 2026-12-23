// Rótulos del cañón: atlas propio dibujado en canvas (marcas ficticias), el
// pórtico de salida y meta, las señales de la bifurcación y los galones.
import * as T from 'three'
import {map,lap,wrap,at,forward,right,half} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {canvasTexture} from '../textures.js'
import {forkNose} from './common.js'

const FONT='"Arial Narrow","Helvetica Neue",Arial,sans-serif'
const RECTS={
  start:[0,0,1280,256],timerA:[1280,0,384,128],timerB:[1664,0,384,128],mine:[1280,128,768,192],
  brownA:[0,256,640,224],brownB:[640,256,640,224],yellowA:[1280,320,384,288],warn:[1664,320,288,256],
  chevL:[0,480,512,192],chevR:[512,480,512,192],turnL:[0,672,512,160],turnR:[512,672,512,160],
  mina:[0,832,340,96],veloce:[340,832,340,96],ocre:[680,832,340,96],tcr:[1020,832,340,96],
  cobre:[1360,832,340,96],brisa:[1700,832,340,96],
  garage1:[0,928,512,64],garage2:[512,928,512,64],garage3:[1024,928,512,64],garage4:[1536,928,512,64],
  flag1:[1952,320,96,512],flag2:[1664,576,96,256]
}
export const CANYON_RECTS=RECTS
export const CANYON_SPONSORS=['mina','veloce','ocre','tcr','cobre','brisa']

function text(g,value,x,y,size,color,max){
  g.fillStyle=color
  g.font=`800 ${size}px ${FONT}`
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillText(value,x,y,max)
}

export function canyonAtlas(){
  return canvasTexture(2048,1024,g=>{
    const box=(name,fill,paint)=>{
      const [x,y,w,h]=RECTS[name]
      g.save()
      g.beginPath();g.rect(x,y,w,h);g.clip()
      if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
      g.translate(x,y);paint(w,h)
      g.restore()
    }
    box('start','#eceae4',(w,h)=>{
      g.fillStyle='#a5231c';g.fillRect(200,14,w-400,108)
      text(g,'RED CANYON',w/2,72,96,'#fff',w-430)
      text(g,'START / FINISH',w/2,186,104,'#16110f',w-430)
      for(const x0 of [22,w-182])for(let i=0;i<4;i++)for(let j=0;j<5;j++){
        g.fillStyle=(i+j)%2?'#f4f2ee':'#141210';g.fillRect(x0+i*40,28+j*40,40,40)
      }
    })
    for(const [name,label,color] of [['timerA','00:00.0','#ff3b2f'],['timerB','VUELTA 1/3','#ffb02e']]){
      box(name,'#0d0c0b',(w,h)=>{
        g.strokeStyle='#44403a';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10)
        text(g,label,w/2,h/2+4,name==='timerA'?92:66,color,w-40)
      })
    }
    box('mine','#efb814',(w,h)=>{
      g.strokeStyle='#17120c';g.lineWidth=12;g.strokeRect(12,12,w-24,h-24)
      text(g,'TÚNEL MINERO - RUTA B',w/2,68,70,'#17120c',w-60)
      text(g,'GÁLIBO ≥ 6.5 m',w/2,138,62,'#17120c')
    })
    for(const [name,title,sub,arrow] of [['brownA','RUTA A','(CAÑÓN)',-1],['brownB','RUTA B','(TÚNEL)',1]]){
      box(name,'#54331d',(w,h)=>{
        g.strokeStyle='#f2e9da';g.lineWidth=8;g.strokeRect(12,12,w-24,h-24)
        const cx=arrow<0?w/2+70:w/2-70
        text(g,title,cx,80,84,'#f7f1e6')
        text(g,sub,cx,164,62,'#f7f1e6')
        text(g,arrow<0?'←':'→',arrow<0?86:w-86,h/2,150,'#f7f1e6')
      })
    }
    box('yellowA','#efb814',(w,h)=>{
      g.strokeStyle='#17120c';g.lineWidth=12;g.strokeRect(12,12,w-24,h-24)
      text(g,'RUTA A',w/2,72,86,'#17120c')
      text(g,'CAÑÓN',w/2,156,86,'#17120c')
      text(g,'(TIERRA)',w/2,232,60,'#17120c')
    })
    box('warn',null,(w,h)=>{
      g.fillStyle='#17120c';g.beginPath();g.moveTo(w/2,4);g.lineTo(w-4,h-6);g.lineTo(4,h-6);g.closePath();g.fill()
      g.fillStyle='#efb814';g.beginPath();g.moveTo(w/2,42);g.lineTo(w-40,h-26);g.lineTo(40,h-26);g.closePath();g.fill()
      text(g,'!',w/2,h*.62,140,'#17120c')
    })
    for(const [name,dir,base,ink] of [['chevL',-1,'#efb814','#17120c'],['chevR',1,'#efb814','#17120c'],
      ['turnL',-1,'#b51c17','#f4f1ea'],['turnR',1,'#b51c17','#f4f1ea']]){
      box(name,base,(w,h)=>{
        g.strokeStyle=ink;g.lineWidth=name.startsWith('chev')?46:36
        for(let i=0;i<3;i++){
          const x=108+i*148
          g.beginPath();g.moveTo(x-dir*32,20);g.lineTo(x+dir*36,h/2);g.lineTo(x-dir*32,h-20);g.stroke()
        }
      })
    }
    const sponsors={mina:['#7a2a16','#ffd9a0','MINA ROJA FUEL'],veloce:['#b81d1d','#fff','VELOCE OIL'],
      ocre:['#1b1714','#e8a23a','OCRE TYRES'],tcr:['#14171c','#ffb02e','TOP CAR RACING'],
      cobre:['#f1ede4','#8a3b1c','COBRE ENERGY'],brisa:['#0f7f72','#fff','BRISA COLA']}
    for(const [name,[fill,ink,label]] of Object.entries(sponsors)){
      box(name,fill,(w,h)=>{
        g.fillStyle=ink;g.globalAlpha=.85;g.fillRect(14,h-18,w-28,6);g.globalAlpha=1
        text(g,label,w/2,h/2-3,52,ink,w-28)
      })
    }
    for(const [name,label] of [['garage1','VELOCE MOTORSPORT'],['garage2','EQUIPO MINA ROJA'],['garage3','OCRE RACING 07'],['garage4','COBRE COMPETICIÓN']]){
      box(name,'#1a1815',(w,h)=>{
        g.fillStyle='#a5231c';g.fillRect(w-40,0,16,h)
        text(g,label,(w-44)/2,h/2+3,38,'#eeeae2',w-72)
      })
    }
    for(const [name,fill,ink,label] of [['flag1','#e9e6de','#17130f','TOP CAR'],['flag2','#a5231c','#fff','VELOCE']]){
      box(name,fill,(w,h)=>{
        g.translate(w/2,h/2);g.rotate(-Math.PI/2)
        text(g,label,0,3,62,ink,h-30)
      })
    }
  })
}

export function canyonSigns(materials,kit,scenery){
  const {board}=kit
  const toward=s=>forward(wrap(s)).multiplyScalar(-1)
  const ground=(s,l)=>at(wrap(s),l,0)
  const lift=(p,h)=>new T.Vector3(p.x,p.y+h,p.z)
  const wall=(s,side)=>mainRoad.walls(wrap(s),side)

  // ----- Pórtico de salida y meta: dos torres en celosía y cronómetros -----
  {
    const s=map.line+36,left=-(wall(s,-1)+1.1),right_=wall(s,1)+1.1
    const facing=toward(s),front=facing.clone().multiplyScalar(.52)
    for(const l of [left,right_]){
      const base=ground(s,l)
      board.truss(lift(base,-.3),lift(base,9.5),.85,1.1)
      board.frame.box(base.x,base.y+.2,base.z,1.4,.5,1.4,0,[.6,.55,.48],.05,0)
    }
    board.truss(lift(ground(s,left),9.05),lift(ground(s,right_),9.05),.8,1.2)
    const panel=(name,l,h,w,height,glow)=>board.place(name,lift(ground(s,l),h).add(front),facing,w,height,{glow})
    panel('start',0,8.3,11.2,2.25,.08)
    panel('timerA',-2.2,6.5,2.8,.93,.5)
    panel('timerB',2.2,6.5,2.8,.93,.5)
    for(const l of [-2.2,2.2])board.post(lift(ground(s,l),6.9),.4,.05,{base:false})
    board.place('tcr',lift(ground(s,0),8.3).addScaledVector(facing,-.52),facing.clone().multiplyScalar(-1),6,1.7,{back:false})
  }

  // ----- Bifurcación -----
  // El cartel doble mide 6,2 m: se planta donde la isla ya le da sitio.
  const nose=forkNose(false,7.6)
  if(nose){
    const s=nose.s+3.4,p=ground(s,nose.l),facing=toward(s),across=new T.Vector3(facing.z,0,-facing.x)
    board.post(p,4.1,.11)
    board.place('brownA',lift(p,3.6).addScaledVector(across,-1.62).addScaledVector(facing,.1),facing,3,1.05)
    board.place('brownB',lift(p,3.6).addScaledVector(across,1.62).addScaledVector(facing,.1),facing,3,1.05)
    // La Ruta A sigue por la izquierda: su aviso de tierra va en ese arcén.
    const t=nose.s+34,l=-(wall(t,-1)+1.1),q=ground(t,l)
    board.post(q,2.2,.06)
    board.place('yellowA',lift(q,2.55).addScaledVector(toward(t),.1),toward(t),1.8,1.35,{glow:.04})
  }

  // ----- Galones en el exterior de las curvas -----
  for(const zone of scenery.turns??[]){
    for(let s=zone.from;s<=zone.to;s+=zone.step??13){
      const side=zone.side,l=side*(wall(s,side)+(zone.back??1.45))
      const p=ground(s,l)
      const facing=toward(s).addScaledVector(right(wrap(s)),-side*.8).normalize()
      board.post(p,1.5,.05)
      board.place(zone.name,lift(p,zone.height??1.75).addScaledVector(facing,.08),facing,1.75,.66,{glow:.05})
    }
  }

  // ----- Vallas publicitarias sobre los cierres -----
  let n=0
  for(const zone of scenery.banners??[]){
    const span=((zone.to-zone.from)%lap+lap)%lap
    for(let d=0;d<=span;d+=zone.step??16,n++){
      const s=wrap(zone.from+d),side=zone.side,width=zone.width??3
      const l=side*(wall(s,side)+(zone.back??-.04))
      const a=ground(s-width/2,side*(wall(s-width/2,side)+(zone.back??-.04)))
      const b=ground(s+width/2,side*(wall(s+width/2,side)+(zone.back??-.04)))
      if(a.distanceTo(b)>width+1.2)continue
      const facing=new T.Vector3(a.z-b.z,0,b.x-a.x).normalize()
      if(facing.dot(right(s))*side>0)facing.negate()
      const p=ground(s,l)
      board.place(zone.name??CANYON_SPONSORS[n%CANYON_SPONSORS.length],lift(p,zone.height??.52).addScaledVector(facing,.04),facing,width,zone.tall??.68,{back:false})
    }
  }
}
