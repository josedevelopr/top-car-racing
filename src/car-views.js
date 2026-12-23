// Los autos que no conduce el jugador (tráfico, rivales y el compañero de un
// viaje a dos). Lo comparten todos los mundos: `view` es el renderer.
import * as T from 'three'
import {common} from './light.js'
import {Motor} from './motor.js'
import {shellOf} from './cars/registry.js'
import {fleetKey} from './fleet.js'
import {setCoat} from './patina.js'
import {crown,roadOf} from './route.js'
import {attachNitroFx} from './nitro-fx.js'

const V=T.Vector3

// A second driver has the same bodywork and deformation mesh as the
// local car. Both can select the same model: their paint, wheel frames,
// glass and damage must still be independent. Reuse prepared geometry.
function partnerCar(view,t){
  const id=t.id,shell=shellOf(id)
  if(!view.data[shell]){
    if(!t.requested){
      t.requested=true
      view.model(shell).catch(()=>{}) // retain the small model on a failed transfer
    }
    return null
  }
  if(!view.partners.has(id)){
    const own={...view.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
    const car=new Motor(view.data[shell],own,common,t.tint,view.data[0])
    car.params.surfaceTag.value=.78
    view.partners.set(id,car)
  }
  return view.partners.get(id)
}

export function syncTraffic(view,s,orbit,shutter=false){
  const cars=view.trafficPool,lights=view.u.cars.value,axes=view.u.axes.value
  const list=s.nearby??[]
  const back=view.look.enabled||view.incident?278:view.camIndex===4?146:26
  const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
  for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
    if(car.data.lite)view.standby[car.data.variant??t.id].push(car)
    car.removeFromParent()
    cars.delete(t)
  }
  let count=0
  for(const t of list){
    if(!visible(t))continue
    let car=cars.get(t)
    const partner=t.remote?partnerCar(view,t):null
    if(partner&&car?.data.lite&&!car.panelDamage){
      car.removeFromParent()
      view.standby[t.id].push(car)
      car=null
    }
    if(!car){
      const index=fleetKey(t)
      car=partner||view.standby[index].pop()||new Motor(view.trafficData[index],view.u,common,t.tint)
      car.setPaint(t.tint)
      car.traverse(o=>o.layers.set(5))
      view.scene.add(car)
      cars.set(t,car)
    }
    const road=roadOf(t),a=road.heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
    road.roadPoint(t.d,t.l,-crown*t.l*t.l+.009,car.position)
    car.rotation.set(Math.atan(road.grade(t.d))*t.sign,-a,Math.atan(road.bank(t.d))*t.sign,'YXZ')
    if(!car.data.lite){
      car.params.playerPos.value.copy(car.position)
      car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
      car.params.odometer.value=t.d
      setCoat(car.params,s)
      car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
    }
    car.poseTraffic(t,view.u.lampsOn.value,shutter)
    // Los rivales de circuito también queman nitro a la vista.
    attachNitroFx(car,5).update(t.boost??0,s.time)
    car.updateMatrixWorld()
    if(count<lights.length){
      view.localCars[count]=car
      lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
      axes[count].set(Math.sin(a),0,-Math.cos(a))
      count++
    }
  }
  view.localCars.length=count
  while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
}
