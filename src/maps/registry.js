// Única lista de mapas. Ver README.md.
import passoSera from './passo-sera.js'
import pacificCoast from './pacific-coast.js'
import redCanyon from './red-canyon.js'

export function validateMap(map){
  const fail=why=>{throw Error('Map '+map.id+': '+why)}
  if(!map.id||!(map.length>0)||!(map.stage>0))fail('missing id, length or stage')
  // `line` adelanta la meta respecto a la salida: la parrilla queda detrás.
  if(map.sections.length*map.stage+(map.line??0)!==map.length)fail('sections must cover the whole length')
  for(const key of ['elevation','sections','tunnels','bridges','towns','creeks','forests'])
    if(!Array.isArray(map[key]))fail('missing '+key)
  for(const key of ['elevation'])
    map[key].forEach((node,i)=>{if(i&&node[0]<=map[key][i-1][0])fail(key+' must increase with distance')})
  if(map.loop&&(map.loop.lap!==map.stage||!(map.loop.points?.length>3)))fail('a loop needs points and one section per lap')
  return map
}

export const MAPS=[passoSera,pacificCoast,redCanyon].map(validateMap)
// La ruta se precalcula al importar, así que cambiar de mapa recarga la página:
// ?map=<id> en el navegador y TCR_MAP en Node.
const wanted=globalThis.process?.env?.TCR_MAP??new URLSearchParams(globalThis.location?.search??'').get('map')
export const activeMap=MAPS.find(map=>map.id===wanted)??MAPS[0]
export const circuit=activeMap.world==='circuit'
// Las preferencias son comunes; la mejor vuelta se guarda por mapa.
export const recordKey=id=>id===MAPS[0].id?'best':'best:'+id
