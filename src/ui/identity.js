// TopCar Racing visual identity helpers: car telemetry stats, SVG car/crest
// renders, stage telemetry 2D canvas spline, and data-driven menu markup.
import {asset} from '../asset.js'
import {CARS,shellOf} from '../cars/registry.js'
import {raceNumbers} from '../livery.js'
import {LENGTH,roadPoint,clamp} from '../route.js'

const STAR4='<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5 14.3 9.7 22.5 12l-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3Z"/></svg>'
const TROPHY_SVG='<svg class="trophy" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3h12v3h3v3.5c0 2.6-1.8 4.6-4.4 4.9A6.1 6.1 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1a6.1 6.1 0 0 1-3.6-2.5C4.8 14.1 3 12.1 3 9.5V6h3V3Zm0 5H5v1.5c0 1.3.8 2.4 2 2.8-.6-1.1-1-2.5-1-4.3Zm12 0c0 1.8-.4 3.2-1 4.3 1.2-.4 2-1.5 2-2.8V8h-1Z"/></svg>'

export const brandLogo=(cls='brand')=>
  '<div class="'+cls+'"><img src="'+asset('./brand/logo-clean.png')+'" alt="TopCar Racing" draggable="false"></div>'

export const sparkGlyph=()=>STAR4
export const trophyGlyph=()=>TROPHY_SVG

// Derive motorsport class, drivetrain, aspiration and dorsal number from real car data.
export function carSpecMeta(carId){
  const car=CARS[carId]??CARS[0]
  const info=car.info,chassis=car.chassis
  const drivetrain=chassis.drive>0?'AWD':'RWD'
  const aspiration=/twin-turbo/i.test(info.type)?'TWIN TURBO':/turbo/i.test(info.type)?'TURBO':'NAT ASP'
  const carClass=info.power>=650?'CLASS S':info.power>=480?'CLASS A':'CLASS B'
  const num=raceNumbers[shellOf(carId)]??(carId+7)
  const dorsal='#'+String(num).padStart(2,'0')
  return {drivetrain,aspiration,carClass,dorsal,subtitle:drivetrain+' // '+aspiration+' // '+carClass}
}

// Compute 1..14 segmented bar values directly from car physics/spec data.
export function computeCarStats(carId,imperial=false){
  const car=CARS[carId]??CARS[0]
  const {speed,power,weight,grip}=car.info
  const seg=(val,lo,hi)=>Math.round(clamp((val-lo)/(hi-lo),0.12,1)*14)
  const ratio=power/Math.max(700,weight)
  const topLabel=Math.round(speed*(imperial?.621371:1))+(imperial?' MPH':' KM/H')
  return [
    {label:'SPEED',filled:seg(speed,215,355),value:topLabel},
    {label:'ACCEL',filled:seg(ratio,0.20,0.52),value:Math.round(ratio*1000)+' W/T'},
    {label:'GRIP',filled:seg(grip,0.88,1.20),value:grip.toFixed(2)+' G'},
    {label:'POWER',filled:seg(power,240,740),value:power+' HP'}
  ]
}

export function renderStatBars(carId,imperial=false){
  const rows=computeCarStats(carId,imperial)
  return '<div class="statBars">'+rows.map(({label,filled,value})=>{
    let segs=''
    for(let i=0;i<14;i++)segs+='<i class="'+(i<filled?'lit':'dim')+'"></i>'
    return '<div class="statRow" title="'+label+': '+value+'"><span class="statLabel">'+label+'</span><div class="statSegs">'+segs+'</div></div>'
  }).join('')+'</div>'
}

