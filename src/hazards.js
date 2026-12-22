// Obstáculos y potenciadores de circuito (rocas, nitro y escudo), con el mismo
// efecto para el jugador y los rivales. Sin datos en el mapa no hace nada.
import {activeMap as map} from './maps/registry.js'
import {STAGE,clamp} from './route.js'
import {lineup} from './motor.js'

export const rocks=map.rocks??[]
export const pickups=map.pickups??[]
export const armed=rocks.length>0||pickups.length>0
export const BOOST=2.6,SHIELD=8,CHARGES=2

export function resetHazards(s){
  s.boost=0;s.nitro=0;s.shield=0;s.lastRock=-1;s.taken=new Set()
}
// Un potenciador o una roca se puede usar una vez por vuelta.
export const hazardKey=(d,i)=>Math.floor(d/STAGE)*64+i

/** Se llama en cada paso de física, tras mover el auto. */
export function stepHazards(s,control,dt){
  if(!armed)return
  s.boost=Math.max(0,s.boost-dt)
  s.shield=Math.max(0,s.shield-dt)
  if(control?.boost&&s.nitro>0&&s.boost<=0&&!s.wrecked){
    s.nitro--
    s.boost=BOOST
    s.event('nitro')
  }
  // Están en la vía principal (Ruta A); el túnel va por otro lado.
  if(s.alt)return
  const u=((s.d%STAGE)+STAGE)%STAGE
  for(let i=0;i<pickups.length;i++){
    const p=pickups[i]
    if(Math.abs(u-p.s)>2.8||Math.abs(s.l-p.l)>2)continue
    const key=hazardKey(s.d,i)
    if(s.taken.has(key))continue
    s.taken.add(key)
    if(p.kind==='shield')s.shield=SHIELD
    else s.nitro=Math.min(CHARGES,s.nitro+1)
    s.event('pickup',p.kind)
  }
  const edge=lineup[s.carId].edge
  for(let i=0;i<rocks.length;i++){
    const r=rocks[i]
    if(Math.abs(u-r.s)>r.r+2.1||Math.abs(s.l-r.l)>r.r+edge)continue
    const key=hazardKey(s.d,i)
    if(s.lastRock===key)continue
    s.lastRock=key
    if(s.shield>0){s.event('rock',{blocked:true});continue}
    // Frena en seco y empuja hacia fuera, sin volcar ni destrozar el auto.
    const side=s.l>=r.l?1:-1,speed=Math.abs(s.vel)
    s.vel*=.6
    s.sideVel+=side*clamp(speed*.07,.8,3.2)
    s.rot+=side*clamp(speed*.012,.1,.5)
    s.damage=Math.max(s.damage,.45)
    s.bodyWear+=(1-s.bodyWear)*.04
    s.event('rock',{blocked:false,side,speed})
  }
}
