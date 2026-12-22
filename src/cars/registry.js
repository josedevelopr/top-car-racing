// Única lista de autos. Ver README.md para agregar, ocultar o quitar.
import corsa from './corsa.js'
import falco from './falco.js'
import strale from './strale.js'
import corsaDrift from './corsa-drift.js'
import hotHatch from './hot-hatch.js'

// Las tres carrocerías que existen hoy (public/models/0..2.car).
export const SHELLS=3

export function validateCars(list){
  const seen=new Set()
  list.forEach((car,i)=>{
    const fail=why=>{throw Error('Car '+(car.id??i)+': '+why)}
    if(!car.id||seen.has(car.id))fail('missing or duplicate id')
    seen.add(car.id)
    if(!(car.shell>=0&&car.shell<SHELLS))fail('unknown shell '+car.shell)
    // El tráfico y los rivales indexan los tres primeros por carrocería.
    if(i<SHELLS&&car.shell!==i)fail('the first '+SHELLS+' entries must be the base cars in shell order')
    for(const key of ['info','chassis','brakes','tyres','hub'])if(!car[key])fail('missing '+key)
  })
  if(list.length<SHELLS)throw Error('The base cars cannot be removed; set hidden:true instead')
  return list
}

export const CARS=validateCars([corsa,falco,strale,corsaDrift,hotHatch])

export const shellOf=id=>CARS[id].shell
export const carIndex=id=>CARS.findIndex(car=>car.id===id)
// Índices que el jugador puede elegir en el garaje.
export const garage=CARS.flatMap((car,i)=>car.hidden?[]:[i])
export function nextCar(id,step){
  const at=Math.max(0,garage.indexOf(id))
  return garage[(at+step+garage.length)%garage.length]
}
