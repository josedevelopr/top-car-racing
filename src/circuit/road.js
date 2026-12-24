// Superficies del circuito: calzada, ramal, pianos, arcenes, pintura y huellas.
// Todo sale de la misma curva que usa la física (frame.js).
import * as T from 'three'
import {at,right,forward,half,rail,racingLine,branches,samples,lap,wrap,def,map} from './frame.js'
import {Mesher,Sections} from './geometry.js'
import {clamp,lerp,noise2,smooth} from './noise.js'
import {gridPosition} from '../race.js'
import {pickups} from '../hazards.js'

export const INK={
  white:[.9,.89,.85],yellow:[.93,.73,.12],red:[.74,.12,.085],blue:[.085,.23,.58],
  dark:[.052,.05,.054]
}
/** ¿`s` cae en el tramo [from,to]? El tramo puede cruzar la meta. */
export const within=(s,from,to)=>from<=to?s>=from&&s<=to:s>=from||s<=to

// Une filas de vértices consecutivas. `keep(i)` abre huecos.
export function ribbon(sections,count,sAt,cols,vertex,keep=()=>true){
  let last=null,row=null
  for(let i=0;i<count;i++){
    if(!keep(i)||!keep(i+1)){last=null;continue}
    const mesher=sections.at(wrap(sAt(i)+1e-3))
    if(mesher!==last){row=cols.map((c,k)=>vertex(mesher,i,k,c));last=mesher}
    const next=cols.map((c,k)=>vertex(mesher,i+1,k,c))
    for(let k=0;k<cols.length-1;k++)mesher.quad(row[k],row[k+1],next[k+1],next[k])
    row=next
  }
}

// Proyección de un punto del mundo sobre la calzada principal.
export function onMain(x,z){
  let best=null,score=1e12
  for(const q of samples){
    const dx=x-q.x,dz=z-q.z,d=dx*dx+dz*dz
    if(d<score){score=d;best=q}
  }
  const l=(x-best.x)*best.rx+(z-best.z)*best.rz
  return {s:best.s,l,half:best.half,distance:Math.sqrt(score)}
}

