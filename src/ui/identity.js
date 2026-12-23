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

// Clean side-3/4 silhouette SVG for bottom Garage carousel cards (zero duplicate IDs).
export function carCardSvg(carId,colorHex='#c81d25'){
  const shell=shellOf(carId)
  // 0: modern GT coupe (Corsa), 1: low mid-engine exotic (Falco), 2: classic wedge rally (Strale)
  if(shell===1){
    return '<svg class="carThumb" viewBox="0 0 180 78" aria-hidden="true">'+
      '<ellipse cx="90" cy="67" rx="74" ry="6" fill="#00000066"/>'+
      '<path d="M18 52 24 38 56 32 82 20 124 21 150 34 166 41 168 54 152 57H26Z" fill="'+colorHex+'" stroke="#ffffff26" stroke-width="1.2"/>'+
      '<path d="M62 33 84 22.5 119 23.5 135 33Z" fill="#0d111a" stroke="#ffffff33" stroke-width="1"/>'+
      '<path d="M84 22.5 96 33" stroke="#ffffff24" stroke-width="1.2"/>'+
      '<path d="M16 40 28 38 30 43 18 44Z" fill="#181b24"/>'+
      '<path d="M154 41 165 44 163 48 151 45Z" fill="#ffd9a8"/>'+
      '<path d="M22 44 33 44 32 47 21 47Z" fill="#ff2c2c"/>'+
      '<path d="M56 46 128 45 124 51 60 51Z" fill="#00000044"/>'+
      '<circle cx="48" cy="56" r="12.5" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
      '<circle cx="48" cy="56" r="7" fill="#6f7887"/><circle cx="48" cy="56" r="3" fill="#151923"/>'+
      '<circle cx="136" cy="56" r="12.5" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
      '<circle cx="136" cy="56" r="7" fill="#6f7887"/><circle cx="136" cy="56" r="3" fill="#151923"/>'+
      '</svg>'
  }
  if(shell===2){
    return '<svg class="carThumb" viewBox="0 0 180 78" aria-hidden="true">'+
      '<ellipse cx="90" cy="67" rx="72" ry="6" fill="#00000066"/>'+
      '<path d="M20 53 24 34 48 31 66 20 116 20 140 33 163 39 164 53 150 56H28Z" fill="'+colorHex+'" stroke="#ffffff26" stroke-width="1.2"/>'+
      '<path d="M54 32 69 22 113 22 132 33Z" fill="#0d111a" stroke="#ffffff33" stroke-width="1"/>'+
      '<path d="M90 22v11" stroke="#ffffff24" stroke-width="1.4"/>'+
      '<path d="M18 33 32 30 33 34 19 36Z" fill="#11141c"/>'+
      '<rect x="155" y="40" width="8" height="5" rx="1" fill="#ffe6b5"/>'+
      '<rect x="21" y="39" width="7" height="6" rx="1" fill="#ff2c2c"/>'+
      '<path d="M38 48h104v3H38z" fill="#ffffff28"/>'+
      '<circle cx="50" cy="55" r="12" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
      '<circle cx="50" cy="55" r="6.8" fill="#c7cbd4"/><circle cx="50" cy="55" r="3" fill="#181c24"/>'+
      '<circle cx="134" cy="55" r="12" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
      '<circle cx="134" cy="55" r="6.8" fill="#c7cbd4"/><circle cx="134" cy="55" r="3" fill="#181c24"/>'+
      '</svg>'
  }
  // Shell 0 (Corsa GT / Drift) and default sports coupe
  return '<svg class="carThumb" viewBox="0 0 180 78" aria-hidden="true">'+
    '<ellipse cx="90" cy="67" rx="73" ry="6" fill="#00000066"/>'+
    '<path d="M18 52 24 37 46 33 72 21 114 21 142 33 165 40 166 54 150 56H28Z" fill="'+colorHex+'" stroke="#ffffff26" stroke-width="1.2"/>'+
    '<path d="M55 34 74 23.5 112 23.5 134 34Z" fill="#0d111a" stroke="#ffffff33" stroke-width="1"/>'+
    '<path d="M94 23.5 92 34" stroke="#ffffff24" stroke-width="1.3"/>'+
    '<path d="M16 34 31 32 32 36 18 38Z" fill="#141822"/>'+
    '<path d="M153 40 164 43 162 47 151 44Z" fill="#e8f3ff"/>'+
    '<path d="M22 41 32 41 31 45 21 45Z" fill="#ff2c2c"/>'+
    '<path d="M46 47h88v3H46z" fill="#00000044"/>'+
    '<circle cx="49" cy="55" r="12.2" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
    '<circle cx="49" cy="55" r="7" fill="#8892a3"/><circle cx="49" cy="55" r="3" fill="#151923"/>'+
    '<circle cx="135" cy="55" r="12.2" fill="#11141c" stroke="#2c3342" stroke-width="2"/>'+
    '<circle cx="135" cy="55" r="7" fill="#8892a3"/><circle cx="135" cy="55" r="3" fill="#151923"/>'+
    '</svg>'
}