// Map metadata derived from registry entries (works for existing and future maps).
export function mapMeta(map,index=0){
  const stageNum=String(index+1).padStart(2,'0')
  const isCircuit=map.world==='circuit'
  let maxElev=0
  if(map.elevation?.length){
    let lo=Infinity,hi=-Infinity
    for(const [,h] of map.elevation){if(h<lo)lo=h;if(h>hi)hi=h}
    maxElev=Math.max(0,Math.round(hi-lo))
  }
  const byId={
    'passo-sera':{
      surface:'ASFALTO ALPINO',
      weather:'CAMBIANTE',
      timeBadge:'TARDE',
      elevBadge:maxElev?'+'+maxElev+'M':'ETAPA',
      modeBadge:'ETAPA',
      theme:'alpine',
      accent:'#d93038'
    },
    'pacific-coast':{
      surface:'ASFALTO COSTERO',
      weather:'DESPEJADO',
      timeBadge:'COSTA',
      elevBadge:map.sections.length+' VUELTAS',
      modeBadge:'CIRCUITO',
      theme:'coast',
      accent:'#1f95c9'
    },
    'red-canyon':{
      surface:'TIERRA / ASFALTO',
      weather:'CAÑÓN SECO',
      timeBadge:'ATARDECER',
      elevBadge:map.sections.length+' VUELTAS',
      modeBadge:'CIRCUITO',
      theme:'canyon',
      accent:'#e06b22'
    }
  }
  const info=byId[map.id]??{
    surface:isCircuit?'ASFALTO / CIRCUITO':'ASFALTO / RUTA',
    weather:map.dry?'SECO':'CAMBIANTE',
    timeBadge:'DÍA',
    elevBadge:isCircuit?(map.sections.length+' VUELTAS'):(maxElev?'+'+maxElev+'M':'RUTA'),
    modeBadge:isCircuit?'CIRCUITO':'ETAPA',
    theme:map.theme||'alpine',
    accent:'#d93038'
  }
  return {stageCode:'STAGE '+stageNum,...info}
}

// Escudos de equipos ficticios, uno por puesto de la parrilla. Sin marcas reales.
const word=(text,y,size,fill)=>'<text x="60" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="'+fill+'">'+text+'</text>'
const laurel=[-1,1].map(side=>[0,1,2,3,4,5].map(i=>{
  const t=(200+i*26)*Math.PI/180,x=60+side*41*Math.cos(t+Math.PI/2)*-1,y=48-41*Math.sin(t+Math.PI/2)*-1
  return '<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="8" ry="3.4" transform="rotate('+(side*(28+i*26)-90*side).toFixed(0)+' '+x.toFixed(1)+' '+y.toFixed(1)+')"/>'
}).join('')).join('')
const checks=(x,y,n,rows,size,fill)=>Array.from({length:n*rows},(_,i)=>(i%n+Math.floor(i/n))%2?'':'<rect x="'+(x+i%n*size)+'" y="'+(y+Math.floor(i/n)*size)+'" width="'+size+'" height="'+size+'" fill="'+fill+'"/>').join('')
const crests=[
  // Trueno: hexágono dorado
  '<path d="M60 3 96 21V73L60 93 24 73V21Z" fill="#15120d" stroke="#e8b84a" stroke-width="4"/>'+checks(42,14,6,2,6,'#e8b84a')+
    '<path d="M10 34H110L104 62H16Z" fill="#e8b84a" stroke="#15120d" stroke-width="3"/>'+word('TRUENO',55,20,'#15120d')+'<path d="m60 67 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#e8b84a"/>',
  // Litoral: laurel plateado
  '<g fill="#dfe6ea">'+laurel+'</g><circle cx="60" cy="48" r="30" fill="#17212a" stroke="#dfe6ea" stroke-width="4"/>'+word('L',59,32,'#dfe6ea')+'<path d="M40 66q10-7 20 0t20 0" fill="none" stroke="#dfe6ea" stroke-width="3"/>',
  // Corse Alta: escudo rojo
  '<path d="M60 3 94 15V52Q94 78 60 93 26 78 26 52V15Z" fill="#b3121b" stroke="#fff" stroke-width="4"/><path d="m60 14 17 15H43Z" fill="#fff"/>'+
    '<path d="M6 34H114L108 61H12Z" fill="#141014" stroke="#fff" stroke-width="3"/>'+word('CORSE',55,21,'#fff')+'<path d="M46 68H74L60 83Z" fill="#fff"/>',
  // Sera GP: cuadros
  '<path d="M26 6H94V54L60 93 26 54Z" fill="#1c2c74" stroke="#fff" stroke-width="4"/>'+checks(33,12,9,3,6,'#fff')+
    '<path d="M8 36H112L106 62H14Z" fill="#d61f2a" stroke="#fff" stroke-width="3"/>'+word('SERA GP',55,18,'#fff')+'<path d="M50 68h20L60 82Z" fill="#fff"/>',
  // Halcón: alas
  '<path d="M2 22 44 34 46 62 26 58 30 52 15 48 19 42 7 37Z M118 22 76 34 74 62 94 58 90 52 105 48 101 42 113 37Z" fill="#f1efe9" stroke="#1c1410" stroke-width="2.5"/>'+
    '<path d="M60 12 84 26V60L60 84 36 60V26Z" fill="#1c1410" stroke="#f0a02a" stroke-width="4"/><path d="m45 34 7 28 8-15 8 15 7-28" fill="none" stroke="#f0a02a" stroke-width="5.5"/>',
  // Bólido: el equipo del jugador
  '<path d="M20 16 112 6 100 78 8 88Z" fill="#141014" stroke="#ff3a36" stroke-width="4"/><path d="M66 12 40 50H56L48 82 82 42H64L76 12Z" fill="#ff3a36"/>'+
    '<g transform="rotate(-6 60 50)">'+word('BÓLIDO',57,25,'#fff')+'</g>'
]
export const teamBadgeSvg=(slot=0)=>'<svg class="teamBadge" viewBox="0 0 120 96" aria-hidden="true">'+crests[((slot%6)+6)%6]+'</svg>'

