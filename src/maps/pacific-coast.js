// M01 Pacific Coast (Ruta A). Circuito cerrado: cada sector es una vuelta.
// El trazado vive en pacific-coast/track-def.js (generado, ver tools/m01/);
// de ahí salen la línea central, el ancho, el peralte y los muros.
import {PACIFIC_COAST as track} from './pacific-coast/track-def.js'
import scenery from './pacific-coast/scenery.js'
import {profileAt,shoulderAt} from './profile.js'

const lap=2517
// La línea de meta queda por delante de la parrilla, como en las referencias.
const line=44
const wrap=d=>(((d/lap)%1)+1)%1
const half=d=>profileAt(track.widthProfile,wrap(d),'width',track.width)/2

export default {
  id:'pacific-coast',
  name:'Pacific Coast',
  place:'Costa del Pacífico',
  finishName:'Meta',
  length:lap*3+line,
  stage:lap,
  line,
  // Parrilla 3×4 de la especificación: 4,5 m entre columnas y 8,5 m entre filas.
  grid:{front:36,columns:3,lateral:track.startGrid.lateral,spacing:track.startGrid.spacing},
  loop:{lap,points:track.controlPoints.map(p=>[p.x,p.y,p.z])},
  // En la simulación el costado derecho es positivo y en el TrackDef lo es el
  // izquierdo, así que los lados y el signo del peralte se invierten.
  road:{
    half,
    rail:(d,side)=>half(d)+shoulderAt(track,wrap(d),-side)+.2,
    bank:d=>-profileAt(track.bankingProfile,wrap(d),'percent',0)/100
  },
  // Qué dibuja el mundo y qué no existe en un circuito.
  // Los rombos pintados en la calzada (props pickup-*) son los potenciadores:
  // misma posición, con el lateral ya en la convención de la simulación.
  pickups:[...track.props.filter(p=>p.kind.startsWith('pickup')).map(p=>({
    kind:p.kind.endsWith('shield')?'shield':'nitro',s:p.at*lap,l:-(p.offset??0)
  })),{kind:'recovery',s:lap*.62,l:2.4}],
  world:'circuit',
  dry:true,
  traffic:false,
  circuit:track,
  scenery,
  sections:[1,2,3].map(n=>({name:'Vuelta '+n,label:'Costa',start:lap*(n-1)})),
  elevation:[],tunnels:[],bridges:[],towns:[],creeks:[],forests:[]
}