export function buildRoad(materials,scenery){
  const group=new T.Group()
  group.name='Calzada'
  const add=(sections,material,layer)=>{for(const m of sections.meshes(material,layer))group.add(m)}

  // ----- Calzada principal -----
  const road=new Sections(lap,160,()=>new Mesher())
  const rows=Math.ceil(lap/1.5),ds=lap/rows
  ribbon(road,rows,i=>i*ds,[-1,-.93,-.5,0,.5,.93,1],(m,i,k,c)=>{
    const s=i*ds,h=half(s),l=c*h
    return m.point(at(s,l,0),[h,racingLine(s),0],l,s)
  })
  add(road,materials.road,1)

  // ----- Ramales (Ruta B): asfalto costero sin líneas donde pisa la principal -----
  const side=new Sections(lap,160,()=>new Mesher())
  for(const b of branches){
    const points=b.points
    const overlap=points.map(q=>{const m=onMain(q.p.x,q.p.z);return Math.abs(m.l)-b.width/2<m.half&&m.distance<b.width+m.half})
    b.overlap=overlap
    const station=i=>b.split+(b.merge-b.split)*i/(points.length-1)
    ribbon(side,points.length-1,station,[-1,-.5,0,.5,1],(mesher,i,k,c)=>{
      const q=points[i],l=c*b.width/2
      return mesher.v(q.p.x+q.n.x*l,q.p.y+(overlap[i]?-.008:0),q.p.z+q.n.z*l,[b.width/2,0,overlap[i]?1.4:1],l,q.s)
    })
  }
  add(side,materials.branch,1)

  // ----- Arcenes: césped, arena o grava desde el borde hasta detrás del muro -----
  const verge=new Sections(lap,160,()=>new Mesher({weights:true}))
  const escapes=def.escapes??[]
  const escapeAt=(s,dir)=>escapes.some(e=>-e.side===dir&&within(s/lap,e.from,e.to))
  const sandy=(scenery.sandVerges??[])
  const sandyAt=(s,dir)=>sandy.some(v=>v.side===dir&&within(s,v.from,v.to))
  // Siete columnas: la transición arena→tierra→césped y el pie del muro se
  // resuelven con pesos por vértice; el shader añade parche, rastrillado y
  // rodadas orientadas con tone=(tipo, a través, parche) y coord=(lateral,s).
  for(const dir of [-1,1]){
    const cols=[0,1,2,3,4,5,6]
    ribbon(verge,rows,i=>i*ds,dir<0?[...cols].reverse():cols,(m,i,k,col)=>{
      const s=i*ds,w=wrap(s),h=half(w),out=rail(w,dir)
      const inner=h+1.1,outer=out+1.2
      const x=[h-.02,h+.5,inner,lerp(inner,outer,.34),lerp(inner,outer,.66),outer,out+1.9][col]
      const y=[-.015,-.018,-.022,-.03,-.038,-.045,-.6][col]
      const across=col/6
      const patch=noise2(w*.032,dir*3.1),patch2=noise2(w*.11+9,dir*7.7),patch3=noise2(w*.31+4,dir*1.7)
      const escape=escapeAt(w,dir),sandyVerge=sandyAt(w,dir)
      let sand,gravel
      if(escape){
        gravel=col===0?.42+.3*patch2:col===6?.45+.25*patch:.82+.18*smooth(.3,.8,patch2)
        sand=(.04+.18*smooth(.5,.85,patch))*(col===6?.55:1)
      }else if(sandyVerge){
        sand=col===6?.3+.25*patch:.78+.22*patch2
        gravel=.12+.28*smooth(.55,.85,patch3)
      }else{
        // Arcén normal trabajado: manchas secas de tierra/arena a escala de
        // decenas de metros, más junto al asfalto y al pie del muro.
        const dry=smooth(.38,.74,patch)*.68+smooth(.5,.82,patch2)*.42
        sand=dry*(col<=2?.52:col===6?.3:.4)
        gravel=smooth(.54,.86,patch3)*.27*(col>=4?1:.6)
      }
      const colonise=(col>=5?.34:col<=1?.16:.08)*smooth(.45,.85,patch2)
      const kind=escape?1:sandyVerge?2:3
      return m.point(at(w,dir*x,y),[kind,across,patch],x,s,[sand,gravel,0,.05+.12*patch3+colonise])
    })
  }
  for(const b of branches){
    const points=b.points,station=i=>b.split+(b.merge-b.split)*i/(points.length-1)
    for(const dir of [-1,1]){
      const w=b.width/2,cols=[0,1,2,3,4]
      ribbon(verge,points.length-1,station,dir<0?[...cols].reverse():cols,(m,i,k,col)=>{
        const q=points[i],x=dir*[w-.02,w+.8,w+1.7,w+2.7,w+3.4][col]
        const y=[-.015,-.02,-.028,-.04,-.6][col]
        const patch=noise2(q.s*.04,dir*2.3),patch2=noise2(q.s*.17+6,dir*5.1)
        const sand=col===4?.2+.2*patch:.4+.3*patch2
        return m.v(q.p.x+q.n.x*x,q.p.y+y,q.p.z+q.n.z*x,[2,col/4,patch],Math.abs(x),q.s,
          [sand,.1+.22*smooth(.55,.85,patch2),0,.05+.18*smooth(.5,.85,patch)*(col>=3?1:.4)])
      },i=>!b.overlap[i])
    }
  }
  add(verge,materials.ground,1)

  // ----- Pianos: franjas de 2 m, con relieve bajo y puntas rebajadas -----
  const curbs=new Sections(lap,200,()=>new Mesher())
  const list=[]
  for(const c of def.curbs??[]){
    const from=c.from*lap,to=c.to*lap
    for(const dir of c.side===0?[-1,1]:[-c.side])list.push({from,to,side:dir,color:c.color})
  }
  list.push(...(scenery.curbs??[]))
  for(const c of list){
    const length=((c.to-c.from)%lap+lap)%lap
    const paint=c.color==='blue'?INK.blue:INK.red
    for(let j=0,n=0;j<length;j+=2,n++){
      const m=curbs.at(wrap(c.from+j))
      const tone=n%2?INK.white:paint
      const end=Math.min(2,length-j)
      let previous=null
      for(let k=0;k<=2;k++){
        const u=j+end*k/2,s=wrap(c.from+u),h=half(s)
        const taper=clamp(Math.min(u,length-u)/3,0,1)
        const row=[[h-.06,.006],[h+.5,.02+.062*taper],[h+1.18,.014+.03*taper],[h+1.34,-.03]]
          .map(([x,y])=>m.point(at(s,c.side*x,y),tone,x-h,c.from+u))
        if(c.side<0)row.reverse()
        if(previous)for(let q=0;q<row.length-1;q++)m.quad(previous[q],previous[q+1],row[q+1],row[q])
        previous=row
      }
    }
  }
  add(curbs,materials.kerb,1)

  // ----- Pintura -----
  const paint=new Sections(lap,240,()=>new Mesher())
  const patch=(s0,s1,l0,l1,color,h=.006)=>{
    const m=paint.at(wrap(s0)),n=Math.max(1,Math.ceil((s1-s0)/1))
    let previous=null
    for(let i=0;i<=n;i++){
      const s=wrap(s0+(s1-s0)*i/n)
      const row=[m.point(at(s,l0,h),color),m.point(at(s,l1,h),color)]
      if(previous)m.quad(previous[0],previous[1],row[1],row[0])
      previous=row
    }
  }
  // Trazo de ancho constante por puntos [s,l].
  const stroke=(points,width,color,h=.006)=>{
    for(let i=1;i<points.length;i++){
      const [s0,l0]=points[i-1],[s1,l1]=points[i]
      const len=Math.hypot(s1-s0,l1-l0)
      const os=-(l1-l0)/len*width/2,ol=(s1-s0)/len*width/2
      const m=paint.at(wrap(s0)),n=Math.max(1,Math.ceil(len/1.2))
      let previous=null
      for(let k=0;k<=n;k++){
        const s=lerp(s0,s1,k/n),l=lerp(l0,l1,k/n)
        const row=[m.point(at(wrap(s-os),l-ol,h),color),m.point(at(wrap(s+os),l+ol,h),color)]
        if(previous)m.quad(previous[0],previous[1],row[1],row[0])
        previous=row
      }
    }
  }
  const head=(s,l,ds,dl,color)=>{ // punta de flecha orientada según (ds,dl)
    const len=Math.hypot(ds,dl),us=ds/len,ul=dl/len,m=paint.at(wrap(s))
    const base=[s,l],tip=[s+us*2,l+ul*2],os=-ul*.75,ol=us*.75
    const v=([a,b])=>m.point(at(wrap(a),b,.006),color)
    m.tri(v([base[0]-os,base[1]-ol]),v([base[0]+os,base[1]+ol]),v(tip))
  }

  // Meta a cuadros.
  const LINE=map.line??0
  {
    const edge=half(LINE)-.35,cell=.72
    for(let n=0,l=-edge;l<edge-1e-6;l+=cell,n++)for(let r=0;r<2;r++){
      patch(LINE-cell+r*cell,LINE+r*cell,l,Math.min(edge,l+cell),(n+r)%2?INK.dark:INK.white,.008)
    }
  }
  // Parrilla 3×4: cajones abiertos hacia atrás con una marca amarilla al costado.
  const columns=map.grid?.columns??2
  for(let i=0;i<columns*4;i++){
    const slot=gridPosition(i),s=slot.d+2.65,l=slot.l,sign=l<-.1?-1:1
    patch(s,s+.16,l-1.25,l+1.25,INK.white)
    patch(s-1.3,s,l-1.25,l-1.11,INK.white)
    patch(s-1.3,s,l+1.11,l+1.25,INK.white)
    patch(s,s+.16,sign<0?l-2.05:l+1.33,sign<0?l-1.33:l+2.05,INK.yellow)
  }
  // Galones de la zona de nitro tras la meta.
  for(let i=0;i<3;i++){
    const s=LINE+13+i*4.2
    stroke([[s,-2.3],[s+2.3,0],[s,2.3]],.5,INK.white)
  }
  // Flechas de la bifurcación: recta por la B y recta con desvío para la A.
  for(const s of scenery.arrows??[]){
    const l=-2.9
    patch(s,s+4.2,l-.17,l+.17,INK.white)
    head(s+4.2,l,1,0,INK.white)
    stroke([[s+1.6,l],[s+3.2,l-1.1],[s+4,l-1.75]],.34,INK.white)
    head(s+4,l-1.75,.8,-.65,INK.white)
    patch(s,s+4.2,3.1-.17,3.1+.17,INK.white)
    head(s+4.2,3.1,1,0,INK.white)
  }
  // Isla rayada antes de la bifurcación: nace en punta y se abre hasta la
  // nariz, donde están los bidones.
  for(const g of scenery.gores??[]){
    const span=g.to-g.from,edge=(s,side)=>g.apex+((side<0?g.left:g.right)-g.apex)*(s-g.from)/span
    for(const side of [-1,1]){
      const line=[]
      for(let s=g.from;s<=g.to+.01;s+=span/10)line.push([s,edge(s,side)])
      stroke(line,.2,INK.white)
    }
    for(let s=g.from+3.2;s<g.to-1.8;s+=3.1){
      const far=s+1.8
      stroke([[far,edge(far,-1)],[s,(edge(s,-1)+edge(s,1))/2],[far,edge(far,1)]],.46,INK.white)
    }
  }
  // Galones de la curva peraltada final: acompañan la trazada hacia la meta.
  for(const zone of scenery.chevrons??[]){
    for(let s=zone.from;s<zone.to;s+=7.5){
      const l=racingLine(wrap(s))*.55+(zone.offset??0)
      stroke([[s,l-.95],[s+1.7,l],[s,l+.95]],.3,INK.white)
    }
  }
  // Posiciones de potenciadores: rombos pintados.
  for(const p of def.props??[]){
    if(!p.kind.startsWith('pickup'))continue
    const s=p.at*lap,l=-(p.offset??0)
    const color=p.kind.endsWith('shield')?[.34,.66,.93]:[.33,.86,.74]
    stroke([[s-1.5,l],[s,l+1.1],[s+1.5,l],[s,l-1.1],[s-1.5,l]],.22,color)
  }
  // El kit de recuperación no viene en los props del trazado: rombo rojo.
  for(const p of pickups)if(p.kind==='recovery')
    stroke([[p.s-1.5,p.l],[p.s,p.l+1.1],[p.s+1.5,p.l],[p.s,p.l-1.1],[p.s-1.5,p.l]],.22,[.9,.25,.2])

  // ----- Bifurcación: cuña pavimentada y rayada en V -----
  const wedge=new Sections(lap,240,()=>new Mesher())
  for(const b of branches){
    for(const split of [true,false]){
      const span=[]
      const order=split?b.points.map((q,i)=>i):b.points.map((q,i)=>b.points.length-1-i)
      for(const i of order){
        const q=b.points[i],w=b.width/2
        const edge={x:q.p.x-q.n.x*(w-.35),y:q.p.y,z:q.p.z-q.n.z*(w-.35)}
        const m=onMain(edge.x,edge.z)
        const gap=m.l-m.half
        if(gap>6.2)break
        if(gap<=.15)continue
        const a=at(wrap(m.s),m.half-.34,.004)
        span.push({a,b:new T.Vector3(edge.x,edge.y+.004,edge.z),gap,s:m.s,t:q.t})
      }
      if(span.length<2)continue
      const ordered=split?span:[...span].reverse()
      const host=wedge.at(wrap(ordered[0].s))
      let previous=null
      for(const n of ordered){
        const row=[host.point(n.a,[60,0,1.4],n.gap,n.s),host.point(n.b,[60,0,1.4],0,n.s)]
        if(previous)host.quad(previous[0],previous[1],row[1],row[0])
        previous=row
      }
      const marks=paint.at(wrap(ordered[0].s))
      const line=(p,q,width)=>{
        const dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz)||1,nx=-dz/len*width/2,nz=dx/len*width/2
        const v=(x,y,z)=>marks.v(x,y+.006,z,INK.white)
        marks.quad(v(p.x-nx,p.y,p.z-nz),v(p.x+nx,p.y,p.z+nz),v(q.x+nx,q.y,q.z+nz),v(q.x-nx,q.y,q.z-nz))
      }
      for(let i=1;i<ordered.length;i++){
        line(ordered[i-1].a,ordered[i].a,.17);line(ordered[i-1].b,ordered[i].b,.17)
      }
      let travelled=1
      for(let i=1;i<ordered.length;i++){
        travelled+=ordered[i].a.distanceTo(ordered[i-1].a)
        if(travelled<1.9)continue
        travelled=0
        const n=ordered[i]
        const p=n.a.clone().lerp(n.b,.07),q=n.a.clone().lerp(n.b,.93)
        // La V apunta a la nariz de la isla.
        const mid=n.a.clone().lerp(n.b,.5).addScaledVector(n.t,(split?-1:1)*Math.min(3.2,n.gap*.62))
        line(p,mid,.46);line(mid,q,.46)
      }
    }
  }
  add(wedge,materials.road,1)
  add(paint,materials.paint,1)

  group.add(skidMarks(materials.skid,scenery))
  return group
}

