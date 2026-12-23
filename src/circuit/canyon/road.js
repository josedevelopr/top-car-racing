// Calzadas del cañón: la principal (asfalto y tierra), la Ruta B con su tramo
// de galería, bermas, pianos, rejilla del puente y pintura. Sale de la misma
// curva que usa la física.
import * as T from 'three'
import {map,def,lap,wrap,at,half,racingLine} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {Mesher,Sections} from '../geometry.js'
import {clamp,lerp,noise2,smooth} from '../noise.js'
import {ribbon,skidMarks,INK} from '../road.js'
import {gridPosition} from '../../race.js'
import {WHITE,YELLOW,RED} from './common.js'

/** Cuánta tierra hay bajo las ruedas en la vuelta principal (0 asfalto). */
export function dirtness(s){
  const u=wrap(s),d=def.dirt
  // Rampa larga: el sombreador la deshace en huellas y parches. El agarre lo
  // fija la física en from/to, donde la tierra ya cubre casi todo.
  return smooth(d.from-22,d.from+14,u)*(1-smooth(d.to-14,d.to+22,u))
}

export function canyonRoad(materials,canyon,scenery){
  const group=new T.Group()
  group.name='Calzada'
  const add=(sections,material,layer)=>{for(const m of sections.meshes(material,layer))group.add(m)}

  // ----- Principal: en las bocas se abre hasta el muro del ramal -----
  const road=new Sections(lap,340,()=>new Mesher())
  const rows=Math.ceil(lap/1.5),ds=lap/rows
  const lateral=(col,s)=>{
    const side=col<7?-1:1,i=col<7?6-col:col-7
    const h=half(s),width=mainRoad.pave(s,side),edge=Math.min(h+.8,width)
    const l=[0,h*.5,h*.93,h,edge,(edge+width)/2,width][i]
    return {l:side*l,side,wide:width>h+.05,h,past:l>h+.1}
  }
  ribbon(road,rows,i=>i*ds,Array.from({length:14},(_,i)=>i),(m,i,k,col)=>{
    const s=i*ds,w=wrap(s),c=lateral(col,w)
    return m.point(at(w,c.l,0),[c.wide?60:c.h,racingLine(w),c.wide&&c.past?0:dirtness(w)],c.l,s)
  })
  add(road,canyon.road,1)

  // ----- Ruta B -----
  if(forkRoad){
    const t=forkRoad.tunnel,length=forkRoad.length
    const mineFrom=t.from-8,mineTo=t.to+8
    const open=new Sections(length,300,()=>new Mesher()),dark=new Sections(length,200,()=>new Mesher())
    const point=(m,l,lift=0)=>{
      const s=forkRoad.split+forkRoad.back(m)
      const p=forkRoad.point(m,l,lift)
      p.y+=l*forkRoad.bank(s)-.004
      return p
    }
    const stretch=(target,from,to,factor)=>{
      const n=Math.ceil((to-from)/1.5),step=(to-from)/n
      let previous=null
      for(let i=0;i<=n;i++){
        const m=from+i*step,mesher=target.at(Math.min(length-.01,m))
        const row=[-5.5,-5.1,-2.7,0,2.7,5.1,5.5].map(l=>mesher.point(point(m,l),[5.5,0,factor(m)],l,m))
        if(previous){
          // Cada tesela repite su primera fila para no perder ningún paño.
          const before=previous.mesher===mesher?previous.row:
            [-5.5,-5.1,-2.7,0,2.7,5.1,5.5].map(l=>mesher.point(point(m-step,l),[5.5,0,factor(m-step)],l,m-step))
          for(let c=0;c<before.length-1;c++)mesher.quad(before[c],before[c+1],row[c+1],row[c])
        }
        previous={mesher,row}
      }
    }
    stretch(open,0,mineFrom,()=>0)
    stretch(open,mineTo,length,()=>0)
    stretch(dark,mineFrom,mineTo,m=>smooth(t.from-6,t.from+5,m)*(1-smooth(t.to-5,t.to+6,m)))
    add(open,canyon.branch,1)
    add(dark,canyon.mineRoad,1)
  }

  // ----- Bermas de tierra roja hasta detrás del cierre -----
  const verge=new Sections(lap,340,()=>new Mesher({weights:true}))
  const bridge=def.bridge
  const onBridge=s=>s>bridge.from-1&&s<bridge.to+1
  for(const side of [-1,1]){
    const cols=[0,1,2,3,4]
    ribbon(verge,rows,i=>i*ds,side<0?[...cols].reverse():cols,(m,i,k,col)=>{
      const s=i*ds,w=wrap(s),inner=mainRoad.pave(w,side),wall=mainRoad.walls(w,side)
      const x=[inner-.03,inner+.45,Math.max(inner+.5,wall-.3),wall+.5,wall+1.5][col]
      const y=[-.008,-.018,-.03,-.07,-.5][col]
      const patch=noise2(w*.05,side*3.1)
      return m.point(at(w,side*x,y),[1,1,1],x,s,[0,.3+.45*noise2(w*.13,side*7),col===0?0:.09*patch,0])
    },i=>!onBridge(i*ds))
  }
  if(forkRoad){
    const t=forkRoad.tunnel
    const span=(from,to)=>{
      const n=Math.ceil((to-from)/2),step=(to-from)/n
      for(const side of [-1,1]){
        let previous=null
        for(let i=0;i<=n;i++){
          const m=from+i*step,s=forkRoad.split+forkRoad.back(m),mesher=verge.at(wrap(s))
          const row=[[5.46,-.012],[5.95,-.022],[7.2,-.05],[8.4,-.5]].map(([x,y])=>{
            const p=forkRoad.point(m,side*x,y)
            p.y+=side*x*forkRoad.bank(s)
            return mesher.point(p,[1,1,1],x,m,[0,.55,.06,0])
          })
          if(previous&&previous.mesher===mesher)for(let c=0;c<3;c++){
            if(side>0)mesher.quad(previous.row[c],previous.row[c+1],row[c+1],row[c])
            else mesher.quad(previous.row[c+1],previous.row[c],row[c],row[c+1])
          }
          previous={mesher,row}
        }
      }
    }
    span(0,t.from-1)
    span(t.to+1,forkRoad.length)
  }
  add(verge,canyon.ground,1)

  // ----- Pianos rojo y blanco, polvorientos -----
  const curbs=new Sections(lap,600,()=>new Mesher())
  const profile=[[-.05,.004],[.45,.022],[1.1,.014],[1.26,-.03]]
  const block=(path,from,to,side)=>{
    const length=to-from
    for(let j=0,n=0;j<length;j+=2.4,n++){
      const s=path.key(from+j),m=curbs.at(s),tone=n%2?WHITE:RED,end=Math.min(2.4,length-j)
      if(!path.ok(from+j,side))continue
      let previous=null
      for(let k=0;k<=2;k++){
        const u=j+end*k/2,taper=clamp(Math.min(u,length-u)/3,0,1)
        const row=profile.map(([x,y],i)=>m.point(path.point(from+u,side,x,y+(i===1?.058*taper:i===2?.026*taper:0)),tone,x,from+u))
        if(side<0)row.reverse()
        if(previous)for(let q=0;q<row.length-1;q++)m.quad(previous[q],previous[q+1],row[q+1],row[q])
        previous=row
      }
    }
  }
  const mainPath={key:u=>wrap(u),point:(u,side,x,y)=>at(u,side*(half(u)+x),y),
    ok:(u,side)=>mainRoad.pave(wrap(u),side)<half(u)+.1&&mainRoad.pave(wrap(u+2.4),side)<half(u+2.4)+.1}
  for(const c of def.curbs){
    for(const side of c.side===0?[-1,1]:[c.side])block(mainPath,c.from*lap,c.to*lap,side)
  }
  if(forkRoad){
    const branchPath={key:m=>wrap(forkRoad.split+forkRoad.back(m)),ok:()=>true,
      point:(m,side,x,y)=>{
        const p=forkRoad.point(m,side*(5.5+x),y)
        p.y+=side*(5.5+x)*forkRoad.bank(forkRoad.split+forkRoad.back(m))
        return p
      }}
    for(const c of scenery.branchCurbs??[])block(branchPath,c.from,c.to,c.side)
  }
  add(curbs,materials.kerb,1)

  // ----- Rejilla de acero del puente -----
  {
    // Paños de rejilla en el centro del vano; asfalto en los accesos.
    const deck=new Mesher(),from=bridge.from+68,to=bridge.from+128
    const n=Math.ceil((to-from)/2),step=(to-from)/n
    let previous=null
    for(let i=0;i<=n;i++){
      const s=from+i*step,h=half(s)-.55
      const row=[-h,0,h].map(l=>deck.point(at(s,l,.009),[1,1,1],l,s-from))
      if(previous)for(let c=0;c<2;c++)deck.quad(previous[c],previous[c+1],row[c+1],row[c])
      previous=row
    }
    group.add(deck.mesh(canyon.grate,1))
  }

  // ----- Pintura -----
  const paint=new Sections(lap,750,()=>new Mesher())
  const patch=(s0,s1,l0,l1,color,h=.012)=>{
    const m=paint.at(wrap(s0)),n=Math.max(1,Math.ceil(s1-s0))
    let previous=null
    for(let i=0;i<=n;i++){
      const s=wrap(s0+(s1-s0)*i/n)
      const row=[m.point(at(s,l0,h),color),m.point(at(s,l1,h),color)]
      if(previous)m.quad(previous[0],previous[1],row[1],row[0])
      previous=row
    }
  }
  const stroke=(points,width,color,h=.012)=>{
    for(let i=1;i<points.length;i++){
      const [s0,l0]=points[i-1],[s1,l1]=points[i]
      const len=Math.hypot(s1-s0,l1-l0)||1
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
  // Meta ajedrezada de tres filas.
  {
    const line=map.line,edge=half(line)-.5,cell=.95
    for(let n=0,l=-edge;l<edge-1e-6;l+=cell,n++)for(let r=0;r<3;r++){
      if((n+r)%2)continue
      patch(line-2*cell+r*cell,line-cell+r*cell,l,Math.min(edge,l+cell),WHITE)
    }
  }
  // Parrilla 3×4.
  for(let i=0;i<12;i++){
    const slot=gridPosition(i),s=slot.d+2.7,l=slot.l
    patch(s,s+.2,l-1.3,l+1.3,WHITE)
    patch(s-1.1,s,l-1.3,l-1.12,WHITE)
    patch(s-1.1,s,l+1.12,l+1.3,WHITE)
  }
  if(forkRoad){
    // Cebreado en V entre las dos calzadas, en la salida y en la unión.
    const gore=(from,to,towards)=>{
      const side=forkRoad.side
      const edges=s=>{
        const inner=side*forkRoad.offset(s)-5.5
        return [half(s)+.15,inner-.15]
      }
      const inner=[],outer=[]
      for(let s=from;s<=to;s+=1.5){
        const [a,b]=edges(s)
        if(b-a<.35)continue
        inner.push([s,side*a]);outer.push([s,side*b])
      }
      if(inner.length<3)return
      stroke(inner,.2,WHITE);stroke(outer,.2,WHITE)
      for(let s=from+2;s<to;s+=4.4){
        const [a,b]=edges(s),gap=b-a
        if(gap<.9||gap>13)continue
        const tip=s+towards*Math.min(3.4,gap*.55)
        stroke([[s,side*(a+.2)],[tip,side*(a+b)/2],[s,side*(b-.2)]],.55,WHITE)
      }
    }
    gore(forkRoad.split+14,forkRoad.noseOut+6,1)
    gore(forkRoad.noseIn-6,forkRoad.merge-14,-1)
    // Eje amarillo discontinuo dentro de la galería.
    const t=forkRoad.tunnel,marks=new Mesher()
    for(let m=t.from-26;m<t.to+26;m+=6){
      const rowsOf=[m,m+1.5,m+3].map(u=>[-.09,.09].map(l=>{
        const p=forkRoad.point(u,l,.012)
        p.y+=l*forkRoad.bank(forkRoad.split+forkRoad.back(u))
        return marks.point(p,YELLOW)
      }))
      for(let i=1;i<rowsOf.length;i++)marks.quad(rowsOf[i-1][0],rowsOf[i-1][1],rowsOf[i][1],rowsOf[i][0])
    }
    group.add(marks.mesh(materials.paint,1))
  }
  // Anillos bajo los potenciadores.
  for(const p of map.pickups??[]){
    if(p.alt)continue // el del ramal se marca solo con la bombona flotante
    const color=p.kind==='shield'?[.3,.62,.96]:[1,.62,.1]
    const ring=Array.from({length:9},(_,i)=>[p.s+Math.cos(i/8*Math.PI*2)*1.5,p.l+Math.sin(i/8*Math.PI*2)*1.5])
    stroke(ring,.24,color,.02)
  }
  add(paint,materials.paint,1)

  group.add(skidMarks(materials.skid,scenery))
  return group
}
