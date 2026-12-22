// Única lista de mapas. Ver README.md.
import passoSera from './passo-sera.js'
import pacificCoast from './pacific-coast.js'

export function validateMap(map){
  const fail=why=>{throw Error('Map '+map.id+': '+why)}
  if(!map.id||!(map.length>0)||!(map.stage>0))fail('missing id, length or stage')
  if(map.sections.length*map.stage!==map.length)fail('sections must cover the whole length')
  for(const key of ['elevation','sections','tunnels','bridges','towns','creeks','forests'])
    if(!Array.isArray(map[key]))fail('missing '+key)
  for(const key of ['elevation'])
    map[key].forEach((node,i)=>{if(i&&node[0]<=map[key][i-1][0])fail(key+' must increase with distance')})
  if(map.loop&&(map.loop.lap!==map.stage||!(map.loop.points?.length>3)))fail('a loop needs points and one section per lap')
  return map
}

export const MAPS=[passoSera,pacificCoast].map(validateMap)
// La ruta se precalcula al importar. En el navegador siempre es Passo Sera: el
// M01 aún no tiene mundo dibujado, así que solo se elige en Node (TCR_MAP).
export const activeMap=MAPS.find(map=>map.id===globalThis.process?.env?.TCR_MAP)??MAPS[0]
