// Huella de la geometría de la ruta activa: cambia si cambia cualquier muestra o zona.
import {createHash} from 'node:crypto'
import * as r from '../src/route.js'
export function routePrint(){
  const h=createHash('sha256')
  const num=v=>h.update(v.toFixed(6)+';')
  for(let d=-200;d<=r.LENGTH+200;d+=7){
    for(const f of [r.heading,r.grade,r.altitude,r.curve,r.bank])num(f(d))
    for(const l of [-90,-20,0,12,60])num(r.terrainHeight(d,l))
    const p=r.roadPoint(d,2);num(p.x);num(p.y);num(p.z)
  }
  h.update(JSON.stringify([r.sections,r.tunnels,r.bridges,r.towns,r.creeks,r.forests,r.finishName,r.LENGTH,r.STAGE]))
  return h.digest('hex')
}
