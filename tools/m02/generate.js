// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Genera src/maps/red-canyon/track-def.js (TrackDef del M02) desde
 * tools/m02/layout.js. Uso: `npm run gen:m02`. El archivo generado es DATOS
 * puros: para cambiar trazado, cota, anchos, superficies, rocas o potenciadores
 * se edita este generador, no el archivo de datos.
 *
 * Convención lateral: la de la simulación (l>0 = derecha del sentido de marcha).
 */
import {mkdirSync,writeFileSync} from 'node:fs'
import {layout,pointAt,TUNNEL_M,BRIDGE_X,START_PX} from './layout.js'

const {k,main,branch,split,merge}=layout()
const problems=[...main.warn,...branch.warn]
if(problems.length)throw new Error('layout inválido: '+problems.join('; '))
const L=main.L,m=main.marks
const f=s=>+((((s%L)+L)%L)/L).toFixed(5)
const round=v=>+v.toFixed(2)
const seg=id=>main.segs.find(q=>q.id===id)
const wx=px=>(px-START_PX.x)/k
/** Distancia sobre la vuelta donde un tramo cruza una x del plano. */
function atX(path,px,from,to){
  const x=wx(px)
  let best=from,score=Infinity
  for(let s=from;s<=to;s+=.5){const d=Math.abs(pointAt(path,s).x-x);if(d<score){score=d;best=s}}
  return best
}

// -------------------------------------------------------------------- relieve
const bridge=[atX(main,BRIDGE_X[0],m['u2:out'],m['br:in']),atX(main,BRIDGE_X[1],m['u2:out'],m['br:in'])]
const hpIn=m['hp:in'],hpOut=m['hp:out']
const ANCHORS=[
  [0,0],[m['silo:in'],.5],[split,1.5],[m['a1:mid'],6],[m['a2:out'],8],
  [merge,6],[merge+26,5.4],[merge+176,-11],          // bajada del -11 %
  [m['s3:out'],-12.6],[m['u1:in'],-13.4],[m['u2:out'],-14],
  [bridge[0],-12.4],[bridge[1],-12.4],               // tablero del puente, plano
  [m['br:out'],-11],[m['final:in'],-4],[m['final:out'],-1],[L,0]
].sort((a,b)=>a[0]-b[0])
const anchorY=s=>{
  let i=0
  while(i<ANCHORS.length-2&&ANCHORS[i+1][0]<=s)i++
  const [s0,y0]=ANCHORS[i],[s1,y1]=ANCHORS[i+1]
  return y0+(y1-y0)*Math.min(1,Math.max(0,(s-s0)/(s1-s0||1)))
}
// Media móvil cerrada: redondea los cambios de pendiente sin pasar del 11 %.
const STEP=1,N=Math.round(L/STEP),SPAN=9
const raw=Array.from({length:N},(_,i)=>anchorY(i*L/N))
const smooth=raw.map((_,i)=>{let sum=0;for(let d=-SPAN;d<=SPAN;d++)sum+=raw[(i+d+N)%N];return sum/(2*SPAN+1)})
const heightAt=s=>{const u=((s%L)+L)%L/L*N,i=Math.floor(u),t=u-i;return smooth[i%N]*(1-t)+smooth[(i+1)%N]*t}
let steepest=0
for(let s=0;s<L;s+=4)steepest=Math.max(steepest,Math.abs(heightAt(s+4)-heightAt(s))/4)

const controlPoints=main.pts.slice(0,-1).map(p=>({x:round(p.x),y:round(heightAt(p.s)),z:round(p.z)}))

// Ruta B: la galería sube suave de la bifurcación a la convergencia.
const y0=heightAt(split),y1=heightAt(merge)
const ease=t=>t*t*(3-2*t)
const branchPoints=[]
const count=Math.round(branch.L/7)
for(let i=0;i<=count;i++){
  const s=branch.L*i/count,p=pointAt(branch,s)
  const t=Math.min(1,Math.max(0,(s-90)/(branch.L-180)))
  branchPoints.push({x:round(p.x),y:round(y0+(y1-y0)*ease(t)),z:round(p.z)})
}
const tunnel={from:TUNNEL_M[0],to:TUNNEL_M[1]}

// ------------------------------------------------------------ ancho y peralte
const widthProfile=[
  [0,19],[m['silo:in']-55,19],[m['silo:in'],17],[split,15.5],[split+45,14.5],
  [merge-30,14.5],[merge+20,14],[hpIn-28,12.6],[hpIn-6,12],[hpOut+10,12],
  [m['s3:in']-10,12.2],[m['s3:out']+20,13],[m['u1:in'],14],[bridge[1],14],
  [m['br:out']+40,15],[m['final:in'],16],[m['final:out']+10,19],[L-1,19]
].map(([s,width])=>({at:f(s),width})).sort((a,b)=>a.at-b.at)
const arc=(id,percent)=>{const g=seg(id),sign=Math.sign(g.turn)
  return [{at:f(g.from-22),percent:0},{at:f(g.from+12),percent:percent*sign},{at:f(g.to-12),percent:percent*sign},{at:f(g.to+22),percent:0}]}
// Peralte: + inclina hacia el interior de la curva (a la derecha si gira a la derecha).
const bankingProfile=[{at:0,percent:0},...arc('silo',3),...arc('final',5)].sort((a,b)=>a.at-b.at)