// Top-down race car SVG facing right, matching the post-race standings rows.
export function carTopDownSvg(carId,colorHex='#c81d25'){
  const shell=shellOf(carId)
  const wing=shell===1?'<rect x="6" y="10" width="7" height="44" rx="2" fill="#12151e" stroke="#ffffff28" stroke-width="1"/>'
    :'<rect x="7" y="12" width="6" height="40" rx="2" fill="#141720" stroke="#ffffff24" stroke-width="1"/>'
  return '<svg class="topCar" viewBox="0 0 156 64" aria-hidden="true">'+
    '<rect x="14" y="9" width="132" height="46" rx="18" fill="#00000055" transform="translate(0 3)"/>'+
    // Wheels peeking slightly at fenders
    '<rect x="28" y="6" width="24" height="6" rx="2.5" fill="#101218"/>'+
    '<rect x="28" y="52" width="24" height="6" rx="2.5" fill="#101218"/>'+
    '<rect x="102" y="6" width="24" height="6" rx="2.5" fill="#101218"/>'+
    '<rect x="102" y="52" width="24" height="6" rx="2.5" fill="#101218"/>'+
    // Main chassis body
    '<path d="M16 14 C16 10 24 8 38 8 H118 C134 8 146 13 148 22 V42 C146 51 134 56 118 56 H38 C24 56 16 54 16 50 Z" fill="'+colorHex+'" stroke="#0a0c12" stroke-width="1.6"/>'+
    // Subtle racing hood & roof stripes
    '<rect x="18" y="25" width="128" height="5" fill="#00000033"/>'+
    '<rect x="18" y="34" width="128" height="5" fill="#00000033"/>'+
    // Hood vent / splitter detail
    '<path d="M116 20 L132 22 V42 L116 44 Z" fill="#00000038"/>'+
    // Cabin glass (windshield + rear glass)
    '<path d="M40 16 H96 L112 20 V44 L96 48 H40 L32 42 V22 Z" fill="#121722" stroke="#ffffff2c" stroke-width="1"/>'+
    // Roof panel tinted with car color
    '<path d="M52 19 H88 L93 23 V41 L88 45 H52 L48 41 V23 Z" fill="'+colorHex+'" opacity="0.88"/>'+
    '<rect x="56" y="29" width="24" height="6" rx="2" fill="#00000035"/>'+
    // Side mirrors
    '<rect x="92" y="4" width="8" height="5" rx="2" fill="'+colorHex+'" stroke="#00000066" stroke-width="1"/>'+
    '<rect x="92" y="55" width="8" height="5" rx="2" fill="'+colorHex+'" stroke="#00000066" stroke-width="1"/>'+
    // Headlights & brake lamps
    '<path d="M141 13 L147 17 V23 L141 21 Z" fill="#eef6ff" opacity="0.92"/>'+
    '<path d="M141 51 L147 47 V41 L141 43 Z" fill="#eef6ff" opacity="0.92"/>'+
    '<rect x="14" y="13" width="4" height="10" rx="1" fill="#ff2a2a"/>'+
    '<rect x="14" y="41" width="4" height="10" rx="1" fill="#ff2a2a"/>'+
    wing+
    '</svg>'
}

