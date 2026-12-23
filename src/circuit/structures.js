// Estructuras del circuito: boxes y pit lane, tribunas con público y banderas,
// miradores, comisarios, bidones, farolas, pérgola y vehículos del paddock.
import * as T from 'three'
import {at,forward,right,half,rail,lap,wrap,def,branches} from './frame.js'
import {Mesher,Sections,instances} from './geometry.js'
import {Board,noseOf,SPONSORS} from './signs.js'
import {tyreStack} from './barriers.js'
import {lerp} from './noise.js'

const hash=seed=>{let n=seed;return ()=>((n=(n*16807)%2147483647)-1)/2147483646}
const CONCRETE=[.64,.62,.575],LIGHT=[.79,.775,.73],METAL=[.6,.61,.62],ROOF=[.72,.73,.74]
const DARK=[.1,.105,.11],STEEL=[.42,.44,.46],WOOD=[.45,.31,.19],RED=[.7,.09,.06],WHITE=[.88,.87,.84]
const SHIRTS=[[.78,.1,.08],[.09,.22,.62],[.9,.88,.84],[.93,.68,.08],[.07,.45,.3],[.12,.12,.14],[.9,.36,.07],[.35,.55,.82],[.55,.12,.4]]

/** Marco local sobre la pista: (avance, lateral, altura). */
function frame(s,l,lift=0){
  const origin=at(wrap(s),l,lift),f=forward(s),r=right(s)
  const yaw=Math.atan2(f.x,f.z)
  const point=(along,out,y)=>new T.Vector3(
    origin.x+f.x*along+r.x*out,origin.y+y,origin.z+f.z*along+r.z*out)
  return {origin,f,r,yaw,point,
    box(m,along,out,y,deep,high,long,tone,gloss=.08,glow=0){
      const p=point(along,out,y)
      m.box(p.x,p.y,p.z,deep,high,long,yaw,tone,gloss,glow,false)
    }}
}

// Persona de pocos polígonos; la camiseta toma el color de la instancia.
function personGeometry(seated){
  const parts=[]
  const box=(w,h,d,x,y,z,tone,tint=0)=>parts.push({g:new T.BoxGeometry(w,h,d).translate(x,y,z),tone,tint})
  const skin=[.72,.5,.37],pants=[.14,.15,.2]
  if(seated){
    box(.36,.14,.42,0,.07,.12,pants)
    box(.4,.52,.24,0,.4,-.04,[1,1,1],1)
    box(.54,.34,.13,0,.42,-.02,[.86,.86,.86],1)
  }else{
    box(.14,.82,.17,-.11,.41,0,pants);box(.14,.82,.17,.11,.41,0,pants)
    box(.42,.6,.24,0,1.12,0,[1,1,1],1)
    box(.1,.55,.12,-.27,1.1,0,[.85,.85,.85],1);box(.1,.55,.12,.27,1.1,0,[.85,.85,.85],1)
  }
  parts.push({g:new T.IcosahedronGeometry(.13,0).translate(0,seated?.8:1.57,0),tone:skin,tint:0})
  const position=[],normal=[],uv=[],tone=[],tint=[]
  for(const part of parts){
    const g=part.g.index?part.g.toNonIndexed():part.g
    position.push(...g.attributes.position.array)
    normal.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++){uv.push(.03,0);tone.push(...part.tone);tint.push(part.tint)}
  }
  const out=new T.BufferGeometry()
  out.setAttribute('position',new T.Float32BufferAttribute(position,3))
  out.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  out.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  out.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  out.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  return out
}

const TEAM_COLORS=[[.86,.86,.84],[.12,.2,.42],[.66,.1,.08],[.13,.13,.15],[.08,.4,.32],[.9,.55,.08]]
const CAR_COLORS=[[.75,.76,.78],[.08,.09,.11],[.55,.07,.06],[.1,.2,.45],[.85,.83,.8],[.25,.35,.3],[.6,.62,.65],[.35,.1,.3]]