// -------------------------------------------------------- pianos, berma, escape
// side: −1 izquierda, +1 derecha (0 = ambos). El interior de un giro a la derecha es +1.
const inside=id=>Math.sign(seg(id).turn)
const curb=(id,side=null,lead=6)=>({from:f(seg(id).from-lead),to:f(seg(id).to+lead),side:side??inside(id),color:'red'})
const curbs=[curb('silo'),curb('a1'),curb('a3'),curb('hp',0,26),curb('s3',0,10),curb('u1'),curb('u2'),
  curb('br'),curb('final'),curb('final',-inside('final'))]
const escapes=[
  {from:f(seg('silo').from),to:f(seg('silo').to),side:-inside('silo'),width:6},
  {from:f(hpIn-20),to:f(hpOut+34),side:-inside('hp'),width:5},
  {from:f(seg('s3').from-10),to:f(seg('s3').to+14),side:-inside('s3'),width:6.5},
  {from:f(seg('u1').from-8),to:f(seg('u2').to+8),side:-inside('u1'),width:6},
  {from:f(seg('final').from),to:f(seg('final').to),side:-inside('final'),width:8}
]
// Puente: sin berma, los pretiles van pegados a los 14 m.
const shoulderCuts=[{from:f(bridge[0]-14),to:f(bridge[1]+14),width:.35}]

// ----------------------------------------------------------------- superficies
const nose=split+95 // donde los dos caminos ya son independientes
const dirtStart=nose-30,dirtEnd=bridge[0]-92
const surfaces=[
  {from:0,to:f(dirtStart),surface:'asphalt'},
  {from:f(dirtStart),to:f(dirtEnd),surface:'dirt'},
  {from:f(dirtEnd),to:1,surface:'asphalt'}
]

// ------------------------------------------------ rocas y potenciadores (S2 A)
const rock=(s,l,r)=>({s:round(s),l,r})
const rocks=[rock(628,-5.3,.75),rock(655,-5.6,.55),rock(692,-5.1,.65),rock(731,-5.5,.7),
  rock(1012,-5.2,.6),rock(1041,-5.5,.75)]
const pickups=[
  {kind:'shield',s:592,l:-4.6},
  {kind:'nitro',s:975,l:-3.4},
  {kind:'nitro',s:1248,l:3.2},
  // El atajo también repone: un nitro a la salida del túnel (metros de ramal).
  {kind:'nitro',alt:1,m:340,l:0},
  {kind:'nitro',s:round(bridge[1]+28),l:0},
  {kind:'recovery',s:1720,l:2.6},
  {kind:'nitro',s:300,l:-2.6},
  {kind:'shield',s:2050,l:3.4},
  {kind:'recovery',alt:1,m:600,l:0},
  {kind:'recovery',s:2620,l:-2.8}
]

// ------------------------------------------------------------ puntos de control
// Orden de vuelta (la especificación tiene CP5 y CP6 intercambiados).
const gates=[
  {id:'CP1',at:f(40),route:'shared'},
  {id:'CP2',at:f(split-6),route:'shared'},
  {id:'CP3',at:f(split+(merge-split)*.5),route:'b',branch:'route-b'},
  {id:'CP4',at:f(split+110),route:'a'},
  {id:'CP5',at:f(merge+18),route:'shared'},
  {id:'CP6',at:f((hpIn+hpOut)/2),route:'shared'},
  {id:'CP7',at:f(m['u1:in']),route:'shared'},
  {id:'CP8',at:f(dirtEnd),route:'shared'},
  {id:'CP9',at:f(bridge[0]),route:'shared'},
  {id:'CP10',at:f(m['final:in']-10),route:'shared'}
]

const def={
  id:'red-canyon',name:'Red Canyon',closed:true,width:14.5,
  targetLength:Math.round(L),lap:round(L),controlPoints,widthProfile,bankingProfile,
  shoulder:{width:2.25},shoulderCuts,curbs,escapes,surfaces,
  branches:[{id:'route-b',controlPoints:branchPoints,splitAt:f(split),mergeAt:f(merge),
    split:round(split),merge:round(merge),length:round(branch.L),width:11,surface:'tunnel',tunnel}],
  bridge:{from:round(bridge[0]),to:round(bridge[1])},
  dirt:{from:round(dirtStart),to:round(dirtEnd)},
  rocks,pickups,gates,
  marks:Object.fromEntries(Object.entries(m).map(([key,v])=>[key,round(v)])),
  startGrid:{rows:4,columns:3,spacing:8.5,lateral:4.5}
}
const header=`/**
 * Mapa 02 — Red Canyon (Blueprint A). GENERADO por tools/m02/generate.js a partir
 * de tools/m02/layout.js (trazado sobre el plano): no editar a mano.
 * Especificación: docs/mapas/M02/M02_track_spec_red_canyon_blueprint_a.md.
 * Vuelta de ${L.toFixed(0)} m por la Ruta A; la Ruta B (túnel) mide
 * ${branch.L.toFixed(0)} m frente a ${(merge-split).toFixed(0)} m de cañón.
 */
`
mkdirSync(new URL('../../src/maps/red-canyon/',import.meta.url),{recursive:true})
writeFileSync(new URL('../../src/maps/red-canyon/track-def.js',import.meta.url),
  `${header}export const RED_CANYON=${JSON.stringify(def)};\n`)
console.log(`track-def.js: ${controlPoints.length} puntos, L=${L.toFixed(1)} m, A ${(merge-split).toFixed(0)} m, B ${branch.L.toFixed(0)} m,`+
  ` pendiente máx ${(steepest*100).toFixed(1)} %, puente ${bridge.map(v=>v.toFixed(0))}, túnel ${tunnel.from}-${tunnel.to}, tierra ${dirtStart.toFixed(0)}-${dirtEnd.toFixed(0)}`)
