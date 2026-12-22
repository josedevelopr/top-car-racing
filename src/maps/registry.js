// Única lista de mapas. Ver README.md.
import passoSera from './passo-sera.js'

export function validateMap(map){
  const fail=why=>{throw Error('Map '+map.id+': '+why)}
  if(!map.id||!(map.length>0)||!(map.stage>0))fail('missing id, length or stage')
  if(map.sections.length*map.stage!==map.length)fail('sections must cover the whole length')
  for(const key of ['elevation','sections','tunnels','bridges','towns','creeks','forests'])
    if(!Array.isArray(map[key]))fail('missing '+key)
  for(const key of ['elevation'])
    map[key].forEach((node,i)=>{if(i&&node[0]<=map[key][i-1][0])fail(key+' must increase with distance')})
  return map
}

export const MAPS=[passoSera].map(validateMap)
// La ruta se precalcula al importar, así que el mapa se elige aquí.
export const activeMap=MAPS[0]
