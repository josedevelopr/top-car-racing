// Galería minera de la Ruta B: bóveda de roca, cuadros de madera, lámparas
// ámbar, bocaminas con su rótulo y la losa de roca que tapa la zanja.
import * as T from 'three'
import {wrap} from '../frame.js'
import {forkRoad} from '../../route.js'
import {Mesher} from '../geometry.js'
import {noise2,fbm3,smooth,lerp} from '../noise.js'
import {WOOD,DARK,IRON,YELLOW,BLACK} from './common.js'
import {CLIFF,cliffFits} from './scans.js'
import {courses} from './strata.js'
import {rng} from './rocks.js'

const AMBER=[1,.67,.27],ROCK=[.37,.245,.18],FLOOR=[.27,.18,.135]
// Perfil de la bóveda: (lateral, altura). Los muros quedan fuera del límite de
// la física (±6,2 m) y el arco pasa de 7 m, por encima del gálibo de 6,5.
const PROFILE=[[-6.7,-.25],[-6.85,1.3],[-6.75,2.9],[-6.65,4.6],[-5.6,6],[-3.6,6.95],[0,7.5],
  [3.6,6.95],[5.6,6],[6.65,4.6],[6.75,2.9],[6.85,1.3],[6.7,-.25]]
const ARCH=[[0,7.5],[3.6,6.95],[5.6,6],[6.75,4.6]]
const archAt=a=>{
  for(let i=1;i<ARCH.length;i++)if(a<=ARCH[i][0]){
    const [l0,h0]=ARCH[i-1],[l1,h1]=ARCH[i]
    return lerp(h0,h1,(a-l0)/(l1-l0))
  }
  return -1
}

