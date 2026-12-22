// Perfil declarativo por fracción de vuelta: [{at, <key>}], cíclico y suave.
// Lo comparten la física (ancho y peralte) y el dibujo del circuito.
const ease=t=>t*t*(3-2*t)

export function profileAt(profile,u,key,fallback){
  if(!profile||profile.length===0)return fallback
  if(profile.length===1)return profile[0][key]
  const n=profile.length
  let i=n-1
  for(let k=0;k<n;k++)if(profile[k].at<=u)i=k
  const a=profile[i],b=profile[(i+1)%n]
  const span=(((b.at-a.at)%1)+1)%1||1
  const t=Math.min(1,Math.max(0,((((u-a.at)%1)+1)%1)/span))
  return a[key]+(b[key]-a[key])*ease(t)
}

// Berma entre el asfalto y el muro, por lado (+1 izquierda, -1 derecha, como
// en el TrackDef). Las zonas de escape entran y salen en rampa, sin escalón.
export function shoulderAt(def,u,side){
  const base=def.shoulder?.width??0,ramp=12/def.targetLength
  let width=base
  for(const zone of def.escapes??[]){
    if(zone.side!==0&&zone.side!==side)continue
    const t=Math.min(u-zone.from,zone.to-u)/ramp
    if(t>0)width=base+(zone.width-base)*ease(Math.min(1,t))
  }
  return width
}
