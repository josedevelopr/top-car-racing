// M01 Pacific Coast (Ruta A). Circuito cerrado: cada sector es una vuelta.
// El trazado vive en pacific-coast/track-def.js (generado, ver tools/m01/);
// de ahí salen la línea central, el ancho, el peralte y los muros.
import {PACIFIC_COAST as track} from './pacific-coast/track-def.js'
import {profileAt,shoulderAt} from './profile.js'

const lap=2517
const wrap=d=>(((d/lap)%1)+1)%1
const half=d=>profileAt(track.widthProfile,wrap(d),'width',track.width)/2

export default {
  id:'pacific-coast',
  name:'Pacific Coast',
  place:'Costa del Pacífico',
  finishName:'Meta',
  length:lap*3,
  stage:lap,
  loop:{lap,points:track.controlPoints.map(p=>[p.x,p.y,p.z])},
  // En la simulación el costado derecho es positivo y en el TrackDef lo es el
  // izquierdo, así que los lados y el signo del peralte se invierten.
  road:{
    half,
    rail:(d,side)=>half(d)+shoulderAt(track,wrap(d),-side)+.2,
    bank:d=>-profileAt(track.bankingProfile,wrap(d),'percent',0)/100
  },
  // Qué dibuja el mundo y qué no existe en un circuito.
  world:'circuit',
  dry:true,
  traffic:false,
  circuit:track,
  sections:[1,2,3].map(n=>({name:'Vuelta '+n,label:'Costa',start:lap*(n-1)})),
  elevation:[],tunnels:[],bridges:[],towns:[],creeks:[],forests:[]
}