export function canyonTunnel(materials,canyon,kit,shape,terrain){
  if(!forkRoad?.tunnel)return null
  const {from,to}=forkRoad.tunnel
  const group=new T.Group()
  group.name='Galería'
  const bank=m=>forkRoad.bank(forkRoad.split+forkRoad.back(m))
  const point=(m,l,h)=>{
    const p=forkRoad.point(m,l,h)
    p.y+=l*bank(m)
    return p
  }
  // Luz de las lámparas (cada 14 m, en d=14k+7) horneada por vértice.
  const lamp=(m,h=2.5)=>{
    const near=Math.abs(((m%14)+14)%14-7)
    return Math.exp(-Math.pow(near/4.6,2))*(.4+.6*smooth(.5,4.6,h))
  }

  // ----- Bóveda facetada y suelo de los laterales -----
  const rock=new Mesher()
  const rows=Math.ceil((to-from)/1.5),step=(to-from)/rows
  const ring=Array.from({length:rows+1},(_,i)=>{
    const m=from+i*step
    return PROFILE.map(([l,h])=>{
      // En las bocas la roca sigue el perfil exacto del paño.
      const bump=i===0||i===rows?0:Math.max(0,fbm3(m*.33,h*.55+l*.11,l*.31,3)-.32)*1.5
      const length=Math.hypot(l,h-2.6)||1
      const l2=l+l/length*bump,h2=h+(h>0?(h-2.6)/length*bump:0)
      return {p:point(m,l2,h2),m,h:h2}
    })
  })
  for(let i=1;i<=rows;i++)for(let k=1;k<PROFILE.length;k++){
    const quad=[ring[i-1][k-1],ring[i-1][k],ring[i][k],ring[i][k-1]]
    const shade=.8+noise2(i*.83,k*1.9)*.42
    const tone=ROCK.map(c=>c*shade)
    rock.quad(...quad.map(v=>rock.point(v.p,tone,lamp(v.m,v.h),0)))
  }
  for(const side of [-1,1])for(let i=1;i<=rows;i++){
    const m0=from+(i-1)*step,m1=from+i*step
    const corners=[[m0,side*5.45],[m0,side*7.3],[m1,side*7.3],[m1,side*5.45]]
    rock.quad(...corners.map(([m,l])=>rock.point(point(m,l,-.03),FLOOR,lamp(m,0)*.8,0)))
  }

  // ----- Cuadros de madera cada 6 m -----
  for(let m=from+1.5;m<to-1;m+=6){
    const light=lamp(m,4)*.8+.05
    for(const side of [-1,1]){
      rock.tube(point(m,side*6.55,-.1),point(m,side*6.55,4.75),.21,.19,7,WOOD,light,0)
      rock.tube(point(m,side*6.55,4.45),point(m,side*5.1,5.95),.13,.13,5,WOOD,light,0,false)
    }
    rock.tube(point(m,-5.5,5.95),point(m,5.5,5.95),.2,.2,7,WOOD,light,0)
    // Puntales y riostra del techo.
    rock.tube(point(m,-1.8,5.95),point(m,0,7.25),.1,.1,4,WOOD,light,0,false)
    rock.tube(point(m,1.8,5.95),point(m,0,7.25),.1,.1,4,WOOD,light,0,false)
  }

  // ----- Lámparas de ámbar a ambos lados -----
  const lamps=new Mesher()
  for(let m=Math.ceil((from-7)/14)*14+7;m<to;m+=14){
    for(const side of [-1,1]){
      const yaw=-forkRoad.angle(m)
      const p=point(m,side*6.42,4.55)
      lamps.box(p.x,p.y,p.z,.2,.34,.2,yaw,AMBER,0,1,false)
      lamps.box(p.x,p.y+.22,p.z,.3,.07,.3,yaw,DARK,0,0,false)
      lamps.tube(point(m,side*6.42,4.8),point(m,side*6.8,5),.025,.025,4,IRON,0,0,false)
    }
  }

  // ----- Losa de roca sobre la zanja -----
  const lidHeight=(m,l)=>{
    const p=forkRoad.point(m,l,0),a=Math.abs(l)
    const ground=terrain.heightAt(p.x,p.z)
    const top=Math.max(shape.natural(p.x,p.z,14),p.y+9.3)+(noise2(m*.14,l*.21)-.5)*1.6
    return a<8.4?top:lerp(top,ground+.05,smooth(8.4,11.4,a))
  }
  const lid=new Mesher({weights:true})
  const across=[-11.4,-10,-8.4,-6,-3,0,3,6,8.4,10,11.4]
  const length=Math.ceil((to-from)/3),ds=(to-from)/length
  let previous=null
  for(let i=0;i<=length;i++){
    const m=from+i*ds
    const row=across.map(l=>{
      const p=forkRoad.point(m,l,0)
      return lid.v(p.x,lidHeight(m,l),p.z,[1,1,1],p.x,p.z,[0,.12,0,0])
    })
    if(previous)for(let c=1;c<row.length;c++)lid.quad(previous[c-1],previous[c],row[c],row[c-1])
    previous=row
  }

  // ----- Bocaminas: paño de roca con su arco -----
  const face=new Mesher({weights:true})
  const frame=new Mesher(),timber=new Mesher(),plates=new Mesher(),ashlar=new Mesher()
  const bands=courses(),rand=rng(911)
  const SOUND=[1,1,1],WORN=[.8,.77,.74],PLATE=[.62,.46,.36]
  for(const [m,dir] of [[from,-1],[to,1]]){
    const a=forkRoad.angle(m),out=new T.Vector3(Math.sin(a)*dir,0,-Math.cos(a)*dir)
    const base=forkRoad.point(m,0,0).y
    const topOf=l=>{
      const inner=lidHeight(m-dir*.5,Math.max(-11.4,Math.min(11.4,l)))
      const p=point(m,l,0)
      return Math.max(base+1.5,lerp(inner,terrain.heightAt(p.x,p.z),smooth(11,17,Math.abs(l))))
    }
    // Las columnas gemelas en ±6,75 dejan los muros de la boca a plomo.
    const columns=[-17,-15,-13,-11.4,-10,-8.4,-6.76,-6.75,-5.6,-4.6,-3.6,-2.4,-1.2,0,1.2,2.4,3.6,4.6,5.6,6.75,6.76,8.4,10,11.4,13,15,17]
    const COURSES=8
    const stack=columns.map(l=>{
      const bottom=Math.abs(l)<=6.75?archAt(Math.abs(l)):-.6
      const floor=point(m,l,0).y
      const low=floor+bottom,high=Math.max(low+.6,topOf(l))
      return Array.from({length:COURSES+1},(_,k)=>{
        const y=lerp(low,high,k/COURSES)
        // El relieve sale hacia fuera: nunca tapa la boca ni abre huecos.
        // Junto a la boca apenas sobresale, para no tapar marco ni señales.
        // Con la pared escaneada delante, el paño casi no sobresale.
        const reach=kit.scanned?.35:Math.abs(l)<9.5?.5:3
        const push=k===0||k===COURSES?0:Math.min(reach,Math.max(0,fbm3(l*.27,y*.33,m*.11,3)-.3)*3.2)
        const p=point(m,l,0)
        return new T.Vector3(p.x+out.x*push,y,p.z+out.z*push)
      })
    })
    for(let i=1;i<columns.length;i++)for(let k=0;k<COURSES;k++){
      const quad=[stack[i-1][k],stack[i][k],stack[i][k+1],stack[i-1][k+1]]
      face.quad(...quad.map(p=>face.point(p,[1,1,1],p.x,p.z,[0,0,.08*(k===0),0])))
    }
    // Marco de madera y rótulo amarillo.
    const P=(l,h,f=.45)=>point(m,l,h).addScaledVector(out,f)
    // En la madera, uv.x = 1 en las piezas verticales para que siga la veta.
    const post=(a,b,r0,r1,tone=SOUND)=>timber.tube(a,b,r0,r1,8,tone,1,0)
    const beam=(a,b,r0,r1,tone=SOUND)=>timber.tube(a,b,r0,r1,8,tone,0,0)
    for(const side of [-1,1]){
      // Poste gemelo, con tornapuntas y riostra hasta el exterior.
      post(P(side*6.85,-.2),P(side*6.85,6.3),.34,.3)
      post(P(side*8.6,-.3,.3),P(side*8.6,6.5,.3),.29,.26,WORN)
      beam(P(side*7,4.3),P(side*8.45,6.3,.3),.16,.16,WORN)
      beam(P(side*8.45,1.1,.3),P(side*7,3.5),.14,.14,WORN)
      beam(P(side*6.85,3.6),P(side*8.6,3.6,.3),.13,.13)
      beam(P(side*6.85,4.5),P(side*4.7,6.75),.2,.2)
      post(P(side*7.5,1.6,.6),P(side*7.5,3.2,.6),.16,.16,WORN)
      // Chapas oxidadas en las uniones con el dintel.
      for(const l of [6.85,8.6]){
        const joint=P(side*l,6.75,l>7?.85:1)
        plates.box(joint.x,joint.y,joint.z,.62,.62,.08,Math.atan2(out.x,out.z),PLATE,0,0,false)
      }
      // Balizas amarillas y negras: el pie del puntal y dos postes de aviso.
      for(let k=0;k<6;k++)frame.tube(P(side*7.5,-.2+k*.3,.6),P(side*7.5,.1+k*.3,.6),.19,.19,8,k%2?BLACK:YELLOW,.1,0,false)
      for(const reach of [4.5,9]){
        const at=m+dir*reach
        for(let k=0;k<5;k++)frame.tube(point(at,side*7.45,-.05+k*.25),point(at,side*7.45,.2+k*.25),.11,.11,6,k%2?BLACK:YELLOW,.1,0,k===4)
      }
    }
    beam(P(-9.3,6.8,.6),P(9.3,6.8,.6),.36,.36)
    beam(P(-9,7.55,.55),P(9,7.55,.55),.22,.22,WORN)
    for(const l of [-8.2,-5.9,-4.2,4.2,5.9,8.2])post(P(l,6.95,.55),P(l,7.45,.55),.14,.14)
    kit.board.place('mine',P(0,8.55,1.35),out,7.4,1.85,{glow:.12})
    for(const side of [-1,1]){
      kit.board.place('warn',P(side*7.45,2.5,1.05),out,1.1,.98,{glow:.1})
      lamps.box(...P(side*5.9,6.2,.95).toArray(),.26,.4,.26,Math.atan2(out.x,out.z),AMBER,0,1,false)
    }
    facing(m,out,topOf)
    if(kit.scanned)rockwork(m,dir,out)
  }

  // Los mismos bancos de las paredes cubren el paño de la boca, con una cornisa
  // gruesa sobre el portal. El hueco del marco queda libre.
  function facing(m,out,topOf){
    const floor=point(m,0,0).y,lintel=floor+7.75,jamb=9.3
    const place=(l,y,f)=>point(m,l,0).setY(y).addScaledVector(out,f)
    // El relieve se recorta donde la pared pasa junto a la otra ruta.
    const reach=(l,f)=>{
      if(Math.abs(l)<jamb)return f
      while(f>.1&&shape.clearance(place(l,0,f).x,place(l,0,f).z)<1)f-=.3
      return f
    }
    function block(l0,l1,low,high,tone,depth){
      const h=high-low,bulge=rand()*.5-.2,tilt=(rand()-.5)*.5
      const at=[l0+.05,(l0+l1)/2+(rand()-.5)*(l1-l0)*.3,l1-.05]
      const rows=[[low,-.4,.6],[low+h*.14,-.05,.88],[low+h*.6,bulge,1],[high-.28,-.08,1],[high,-.55,1.06]]
      const grid=rows.map(([y,off,shade],r)=>at.map((l,j)=>{
        const end=j!==1,rough=r?(rand()-.5)*.4:0
        const f=Math.max(.38,reach(l,depth+off+rough-(end?.3:0)))
        const k=tone*shade*(end?.9:1)
        return ashlar.point(place(l,y+(r>1?tilt*(j-1):0),f),[k,k,k],0,0)
      }))
      // Repisa hacia el paño y costados que cierran la junta.
      grid.push(at.map((l,j)=>ashlar.point(place(l,high-.1+tilt*(j-1),.05),[tone*.8,tone*.8,tone*.8],0,0)))
      for(let r=1;r<grid.length;r++)for(let j=1;j<at.length;j++)ashlar.quad(grid[r-1][j-1],grid[r-1][j],grid[r][j],grid[r][j-1])
      for(const j of [0,2]){
        const back=rows.map(([y,,shade])=>ashlar.point(place(at[j],y,.05),[tone*shade*.6,tone*shade*.6,tone*shade*.6],0,0))
        for(let r=1;r<rows.length;r++)ashlar.quad(grid[r-1][j],back[r-1],back[r],grid[r][j])
      }
    }
    function row(from,to,low,high,tone,depth){
      for(let l=from;l<to-.8;){
        let next=l+2.4+rand()**2*5.5
        if(to-next<2)next=to
        const mid=(l+next)/2
        const top=Math.min(high+(rand()-.3)*.8,Math.max(topOf(l),topOf(mid),topOf(next))+.7)
        const near=Math.abs(mid)<11
        if(top-low>1)block(l,next,low,top,tone*(.9+rand()*.2),near?depth:depth+rand()*1.1)
        l=next
      }
    }
    // Cornisa del dintel, por detrás del rótulo.
    row(-jamb,jamb,lintel,lintel+2.7,1.02,.85)
    for(const {y,h,tone} of bands){
      if(y+h<floor+1||y>floor+32)continue
      const low=y-.35,high=y+h
      if(low<lintel+2.3){
        row(-17.5,-jamb,low,Math.min(high,lintel+2.7),tone,.7)
        row(jamb,17.5,low,Math.min(high,lintel+2.7),tone,.7)
      }
      if(high>lintel+3.4){
        const base=Math.max(low,lintel+2.4)
        row(-17.5,17.5,base,high,tone,y>floor+14?.5:.7)
      }
    }
  }

  // Pared de bloques escaneada en torno a la boca: flancos, dos bancos sobre el
  // arco y peñascos al pie. Todo nace del suelo o de la roca: nada en el aire.
  function rockwork(m,dir,out){
    const yaw=Math.atan2(out.x,out.z),entry=dir<0
    const spot=(l,h,f)=>point(m,l,h).addScaledVector(out,f)
    const cliff=(l,h,f,sx,sy,turn=0)=>{const p=spot(l,h,f);kit.scan('cliff',p.x,p.y,p.z,{yaw:yaw+turn,sx,sy,sz:Math.min(1,sx)})}
    // Banco que arranca del suelo junto a la boca; se acorta donde pasa cerca
    // la otra ruta.
    const flank=(side,inner,f,sy,turn=0)=>{
      for(const sx of [1,.8,.64,.5,.4]){
        const l=side*(inner+CLIFF.width*sx/2),p=spot(l,0,f)
        if(!cliffFits(p.x,p.z,yaw+turn,sx,1,(x,z)=>shape.clearance(x,z)>.6))continue
        cliff(l,-.9,f,sx,sy,turn)
        return
      }
    }
    const boulder=(name,l,f,size)=>{
      const p=spot(l,0,f)
      if(shape.clearance(p.x,p.z)>size*1.5)kit.scan(name,p.x,Math.max(terrain.heightAt(p.x,p.z),p.y-.2)-size*.35,p.z,{size})
    }
    // A la derecha la loma llega hasta la boca: el flanco va más adelante y alto.
    if(entry){flank(-1,8.9,2.4,1.3);flank(1,8.4,9.5,1.05,-.4);flank(1,8.6,6.5,1.7,-.12);flank(1,15,1.5,1.9,-.3)}
    else flank(1,8.9,6,1.6,.12)
    for(const side of entry?[-1,1]:[1]){
      boulder('boulder_a',side*10.6,side<0?3.8:8,1.6)
      boulder('boulder_b',side*13.8,side<0?5:10,1.05)
    }
  }

  // La losa también es ladera para los bancos de strata.js: su cota y la del
  // piso de la galería bajo (x,z), o null fuera de ella.
  const TUNNEL=new Set(['tunnel'])
  group.userData.lid=(x,z)=>{
    if(shape.tunnelAt(x,z)===null)return null
    const {l,y,hit}=shape.query(x,z,TUNNEL)
    if(!hit||Math.abs(l)>11.4)return null
    const m=hit.m+(x-hit.x)*hit.rz-(z-hit.z)*hit.rx
    return m<from||m>to?null:{top:lidHeight(m,l),floor:y}
  }

  // Bóveda y losa proyectan sombra: el auto se oscurece dentro.
  group.add(rock.mesh(canyon.mine,0),lamps.mesh(canyon.mine,1),lid.mesh(canyon.ground,0),
    face.mesh(canyon.ground,0),frame.mesh(materials.solid,0),timber.mesh(canyon.timber,0),
    plates.mesh(canyon.iron,0),ashlar.mesh(canyon.wall,0))
  return group
}

/** Cuánto está el auto dentro de la galería (0 fuera, 1 dentro). */
export function insideTunnel(s){
  if(!forkRoad?.tunnel||!s.alt)return 0
  const m=forkRoad.metres(wrap(s.d)),{from,to}=forkRoad.tunnel
  return smooth(from-2,from+10,m)*(1-smooth(to-10,to+2,m))
}