// Draw the glowing white 2D stage/circuit spline on the Pre-Race Briefing canvas.
// Uses only Pen-compatible Canvas 2D primitives (no roundRect/shadowBlur/quadraticCurveTo).
export function drawStageTelemetryMap(canvas,map){
  if(!canvas)return
  const c=canvas.getContext('2d')
  if(!c)return
  const W=canvas.width||620,H=canvas.height||390
  c.clearRect(0,0,W,H)

  const pts=[]
  const closed=!!map.loop?.points?.length
  if(closed){
    for(const [x,,z] of map.loop.points)pts.push([x,z])
  }else{
    // Each point averages its surroundings: single bends are too short to draw.
    const steps=140,near=[-1.6,-.8,0,.8,1.6]
    for(let i=0;i<=steps;i++){
      const around=near.map(o=>roadPoint(LENGTH*clamp((i+o)/steps,0,1),0))
      pts.push([around.reduce((n,p)=>n+p.x,0)/near.length,around.reduce((n,p)=>n+p.z,0)/near.length])
    }
  }
  if(pts.length<2)return

  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  const include=([x,z])=>{
    if(x<minX)minX=x;if(x>maxX)maxX=x
    if(z<minZ)minZ=z;if(z>maxZ)maxZ=z
  }
  pts.forEach(include)
  const forkPts=map.fork?.points?.map(([x,,z])=>[x,z])??[]
  forkPts.forEach(include)

  const padX=68,padY=56
  const fit=(room,lo,hi)=>room/Math.max(1,hi-lo)
  let project
  if(closed){
    const scale=Math.min(fit(W-padX*2,minX,maxX),fit(H-padY*2,minZ,maxZ))
    project=([x,z])=>[W/2+(x-(minX+maxX)/2)*scale,H/2+(z-(minZ+maxZ)/2)*scale]
  }else{
    // A long stage is almost a straight line at true scale. Draw it from left to
    // right and stretch its bends to use the height of the canvas.
    const along=maxZ-minZ>maxX-minX?1:0
    const [lo,hi,lo2,hi2]=along?[minZ,maxZ,minX,maxX]:[minX,maxX,minZ,maxZ]
    const dir=pts[pts.length-1][along]<pts[0][along]?-1:1
    const scale=fit(W-padX*2,lo,hi),bend=fit(H-padY*2-40,lo2,hi2)
    project=p=>[W/2+dir*(p[along]-(lo+hi)/2)*scale,H/2+14+(p[1-along]-(lo2+hi2)/2)*bend]
  }
  const screen=pts.map(project)
  const forkScreen=forkPts.map(project)

  const trace=(arr,closePath)=>{
    c.beginPath()
    arr.forEach(([x,y],i)=>{if(i===0)c.moveTo(x,y);else c.lineTo(x,y)})
    if(closePath)c.closePath()
  }

  c.save()
  // Faint telemetry grid crosshairs
  c.strokeStyle='#ffffff14'
  c.lineWidth=1
  for(let gx=40;gx<W;gx+=64){
    c.beginPath();c.moveTo(gx,16);c.lineTo(gx,H-16);c.stroke()
  }
  for(let gy=32;gy<H;gy+=64){
    c.beginPath();c.moveTo(16,gy);c.lineTo(W-16,gy);c.stroke()
  }

  // Optional alternate branch (e.g. Red Canyon mine tunnel)
  if(forkScreen.length>1){
    c.lineJoin='round';c.lineCap='round'
    c.strokeStyle='#ff6b4a55';c.lineWidth=10
    trace(forkScreen,false);c.stroke()
    c.strokeStyle='#ffb49a';c.lineWidth=3
    c.setLineDash([7,6])
    trace(forkScreen,false);c.stroke()
    c.setLineDash([])
  }

  // Outer crimson/white glow layers (no shadowBlur needed)
  c.lineJoin='round';c.lineCap='round'
  for(const [width,color] of [[22,'#ffffff16'],[14,'#ffffff2e'],[9.5,'#ffffff66'],[5.5,'#ffffff']]){
    c.lineWidth=width
    c.strokeStyle=color
    trace(screen,closed)
    c.stroke()
  }

  // Subtle dark center tick marks for sectors
  const markers=closed?3:5
  c.fillStyle='#0b0b0d'
  c.strokeStyle='#ffffff'
  c.lineWidth=2
  for(let m=1;m<markers;m++){
    const idx=Math.floor((m/markers)*(screen.length-1))
    const [mx,my]=screen[idx]
    c.beginPath();c.arc(mx,my,4.5,0,Math.PI*2);c.fill();c.stroke()
  }

  // Start flag at index 0
  const [sx,sy]=screen[0]
  c.strokeStyle='#ffffff';c.lineWidth=2.4
  c.beginPath();c.moveTo(sx,sy);c.lineTo(sx,sy-28);c.stroke()
  c.fillStyle='#e62b35'
  c.beginPath();c.moveTo(sx,sy-28);c.lineTo(sx+18,sy-23);c.lineTo(sx,sy-16);c.closePath();c.fill()
  c.fillStyle='#ffffff'
  c.beginPath();c.arc(sx,sy,5.5,0,Math.PI*2);c.fill()
  c.fillStyle='#e62b35'
  c.beginPath();c.arc(sx,sy,2.8,0,Math.PI*2);c.fill()

  // Checkered finish flag at end (or offset near start on circuit)
  const [fx,fy]=closed?screen[Math.max(1,screen.length-2)]:screen[screen.length-1]
  const ox=closed?fx+14:fx
  const oy=closed?fy-6:fy
  c.strokeStyle='#ffffff';c.lineWidth=2.4
  c.beginPath();c.moveTo(ox,oy);c.lineTo(ox,oy-30);c.stroke()
  const cw=5.5,ch=4.5
  for(let row=0;row<3;row++){
    for(let col=0;col<4;col++){
      c.fillStyle=(row+col)%2===0?'#ffffff':'#0b0b0d'
      c.fillRect(ox+col*cw,oy-30+row*ch,cw,ch)
    }
  }
  c.restore()
}

// Distinct P1..P6 badge hues matching the pre-race grid & post-race rows.
export const SLOT_ACCENTS=[
  {badge:'#17a86b',rowA:'#11684c',rowB:'#199b72'},
  {badge:'#1cb3b8',rowA:'#11768c',rowB:'#21a9bc'},
  {badge:'#e02832',rowA:'#9b161e',rowB:'#d6262f'},
  {badge:'#3b68e8',rowA:'#182e78',rowB:'#254eb8'},
  {badge:'#f08c24',rowA:'#a81e18',rowB:'#dc3122'},
  {badge:'#d91e2a',rowA:'#b5550f',rowB:'#e47d17'}
]
