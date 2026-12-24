// Montaje del mundo de circuito. Lo usan el renderer y la prueba de gálibo
// (tests/clearance.test.js), que así revisa exactamente lo que se dibuja.
import * as T from 'three'
import {map} from './frame.js'
import {buildTerrain} from './terrain.js'
import {buildRoad} from './road.js'
import {buildBarriers} from './barriers.js'
import {buildSigns} from './signs.js'
import {buildStructures} from './structures.js'
import {buildRocks} from './rocks.js'
import {buildFlora} from './flora.js'
import {bakeOcclusion} from './occlusion.js'
import {buildPickups} from './pickups.js'

export function buildCircuitWorld({materials,plants,habitat,u,models=null}){
  const {scenery}=map
  const terrain=buildTerrain(materials.ground,scenery)
  const rocks=buildRocks(plants.rock,terrain,scenery,habitat)
  const flora=buildFlora({materials,plants,habitat,terrain,scenery,tops:rocks.tops,u})
  const world=new T.Group()
  world.name=map.title
  const props=buildPickups(materials.glow)
  world.add(terrain.group,buildRoad(materials,scenery),buildBarriers(materials,scenery),
    buildSigns(materials,scenery),buildStructures(materials,terrain,scenery,models),rocks.group,flora.group,props.group)
  bakeOcclusion(world,terrain)
  return {world,terrain,flora,props}
}
