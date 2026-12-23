// Montaje del mundo del cañón (M02). Lo usan el renderer y la prueba de gálibo,
// que así revisa exactamente lo que se dibuja.
import * as T from 'three'
import {map} from '../frame.js'
import {instances} from '../geometry.js'
import {Board} from '../signs.js'
import {tyreStack} from '../barriers.js'
import {canyonShape} from './shape.js'
import {canyonTerrain} from './terrain.js'
import {canyonRoad} from './road.js'
import {canyonBarriers} from './barriers.js'
import {canyonSigns,CANYON_RECTS} from './signs.js'
import {canyonMine} from './mine.js'
import {canyonVenue} from './venue.js'
import {canyonTunnel} from './tunnel.js'
import {canyonBridge} from './bridge.js'
import {canyonRocks,rng} from './rocks.js'
import {canyonFlora} from './flora.js'
import {canyonProps} from './props.js'
import {canyonScans,dressFork} from './scans.js'
import {canyonStrata} from './strata.js'
import {Tiles} from './common.js'
import {bakeOcclusion} from '../occlusion.js'

const SHIRTS=[[.66,.1,.08],[.12,.2,.42],[.86,.84,.8],[.13,.13,.15],[.82,.5,.1],[.08,.36,.3],[.55,.55,.58]]

// Piezas que se repiten: personas, vehículos y neumáticos, agrupados para
// instanciarlos por teselas. Sin el pack de modelos se usan formas simples.
function crowd(materials,models){
  const geo=models?.geometries??null
  const rand=rng(4211)
  const people=new Map(),cars=new Map(),tyres=[]
  const put=(map_,key,item)=>{let list=map_.get(key);if(!list)map_.set(key,list=[]);list.push(item)}
  const simple=(seated)=>{
    const g=new T.CapsuleGeometry(.22,seated?.45:1.05,2,7).translate(0,seated?.78:.78,0)
    const n=g.attributes.position.count
    g.setAttribute('tone',new T.BufferAttribute(new Float32Array(n*3).fill(1),3))
    g.setAttribute('tint',new T.BufferAttribute(new Float32Array(n).fill(1),1))
    return g
  }
  const byPlace=(group,geometry,material,list,layer,cell)=>{
    const tiles=new Map()
    for(const item of list)put(tiles,Math.floor(item.x/cell)+':'+Math.floor(item.z/cell),item)
    for(const items of tiles.values())group.add(instances(geometry,material,items,layer))
  }
  return {
    person(name,x,y,z,yaw,seated=false){
      put(people,geo?name:seated?'sit':'stand',{x,y,z,yaw,scale:.93+rand()*.14,color:SHIRTS[Math.floor(rand()*SHIRTS.length)]})
    },
    model(name,item){
      if(geo?.[name])put(cars,name,item)
    },
    tyre(x,y,z,yaw,flat){tyres.push({x,y,z,yaw,tilt:flat?Math.PI/2:0,color:[1,1,1]})},
    build(){
      const group=new T.Group()
      group.name='Gente y vehículos'
      for(const [name,list] of people){
        if(geo)byPlace(group,geo[name],materials.model,list,1,90)
        else byPlace(group,simple(name==='sit'),materials.tinted,list,1,90)
      }
      for(const [name,list] of cars)byPlace(group,geo[name],materials.model,list,0,200)
      if(tyres.length){
        if(geo)byPlace(group,geo.tyre,materials.model,tyres,1,160)
        else byPlace(group,tyreStack(),materials.tinted,tyres.map(t=>({...t,tilt:0})),1,160)
      }
      return group
    }
  }
}

export function buildCanyonWorld({materials,canyon,models=null,scans=null}){
  const {scenery}=map
  const shape=canyonShape(scenery)
  const terrain=canyonTerrain(canyon.ground,shape)
  const people=crowd(materials,models)
  const scanner=canyonScans(canyon,scans?.geometries??null)
  const kit={
    solid:new Tiles(320),fine:new Tiles(320),contact:new Tiles(400),iron:new Tiles(320),
    board:new Board(CANYON_RECTS),
    person:people.person,model:people.model,tyre:people.tyre,
    scan:scanner.add,scanned:scanner.ready
  }
  const road=canyonRoad(materials,canyon,scenery)
  const barriers=canyonBarriers(materials,kit,scenery)
  canyonSigns(materials,kit,scenery)
  canyonMine(kit,terrain,scenery)
  canyonVenue(kit,terrain,scenery)
  const tunnel=canyonTunnel(materials,canyon,kit,shape,terrain)
  const bridge=canyonBridge(materials,terrain)
  // Sin los escaneos, las paredes entre las rutas son bloques procedurales.
  const outcrops=scanner.ready?scenery.outcrops:[...scenery.bluffs,...scenery.outcrops]
  const rocks=canyonRocks(canyon.rock,shape,terrain,outcrops)
  // Los bancos de bloques y el derrubio, con cantos y matas escaneadas. Sin el
  // pack no hay piedra que repartir y todas las capas salen como bancos.
  const strata=canyonStrata(canyon.wall,shape,terrain,{lid:tunnel?.userData.lid,
    scatter:scanner.ready?(name,x,y,z,size)=>scanner.add(name,x,y,z,{size}):null})
  dressFork(scanner,shape,terrain,{...scenery.dressing,bluffs:scenery.bluffs})
  const scanned=scanner.build()
  const plants=canyonFlora(materials,shape,terrain,scenery.patches)
  const flora={group:plants.group,update(position,density){plants.update(position,density);scanned.update(position,density)}}
  const props=canyonProps(canyon)

  const works=new T.Group()
  works.name='Obras'
  for(const mesh of kit.solid.meshes(materials.solid,0))works.add(mesh)
  for(const mesh of kit.fine.meshes(materials.solid,1))works.add(mesh)
  for(const mesh of kit.iron.meshes(canyon.iron,0))works.add(mesh)
  for(const mesh of kit.board.meshes(materials))works.add(mesh)
  for(const mesh of kit.contact.meshes(materials.skid,4)){mesh.renderOrder=2;works.add(mesh)}

  const world=new T.Group()
  world.name=map.name
  world.add(terrain.group,strata.group,road,barriers,works,people.build(),bridge,rocks.group,flora.group,scanned.group,props.group)
  if(tunnel)world.add(tunnel)
  bakeOcclusion(world,terrain)
  return {world,terrain,flora,props,shape}
}