export function buildStructures(materials,terrain,scenery,models=null){
  const geo=models?.geometries??null
  const modelLists=new Map()
  const put=(name,item)=>{let l=modelLists.get(name);if(!l)modelLists.set(name,l=[]);l.push(item)}
  const modelMeshes=[]
  const group=new T.Group()
  group.name='Estructuras'
  const rand=hash(5039)
  const solid=new Sections(lap,200,()=>new Mesher())
  const fine=new Sections(lap,200,()=>new Mesher()) // sin sombra: cables, pintura
  const paving=new Mesher()
  const flags=new Mesher()
  const board=new Board()
  const standing=[],seated=[],stacks=[],mechanics=[],marshalPeople=[]
  // Personas que la cámara ve de cerca: Rocketbox realista; kkyqr solo masa lejana.
  const nearStanding=[],nearSeated=[]
  const contact=new Sections(lap,200,()=>new Mesher())
  const shade=(s,x,y,z,rx,rz,yaw=0,alpha=.5)=>contact.at(wrap(s)).contact(x,y,z,rx,rz,yaw,alpha)
  const M=s=>solid.at(wrap(s))

  const person=(p,yaw,list=standing)=>list.push({x:p.x,y:p.y,z:p.z,yaw,scale:.92+rand()*.16,color:SHIRTS[Math.floor(rand()*SHIRTS.length)]})

  // ----- Pit lane, apron y boxes a la izquierda de la recta -----
  const pit=scenery.pit
  if(pit){
    // Losa del paddock con su faldón hacia el terreno.
    const rows=Math.ceil((((pit.to-pit.from)%lap+lap)%lap)/2)
    const span=((pit.to-pit.from)%lap+lap)%lap
    let previous=null
    for(let i=0;i<=rows;i++){
      const s=wrap(pit.from+span*i/rows),inner=rail(s,-1)+.55,h=half(s)
      const cols=[[-inner,.004,0],[-pit.depth,.004,0],[-pit.depth-.6,-.55,0]]
      const row=cols.map(([l,y])=>paving.point(at(s,l,y),[60,0,2],l,s))
      if(previous)for(let k=0;k<2;k++)paving.quad(previous[k+1],previous[k],row[k],row[k+1])
      previous=row
    }
    for(const l of [-(pit.lane??17.4),-(pit.lane??17.4)-2.9]){
      let last=null
      for(let i=0;i<=rows;i++){
        const s=wrap(pit.from+span*i/rows),m=fine.at(s)
        const next=[at(s,l+.22,.012),at(s,l-.22,.012)]
        if(last)m.face(last[0],next[0],next[1],last[1],[.62,.09,.07])
        last=next
      }
    }
    // Garajes: bloque Pit Garage de vinish.dev repetido por bahías (híbrido:
    // geometría del modelo, re-material con hormigón CC0 en el atlas) o, sin
    // pack, los garajes procedurales de chapa.
    let n=0
    if(geo){
      for(let b=0;b<6;b++){
        const s0=wrap(2439.3+b*24.6),g=frame(s0,-23.3),r=right(s0)
        const yawModel=Math.atan2(r.x,r.z)
        modelMeshes.push({name:'pit-garage',x:g.origin.x,y:g.origin.y-.43,z:g.origin.z,yaw:yawModel})
        {const p=g.point(0,0,0);shade(s0,p.x,p.y+.02,p.z,8.6,12.6,g.yaw,.5)}
        board.place('garage'+(1+b%4),g.point(0,2.95,4.75),r.clone(),6.6,.82,{back:false})
        for(let i=0;i<2;i++){
          const p=g.point(-6+rand()*12,6.2+rand()*2.2,0)
          mechanics.push({x:p.x,y:p.y,z:p.z,yaw:rand()*7,scale:.95+rand()*.1,color:WHITE})
        }
        if(b%2===0)for(let i=0;i<4;i++)stacks.push({...xyz(g.point(8.6-i*.72,6.4,0)),color:[.9,.9,.9]})
        n++
      }
      // Bidones junto a los boxes y pérgola de madera en el paddock.
      for(let i=0;i<8;i++){
        const s0=wrap(2446+i*17.3),p=at(s0,-17.6-(i%2)*1.1,0)
        put('barrel',{x:p.x,y:p.y,z:p.z,yaw:rand()*7,scale:1.05,color:TEAM_COLORS[i%TEAM_COLORS.length]})
        shade(s0,p.x,p.y+.02,p.z,.55,.55,0,.5)
      }
      {const s0=84,g=frame(s0,-28),r=right(s0)
       modelMeshes.push({name:'pergola',x:g.origin.x,y:terrain.heightAt(g.origin.x,g.origin.z),z:g.origin.z,yaw:Math.atan2(r.x,r.z),scale:1.25})
       const p=g.point(0,0,0);shade(s0,p.x,terrain.heightAt(p.x,p.z)+.04,p.z,3.4,3,g.yaw,.42)}
      // Avatar Rocketbox sentado sobre neumáticos junto a los boxes (prueba
      // de estilo realista frente a la masa kkyqr), mirando a la pista.
      {const s0=2500,p=at(s0,-17.4,0),r=right(s0)
       for(let k=0;k<3;k++)put('tyre',{x:p.x,y:p.y+.09+k*.17,z:p.z,yaw:k*.7,tilt:Math.PI/2,scale:1.15,color:[1,1,1]})
       modelMeshes.push({name:'rocketbox',x:p.x,y:p.y+.02,z:p.z,yaw:Math.atan2(r.x,r.z)})
       shade(s0,p.x,p.y+.02,p.z,.8,.8,0,.5)}
    }else{
    // Garajes: tabiques de chapa, persianas y banda con el nombre del equipo.
    let n=0
    for(const s0 of pit.garages){
      const g=frame(s0,-(pit.depth+3.4)),m=M(s0)
      const width=9.4,deep=6.8,high=4.1
      g.box(m,0,-deep/2+.15,high/2,.3,high,width,METAL)         // fondo
      for(const k of [-1,1])g.box(m,k*(width/2-.14),0,high/2,deep,high,.28,METAL)
      g.box(m,0,.25,high+.14,deep+1.3,.28,width+.3,ROOF,.25)    // cubierta con alero
      g.box(m,0,deep/2-.15,3.55,.3,1.05,width,LIGHT)            // dintel
      g.box(m,0,0,-.25,deep,.56,width,[.32,.32,.33])            // solera
      g.box(m,0,-deep/2+.45,1.1,.6,2.2,width-1.4,DARK)          // interior en sombra
      // Planta alta: sala de control y palcos acristalados.
      g.box(m,0,-1.1,5.45,deep-1.4,2.3,width+.1,[.76,.77,.78],.2)
      g.box(m,0,deep/2-1.74,5.55,.12,1.35,width-.5,DARK,.75)
      for(let j=-3;j<=3;j++)g.box(m,j*width/7,deep/2-1.66,5.55,.05,1.45,.09,METAL,.3)
      g.box(m,0,-.85,6.75,deep-.5,.2,width+.3,WHITE,.3)
      g.box(m,0,deep/2+.55,4.95,.06,.06,width+.2,STEEL,.4)
      for(let j=-3;j<=3;j++)g.box(m,j*width/6.4,deep/2+.55,4.62,.05,.66,.05,STEEL,.3)
      // Persiana a medio subir.
      const drop=n%3===1?1.35:.55
      for(let y=3.02;y>3.02-drop;y-=.17)g.box(m,0,deep/2-.28,y-.08,.06,.15,width-.7,n%2?[.55,.57,.6]:[.66,.66,.66],.2)
      // Nervaduras de la chapa en los pilares del frente.
      for(const k of [-1,1])for(let j=0;j<4;j++)g.box(m,k*(width/2-.12-j*.13),deep/2+.02,1.5,.04,3,.05,[.5,.51,.53],.2)
      {const p=g.point(0,.4,0);shade(s0,p.x,p.y,p.z,deep/2+1,width/2+.8,g.yaw,.5)}
      const facing=g.r.clone()
      board.place('garage'+(1+n%4),g.point(0,deep/2+.04,3.55),facing,6.6,.82,{back:false})
      // Carro de herramientas y equipo.
      g.box(m,-2.6,deep/2-1.1,.55,.6,1.1,.9,n%2?RED:[.1,.2,.45],.3)
      g.box(m,2.2,deep/2-1.3,.4,.5,.8,1.5,DARK,.2)
      for(let i=0;i<2;i++)person(g.point(-2+rand()*4.5,deep/2+.6+rand()*2.6,0),rand()*7)
      if(n%2===0)for(let i=0;i<4;i++)stacks.push({...xyz(g.point(3.4-i*.72,deep/2+1.6,0)),color:[.042,.041,.042]})
      n++
    }
    }
    // Neumáticos alineados tras el muro y gente en el pit lane.
    for(let d=0;d<span;d+=2.9){
      const s=wrap(pit.from+d)
      if(rand()<.55){
        const p=at(s,-(rail(s,-1)+1.6),0)
        stacks.push({x:p.x,y:p.y,z:p.z,sy:rand()<.6?.5:.75,color:[.042,.041,.042]})
      }
      if(rand()<.12)person(at(s,-(pit.depth-1.2-rand()*3),0),rand()*7,nearStanding)
    }
    // Carpas junto a los boxes: Pop-Up Canopy de vinish.dev recoloreada por
    // equipo, o la carpa procedural sin pack.
    for(const [s0,l,tone] of pit.tents){
      const g=frame(s0,l),m=M(s0)
      if(geo){
        const p=g.point(0,0,0)
        put('canopy',{x:p.x,y:p.y+.02,z:p.z,yaw:g.yaw+Math.PI/4,scale:1.35,color:tone})
        shade(s0,p.x,p.y+.04,p.z,3.3,3.3,g.yaw,.42)
      }else{
        for(const a of [-2.4,2.4])for(const b of [-2.4,2.4])g.box(m,a,b,1.3,.09,2.6,.09,STEEL,.3)
        const top=g.point(0,0,3.75)
        const corners=[[-2.6,-2.6],[2.6,-2.6],[2.6,2.6],[-2.6,2.6]].map(([a,b])=>g.point(a,b,2.6))
        for(let k=0;k<4;k++){
          const a=corners[k],b=corners[(k+1)%4]
          m.tri(m.point(a,tone,.1,0),m.point(b,tone,.1,0),m.point(top,tone,.1,0))
          m.face(a,b,b.clone().setY(b.y-.34),a.clone().setY(a.y-.34),tone,.1,0)
        }
        {const p=g.point(0,0,0);shade(s0,p.x,p.y,p.z,3.3,3.3,g.yaw,.42)}
      }
      for(let i=0;i<3;i++){
        const p=g.point(rand()*3-1.5,rand()*3-1.5,0)
        mechanics.push({x:p.x,y:p.y,z:p.z,yaw:rand()*7,scale:.95+rand()*.1,color:WHITE})
      }
    }
    // Camiones de equipo detrás de los boxes: remolques Dry Van/Curtainside
    // y furgonetas Luton de vinish.dev con librea propia por instancia,
    // aparcados en paralelo tras el bloque de garajes.
    if(geo){
      const fleet=[['trailer-dry',2448],['trailer-curtain',2465],['trailer-dry',2482],
        ['trailer-curtain',2499],['luton',2514],['trailer-dry',24],['luton',42]]
      fleet.forEach(([name,s0],i)=>{
        const l=name==='luton'?-39.6:-40.6,p=at(wrap(s0),l,0)
        const y=terrain.heightAt(p.x,p.z)
        put(name,{x:p.x,y,z:p.z,yaw:frame(s0,0).yaw+(i%2?Math.PI:0),color:TEAM_COLORS[i%TEAM_COLORS.length]})
        shade(s0,p.x,y+.05,p.z,1.9,name==='luton'?3.6:7.4,frame(s0,0).yaw,.5)
      })
    }else for(const [s0,l,color] of pit.trucks){
      const g=frame(s0,l,-.42),m=M(s0)
      g.box(m,0,-1.6,2.35,8.4,2.7,2.55,color,.3)
      g.box(m,0,3.9,1.75,2.1,2.5,2.45,WHITE,.4)
      g.box(m,0,4.75,2.25,.45,.85,2.48,DARK,.6)
      g.box(m,0,-.1,.85,10.6,.3,2,DARK,.1)
      {const p=g.point(0,-.4,0);shade(s0,p.x,p.y+.4,p.z,5.9,1.85,g.yaw,.52)}
      for(const along of [-1.18,1.18])for(const out of [-5,-3.8,.6,4.2]){
        m.tube(g.point(along-.18,out,.5),g.point(along+.18,out,.5),.5,.5,10,DARK,.1,0)
        m.tube(g.point(along+.19,out,.5),g.point(along+.21,out,.5),.27,.27,8,METAL,.4,0)
      }
    }
  }

  // ----- Caminos de servicio y explanada -----
  const spot=new T.Vector3()
  for(const {kind,width,points} of scenery.roads??[]){
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal')
    const steps=Math.ceil(curve.getLength()/2.6),across=Math.ceil(width/3.2)
    const tone=[width/2,0,kind==='yard'?2:3],lift=kind==='yard'?.05:.1
    let previous=null,run=0,last=null
    for(let i=0;i<=steps;i++){
      const p=curve.getPointAt(i/steps),f=curve.getTangentAt(i/steps)
      if(last)run+=Math.hypot(p.x-last.x,p.z-last.z)
      last=p
      const row=[]
      for(let k=0;k<=across;k++){
        const l=(k/across-.5)*width
        spot.set(p.x-f.z*l,0,p.z+f.x*l)
        spot.y=terrain.heightAt(spot.x,spot.z)+lift
        row.push(paving.point(spot,tone,l,run))
      }
      if(previous)for(let k=0;k<across;k++)paving.quad(previous[k],previous[k+1],row[k+1],row[k])
      previous=row
    }
  }

  // Coches aparcados detrás de los boxes: sedán/todoterreno/retro de
  // vinish.dev diezmados y recoloreados, y dos Covered Car CC0 de Poly
  // Haven junto a los boxes. Sin pack, el coche-caja procedural.
  const parkedModels=['covered-car','car-sedan','car-offroader','car-retro','car-sedan',
    'car-offroader','covered-car','car-retro','car-sedan','car-offroader','car-sedan',
    'car-retro','car-offroader','car-sedan']
  for(const [i,[x,z,yaw]] of (scenery.parked??[]).entries()){
    const y=terrain.heightAt(x,z)
    if(geo){
      put(parkedModels[i%parkedModels.length],
        {x,y:y+.02,z,yaw:yaw+(i%3-1)*.04,color:CAR_COLORS[i%CAR_COLORS.length]})
    }else{
      const m=M((scenery.pit?.from??0)+i*7),paint=SHIRTS[(i*5)%SHIRTS.length]
      const c=Math.cos(yaw),s=Math.sin(yaw),point=(a,b,h)=>new T.Vector3(x+a*c+b*s,y+h,z-a*s+b*c)
      m.box(x,y+.66,z,1.84,.62,4.3,yaw,paint,.55,0,false)
      const cab=point(0,-.25,1.2)
      m.box(cab.x,cab.y,cab.z,1.66,.52,2.15,yaw,DARK,.8)
      const top=point(0,-.35,1.49)
      m.box(top.x,top.y,top.z,1.6,.1,1.5,yaw,paint,.55)
      for(const a of [-.86,.86])for(const b of [-1.38,1.38])
        m.tube(point(a-.13,b,.34),point(a+.13,b,.34),.34,.34,9,DARK,.1,0)
    }
    shade((scenery.pit?.from??0)+i*7,x,y+.04,z,1.2,2.5,yaw,.5)
  }

  // ----- Tribunas -----
  for(const stand of scenery.stands??[]){
    const {from,to,l,rows,roof,side=-1}=stand
    const span=((to-from)%lap+lap)%lap
    if(geo&&roof){
      // Tribuna principal: Covered Race Grandstand de vinish.dev (híbrido:
      // geometría del modelo, asientos suyos, re-material hormigón CC0) con
      // público kkyqr sentado en sus 20 filas.
      const s=wrap(from+span/2),g=frame(s,side*Math.abs(l),-.42),r=right(s),scale=.97
      modelMeshes.push({name:'grandstand',x:g.origin.x,y:g.origin.y-.5,z:g.origin.z,
        yaw:Math.atan2(side*r.x,side*r.z),scale})
      {const p=g.point(0,0,0);shade(s,p.x,p.y+.44,p.z,13.5,31,g.yaw,.42)}
      board.place(SPONSORS[0],g.point(0,-side*9.8,1.1),r.clone().multiplyScalar(-side),7,.95,{back:false})
      const facing=Math.atan2(-side*r.x,-side*r.z)
      // Ocupación de día de carrera (~52 %): densidad por sector y fila con
      // grupos y huecos, no uniforme; pasillo central libre y algunos de pie
      // animando entre los sentados. La masa lejana sigue siendo kkyqr.
      const sectorDensity=[.64,.47,.59,.43]
      for(let row=0;row<20;row++){
        const seatY=(1.85+row*.5)*scale,depth=side*(-8.85+row*.8)*scale
        const rowFactor=row<3?.82:row>16?.88:1
        for(let x=-28;x<=28;x+=.68){
          if(Math.abs(x)<1.1)continue
          const sector=Math.min(3,Math.floor((x+28)/14))
          const cluster=Math.sin(x*.55+row*1.7)+Math.sin(x*.21-row*.9)
          let density=sectorDensity[sector]*rowFactor
          if(cluster>1.05)density+=.22
          else if(cluster<-.95)density-=.24
          if(rand()>density)continue
          const p=g.point(-x*scale,depth,0)
          const item={x:p.x,y:g.origin.y-.5+seatY-.45,z:p.z,
            yaw:facing+(rand()-.5)*.35,scale:.92+rand()*.14,
            color:SHIRTS[Math.floor(rand()*SHIRTS.length)]}
          // Primera fila Rocketbox; el resto de la masa sigue kkyqr.
          if(rand()<.07)(row===0?nearStanding:standing).push({...item,y:item.y-.42})
          else (row===0?nearSeated:seated).push(item)
        }
      }
      const m=M(s)
      for(const along of [-24,0,24]){
        const foot=g.point(along,-side*6,18.1)
        m.tube(foot,foot.clone().setY(foot.y+3.4),.045,.03,5,WHITE,.3,0)
        addFlag(flags,foot.clone().setY(foot.y+2.35),g.f,[RED,WHITE,DARK][(along/24+1)%3])
      }
      continue
    }
    const bays=Math.max(1,Math.round(span/6)),bay=span/bays
    for(let b=0;b<bays;b++){
      const s=wrap(from+bay*(b+.5)),g=frame(s,side*Math.abs(l),-.42),m=M(s)
      const out=side
      const base=roof?2.3:.35
      for(let r=0;r<rows;r++){
        const y=base+r*.52,depth=out*(r*.92)
        g.box(m,0,depth,y-.11,.92,.24,bay+.02,r%2?CONCRETE:LIGHT)
        g.box(m,0,depth-out*.44,y+.04,.06,.34,bay+.02,CONCRETE)
        for(let k=0;k<Math.floor(bay/.66);k++){
          if(rand()<.55)continue
          const p=g.point(-bay/2+.4+k*.66+rand()*.14,depth,y)
          person(p,Math.atan2(-side*g.r.x,-side*g.r.z)+(rand()-.5)*.5,seated)
        }
      }
      const deep=rows*.92,top=base+rows*.52
      g.box(m,0,-out*.62,base/2,.22,base,bay+.02,roof?LIGHT:CONCRETE)
      for(let k=0;k<=Math.floor(bay/1.5);k++)g.box(m,-bay/2+k*1.5,-out*.66,base+.55,.05,1.1,.05,STEEL,.3)
      g.box(m,0,-out*.66,base+1.1,.07,.07,bay+.02,STEEL,.4)
      g.box(m,0,out*(deep-.3),top/2,.35,top,.35,CONCRETE)
      if(b%2===0)board.place(SPONSORS[(b/2)%SPONSORS.length],g.point(0,-out*.76,base-.55),g.r.clone().multiplyScalar(-side),Math.min(4.2,bay-.6),.85,{back:false})
      {const p=g.point(0,out*(deep/2),0);shade(s,p.x,p.y+.42,p.z,deep/2+1.3,bay/2+.5,g.yaw,.42)}
      if(roof){
        const high=top+3.1
        g.box(m,-bay/2,out*(deep+.15),high/2,.42,high,.42,CONCRETE)
        g.box(m,0,out*(deep*.36),high+.2,deep+2.6,.36,bay+.04,ROOF,.25)
        g.box(m,0,-out*(deep*.36-1.2),high-.05,.18,.6,bay+.04,WHITE)
        g.box(m,-bay/2,out*(deep*.45),high-.22,deep*1.2,.26,.26,CONCRETE)
        g.box(m,0,out*(deep+.3),top+1.2,.18,2.3,bay+.02,METAL,.2)
        if(b%2===1){
          const foot=g.point(0,-out*.4,high+.35)
          m.tube(foot,foot.clone().setY(foot.y+3.6),.045,.03,5,WHITE,.3,0)
          const colors=[DARK,WHITE,DARK,[.93,.73,.12],RED,WHITE]
          addFlag(flags,foot.clone().setY(foot.y+2.55),g.f,colors[(b>>1)%colors.length])
        }
      }
    }
    const end=frame(wrap(from-1.3),side*Math.abs(l),-.42),m=M(from)
    for(let r=0;r<rows*2;r++)end.box(m,0,side*(r*.46-.2),(roof?2.3:.35)/2+r*.13,.46,(roof?2.3:.35)+r*.26,1.5,CONCRETE)
  }

  // ----- Público de pie detrás de las vallas y en las laderas -----
  for(const crowd of scenery.crowds??[]){
    const span=((crowd.to-crowd.from)%lap+lap)%lap
    for(let i=0;i<crowd.count;i++){
      const s=wrap(crowd.from+rand()*span),side=crowd.side
      const l=side*(rail(s,side)+crowd.back+rand()*(crowd.depth??2.5))
      const p=at(s,l,0),r=right(s)
      const y=crowd.ground?terrain.heightAt(p.x,p.z):p.y-(crowd.back>1.1?.4:.04)
      person({x:p.x,y,z:p.z},Math.atan2(-side*r.x,-side*r.z)+(rand()-.5)*.9,
        i%4===0?nearStanding:standing)
    }
  }

  // ----- Miradores: plataforma de hormigón con barandilla -----
  for(const view of scenery.viewpoints??[]){
    const {x,z,radius}=view,m=M(view.s??0)
    const y=view.y??terrain.heightAt(x,z)+.5
    const sides=28
    const ring=Array.from({length:sides},(_,i)=>{
      const a=i/sides*Math.PI*2
      return new T.Vector3(x+Math.cos(a)*radius,y,z+Math.sin(a)*radius)
    })
    const centre=new T.Vector3(x,y,z)
    for(let i=0;i<sides;i++){
      const a=ring[i],b=ring[(i+1)%sides]
      m.tri(m.point(centre,LIGHT),m.point(b,LIGHT),m.point(a,LIGHT))
      m.face(a,b,b.clone().setY(y-3.2),a.clone().setY(y-3.2),CONCRETE,.06,0)
      m.tube(a,a.clone().setY(y+1.1),.05,.05,4,STEEL,.3,0)
      m.tube(a.clone().setY(y+1.08),b.clone().setY(y+1.08),.045,.045,4,WOOD,.15,0,false)
      m.tube(a.clone().setY(y+.6),b.clone().setY(y+.6),.02,.02,3,STEEL,.3,0,false)
    }
    shade(view.s??0,x,y-3.15,z,radius+.9,radius+.9,0,.4)
    for(let i=0;i<view.people;i++){
      const a=rand()*Math.PI*2,r=radius*(.45+rand()*.48)
      person({x:x+Math.cos(a)*r,y,z:z+Math.sin(a)*r},Math.atan2(Math.cos(a),Math.sin(a))+(rand()-.5),nearStanding)
    }
  }

  // ----- Comisarios de naranja y sombrilla en la isla de la horquilla -----
  for(const post of scenery.marshals??[]){
    const s=post.s,side=post.side,p=at(wrap(s),side*(rail(wrap(s),side)+post.back),0),m=M(s)
    const y=Math.max(p.y-.05,terrain.heightAt(p.x,p.z))
    for(let i=0;i<post.count;i++){
      marshalPeople.push({x:p.x+(i-.5)*.9,y,z:p.z+rand()*.7,yaw:rand()*7,scale:1,color:[.95,.33,.03]})
    }
    if(post.umbrella){
      const foot=new T.Vector3(p.x+1.1,y,p.z-.4),top=foot.clone().setY(y+2.35)
      m.tube(foot,top,.035,.03,5,STEEL,.3,0)
      for(let k=0;k<10;k++){
        const a=k/10*Math.PI*2,b=(k+1)/10*Math.PI*2
        const rim=t=>new T.Vector3(top.x+Math.cos(t)*1.25,top.y-.34,top.z+Math.sin(t)*1.25)
        m.tri(m.point(top,[.95,.75,.08]),m.point(rim(b),[.95,.75,.08]),m.point(rim(a),[.95,.75,.08]))
      }
      m.box(p.x+.55,y+.4,p.z-.2,.5,.8,.5,0,[.9,.7,.1],.2,0)
      shade(s,p.x+.4,y,p.z,1.7,1.7,0,.45)
    }
  }

  // ----- Bidones en la nariz de la bifurcación: Barrel_01 CC0 de Poly
  // Haven instanciado, teñido amarillo (variante gris óxido, sin marca de
  // peligro), o el bidón procedural sin pack. -----
  for(const br of branches){
    const nose=noseOf(br)
    if(!nose)continue
    const g=frame(nose.s,0),m=M(nose.s)
    const origin=nose.point,f=g.f,r=g.r
    const rows=[[[-2.4,-2.2],[-2.4,-1.1],[-2.4,0],[-2.4,1.1],[-2.4,2.2]],[[-1.35,-1.65],[-1.35,-.55],[-1.35,.55],[-1.35,1.65]]]
    for(const [along,out] of rows.flat()){
      const x=origin.x+f.x*along+r.x*out*.82,z=origin.z+f.z*along+r.z*out*.82
      const y=Math.max(origin.y,terrain.heightAt(x,z))-.05
      if(geo){
        put('barrel',{x,y,z,yaw:rand()*7,scale:1.18,color:[1.5,1.05,.18]})
      }else{
        const bands=[[0,.34,[.93,.66,.04]],[.34,.44,DARK],[.44,.8,[.93,.66,.04]],[.8,1.02,DARK]]
        for(const [a,b,tone] of bands)m.tube(new T.Vector3(x,y+a,z),new T.Vector3(x,y+b,z),a>.7?.47:.43,a>.7?.47:.43,12,tone,.3,0,b>1)
      }
      shade(nose.s,x,y,z,.72,.72,0,.5)
    }
  }

  // ----- Farolas costeras -----
  for(const zone of def.zones??[]){
    if(zone.kind!=='lamps')continue
    const side=-zone.side,from=zone.from*lap,span=((zone.to-zone.from+1)%1)*lap
    for(let d=0;d<span;d+=zone.gap){
      const s=wrap(from+d),p=at(s,side*(rail(s,side)+2.1),0),r=right(s),m=M(s)
      const top=new T.Vector3(p.x,p.y+7.4,p.z),tip=top.clone().addScaledVector(r,-side*1.6).setY(p.y+7.7)
      m.tube(new T.Vector3(p.x,p.y-.5,p.z),top,.11,.075,6,STEEL,.3,0)
      m.tube(top,tip,.06,.05,5,STEEL,.3,0)
      m.box(tip.x,tip.y-.02,tip.z,.3,.16,.55,Math.atan2(r.x,r.z),DARK,.3,0)
      m.box(tip.x,tip.y-.12,tip.z,.2,.05,.4,Math.atan2(r.x,r.z),[1,.93,.74],.1,.35)
      shade(s,p.x,p.y-.35,p.z,.85,.85,0,.42)
    }
  }

  // ----- Pérgola de madera y acero sobre la Ruta B (gálibo 6,4 m) -----
  for(const item of def.props??[]){
    if(item.kind!=='pergola')continue
    const br=branches.find(b=>b.id===item.branch)
    if(!br)continue
    const i=Math.round((br.points.length-1)*item.at)
    const span=br.width/2+2.1,m=M(br.split)
    for(let k=-2;k<=2;k++){
      const q=br.points[i+k*2]
      const foot=side=>q.p.clone().addScaledVector(q.n,side*span)
      for(const side of [-1,1]){
        const a=foot(side)
        m.tube(a.clone().setY(a.y-.5),a.clone().setY(a.y+6.75),.16,.14,6,WOOD,.12,0)
        shade(br.split,a.x,a.y-.45,a.z,.75,.75,0,.45)
      }
      const a=foot(-1),b=foot(1)
      m.tube(a.clone().setY(a.y+6.6),b.clone().setY(b.y+6.6),.13,.13,4,WOOD,.12,0)
      if(k<2){
        const c=br.points[i+(k+1)*2]
        for(const out of [-span,-span*.5,0,span*.5,span]){
          m.tube(q.p.clone().addScaledVector(q.n,out).setY(q.p.y+6.78),c.p.clone().addScaledVector(c.n,out).setY(c.p.y+6.78),.07,.07,4,WOOD,.12,0,false)
        }
      }
    }
  }

  // ----- Montaje -----
  for(const mesh of solid.meshes(materials.solid,0))group.add(mesh)
  for(const mesh of fine.meshes(materials.solid,1))group.add(mesh)
  if(paving.count)group.add(paving.mesh(materials.road,1))
  if(flags.count)group.add(flags.mesh(materials.flag,1))
  for(const mesh of board.meshes(materials))group.add(mesh)
  const byPlace=(geometry,material,list,layer,cell=80)=>{
    const tiles=new Map()
    for(const item of list){
      const key=Math.floor(item.x/cell)+':'+Math.floor(item.z/cell)
      let tile=tiles.get(key)
      if(!tile)tiles.set(key,tile=[])
      tile.push(item)
    }
    for(const items of tiles.values())group.add(instances(geometry,material,items,layer))
  }
  if(geo){
    // Personas instanciadas por variante y tesela: masa lejana kkyqr CC0 y
    // primer plano Rocketbox MIT (mecánicos, comisarios, primera fila,
    // miradores y parte del público tras la valla).
    const variants=(list,names)=>{
      const lists=new Map(names.map(name=>[name,[]]))
      list.forEach((item,i)=>lists.get(names[i%names.length]).push(item))
      for(const [name,items] of lists)if(items.length)byPlace(geo[name],materials.model,items,1,120)
    }
    variants(seated,['sit-a','sit-b','sit-c'])
    variants(standing,['stand-a','stand-b','cheer','stand-a'])
    variants(nearSeated,['rb-fan-sit-a','rb-fan-sit-b','rb-fan-sit-c'])
    variants(nearStanding,['rb-fan-stand-a','rb-fan-stand-b','rb-fan-stand-c'])
    variants(marshalPeople,['rb-marshal-a','rb-marshal-b'])
    variants(mechanics,['rb-mechanic-a','rb-mechanic-b','rb-mechanic-c'])
    // Pilas de neumáticos Old Tyre CC0 instanciadas (antes toros procedurales).
    const tyres=[]
    for(const stack of stacks){
      const count=Math.max(2,Math.round(4*(stack.sy??1)))
      const tint=stack.color[0]<.2?[1,1,1]:stack.color
      for(let k=0;k<count;k++)tyres.push({x:stack.x,y:stack.y+.09+k*.17,z:stack.z,
        yaw:rand()*7,tilt:Math.PI/2,scale:1.12,color:tint})
    }
    byPlace(geo.tyre,materials.model,tyres,0)
    for(const [name,list] of modelLists)byPlace(geo[name],materials.model,list,0)
    for(const item of modelMeshes){
      const mesh=new T.Mesh(geo[item.name],materials.model)
      mesh.position.set(item.x,item.y,item.z)
      mesh.rotation.y=item.yaw??0
      if(item.scale)mesh.scale.setScalar(item.scale)
      mesh.layers.set(0)
      group.add(mesh)
    }
  }else{
    byPlace(personGeometry(false),materials.tinted,[...standing,...nearStanding,...marshalPeople,...mechanics],1)
    byPlace(personGeometry(true),materials.tinted,[...seated,...nearSeated],1)
    byPlace(tyreStack(),materials.tinted,stacks,0)
  }
  for(const mesh of contact.meshes(materials.skid,4)){mesh.renderOrder=2;group.add(mesh)}
  return group
}

const xyz=p=>({x:p.x,y:p.y,z:p.z})

// Paño de bandera: una tira subdividida que el sombreador hace ondear.
function addFlag(m,hoist,direction,tone){
  const long=1.9,high=1.1,n=8
  let previous=null
  for(let i=0;i<=n;i++){
    const u=i/n
    const x=hoist.x+direction.x*long*u,z=hoist.z+direction.z*long*u
    const row=[m.v(x,hoist.y,z,tone,u,0),m.v(x,hoist.y+high,z,tone,u,1)]
    if(previous)m.quad(previous[0],row[0],row[1],previous[1])
    previous=row
  }
}
