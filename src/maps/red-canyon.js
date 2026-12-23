// M02 Red Canyon (Blueprint A). Circuito cerrado de cañón minero: la vuelta
// principal es la Ruta A (tierra) y `fork` es la Ruta B (túnel de asfalto).
// El trazado vive en red-canyon/track-def.js (generado, ver tools/m02/).
import {RED_CANYON as track} from './red-canyon/track-def.js'
import scenery from './red-canyon/scenery.js'
import {profileAt,shoulderAt} from './profile.js'

const lap=track.lap
// La meta queda por delante de la parrilla, como en las referencias.
const line=44
const wrap=d=>(((d/lap)%1)+1)%1
const half=d=>profileAt(track.widthProfile,wrap(d),'width',track.width)/2
const branch=track.branches[0]

// Agarre relativo al asfalto seco y frenado extra (m/s²) de cada superficie.
const asphalt={grip:1,drag:0,kind:'asphalt'}
const dirt={grip:.78,drag:.16,kind:'dirt'}
const mine={grip:.95,drag:0,kind:'tunnel'}

// En el puente no hay berma: los pretiles van pegados a la calzada. Los lados
// del TrackDef del M02 ya vienen en la convención de la simulación.
function rail(d,side){
  const u=wrap(d)
  let shoulder=shoulderAt(track,u,side)
  for(const cut of track.shoulderCuts){
    const t=Math.min(u-cut.from,cut.to-u)*lap/14
    if(t>0)shoulder+=(cut.width-shoulder)*Math.min(1,t)
  }
  return half(d)+shoulder+.2
}
const inMine=m=>m>branch.tunnel.from-4&&m<branch.tunnel.to+4

export default {
  id:'red-canyon',
  name:'Red Canyon',
  place:'Cañón minero',
  finishName:'Meta',
  length:lap*3+line,
  stage:lap,
  line,
  // Parrilla 3×4: 4,5 m entre columnas y 8,5 m entre filas.
  grid:{front:36,columns:3,lateral:track.startGrid.lateral,spacing:track.startGrid.spacing},
  loop:{lap,points:track.controlPoints.map(p=>[p.x,p.y,p.z])},
  // El peralte positivo inclina hacia dentro de la curva (todas a la derecha).
  road:{
    half,rail,
    bank:d=>-profileAt(track.bankingProfile,wrap(d),'percent',0)/100,
    surface(d){
      const u=wrap(d)*lap
      return u>=track.dirt.from&&u<track.dirt.to?dirt:asphalt
    }
  },
  fork:{
    split:branch.split,
    merge:branch.merge,
    points:branch.controlPoints.map(p=>[p.x,p.y,p.z]),
    half:()=>branch.width/2,
    rail:m=>branch.width/2+(inMine(m)?.7:1.4),
    tunnel:branch.tunnel,
    surface:m=>m>branch.tunnel.from&&m<branch.tunnel.to?mine:asphalt
  },
  rocks:track.rocks,
  pickups:track.pickups,
  // Qué dibuja el mundo y qué no existe en un circuito.
  world:'circuit',
  theme:'canyon',
  dry:true,
  traffic:false,
  circuit:track,
  scenery,
  sections:[1,2,3].map(n=>({name:'Vuelta '+n,label:'Cañón',start:lap*(n-1)})),
  // El puente de hierro suena en sus juntas en cada vuelta.
  bridges:[0,1,2].map(n=>[lap*n+track.bridge.from,lap*n+track.bridge.to]),
  elevation:[],tunnels:[],towns:[],creeks:[],forests:[]
}
