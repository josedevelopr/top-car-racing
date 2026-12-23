import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CARS,validateCars,carIndex,nextCar,garage,shellOf,SHELLS} from '../src/cars/registry.js'
import {defineVariant} from '../src/cars/variant.js'
import {Drive} from '../src/drive.js'

const [corsa,falco,strale]=CARS

test('A variant changes only what it declares and shares its base body',()=>{
  const car=defineVariant(corsa,{id:'x',chassis:{drive:0}})
  assert.equal(car.chassis.drive,0)
  assert.equal(car.chassis.wb,corsa.chassis.wb)
  assert.equal(car.shell,corsa.shell)
  assert.equal(corsa.chassis.drive,.34)
})
test('The registry rejects duplicates, unknown bodies and missing base cars',()=>{
  assert.throws(()=>validateCars([corsa,falco,strale,corsa]),/duplicate/)
  assert.throws(()=>validateCars([corsa,falco,strale,{...corsa,id:'y',shell:SHELLS}]),/shell/)
  assert.throws(()=>validateCars([corsa,falco]),/cannot be removed/)
})
test('The garage steps through every visible car',()=>{
  let id=garage[0]
  for(const next of [...garage.slice(1),garage[0]]){id=nextCar(id,1);assert.equal(id,next)}
})
function launch(id){
  const s=new Drive(()=>{})
  s.trafficEnabled=false;s.select(carIndex(id));s.reset(0)
  for(let i=0;i<600;i++)s.tick({throttle:1,brake:0,turn:0,hand:0})
  return s
}
test('Every registered car drives, and the drift style behaves unlike its base',()=>{
  for(const car of CARS){
    const s=launch(car.id)
    assert(s.d>20&&Number.isFinite(s.vel),car.id)
  }
  assert.notEqual(launch('corsa-drift').vel,launch('corsa').vel)
  assert.equal(shellOf(carIndex('corsa-drift')),shellOf(carIndex('corsa')))
})