// Original fictional motorsport team crests (no third-party trademarks).
export function teamBadgeSvg(slot=0){
  const i=((slot%6)+6)%6
  const badges=[
    // 0: Rally Gold Hex Shield
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<polygon points="22,3 38,11 38,31 22,41 6,31 6,11" fill="#171923" stroke="#f0c24b" stroke-width="2.2"/>'+
      '<path d="M11 21h22v7H11z" fill="#f0c24b"/>'+
      '<path d="M14 14l8-4 8 4-3 5H17z" fill="#e63946"/>'+
      '<text x="22" y="26.5" text-anchor="middle" font-size="6.4" font-weight="800" fill="#13151d" font-family="Bahnschrift,Arial,sans-serif">APEX</text>'+
      '</svg>',
    // 1: Silver Laurel Motorsport Emblem
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<circle cx="22" cy="22" r="18" fill="#121824" stroke="#8ad8ec" stroke-width="2"/>'+
      '<circle cx="22" cy="22" r="12" fill="none" stroke="#8ad8ec" stroke-width="1.2" stroke-dasharray="3 2"/>'+
      '<path d="M14 17h16l-3 11H17z" fill="#8ad8ec"/>'+
      '<text x="22" y="25" text-anchor="middle" font-size="6.8" font-weight="800" fill="#0f1520" font-family="Bahnschrift,Arial,sans-serif">VEL</text>'+
      '</svg>',
    // 2: Crimson Racing Shield
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<path d="M7 8h30v17c0 8-7 13-15 16-8-3-15-8-15-16Z" fill="#9f1620" stroke="#f4f4f2" stroke-width="2"/>'+
      '<path d="M11 15h22v8H11z" fill="#14141c"/>'+
      '<text x="22" y="21.4" text-anchor="middle" font-size="5.6" font-weight="800" fill="#ffffff" font-family="Bahnschrift,Arial,sans-serif">CORSE</text>'+
      '<path d="M16 28h12l-6 6z" fill="#f4f4f2"/>'+
      '</svg>',
    // 3: Indigo Checkered Crest
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<path d="M8 7h28v18l-14 14-14-14Z" fill="#1e2f7a" stroke="#e4ebff" stroke-width="2"/>'+
      '<rect x="12" y="10" width="5" height="5" fill="#fff"/><rect x="22" y="10" width="5" height="5" fill="#fff"/>'+
      '<rect x="17" y="15" width="5" height="5" fill="#fff"/><rect x="27" y="15" width="5" height="5" fill="#fff"/>'+
      '<rect x="10" y="22" width="24" height="7" fill="#e62b35"/>'+
      '<text x="22" y="27.5" text-anchor="middle" font-size="5.4" font-weight="800" fill="#fff" font-family="Bahnschrift,Arial,sans-serif">RACING</text>'+
      '</svg>',
    // 4: Amber Winged Crest
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<path d="M4 16l11 3 7-7 7 7 11-3-6 12-12 7-12-7Z" fill="#1a1816" stroke="#f5a623" stroke-width="2"/>'+
      '<polygon points="22,12 28,23 22,31 16,23" fill="#f5a623"/>'+
      '<circle cx="22" cy="22" r="3" fill="#1a1816"/>'+
      '</svg>',
    // 5: Speed Bolt Emblem
    '<svg class="teamBadge" viewBox="0 0 44 44" aria-hidden="true">'+
      '<polygon points="6,14 38,8 34,30 10,36" fill="#141826" stroke="#ff424c" stroke-width="2"/>'+
      '<path d="M12 23h20l-2 5H10z" fill="#ff424c"/>'+
      '<text x="22" y="21" text-anchor="middle" font-size="6.4" font-weight="800" fill="#ffffff" font-family="Bahnschrift,Arial,sans-serif">SPEED</text>'+
      '</svg>'
  ]
  return badges[i]
}

// Mini track SVG for map selector cards on the Main Menu.
export function mapPreviewSvg(map){
  const pts=[]
  if(map.loop?.points?.length){
    for(const [x,,z] of map.loop.points)pts.push([x,z])
  }else{
    // Stylized mountain switchback silhouette for point-to-point Passo Sera
    return '<svg class="mapMiniSvg" viewBox="0 0 160 66" aria-hidden="true">'+
      '<path d="M14 54 C30 52 38 36 52 38 C68 40 62 20 82 22 C100 24 96 42 114 36 C128 31 132 14 148 12" fill="none" stroke="#ffffff33" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M14 54 C30 52 38 36 52 38 C68 40 62 20 82 22 C100 24 96 42 114 36 C128 31 132 14 148 12" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>'+
      '<circle cx="14" cy="54" r="3.5" fill="#e62b35"/><circle cx="148" cy="12" r="3.5" fill="#ffffff"/>'+
      '</svg>'
  }
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(const [x,z] of pts){
    if(x<minX)minX=x;if(x>maxX)maxX=x
    if(z<minZ)minZ=z;if(z>maxZ)maxZ=z
  }
  const span=Math.max(maxX-minX,maxZ-minZ,1)
  const scaleX=128/Math.max(maxX-minX,span*0.45)
  const scaleZ=44/Math.max(maxZ-minZ,span*0.45)
  const scale=Math.min(scaleX,scaleZ)
  const ox=80-((minX+maxX)/2)*scale
  const oz=33-((minZ+maxZ)/2)*scale
  const d='M'+pts.map(([x,z])=>(ox+x*scale).toFixed(1)+' '+(oz+z*scale).toFixed(1)).join(' L')+' Z'
  const sx=(ox+pts[0][0]*scale).toFixed(1),sz=(oz+pts[0][1]*scale).toFixed(1)
  return '<svg class="mapMiniSvg" viewBox="0 0 160 66" aria-hidden="true">'+
    '<path d="'+d+'" fill="none" stroke="#ffffff33" stroke-width="6" stroke-linejoin="round"/>'+
    '<path d="'+d+'" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round"/>'+
    '<circle cx="'+sx+'" cy="'+sz+'" r="3.6" fill="#e62b35"/>'+
    '</svg>'
}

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
    const steps=140
    for(let i=0;i<=steps;i++){
      const p=roadPoint(LENGTH*(i/steps),0)
      pts.push([p.x,p.z])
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
  const scale=Math.min((W-padX*2)/Math.max(1,maxX-minX),(H-padY*2)/Math.max(1,maxZ-minZ))
  const cx=W/2-((minX+maxX)/2)*scale
  const cy=H/2-((minZ+maxZ)/2)*scale
  const project=([x,z])=>[cx+x*scale,cy+z*scale]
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
  c.fillStyle='#141229'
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
      c.fillStyle=(row+col)%2===0?'#ffffff':'#141229'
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