// Huellas de goma: frenadas antes de las curvas, derrapes en la horquilla y
// salidas quemadas en la parrilla.
export function skidMarks(material,scenery){
  let seed=93187
  const rand=()=>((seed=(seed*16807)%2147483647)-1)/2147483646
  const sections=new Sections(lap,200,()=>new Mesher())
  const trace=(s0,length,l0,l1,wave,alpha)=>{
    for(const tyre of [-.78,.78]){
      const m=sections.at(wrap(s0)),n=Math.max(2,Math.ceil(length/1.4))
      let previous=null
      for(let i=0;i<=n;i++){
        const u=i/n,s=wrap(s0+length*u),limit=half(s)-.35
        const l=clamp(lerp(l0,l1,smooth(0,1,u))+Math.sin(u*Math.PI)*wave+tyre,-limit,limit)
        const fade=alpha*smooth(0,.18,u)*(1-smooth(.72,1,u))
        const row=[m.point(at(s,l-.15,.003),[fade,0,0],0,u),m.point(at(s,l+.15,.003),[fade,0,0],1,u)]
        if(previous)m.quad(previous[0],previous[1],row[1],row[0])
        previous=row
      }
    }
  }
  for(const zone of scenery.skids??[]){
    const span=((zone.to-zone.from)%lap+lap)%lap
    for(let i=0;i<zone.count;i++){
      const s=zone.from+rand()*span,length=(zone.length??26)*(.45+rand())
      const line=racingLine(wrap(s+length/2)),spread=zone.spread??3.2
      const l0=line+(rand()-.5)*spread*2,l1=line+(rand()-.5)*spread*2
      trace(s,length,l0,l1,(rand()-.5)*(zone.swirl??1.6),(zone.alpha??.42)*(.45+rand()*.75))
    }
  }
  for(let i=0;i<6;i++){
    const slot=gridPosition(i)
    trace(slot.d-4.5,9,slot.l,slot.l+(rand()-.5)*.3,0,.34)
  }
  const group=new T.Group()
  group.name='Huellas'
  for(const mesh of sections.meshes(material,4)){mesh.renderOrder=2;group.add(mesh)}
  return group
}
