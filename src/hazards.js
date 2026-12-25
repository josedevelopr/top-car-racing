// Obstáculos y potenciadores de circuito (rocas, nitro y escudo), con el mismo
// efecto para el jugador y los rivales. Sin datos en el mapa no hace nada.
import {activeMap as map} from './maps/registry.js'
import {STAGE,clamp,forkRoad} from './route.js'
import {lineup} from './motor.js'
import {newCasing} from './casing.js'

export const rocks=map.rocks??[]
// Un potenciador del ramal se declara por sus metros de ramal (`m`, `alt:1`);
// su distancia de vuelta `s` sale del mapa de progresión del ramal, que es la
// misma coordenada que lleva el auto vaya por donde vaya.
export const pickups=(map.pickups??[]).map(p=>p.alt&&forkRoad?
  {...p,s:forkRoad.split+forkRoad.back(p.m)}:p)
export const armed=rocks.length>0||pickups.length>0
export const BOOST=2.6,SHIELD=8,CHARGES=2

export function resetHazards(s){
  // Se sale con una carga: el Shift tiene que hacer algo desde la primera
  // recta, y los potenciadores de la pista reponen hasta CHARGES.
  s.boost=0;s.nitro=armed?1:0;s.shield=0;s.repairCharges=0;s.lastRock=-1;s.taken=new Set()
}
// Un potenciador o una roca se puede usar una vez por vuelta.
export const hazardKey=(d,i)=>Math.floor(d/STAGE)*64+i

// Reparación completa al 100 %: carrocería, motor, alineación y las
// cuatro llantas con carcasa nueva. La usan el botiquín del jugador y
// la IA rival, para que nadie quede con una llanta reventada eterna.
export function repairCar(s){
  s.damage=0;s.bodyWear=0;s.alignment=0;s.engineDamage=0
  s.tyreDamage=[0,0,0,0];s.incident=null;s.hitTimer=0
  s.scrape=0;s.grinding=0
  if(s.ride){
    for(const w of s.ride.wheels)Object.assign(w,newCasing())
    s.ride.burstMask=0
  }
}

/** Se llama en cada paso de física, tras mover el auto. */
export function stepHazards(s,control,dt){
  if(!armed)return
  s.boost=Math.max(0,s.boost-dt)
  s.shield=Math.max(0,s.shield-dt)
  if(control?.boost&&s.nitro>0&&s.boost<=0&&!s.wrecked&&s.vel>2.5){
    s.nitro--
    s.boost=BOOST
    s.event('nitro')
  }
  const u=((s.d%STAGE)+STAGE)%STAGE
  for(let i=0;i<pickups.length;i++){
    const p=pickups[i]
    // Cada potenciador vive en su camino: el de la Ruta A no se recoge desde
    // el atajo ni al revés, aunque compartan distancia de vuelta.
    if((p.alt?1:0)!==(s.alt?1:0))continue
    if(Math.abs(u-p.s)>2.8||Math.abs(s.l-p.l)>2)continue
    const key=hazardKey(s.d,i)
    if(s.taken.has(key))continue
    s.taken.add(key)
    if(p.kind==='shield')s.shield=SHIELD
    else if(p.kind==='recovery')s.repairCharges=Math.min(1,(s.repairCharges||0)+1)
    else s.nitro=Math.min(CHARGES,s.nitro+1)
    s.event('pickup',p.kind)
  }
  // Las rocas están en la vía principal (Ruta A); el túnel va por otro lado.
  if(s.alt)return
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
